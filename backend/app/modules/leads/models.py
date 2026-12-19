import uuid
from datetime import datetime
from decimal import Decimal

from sqlalchemy import ForeignKey, Index, Integer, Numeric, String, Text, Uuid
from sqlalchemy.orm import Mapped, mapped_column

from app.db import Base
from app.shared.db_types import UtcDateTime, new_id, utcnow


class Lead(Base):
    __tablename__ = "leads"
    __table_args__ = (
        Index("ix_leads_stage_score", "stage", "ai_score"),
        Index("ix_leads_contact_created", "contact_id", "created_at"),
    )

    id: Mapped[uuid.UUID] = mapped_column(Uuid, primary_key=True, default=new_id)
    lead_number: Mapped[str] = mapped_column(String(32), unique=True, index=True)
    contact_id: Mapped[uuid.UUID] = mapped_column(Uuid, ForeignKey("contacts.id"))
    assigned_agent_id: Mapped[uuid.UUID | None] = mapped_column(Uuid, ForeignKey("users.id"), nullable=True)

    title: Mapped[str] = mapped_column(String(150))
    source: Mapped[str] = mapped_column(String(32), default="web_form")
    stage: Mapped[str] = mapped_column(String(48), default="new", index=True)
    pipeline_id: Mapped[uuid.UUID] = mapped_column(Uuid, ForeignKey("pipelines.id"), index=True)

    campaign_id: Mapped[uuid.UUID | None] = mapped_column(Uuid, ForeignKey("campaigns.id"), nullable=True, index=True)
    form_id: Mapped[uuid.UUID | None] = mapped_column(Uuid, nullable=True, index=True)
    utm_source: Mapped[str | None] = mapped_column(String(64), nullable=True)
    utm_medium: Mapped[str | None] = mapped_column(String(64), nullable=True)
    utm_campaign: Mapped[str | None] = mapped_column(String(64), nullable=True)

    ai_score: Mapped[int] = mapped_column(Integer, default=50)
    score_grade: Mapped[str] = mapped_column(String(16), default="warm")  # hot, warm, cold
    score_rationale: Mapped[str | None] = mapped_column(Text, nullable=True)
    ai_score_status: Mapped[str] = mapped_column(String(16), default="pending")
    suggested_stage: Mapped[str | None] = mapped_column(String(48), nullable=True)
    score_reviewed_at: Mapped[datetime | None] = mapped_column(UtcDateTime, nullable=True)
    score_reviewed_by: Mapped[uuid.UUID | None] = mapped_column(
        Uuid, ForeignKey("users.id"), nullable=True
    )

    estimated_value: Mapped[Decimal | None] = mapped_column(Numeric(14, 2), nullable=True)
    currency: Mapped[str] = mapped_column(String(8), default="USD")
    notes: Mapped[str | None] = mapped_column(Text, nullable=True)
    next_follow_up_at: Mapped[datetime | None] = mapped_column(UtcDateTime, nullable=True)

    created_at: Mapped[datetime] = mapped_column(UtcDateTime, default=utcnow)
    updated_at: Mapped[datetime] = mapped_column(UtcDateTime, default=utcnow, onupdate=utcnow)
