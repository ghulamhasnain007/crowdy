import uuid
from datetime import datetime

from sqlalchemy import JSON, Boolean, ForeignKey, Index, String, Text, Uuid
from sqlalchemy.orm import Mapped, mapped_column

from app.db import Base
from app.shared.db_types import UtcDateTime, new_id, utcnow


class Query(Base):
    __tablename__ = "queries"
    __table_args__ = (
        Index("ix_queries_status_priority", "status", "priority"),
        Index("ix_queries_contact_created", "contact_id", "created_at"),
    )

    id: Mapped[uuid.UUID] = mapped_column(Uuid, primary_key=True, default=new_id)
    ticket_number: Mapped[str] = mapped_column(String(32), unique=True, index=True)
    contact_id: Mapped[uuid.UUID] = mapped_column(Uuid, ForeignKey("contacts.id"))
    assigned_agent_id: Mapped[uuid.UUID | None] = mapped_column(Uuid, ForeignKey("users.id"), nullable=True)

    subject: Mapped[str] = mapped_column(String(255))
    category: Mapped[str] = mapped_column(String(32), default="general")
    priority: Mapped[str] = mapped_column(String(16), default="medium")
    status: Mapped[str] = mapped_column(String(20), default="new", index=True)
    channel: Mapped[str] = mapped_column(String(20), default="web_form")

    sentiment: Mapped[str | None] = mapped_column(String(16), nullable=True)
    ai_metadata: Mapped[dict | None] = mapped_column(JSON, nullable=True)
    ai_suggested_reply: Mapped[str | None] = mapped_column(Text, nullable=True)
    ai_triage_status: Mapped[str] = mapped_column(String(16), default="pending")

    first_response_at: Mapped[datetime | None] = mapped_column(UtcDateTime, nullable=True)
    resolved_at: Mapped[datetime | None] = mapped_column(UtcDateTime, nullable=True)
    sla_due_at: Mapped[datetime | None] = mapped_column(UtcDateTime, nullable=True)

    created_at: Mapped[datetime] = mapped_column(UtcDateTime, default=utcnow)
    updated_at: Mapped[datetime] = mapped_column(UtcDateTime, default=utcnow, onupdate=utcnow)


class QueryMessage(Base):
    __tablename__ = "query_messages"
    __table_args__ = (
        Index("ix_query_messages_query_created", "query_id", "created_at"),
    )

    id: Mapped[uuid.UUID] = mapped_column(Uuid, primary_key=True, default=new_id)
    query_id: Mapped[uuid.UUID] = mapped_column(Uuid, ForeignKey("queries.id"))
    sender_user_id: Mapped[uuid.UUID | None] = mapped_column(Uuid, ForeignKey("users.id"), nullable=True)

    sender_type: Mapped[str] = mapped_column(String(16))  # customer | agent | ai_system
    body: Mapped[str] = mapped_column(Text)
    channel: Mapped[str] = mapped_column(String(20), default="web")
    is_internal_note: Mapped[bool] = mapped_column(Boolean, default=False)

    created_at: Mapped[datetime] = mapped_column(UtcDateTime, default=utcnow)
