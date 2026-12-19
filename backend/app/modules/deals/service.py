import uuid
from dataclasses import dataclass
from datetime import datetime
from decimal import Decimal

from sqlalchemy import or_, select
from sqlalchemy.orm import Session

from app.errors import NotFound
from app.modules.deals.models import Deal
from app.shared.db_types import to_uuid, utcnow
from app.shared.enums import DEAL_STAGE_LABELS, DealStage, label


@dataclass(frozen=True)
class DealView:
    id: uuid.UUID
    contact_id: uuid.UUID
    lead_id: uuid.UUID | None
    campaign_id: uuid.UUID | None
    assigned_agent_id: uuid.UUID | None
    title: str
    stage: str
    stage_label: str
    pipeline_id: uuid.UUID
    amount: Decimal | None
    currency: str
    probability: int
    expected_close_date: datetime | None
    closed_at: datetime | None
    created_at: datetime
    updated_at: datetime

    @classmethod
    def from_model(cls, deal: Deal, stage_label: str | None = None) -> "DealView":
        return cls(
            id=deal.id,
            contact_id=deal.contact_id,
            lead_id=deal.lead_id,
            campaign_id=deal.campaign_id,
            assigned_agent_id=deal.assigned_agent_id,
            title=deal.title,
            stage=deal.stage,
            stage_label=stage_label or label(DEAL_STAGE_LABELS, deal.stage, "Discovery"),
            pipeline_id=deal.pipeline_id,
            amount=deal.amount,
            currency=deal.currency,
            probability=deal.probability,
            expected_close_date=deal.expected_close_date,
            closed_at=deal.closed_at,
            created_at=deal.created_at,
            updated_at=deal.updated_at,
        )


class DealsService:
    def __init__(self, session: Session):
        self.session = session

    def create_deal(
        self,
        contact_id: uuid.UUID | str,
        title: str,
        pipeline_id: uuid.UUID | str,
        initial_stage: str = DealStage.DISCOVERY,
        lead_id: uuid.UUID | str | None = None,
        campaign_id: uuid.UUID | str | None = None,
        amount: Decimal | None = None,
        currency: str = "USD",
        probability: int = 50,
        expected_close_date: datetime | None = None,
        assigned_agent_id: uuid.UUID | str | None = None,
    ) -> DealView:
        deal = Deal(
            contact_id=to_uuid(contact_id),
            lead_id=to_uuid(lead_id),
            campaign_id=to_uuid(campaign_id),
            assigned_agent_id=to_uuid(assigned_agent_id),
            title=title.strip(),
            stage=initial_stage,
            pipeline_id=to_uuid(pipeline_id),
            amount=amount,
            currency=currency,
            probability=probability,
            expected_close_date=expected_close_date,
        )
        self.session.add(deal)
        self.session.flush()
        return DealView.from_model(deal)

    def get(self, deal_id: uuid.UUID | str) -> DealView:
        row = self.session.get(Deal, to_uuid(deal_id))
        if not row:
            raise NotFound("Deal not found")
        return DealView.from_model(row)

    def list_deals(
        self,
        stage: str | None = None,
        pipeline_id: uuid.UUID | str | None = None,
        contact_id: uuid.UUID | str | None = None,
        search: str | None = None,
        limit: int = 50,
        offset: int = 0,
    ) -> tuple[list[DealView], int]:
        q = select(Deal)
        if stage:
            q = q.filter(Deal.stage == stage)
        if pipeline_id:
            q = q.filter(Deal.pipeline_id == to_uuid(pipeline_id))
        if contact_id:
            q = q.filter(Deal.contact_id == to_uuid(contact_id))
        if search:
            s = f"%{search.strip().lower()}%"
            q = q.filter(Deal.title.ilike(s))

        total = self.session.query(Deal).count()
        rows = self.session.scalars(q.order_by(Deal.created_at.desc()).limit(limit).offset(offset)).all()
        return [DealView.from_model(r) for r in rows], total

    def update_stage(
        self,
        deal_id: uuid.UUID | str,
        stage: str,
        pipeline_id: uuid.UUID | str | None = None,
    ) -> DealView:
        row = self.session.get(Deal, to_uuid(deal_id))
        if not row:
            raise NotFound("Deal not found")
        row.stage = stage
        if pipeline_id:
            row.pipeline_id = to_uuid(pipeline_id)
        if stage in (DealStage.WON, DealStage.LOST) and not row.closed_at:
            row.closed_at = utcnow()
        row.updated_at = utcnow()
        self.session.flush()
        return DealView.from_model(row)

    def stages_in_use(self, pipeline_id: uuid.UUID | str) -> set[str]:
        rows = self.session.scalars(select(Deal.stage).where(Deal.pipeline_id == to_uuid(pipeline_id))).all()
        return set(rows)

    def count_by_stage(self, pipeline_id: uuid.UUID | str) -> dict[str, int]:
        rows = self.session.scalars(select(Deal.stage).where(Deal.pipeline_id == to_uuid(pipeline_id))).all()
        counts: dict[str, int] = {}
        for stage in rows:
            counts[stage] = counts.get(stage, 0) + 1
        return counts

    def update(self, deal_id: uuid.UUID | str, **kwargs) -> DealView:
        row = self.session.get(Deal, to_uuid(deal_id))
        if not row:
            raise NotFound("Deal not found")
        for k, v in kwargs.items():
            if hasattr(row, k) and v is not None:
                setattr(row, k, v)
        row.updated_at = utcnow()
        self.session.flush()
        return DealView.from_model(row)

    def counts(self) -> dict[str, int]:
        rows = self.session.query(Deal.stage).all()
        counts = {s.value: 0 for s in DealStage}
        for (st,) in rows:
            if st in counts:
                counts[st] += 1
        return counts
