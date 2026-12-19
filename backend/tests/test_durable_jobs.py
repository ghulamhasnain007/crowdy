from datetime import timedelta

import pytest
from pydantic import ValidationError

from app.container import Services
from app.modules.ai.types import LeadScoreResult, QueryTriageResult
from app.modules.jobs.models import BackgroundJob
from app.modules.leads.models import Lead
from app.modules.notifications.models import Notification
from app.modules.queries.models import Query
from app.shared.db_types import utcnow


def test_auto_triage_setting_disables_queueing(env):
    settings_response = env.client.put(
        "/api/admin/settings",
        headers=env.auth,
        json={"values": {"ai_auto_triage": "false"}},
    )
    assert settings_response.status_code == 200

    response = env.submit_query()
    assert response.status_code == 202

    with env.session_factory() as session:
        query = session.query(Query).filter_by(ticket_number=response.json()["ticket_number"]).one()
        assert query.ai_triage_status == "disabled"
        jobs = session.query(BackgroundJob).all()
        assert [job.kind for job in jobs] == ["notification_delivery"]


def test_notification_retries_are_queued_not_blocking(env):
    env.email.fail = True
    response = env.submit_query()
    assert response.status_code == 202

    env.workflow.process_pending_jobs()

    with env.session_factory() as session:
        notification = session.query(Notification).one()
        job = session.query(BackgroundJob).filter_by(kind="notification_delivery").one()
        assert notification.status == "queued"
        assert job.status == "queued"
        assert job.attempts == 1

    env.email.fail = False
    env.workflow.process_pending_jobs()

    with env.session_factory() as session:
        notification = session.query(Notification).one()
        assert notification.status == "sent"


def test_worker_recovers_stale_job(env):
    with env.session_factory() as session:
        sv = Services(session, env.app.state.adapters, env.app.state.config)
        job = sv.jobs.enqueue("lead_scoring", {"lead_id": "00000000-0000-0000-0000-000000000001"}, 3)
        model = session.get(BackgroundJob, job.id)
        model.status = "processing"
        model.attempts = 1
        model.locked_at = utcnow() - timedelta(minutes=11)
        sv.commit()

    with env.session_factory() as session:
        sv = Services(session, env.app.state.adapters, env.app.state.config)
        assert sv.jobs.recover_stale(utcnow() - timedelta(minutes=10)) == []
        sv.commit()
        model = session.get(BackgroundJob, job.id)
        assert model.status == "queued"
        assert model.locked_at is None


def test_scoring_failure_is_not_saved_as_a_real_score(env, monkeypatch):
    env.workflow.cfg.max_retries = 0
    env.workflow.cfg.retry_interval_minutes = 0
    env.workflow.cfg.retry_backoff_seconds = 0

    def fail_scoring(**_kwargs):
        raise RuntimeError("provider unavailable")

    monkeypatch.setattr(env.ai, "score_lead", fail_scoring)
    response = env.submit_lead()
    assert response.status_code == 202
    env.workflow.process_pending_jobs()

    with env.session_factory() as session:
        lead = session.query(Lead).filter_by(lead_number=response.json()["lead_number"]).one()
        job = session.query(BackgroundJob).filter_by(kind="lead_scoring").one()
        assert lead.ai_score_status == "failed"
        assert lead.ai_score == 50
        assert lead.score_rationale is None
        assert job.status == "failed"
        assert job.last_error == "RuntimeError"


def test_lead_score_requires_staff_review_before_applying_stage(env):
    response = env.submit_lead(
        title="Enterprise migration ready immediately",
        estimated_value=50000,
        notes="Decision maker ready to proceed.",
    )
    assert response.status_code == 202
    env.workflow.process_pending_jobs()

    lead = next(
        item
        for item in env.client.get("/api/admin/leads", headers=env.auth).json()["items"]
        if item["lead_number"] == response.json()["lead_number"]
    )
    assert lead["stage"] == "new"
    assert lead["suggested_stage"] == "qualified"
    assert lead["ai_score_status"] == "completed"
    assert lead["score_reviewed_at"] is None

    review_response = env.client.post(
        f"/api/admin/leads/{lead['id']}/review-score",
        headers=env.auth,
        json={"apply_suggested_stage": True},
    )
    assert review_response.status_code == 200
    assert review_response.json()["stage"] == "qualified"
    assert review_response.json()["score_reviewed_at"] is not None


def test_ai_results_reject_invalid_values():
    with pytest.raises(ValidationError):
        QueryTriageResult(
            category="Billing",
            priority="high",
            sentiment="neutral",
            summary="Summary",
            detected_intent="Billing question",
            suggested_reply="Reply",
            suggested_tags=[],
        )

    with pytest.raises(ValidationError):
        LeadScoreResult(
            score=105,
            score_grade="hot",
            rationale="Rationale",
            suggested_stage="qualified",
            next_best_action="Call",
        )
