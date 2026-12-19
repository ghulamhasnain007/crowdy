import uuid
from dataclasses import dataclass
from datetime import datetime

from sqlalchemy import or_, select
from sqlalchemy.orm import Session

from app.errors import NotFound
from app.modules.activities.models import Activity
from app.shared.db_types import to_uuid, utcnow


@dataclass(frozen=True)
class ActivityView:
    id: uuid.UUID
    contact_id: uuid.UUID
    lead_id: uuid.UUID | None
    query_id: uuid.UUID | None
    deal_id: uuid.UUID | None
    author_user_id: uuid.UUID | None
    type: str
    summary: str
    detail: str | None
    due_at: datetime | None
    is_completed: bool
    created_at: datetime

    @classmethod
    def from_model(cls, a: Activity) -> "ActivityView":
        return cls(
            id=a.id,
            contact_id=a.contact_id,
            lead_id=a.lead_id,
            query_id=a.query_id,
            deal_id=a.deal_id,
            author_user_id=a.author_user_id,
            type=a.type,
            summary=a.summary,
            detail=a.detail,
            due_at=a.due_at,
            is_completed=a.is_completed,
            created_at=a.created_at,
        )


class ActivitiesService:
    def __init__(self, session: Session):
        self.session = session

    def log(
        self,
        contact_id: uuid.UUID | str,
        type: str,
        summary: str,
        detail: str | None = None,
        lead_id: uuid.UUID | str | None = None,
        query_id: uuid.UUID | str | None = None,
        deal_id: uuid.UUID | str | None = None,
        author_user_id: uuid.UUID | str | None = None,
        due_at: datetime | None = None,
    ) -> ActivityView:
        activity = Activity(
            contact_id=to_uuid(contact_id),
            lead_id=to_uuid(lead_id),
            query_id=to_uuid(query_id),
            deal_id=to_uuid(deal_id),
            author_user_id=to_uuid(author_user_id),
            type=type,
            summary=summary.strip(),
            detail=detail.strip() if detail else None,
            due_at=due_at,
            is_completed=False,
        )
        self.session.add(activity)
        self.session.flush()
        return ActivityView.from_model(activity)

    def list_for_entity(
        self,
        contact_id: uuid.UUID | str | None = None,
        lead_id: uuid.UUID | str | None = None,
        query_id: uuid.UUID | str | None = None,
        deal_id: uuid.UUID | str | None = None,
        limit: int = 100,
    ) -> list[ActivityView]:
        q = select(Activity)
        filters = []
        if contact_id:
            filters.append(Activity.contact_id == to_uuid(contact_id))
        if lead_id:
            filters.append(Activity.lead_id == to_uuid(lead_id))
        if query_id:
            filters.append(Activity.query_id == to_uuid(query_id))
        if deal_id:
            filters.append(Activity.deal_id == to_uuid(deal_id))

        if filters:
            q = q.filter(or_(*filters))

        rows = self.session.scalars(q.order_by(Activity.created_at.desc()).limit(limit)).all()
        return [ActivityView.from_model(r) for r in rows]

    def list_tasks(self, completed: bool = False, limit: int = 50) -> list[ActivityView]:
        rows = (
            self.session.query(Activity)
            .filter_by(type="task", is_completed=completed)
            .order_by(Activity.due_at.asc().nulls_last())
            .limit(limit)
            .all()
        )
        return [ActivityView.from_model(r) for r in rows]

    def complete_task(self, activity_id: uuid.UUID | str) -> ActivityView:
        row = self.session.get(Activity, to_uuid(activity_id))
        if not row:
            raise NotFound("Activity task not found")
        row.is_completed = True
        self.session.flush()
        return ActivityView.from_model(row)
