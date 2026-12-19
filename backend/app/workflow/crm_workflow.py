import logging
import time
import uuid
from dataclasses import dataclass
from datetime import timedelta

from sqlalchemy.orm import Session, sessionmaker

from app.config import Config
from app.container import Adapters, Services
from app.errors import ValidationFailed
from app.modules.contacts.service import ContactView
from app.modules.deals.service import DealView
from app.modules.leads.service import LeadView
from app.modules.jobs.service import BackgroundJobView
from app.modules.queries.service import MessageView, QueryView
from app.shared.db_types import utcnow
from app.shared.enums import (
    ActivityType,
    CampaignMemberStatus,
    DealStage,
    LeadStage,
    QueryPriority,
    QueryStatus,
)

logger = logging.getLogger(__name__)


@dataclass(frozen=True)
class QuerySubmissionResult:
    ticket_number: str
    query_id: uuid.UUID
    contact_id: uuid.UUID


@dataclass(frozen=True)
class LeadSubmissionResult:
    lead_number: str
    lead_id: uuid.UUID
    contact_id: uuid.UUID


class CRMWorkflow:
    def __init__(self, session_factory: sessionmaker[Session], adapters: Adapters, cfg: Config):
        self.session_factory, self.adapters, self.cfg = session_factory, adapters, cfg

    def _services(self, session: Session) -> Services:
        return Services(session, self.adapters, self.cfg)

    def _enqueue_job(self, sv: Services, kind: str, payload: dict) -> None:
        sv.jobs.enqueue(
            kind,
            payload,
            max_attempts=max(1, self.cfg.max_retries + 1),
        )

    def _enqueue_notification(self, sv: Services, notification_id: uuid.UUID | None) -> None:
        if notification_id:
            self._enqueue_job(
                sv,
                "notification_delivery",
                {"notification_id": str(notification_id)},
            )

    # =========================================================================
    # Queries & Ticketing Workflow
    # =========================================================================

    def accept_query(
        self,
        first_name: str,
        last_name: str,
        email: str,
        phone: str,
        subject: str,
        message: str,
        company_name: str | None = None,
        category: str = "general",
        channel: str = "web_form",
    ) -> QuerySubmissionResult:
        with self.session_factory() as session:
            sv = self._services(session)
            contact = sv.contacts.upsert_contact(
                first_name=first_name,
                last_name=last_name,
                email=email,
                phone=phone,
                company_name=company_name,
                source=channel,
                consent_at=utcnow(),
            )
            settings = sv.settings.snapshot()
            sla_due = utcnow() + timedelta(hours=settings.sla_response_hours)

            query, _ = sv.queries.create_query(
                contact_id=contact.id,
                subject=subject,
                initial_message=message,
                category=category,
                priority=QueryPriority.MEDIUM,
                channel=channel,
                sla_due_at=sla_due,
            )
            sv.audit.record(
                event_type="query_received",
                outcome="received",
                email=email,
                detail=f"Ticket {query.ticket_number}: {subject}",
            )
            notification_id = sv.notifications.queue_query_confirmation(
                query_id=query.id,
                ticket_number=query.ticket_number,
                subject=query.subject,
                customer_name=contact.full_name,
                company_name=settings.company_name,
                email=contact.email,
                phone=contact.phone,
            )
            self._enqueue_notification(sv, notification_id)
            if settings.ai_auto_triage:
                self._enqueue_job(
                    sv,
                    "query_triage",
                    {"query_id": str(query.id)},
                )
            else:
                sv.queries.set_ai_triage_status(query.id, "disabled")
            sv.commit()
            return QuerySubmissionResult(
                ticket_number=query.ticket_number,
                query_id=query.id,
                contact_id=contact.id,
            )

    def process_query_triage(self, query_id: uuid.UUID) -> None:
        started = time.monotonic()
        with self.session_factory() as session:
            sv = self._services(session)
            query = sv.queries.get(query_id)
            contact = sv.contacts.get(query.contact_id)
            messages = sv.queries.list_messages(query_id)
            initial_msg = messages[0].body if messages else query.subject
            settings = sv.settings.snapshot()
            if not settings.ai_auto_triage:
                sv.queries.set_ai_triage_status(query_id, "disabled")
                sv.commit()
                return

            triage = sv.ai.triage_query(
                subject=query.subject,
                message=initial_msg,
                sender_name=contact.full_name,
                knowledge_base=settings.knowledge_base,
            )

            sv.queries.record_ai_triage(
                query_id=query_id,
                category=triage.category,
                priority=triage.priority,
                sentiment=triage.sentiment,
                ai_metadata={
                    "summary": triage.summary,
                    "detected_intent": triage.detected_intent,
                    "suggested_tags": triage.suggested_tags,
                },
                suggested_reply=triage.suggested_reply,
            )
            sv.audit.record(
                event_type="query_ai_triaged",
                outcome="ok",
                email=contact.email,
                duration_sec=time.monotonic() - started,
                detail=f"Category: {triage.category}, Priority: {triage.priority}, Sentiment: {triage.sentiment}",
            )
            sv.commit()

    def reply_to_query(
        self,
        query_id: uuid.UUID,
        agent_id: uuid.UUID,
        body: str,
        is_internal_note: bool = False,
    ) -> MessageView:
        with self.session_factory() as session:
            sv = self._services(session)
            query = sv.queries.get(query_id)
            contact = sv.contacts.get(query.contact_id)
            settings = sv.settings.snapshot()

            msg = sv.queries.add_message(
                query_id=query_id,
                body=body,
                sender_type="agent",
                channel="internal_note" if is_internal_note else "web",
                sender_user_id=agent_id,
                is_internal_note=is_internal_note,
            )
            if not is_internal_note:
                notification_id = sv.notifications.queue_query_reply(
                    query_id=query_id,
                    ticket_number=query.ticket_number,
                    subject=query.subject,
                    customer_name=contact.full_name,
                    reply_body=body,
                    company_name=settings.company_name,
                    email=contact.email,
                    phone=contact.phone,
                )
                self._enqueue_notification(sv, notification_id)
                sv.activities.log(
                    contact_id=contact.id,
                    query_id=query.id,
                    author_user_id=agent_id,
                    type=ActivityType.EMAIL,
                    summary=f"Reply queued for Ticket {query.ticket_number}",
                    detail=body[:500],
                )
            else:
                sv.activities.log(
                    contact_id=contact.id,
                    query_id=query.id,
                    author_user_id=agent_id,
                    type=ActivityType.NOTE,
                    summary=f"Internal note on Ticket {query.ticket_number}",
                    detail=body[:500],
                )
            sv.commit()
            return msg

    def generate_ai_draft(self, query_id: uuid.UUID) -> str:
        with self.session_factory() as session:
            sv = self._services(session)
            query = sv.queries.get(query_id)
            contact = sv.contacts.get(query.contact_id)
            messages = sv.queries.list_messages(query_id)
            settings = sv.settings.snapshot()

            thread = [
                {"sender_type": m.sender_type, "body": m.body}
                for m in messages
            ]
            return sv.ai.generate_reply_draft(
                subject=query.subject,
                messages=thread,
                knowledge_base=settings.knowledge_base,
                customer_name=contact.full_name,
            )

    def summarize_query_thread(self, query_id: uuid.UUID) -> str:
        with self.session_factory() as session:
            sv = self._services(session)
            sv.queries.get(query_id)
            messages = sv.queries.list_messages(query_id)
            thread = [
                {"sender_type": m.sender_type, "body": m.body}
                for m in messages
            ]
            return sv.ai.summarize_thread(messages=thread)

    # =========================================================================
    # Leads & Opportunities Workflow
    # =========================================================================

    def accept_lead(
        self,
        first_name: str,
        last_name: str,
        email: str,
        phone: str,
        title: str,
        company_name: str | None = None,
        job_title: str | None = None,
        estimated_value=None,
        currency: str = "USD",
        notes: str | None = None,
        source: str = "web_form",
        campaign_id: uuid.UUID | str | None = None,
        form_id: uuid.UUID | str | None = None,
        utm_source: str | None = None,
        utm_medium: str | None = None,
        utm_campaign: str | None = None,
    ) -> LeadSubmissionResult:
        with self.session_factory() as session:
            sv = self._services(session)
            contact = sv.contacts.upsert_contact(
                first_name=first_name,
                last_name=last_name,
                email=email,
                phone=phone,
                company_name=company_name,
                job_title=job_title,
                source=source,
                consent_at=utcnow(),
            )

            resolved_cid = None
            if campaign_id:
                try:
                    c = sv.marketing.get_campaign(campaign_id)
                    resolved_cid = c.id
                except Exception:
                    resolved_cid = None
            elif utm_campaign:
                c = sv.marketing.find_by_utm_or_code(utm_campaign, code=utm_campaign)
                if c:
                    resolved_cid = c.id

            default_lead_pipeline = sv.pipelines.default_pipeline("lead")
            lead = sv.leads.create_lead(
                contact_id=contact.id,
                title=title,
                source=source,
                pipeline_id=default_lead_pipeline.id,
                initial_stage=sv.pipelines.first_stage_key(default_lead_pipeline.id),
                campaign_id=resolved_cid,
                form_id=form_id,
                utm_source=utm_source,
                utm_medium=utm_medium,
                utm_campaign=utm_campaign,
                estimated_value=estimated_value,
                currency=currency,
                notes=notes,
            )

            if form_id:
                sv.marketing.increment_form_submissions(form_id)

            if resolved_cid:
                sv.marketing.record_attribution(
                    campaign_id=resolved_cid,
                    lead_id=lead.id,
                    contact_id=contact.id,
                    status=CampaignMemberStatus.RESPONDED,
                )

            sv.activities.log(
                contact_id=contact.id,
                lead_id=lead.id,
                type=ActivityType.STATUS_CHANGE,
                summary=f"Lead {lead.lead_number} created",
                detail=f"Title: {title}",
            )
            sv.audit.record(
                event_type="lead_created",
                outcome="received",
                email=email,
                detail=f"Lead {lead.lead_number}: {title}",
            )
            settings = sv.settings.snapshot()
            notification_id = sv.notifications.queue_lead_confirmation(
                lead_id=lead.id,
                lead_number=lead.lead_number,
                title=lead.title,
                customer_name=contact.full_name,
                company_name=settings.company_name,
                email=contact.email,
                phone=contact.phone,
            )
            self._enqueue_notification(sv, notification_id)
            self._enqueue_job(
                sv,
                "lead_scoring",
                {"lead_id": str(lead.id)},
            )
            sv.commit()
            return LeadSubmissionResult(
                lead_number=lead.lead_number,
                lead_id=lead.id,
                contact_id=contact.id,
            )

    def process_lead_scoring(self, lead_id: uuid.UUID) -> None:
        started = time.monotonic()
        with self.session_factory() as session:
            sv = self._services(session)
            lead = sv.leads.get(lead_id)
            contact = sv.contacts.get(lead.contact_id)

            score_res = sv.ai.score_lead(
                title=lead.title,
                source=lead.source,
                notes=lead.notes,
                estimated_value=str(lead.estimated_value) if lead.estimated_value else None,
                contact_info={
                    "first_name": contact.first_name,
                    "last_name": contact.last_name,
                    "email": contact.email,
                    "phone": contact.phone,
                    "company_name": contact.company_name,
                    "job_title": contact.job_title,
                },
            )

            suggested_stage = score_res.suggested_stage.value
            if not sv.pipelines.stage_exists(lead.pipeline_id, suggested_stage):
                logger.warning(
                    "AI suggested a stage not present in the lead pipeline: lead_id=%s stage=%s",
                    lead_id,
                    suggested_stage,
                )
                suggested_stage = None

            sv.leads.record_ai_score(
                lead_id=lead_id,
                score=score_res.score,
                score_grade=str(score_res.score_grade),
                rationale=score_res.rationale,
                suggested_stage=suggested_stage,
            )
            sv.activities.log(
                contact_id=contact.id,
                lead_id=lead.id,
                type=ActivityType.NOTE,
                summary=f"AI Lead Scored: {score_res.score_grade.title()} ({score_res.score}/100)",
                detail=f"{score_res.rationale}\nNext Step: {score_res.next_best_action}",
            )
            sv.audit.record(
                event_type="lead_ai_scored",
                outcome="ok",
                email=contact.email,
                duration_sec=time.monotonic() - started,
                detail=f"Score: {score_res.score}, Grade: {score_res.score_grade}",
            )
            sv.commit()

    def queue_lead_scoring(self, lead_id: uuid.UUID) -> LeadView:
        with self.session_factory() as session:
            sv = self._services(session)
            lead = sv.leads.set_ai_score_status(lead_id, "pending")
            self._enqueue_job(sv, "lead_scoring", {"lead_id": str(lead_id)})
            sv.commit()
            return lead

    def review_lead_score(
        self,
        lead_id: uuid.UUID,
        reviewer_id: uuid.UUID,
        apply_suggested_stage: bool = False,
    ) -> LeadView:
        with self.session_factory() as session:
            sv = self._services(session)
            lead = sv.leads.get(lead_id)
            if apply_suggested_stage and (
                not lead.suggested_stage
                or not sv.pipelines.stage_exists(lead.pipeline_id, lead.suggested_stage)
            ):
                raise ValidationFailed("The suggested stage is no longer available")
            reviewed = sv.leads.review_ai_score(
                lead_id,
                reviewer_id,
                apply_suggested_stage=apply_suggested_stage,
            )
            if apply_suggested_stage:
                sv.activities.log(
                    contact_id=lead.contact_id,
                    lead_id=lead.id,
                    author_user_id=reviewer_id,
                    type=ActivityType.STATUS_CHANGE,
                    summary=f"AI suggested stage applied: {reviewed.stage_label}",
                    detail="A staff member reviewed and applied the suggested lead stage.",
                )
            sv.commit()
            return reviewed

    def process_pending_jobs(self, limit: int = 10) -> int:
        stale_before = utcnow() - timedelta(minutes=self.cfg.stale_processing_minutes)
        with self.session_factory() as session:
            sv = self._services(session)
            exhausted = sv.jobs.recover_stale(stale_before)
            sv.commit()
        for job in exhausted:
            self._mark_job_failed(job, "Worker stopped before completing the job")

        with self.session_factory() as session:
            sv = self._services(session)
            jobs = sv.jobs.claim_ready(limit)
            sv.commit()

        for job in jobs:
            try:
                self._run_job(job)
            except Exception as exc:
                logger.error(
                    "Background job failed: id=%s kind=%s error=%s",
                    job.id,
                    job.kind,
                    type(exc).__name__,
                )
                retry_at = utcnow() + timedelta(seconds=self._retry_delay_seconds(job))
                error = type(exc).__name__
                with self.session_factory() as session:
                    sv = self._services(session)
                    will_retry = sv.jobs.record_failure(job.id, error, retry_at)
                    if not will_retry:
                        self._mark_job_failed_in_session(sv, job, error)
                    sv.commit()
            else:
                with self.session_factory() as session:
                    sv = self._services(session)
                    sv.jobs.mark_succeeded(job.id)
                    sv.commit()
        return len(jobs)

    def _run_job(self, job: BackgroundJobView) -> None:
        if job.kind == "query_triage":
            self.process_query_triage(uuid.UUID(job.payload["query_id"]))
        elif job.kind == "lead_scoring":
            self.process_lead_scoring(uuid.UUID(job.payload["lead_id"]))
        elif job.kind == "notification_delivery":
            with self.session_factory() as session:
                sv = self._services(session)
                sv.notifications.deliver(uuid.UUID(job.payload["notification_id"]))
                sv.commit()
        else:
            raise ValueError(f"Unknown background job kind: {job.kind}")

    def _retry_delay_seconds(self, job: BackgroundJobView) -> float:
        if job.kind == "notification_delivery":
            delays = tuple(
                float(value.strip())
                for value in self.cfg.notify_retry_delays.split(",")
                if value.strip()
            )
            if delays and job.attempts <= len(delays):
                return max(0, delays[job.attempts - 1])
        base = max(
            self.cfg.retry_backoff_seconds,
            self.cfg.retry_interval_minutes * 60,
        )
        return min(base * (2 ** max(0, job.attempts - 1)), 3600)

    def _mark_job_failed(self, job: BackgroundJobView, error: str) -> None:
        with self.session_factory() as session:
            sv = self._services(session)
            self._mark_job_failed_in_session(sv, job, error)
            sv.commit()

    def _mark_job_failed_in_session(
        self,
        sv: Services,
        job: BackgroundJobView,
        error: str,
    ) -> None:
        if job.kind == "query_triage":
            query_id = uuid.UUID(job.payload["query_id"])
            query = sv.queries.get(query_id)
            if query.ai_triage_status == "completed":
                return
            contact = sv.contacts.get(query.contact_id)
            sv.queries.set_ai_triage_status(query_id, "failed")
            sv.audit.record(
                event_type="query_ai_triage_failed",
                outcome="error",
                email=contact.email,
                error_text=error,
            )
        elif job.kind == "lead_scoring":
            lead_id = uuid.UUID(job.payload["lead_id"])
            lead = sv.leads.get(lead_id)
            if lead.ai_score_status == "completed":
                return
            contact = sv.contacts.get(lead.contact_id)
            sv.leads.set_ai_score_status(lead_id, "failed")
            sv.audit.record(
                event_type="lead_ai_scoring_failed",
                outcome="error",
                email=contact.email,
                error_text=error,
            )
        elif job.kind == "notification_delivery":
            sv.notifications.mark_failed(
                uuid.UUID(job.payload["notification_id"]),
                error,
            )

    def convert_lead_to_deal(
        self,
        lead_id: uuid.UUID,
        agent_id: uuid.UUID,
        deal_title: str,
        amount=None,
        currency: str = "USD",
    ) -> DealView:
        with self.session_factory() as session:
            sv = self._services(session)
            lead = sv.leads.get(lead_id)
            contact = sv.contacts.get(lead.contact_id)

            default_deal_pipeline = sv.pipelines.default_pipeline("deal")
            deal = sv.deals.create_deal(
                contact_id=contact.id,
                lead_id=lead.id,
                campaign_id=lead.campaign_id,
                title=deal_title,
                pipeline_id=default_deal_pipeline.id,
                initial_stage=sv.pipelines.first_stage_key(default_deal_pipeline.id),
                amount=amount or lead.estimated_value,
                currency=currency or lead.currency,
                assigned_agent_id=agent_id,
            )
            if sv.pipelines.stage_exists(lead.pipeline_id, LeadStage.WON):
                sv.leads.update_stage(
                    lead_id,
                    LeadStage.WON,
                    agent_id=agent_id,
                    pipeline_id=lead.pipeline_id,
                )
            else:
                sv.leads.assign_agent(lead_id, agent_id)

            if lead.campaign_id:
                sv.marketing.record_attribution(
                    campaign_id=lead.campaign_id,
                    lead_id=lead.id,
                    contact_id=contact.id,
                    deal_id=deal.id,
                    status=CampaignMemberStatus.CONVERTED,
                    attributed_revenue=deal.amount or 0,
                )

            sv.activities.log(
                contact_id=contact.id,
                lead_id=lead.id,
                deal_id=deal.id,
                author_user_id=agent_id,
                type=ActivityType.STATUS_CHANGE,
                summary=f"Converted Lead {lead.lead_number} into Deal: {deal_title}",
                detail=f"Deal Value: {deal.currency} {deal.amount or 0}",
            )
            sv.audit.record(
                event_type="lead_converted",
                outcome="ok",
                actor_user_id=agent_id,
                email=contact.email,
                detail=f"Converted to Deal {deal.id}",
            )
            sv.commit()
            return deal

    def update_lead_stage(
        self,
        lead_id: uuid.UUID,
        stage: str,
        pipeline_id: uuid.UUID | None = None,
        agent_id: uuid.UUID | None = None,
    ) -> LeadView:
        with self.session_factory() as session:
            sv = self._services(session)
            lead = sv.leads.get(lead_id)
            target_id = pipeline_id or lead.pipeline_id
            pipeline = sv.pipelines.get(target_id)
            if pipeline.entity_type != "lead":
                raise ValidationFailed("Choose a lead pipeline")
            if not sv.pipelines.stage_exists(target_id, stage):
                raise ValidationFailed("Choose a stage from this pipeline")
            updated = sv.leads.update_stage(lead_id, stage, agent_id=agent_id, pipeline_id=target_id)
            sv.commit()
            return updated

    def update_pipeline(self, pipeline_id: uuid.UUID, name: str, stages: list[dict]):
        with self.session_factory() as session:
            sv = self._services(session)
            pipeline = sv.pipelines.get(pipeline_id)
            stage_keys = {stage.key for stage in pipeline.stages}
            requested_keys = {str(stage.get("key", "")).strip() for stage in stages}
            removed_in_use: set[str] = set()
            if pipeline.entity_type == "lead":
                removed_in_use = (stage_keys - requested_keys) & sv.leads.stages_in_use(pipeline_id)
            else:
                removed_in_use = (stage_keys - requested_keys) & sv.deals.stages_in_use(pipeline_id)
            if removed_in_use:
                raise ValidationFailed("Move records out of a stage before removing it")
            updated = sv.pipelines.update_pipeline(pipeline_id, name, stages)
            sv.commit()
            return updated

    def delete_pipeline(self, pipeline_id: uuid.UUID) -> None:
        with self.session_factory() as session:
            sv = self._services(session)
            pipeline = sv.pipelines.get(pipeline_id)
            if pipeline.is_default:
                raise ValidationFailed("The default pipeline cannot be deleted")
            in_use = (
                sv.leads.stages_in_use(pipeline_id)
                if pipeline.entity_type == "lead"
                else sv.deals.stages_in_use(pipeline_id)
            )
            if in_use:
                raise ValidationFailed("Move records out of this pipeline before deleting it")
            sv.pipelines.delete_pipeline(pipeline_id)
            sv.commit()

    def update_deal_stage(
        self,
        deal_id: uuid.UUID,
        stage: str,
        pipeline_id: uuid.UUID | None = None,
        agent_id: uuid.UUID | None = None,
    ) -> DealView:
        with self.session_factory() as session:
            sv = self._services(session)
            existing = sv.deals.get(deal_id)
            target_id = pipeline_id or existing.pipeline_id
            pipeline = sv.pipelines.get(target_id)
            if pipeline.entity_type != "deal":
                raise ValidationFailed("Choose a deal pipeline")
            if not sv.pipelines.stage_exists(target_id, stage):
                raise ValidationFailed("Choose a stage from this pipeline")
            deal = sv.deals.update_stage(deal_id, stage, pipeline_id=target_id)
            if deal.stage == DealStage.WON and deal.amount:
                sv.marketing.update_deal_attribution(deal.id, deal.amount)
            if agent_id:
                sv.activities.log(
                    contact_id=deal.contact_id,
                    deal_id=deal.id,
                    author_user_id=agent_id,
                    type=ActivityType.STATUS_CHANGE,
                    summary=f"Deal stage changed to {deal.stage_label}",
                    detail=f"Amount: {deal.currency} {deal.amount or 0}",
                )
            sv.commit()
            return deal
