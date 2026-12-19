import secrets
import uuid
from dataclasses import dataclass
from datetime import datetime
from decimal import Decimal

from sqlalchemy import or_, select
from sqlalchemy.orm import Session

from app.errors import NotFound, ValidationFailed
from app.modules.leads.models import Lead
from app.shared.db_types import to_uuid, utcnow
from app.shared.enums import (
    LEAD_STAGE_LABELS,
    SCORE_GRADE_LABELS,
    LeadScoreGrade,
    LeadStage,
    label,
)


@dataclass(frozen=True)
class LeadView:
    id: uuid.UUID
    lead_number: str
    contact_id: uuid.UUID
    assigned_agent_id: uuid.UUID | None
    title: str
    source: str
    stage: str
    stage_label: str
    pipeline_id: uuid.UUID
    campaign_id: uuid.UUID | None
    form_id: uuid.UUID | None
    utm_source: str | None
    utm_medium: str | None
    utm_campaign: str | None
    ai_score: int
    score_grade: str
    score_grade_label: str
    score_rationale: str | None
    ai_score_status: str
    suggested_stage: str | None
    score_reviewed_at: datetime | None
    score_reviewed_by: uuid.UUID | None
    estimated_value: Decimal | None
    currency: str
    notes: str | None
    next_follow_up_at: datetime | None
    created_at: datetime
    updated_at: datetime

    @classmethod
    def from_model(cls, lead: Lead, stage_label: str | None = None) -> "LeadView":
        return cls(
            id=lead.id,
            lead_number=lead.lead_number,
            contact_id=lead.contact_id,
            assigned_agent_id=lead.assigned_agent_id,
            title=lead.title,
            source=lead.source,
            stage=lead.stage,
            stage_label=stage_label or label(LEAD_STAGE_LABELS, lead.stage, "New Prospect"),
            pipeline_id=lead.pipeline_id,
            campaign_id=lead.campaign_id,
            form_id=lead.form_id,
            utm_source=lead.utm_source,
            utm_medium=lead.utm_medium,
            utm_campaign=lead.utm_campaign,
            ai_score=lead.ai_score,
            score_grade=lead.score_grade,
            score_grade_label=label(SCORE_GRADE_LABELS, lead.score_grade, "Grade B (Qualified)"),
            score_rationale=lead.score_rationale,
            ai_score_status=lead.ai_score_status,
            suggested_stage=lead.suggested_stage,
            score_reviewed_at=lead.score_reviewed_at,
            score_reviewed_by=lead.score_reviewed_by,
            estimated_value=lead.estimated_value,
            currency=lead.currency,
            notes=lead.notes,
            next_follow_up_at=lead.next_follow_up_at,
            created_at=lead.created_at,
            updated_at=lead.updated_at,
        )


def _gen_lead_num() -> str:
    return f"LD-{secrets.randbelow(900000) + 100000}"


class LeadsService:
    def __init__(self, session: Session):
        self.session = session

    def create_lead(
        self,
        contact_id: uuid.UUID,
        title: str,
        pipeline_id: uuid.UUID | str,
        initial_stage: str = LeadStage.NEW,
        source: str = "web_form",
        campaign_id: uuid.UUID | str | None = None,
        form_id: uuid.UUID | str | None = None,
        utm_source: str | None = None,
        utm_medium: str | None = None,
        utm_campaign: str | None = None,
        estimated_value: Decimal | None = None,
        currency: str = "USD",
        notes: str | None = None,
        next_follow_up_at: datetime | None = None,
    ) -> LeadView:
        lead_num = _gen_lead_num()
        while self.session.query(Lead).filter_by(lead_number=lead_num).first():
            lead_num = _gen_lead_num()

        lead = Lead(
            lead_number=lead_num,
            contact_id=contact_id,
            title=title.strip(),
            source=source,
            stage=initial_stage,
            pipeline_id=to_uuid(pipeline_id),
            campaign_id=to_uuid(campaign_id) if campaign_id else None,
            form_id=to_uuid(form_id) if form_id else None,
            utm_source=utm_source.strip() if utm_source else None,
            utm_medium=utm_medium.strip() if utm_medium else None,
            utm_campaign=utm_campaign.strip() if utm_campaign else None,
            estimated_value=estimated_value,
            currency=currency,
            notes=notes.strip() if notes else None,
            next_follow_up_at=next_follow_up_at,
        )
        self.session.add(lead)
        self.session.flush()
        return LeadView.from_model(lead)

    def get(self, lead_id: uuid.UUID | str) -> LeadView:
        row = self.session.get(Lead, to_uuid(lead_id))
        if not row:
            raise NotFound("Lead not found")
        return LeadView.from_model(row)

    def get_by_lead_number(self, lead_num: str) -> LeadView | None:
        row = self.session.query(Lead).filter_by(lead_number=lead_num.strip().upper()).first()
        return LeadView.from_model(row) if row else None

    def list_leads(
        self,
        stage: str | None = None,
        pipeline_id: uuid.UUID | str | None = None,
        score_grade: str | None = None,
        contact_id: uuid.UUID | str | None = None,
        search: str | None = None,
        limit: int = 50,
        offset: int = 0,
    ) -> tuple[list[LeadView], int]:
        q = select(Lead)
        if stage:
            q = q.filter(Lead.stage == stage)
        if pipeline_id:
            q = q.filter(Lead.pipeline_id == to_uuid(pipeline_id))
        if score_grade:
            q = q.filter(Lead.ai_score_status == "completed", Lead.score_grade == score_grade)
        if contact_id:
            q = q.filter(Lead.contact_id == to_uuid(contact_id))
        if search:
            s = f"%{search.strip().lower()}%"
            q = q.filter(or_(Lead.title.ilike(s), Lead.lead_number.ilike(s)))

        total = self.session.query(Lead).count()
        rows = self.session.scalars(q.order_by(Lead.created_at.desc()).limit(limit).offset(offset)).all()
        return [LeadView.from_model(r) for r in rows], total

    def update_stage(
        self,
        lead_id: uuid.UUID | str,
        stage: str,
        agent_id: uuid.UUID | str | None = None,
        pipeline_id: uuid.UUID | str | None = None,
    ) -> LeadView:
        row = self.session.get(Lead, to_uuid(lead_id))
        if not row:
            raise NotFound("Lead not found")
        row.stage = stage
        if pipeline_id:
            row.pipeline_id = to_uuid(pipeline_id)
        if agent_id:
            row.assigned_agent_id = to_uuid(agent_id)
        row.updated_at = utcnow()
        self.session.flush()
        return LeadView.from_model(row)

    def stages_in_use(self, pipeline_id: uuid.UUID | str) -> set[str]:
        rows = self.session.scalars(select(Lead.stage).where(Lead.pipeline_id == to_uuid(pipeline_id))).all()
        return set(rows)

    def count_by_stage(self, pipeline_id: uuid.UUID | str) -> dict[str, int]:
        rows = self.session.scalars(select(Lead.stage).where(Lead.pipeline_id == to_uuid(pipeline_id))).all()
        counts: dict[str, int] = {}
        for stage in rows:
            counts[stage] = counts.get(stage, 0) + 1
        return counts

    def record_ai_score(
        self,
        lead_id: uuid.UUID | str,
        score: int,
        score_grade: str,
        rationale: str,
        suggested_stage: str | None,
    ) -> LeadView:
        if not 0 <= score <= 100:
            raise ValidationFailed("AI score must be between 0 and 100")
        try:
            grade = LeadScoreGrade(score_grade).value
            stage = LeadStage(suggested_stage).value if suggested_stage else None
        except ValueError as exc:
            raise ValidationFailed("AI scoring returned an unsupported grade or stage") from exc
        row = self.session.get(Lead, to_uuid(lead_id))
        if not row:
            raise NotFound("Lead not found")
        row.ai_score = score
        row.score_grade = grade
        row.score_rationale = rationale
        row.suggested_stage = stage
        row.ai_score_status = "completed"
        row.score_reviewed_at = None
        row.score_reviewed_by = None
        row.updated_at = utcnow()
        self.session.flush()
        return LeadView.from_model(row)

    def set_ai_score_status(self, lead_id: uuid.UUID | str, status: str) -> LeadView:
        if status not in {"pending", "completed", "failed", "legacy"}:
            raise ValidationFailed("Invalid AI score status")
        row = self.session.get(Lead, to_uuid(lead_id))
        if not row:
            raise NotFound("Lead not found")
        row.ai_score_status = status
        if status == "pending":
            row.suggested_stage = None
            row.score_reviewed_at = None
            row.score_reviewed_by = None
        row.updated_at = utcnow()
        self.session.flush()
        return LeadView.from_model(row)

    def review_ai_score(
        self,
        lead_id: uuid.UUID | str,
        reviewer_id: uuid.UUID | str,
        apply_suggested_stage: bool = False,
    ) -> LeadView:
        row = self.session.get(Lead, to_uuid(lead_id))
        if not row:
            raise NotFound("Lead not found")
        if row.ai_score_status != "completed":
            raise ValidationFailed("Only a completed AI score can be reviewed")
        if apply_suggested_stage:
            if not row.suggested_stage:
                raise ValidationFailed("There is no suggested stage to apply")
            row.stage = row.suggested_stage
        row.score_reviewed_at = utcnow()
        row.score_reviewed_by = to_uuid(reviewer_id)
        row.updated_at = utcnow()
        self.session.flush()
        return LeadView.from_model(row)

    def assign_agent(self, lead_id: uuid.UUID | str, agent_id: uuid.UUID | str | None) -> LeadView:
        row = self.session.get(Lead, to_uuid(lead_id))
        if not row:
            raise NotFound("Lead not found")
        row.assigned_agent_id = to_uuid(agent_id)
        row.updated_at = utcnow()
        self.session.flush()
        return LeadView.from_model(row)

    def update_details(self, lead_id: uuid.UUID | str, **kwargs) -> LeadView:
        row = self.session.get(Lead, to_uuid(lead_id))
        if not row:
            raise NotFound("Lead not found")
        for k, v in kwargs.items():
            if hasattr(row, k) and v is not None:
                setattr(row, k, v)
        row.updated_at = utcnow()
        self.session.flush()
        return LeadView.from_model(row)

    def counts(self) -> dict[str, int]:
        rows = self.session.query(Lead.stage).all()
        counts = {s.value: 0 for s in LeadStage}
        for (st,) in rows:
            if st in counts:
                counts[st] += 1
        return counts
