import secrets
import uuid
from dataclasses import dataclass
from datetime import datetime

from sqlalchemy import or_, select
from sqlalchemy.orm import Session

from app.errors import NotFound
from app.modules.queries.models import Query, QueryMessage
from app.shared.db_types import to_uuid, utcnow
from app.shared.enums import (
    QUERY_CATEGORY_LABELS,
    QUERY_PRIORITY_LABELS,
    QUERY_STATUS_LABELS,
    QueryCategory,
    QueryPriority,
    QueryStatus,
    Sentiment,
    label,
)


@dataclass(frozen=True)
class MessageView:
    id: uuid.UUID
    query_id: uuid.UUID
    sender_user_id: uuid.UUID | None
    sender_type: str
    body: str
    channel: str
    is_internal_note: bool
    created_at: datetime

    @classmethod
    def from_model(cls, m: QueryMessage) -> "MessageView":
        return cls(
            id=m.id,
            query_id=m.query_id,
            sender_user_id=m.sender_user_id,
            sender_type=m.sender_type,
            body=m.body,
            channel=m.channel,
            is_internal_note=m.is_internal_note,
            created_at=m.created_at,
        )


@dataclass(frozen=True)
class QueryView:
    id: uuid.UUID
    ticket_number: str
    contact_id: uuid.UUID
    assigned_agent_id: uuid.UUID | None
    subject: str
    category: str
    category_label: str
    priority: str
    priority_label: str
    status: str
    status_label: str
    channel: str
    sentiment: str | None
    ai_triage_status: str
    ai_metadata: dict | None
    ai_suggested_reply: str | None
    first_response_at: datetime | None
    resolved_at: datetime | None
    sla_due_at: datetime | None
    created_at: datetime
    updated_at: datetime

    @classmethod
    def from_model(cls, q: Query) -> "QueryView":
        return cls(
            id=q.id,
            ticket_number=q.ticket_number,
            contact_id=q.contact_id,
            assigned_agent_id=q.assigned_agent_id,
            subject=q.subject,
            category=q.category,
            category_label=label(QUERY_CATEGORY_LABELS, q.category, "General"),
            priority=q.priority,
            priority_label=label(QUERY_PRIORITY_LABELS, q.priority, "Medium"),
            status=q.status,
            status_label=label(QUERY_STATUS_LABELS, q.status, "New"),
            channel=q.channel,
            sentiment=q.sentiment,
            ai_triage_status=q.ai_triage_status,
            ai_metadata=q.ai_metadata,
            ai_suggested_reply=q.ai_suggested_reply,
            first_response_at=q.first_response_at,
            resolved_at=q.resolved_at,
            sla_due_at=q.sla_due_at,
            created_at=q.created_at,
            updated_at=q.updated_at,
        )


def _gen_ticket() -> str:
    return f"TCK-{secrets.randbelow(900000) + 100000}"


class QueriesService:
    def __init__(self, session: Session):
        self.session = session

    def create_query(
        self,
        contact_id: uuid.UUID,
        subject: str,
        initial_message: str,
        category: str = QueryCategory.GENERAL,
        priority: str = QueryPriority.MEDIUM,
        channel: str = "web_form",
        sla_due_at: datetime | None = None,
    ) -> tuple[QueryView, MessageView]:
        ticket = _gen_ticket()
        while self.session.query(Query).filter_by(ticket_number=ticket).first():
            ticket = _gen_ticket()

        query = Query(
            ticket_number=ticket,
            contact_id=contact_id,
            subject=subject.strip(),
            category=category,
            priority=priority,
            status=QueryStatus.NEW,
            channel=channel,
            sla_due_at=sla_due_at,
        )
        self.session.add(query)
        self.session.flush()

        msg = QueryMessage(
            query_id=query.id,
            sender_type="customer",
            body=initial_message.strip(),
            channel=channel,
            is_internal_note=False,
        )
        self.session.add(msg)
        self.session.flush()

        return QueryView.from_model(query), MessageView.from_model(msg)

    def add_message(
        self,
        query_id: uuid.UUID | str,
        body: str,
        sender_type: str,
        channel: str = "web",
        sender_user_id: uuid.UUID | str | None = None,
        is_internal_note: bool = False,
    ) -> MessageView:
        qid = to_uuid(query_id)
        query = self.session.get(Query, qid)
        if not query:
            raise NotFound("Query not found")

        msg = QueryMessage(
            query_id=qid,
            sender_user_id=to_uuid(sender_user_id),
            sender_type=sender_type,
            body=body.strip(),
            channel=channel,
            is_internal_note=is_internal_note,
        )
        self.session.add(msg)

        if sender_type == "agent" and not is_internal_note:
            if not query.first_response_at:
                query.first_response_at = utcnow()
            if query.status == QueryStatus.NEW:
                query.status = QueryStatus.OPEN

        query.updated_at = utcnow()
        self.session.flush()
        return MessageView.from_model(msg)

    def get(self, query_id: uuid.UUID | str) -> QueryView:
        row = self.session.get(Query, to_uuid(query_id))
        if not row:
            raise NotFound("Query not found")
        return QueryView.from_model(row)

    def get_by_ticket_number(self, ticket: str) -> QueryView | None:
        row = self.session.query(Query).filter_by(ticket_number=ticket.strip().upper()).first()
        return QueryView.from_model(row) if row else None

    def list_messages(self, query_id: uuid.UUID | str) -> list[MessageView]:
        msgs = (
            self.session.query(QueryMessage)
            .filter_by(query_id=to_uuid(query_id))
            .order_by(QueryMessage.created_at.asc())
            .all()
        )
        return [MessageView.from_model(m) for m in msgs]

    def list_queries(
        self,
        status: str | None = None,
        priority: str | None = None,
        category: str | None = None,
        search: str | None = None,
        contact_id: uuid.UUID | str | None = None,
        limit: int = 50,
        offset: int = 0,
    ) -> tuple[list[QueryView], int]:
        q = select(Query)
        if status:
            q = q.filter(Query.status == status)
        if priority:
            q = q.filter(Query.priority == priority)
        if category:
            q = q.filter(Query.category == category)
        if contact_id:
            q = q.filter(Query.contact_id == to_uuid(contact_id))
        if search:
            s = f"%{search.strip().lower()}%"
            q = q.filter(or_(Query.subject.ilike(s), Query.ticket_number.ilike(s)))

        total = self.session.query(Query).count()
        rows = self.session.scalars(q.order_by(Query.created_at.desc()).limit(limit).offset(offset)).all()
        return [QueryView.from_model(r) for r in rows], total

    def update_status(self, query_id: uuid.UUID | str, status: str) -> QueryView:
        row = self.session.get(Query, to_uuid(query_id))
        if not row:
            raise NotFound("Query not found")
        row.status = status
        if status in (QueryStatus.RESOLVED, QueryStatus.CLOSED) and not row.resolved_at:
            row.resolved_at = utcnow()
        row.updated_at = utcnow()
        self.session.flush()
        return QueryView.from_model(row)

    def update_priority(self, query_id: uuid.UUID | str, priority: str) -> QueryView:
        row = self.session.get(Query, to_uuid(query_id))
        if not row:
            raise NotFound("Query not found")
        row.priority = priority
        row.updated_at = utcnow()
        self.session.flush()
        return QueryView.from_model(row)

    def assign_agent(self, query_id: uuid.UUID | str, agent_id: uuid.UUID | str | None) -> QueryView:
        row = self.session.get(Query, to_uuid(query_id))
        if not row:
            raise NotFound("Query not found")
        row.assigned_agent_id = to_uuid(agent_id)
        row.updated_at = utcnow()
        self.session.flush()
        return QueryView.from_model(row)

    def record_ai_triage(
        self,
        query_id: uuid.UUID | str,
        category: str,
        priority: str,
        sentiment: str | None,
        ai_metadata: dict | None,
        suggested_reply: str | None,
    ) -> QueryView:
        row = self.session.get(Query, to_uuid(query_id))
        if not row:
            raise NotFound("Query not found")
        try:
            row.category = QueryCategory(category).value
            row.priority = QueryPriority(priority).value
            row.sentiment = sentiment if sentiment is None else str(Sentiment(sentiment))
        except (TypeError, ValueError) as exc:
            raise ValidationFailed("AI triage returned an unsupported category or priority") from exc
        row.ai_metadata = ai_metadata
        row.ai_suggested_reply = suggested_reply
        row.ai_triage_status = "completed"
        row.updated_at = utcnow()
        self.session.flush()
        return QueryView.from_model(row)

    def set_ai_triage_status(self, query_id: uuid.UUID | str, status: str) -> QueryView:
        if status not in {"pending", "completed", "failed", "legacy", "disabled"}:
            raise ValidationFailed("Invalid AI triage status")
        row = self.session.get(Query, to_uuid(query_id))
        if not row:
            raise NotFound("Query not found")
        row.ai_triage_status = status
        row.updated_at = utcnow()
        self.session.flush()
        return QueryView.from_model(row)

    def counts(self) -> dict[str, int]:
        rows = self.session.query(Query.status).all()
        counts = {s.value: 0 for s in QueryStatus}
        for (st,) in rows:
            if st in counts:
                counts[st] += 1
        return counts
