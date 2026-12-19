import uuid

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.modules.audit.models import AuditLog


def _row(a: AuditLog) -> dict:
    return {c: getattr(a, c) for c in (
        "id", "deal_id", "event_type", "actor_user_id", "email", "logged_at", "outcome",
        "review_reason", "estimate", "document_type", "duration_sec", "error_text", "detail")}


class AuditService:
    """Run log. Outcomes: sent, needs_review, rejected, error, received, ok."""

    def __init__(self, session: Session):
        self.session = session

    def record(self, *, event_type: str, outcome: str, deal_id: uuid.UUID | None = None,
               actor_user_id: uuid.UUID | None = None, email: str | None = None, review_reason: str | None = None,
               estimate: str | None = None, document_type: str | None = None, duration_sec: float | None = None,
               error_text: str | None = None, detail: str | None = None) -> None:
        self.session.add(AuditLog(
            event_type=event_type, outcome=outcome, deal_id=deal_id, actor_user_id=actor_user_id, email=email,
            review_reason=review_reason, estimate=estimate, document_type=document_type,
            duration_sec=None if duration_sec is None else round(duration_sec, 2),
            error_text=(error_text or None) and error_text[:2000], detail=detail,
        ))
        self.session.flush()

    def list(self, *, deal_id: uuid.UUID | None = None, event_type: str | None = None,
             limit: int = 100, offset: int = 0) -> tuple[list[dict], int]:
        query = select(AuditLog)
        if deal_id:
            query = query.where(AuditLog.deal_id == deal_id)
        if event_type:
            query = query.where(AuditLog.event_type == event_type)
        total = self.session.scalar(select(func.count()).select_from(query.subquery())) or 0
        rows = self.session.scalars(query.order_by(AuditLog.logged_at.desc()).limit(limit).offset(offset))
        return [_row(a) for a in rows], total
