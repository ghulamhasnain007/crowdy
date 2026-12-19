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
            sv.commit()

            # Send immediate acknowledgement to customer
            sv.notifications.send_query_confirmation(
                query_id=query.id,
                ticket_number=query.ticket_number,
                subject=query.subject,
                customer_name=contact.full_name,
                company_name=settings.company_name,
                email=contact.email,
                phone=contact.phone,
            )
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
                sv.notifications.send_query_reply(
                    query_id=query_id,
                    ticket_number=query.ticket_number,
                    subject=query.subject,
                    customer_name=contact.full_name,
                    reply_body=body,
                    company_name=settings.company_name,
                    email=contact.email,
                    phone=contact.phone,
                )
                sv.activities.log(
                    contact_id=contact.id,
                    query_id=query.id,
                    author_user_id=agent_id,
                    type=ActivityType.EMAIL,
                    summary=f"Reply sent for Ticket {query.ticket_number}",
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
            sv.commit()

            settings = sv.settings.snapshot()
            sv.notifications.send_lead_confirmation(
                lead_id=lead.id,
                lead_number=lead.lead_number,
                title=lead.title,
                customer_name=contact.full_name,
                company_name=settings.company_name,
                email=contact.email,
                phone=contact.phone,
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

            sv.leads.record_ai_score(
                lead_id=lead_id,
                score=score_res.score,
                score_grade=score_res.score_grade,
                rationale=score_res.rationale,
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
