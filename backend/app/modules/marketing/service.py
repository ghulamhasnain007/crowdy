import uuid
from dataclasses import dataclass
from datetime import datetime
from decimal import Decimal

from sqlalchemy import func, or_, select
from sqlalchemy.orm import Session

from app.errors import NotFound, ValidationFailed
from app.modules.marketing.models import AudienceSegment, Campaign, CampaignMember, WebForm
from app.shared.db_types import to_uuid, utcnow
from app.shared.enums import (
    CAMPAIGN_STATUS_LABELS,
    CAMPAIGN_TYPE_LABELS,
    CampaignMemberStatus,
    CampaignStatus,
    CampaignType,
    label,
)


@dataclass(frozen=True)
class CampaignView:
    id: uuid.UUID
    name: str
    code: str
    type: str
    type_label: str
    status: str
    status_label: str
    budget: Decimal
    actual_cost: Decimal
    expected_revenue: Decimal
    start_date: datetime | None
    end_date: datetime | None
    utm_source: str | None
    utm_medium: str | None
    utm_campaign: str | None
    description: str | None
    created_at: datetime
    updated_at: datetime


@dataclass(frozen=True)
class CampaignMemberView:
    id: uuid.UUID
    campaign_id: uuid.UUID
    lead_id: uuid.UUID | None
    contact_id: uuid.UUID | None
    deal_id: uuid.UUID | None
    status: str
    attributed_revenue: Decimal
    created_at: datetime


@dataclass(frozen=True)
class CampaignAnalyticsView:
    campaign_id: uuid.UUID
    campaign_name: str
    campaign_code: str
    status: str
    budget: Decimal
    actual_cost: Decimal
    expected_revenue: Decimal
    leads_count: int
    contacts_count: int
    deals_count: int
    pipeline_value: Decimal
    attributed_revenue: Decimal
    conversion_rate: float
    roi_percentage: float


@dataclass(frozen=True)
class SegmentView:
    id: uuid.UUID
    name: str
    description: str | None
    filter_criteria: dict
    member_count: int
    created_at: datetime
    updated_at: datetime


@dataclass(frozen=True)
class WebFormView:
    id: uuid.UUID
    name: str
    slug: str
    description: str | None
    heading: str
    submit_label: str
    success_message: str
    fields_config: dict
    include_styles: bool
    ret_url: str | None
    campaign_id: uuid.UUID | None
    lead_source: str
    utm_source: str | None
    utm_medium: str | None
    utm_campaign: str | None
    is_active: bool
    submission_count: int
    created_at: datetime
    updated_at: datetime


def _web_form_view(f: WebForm) -> WebFormView:
    return WebFormView(
        id=f.id,
        name=f.name,
        slug=f.slug,
        description=f.description,
        heading=f.heading,
        submit_label=f.submit_label,
        success_message=f.success_message,
        fields_config=f.fields_config or {},
        include_styles=f.include_styles,
        ret_url=f.ret_url,
        campaign_id=f.campaign_id,
        lead_source=f.lead_source,
        utm_source=f.utm_source,
        utm_medium=f.utm_medium,
        utm_campaign=f.utm_campaign,
        is_active=f.is_active,
        submission_count=f.submission_count or 0,
        created_at=f.created_at,
        updated_at=f.updated_at,
    )


def _campaign_view(c: Campaign) -> CampaignView:
    return CampaignView(
        id=c.id,
        name=c.name,
        code=c.code,
        type=c.type,
        type_label=label(CAMPAIGN_TYPE_LABELS, c.type),
        status=c.status,
        status_label=label(CAMPAIGN_STATUS_LABELS, c.status),
        budget=c.budget or Decimal("0.00"),
        actual_cost=c.actual_cost or Decimal("0.00"),
        expected_revenue=c.expected_revenue or Decimal("0.00"),
        start_date=c.start_date,
        end_date=c.end_date,
        utm_source=c.utm_source,
        utm_medium=c.utm_medium,
        utm_campaign=c.utm_campaign,
        description=c.description,
        created_at=c.created_at,
        updated_at=c.updated_at,
    )


class MarketingService:
    def __init__(self, session: Session):
        self.session = session

    def create_campaign(
        self,
        name: str,
        code: str,
        type: str = CampaignType.WEB_FORM,
        status: str = CampaignStatus.ACTIVE,
        budget: Decimal | float | int = 0,
        actual_cost: Decimal | float | int = 0,
        expected_revenue: Decimal | float | int = 0,
        start_date: datetime | None = None,
        end_date: datetime | None = None,
        utm_source: str | None = None,
        utm_medium: str | None = None,
        utm_campaign: str | None = None,
        description: str | None = None,
    ) -> CampaignView:
        code_clean = code.strip().upper()
        existing = self.session.scalar(select(Campaign).where(Campaign.code == code_clean))
        if existing:
            raise ValidationFailed(f"Campaign code '{code_clean}' already exists")

        camp = Campaign(
            name=name.strip(),
            code=code_clean,
            type=type,
            status=status,
            budget=Decimal(str(budget or 0)),
            actual_cost=Decimal(str(actual_cost or 0)),
            expected_revenue=Decimal(str(expected_revenue or 0)),
            start_date=start_date,
            end_date=end_date,
            utm_source=utm_source.strip() if utm_source else None,
            utm_medium=utm_medium.strip() if utm_medium else None,
            utm_campaign=utm_campaign.strip() if utm_campaign else code_clean.lower(),
            description=description,
        )
        self.session.add(camp)
        self.session.flush()
        return _campaign_view(camp)

    def get_campaign(self, campaign_id: uuid.UUID | str) -> CampaignView:
        cid = to_uuid(campaign_id)
        camp = self.session.scalar(select(Campaign).where(Campaign.id == cid))
        if not camp:
            raise NotFound(f"Campaign {campaign_id} not found")
        return _campaign_view(camp)

    def find_by_utm_or_code(self, utm_campaign: str | None, code: str | None = None) -> CampaignView | None:
        if not utm_campaign and not code:
            return None
        stmt = select(Campaign)
        conds = []
        if utm_campaign:
            conds.append(Campaign.utm_campaign == utm_campaign.strip())
            conds.append(Campaign.code == utm_campaign.strip().upper())
        if code:
            conds.append(Campaign.code == code.strip().upper())
        camp = self.session.scalar(stmt.where(or_(*conds)))
        return _campaign_view(camp) if camp else None

    def list_campaigns(
        self,
        status: str | None = None,
        type: str | None = None,
        search: str | None = None,
        limit: int = 50,
        offset: int = 0,
    ) -> tuple[list[CampaignView], int]:
        stmt = select(Campaign)
        if status:
            stmt = stmt.where(Campaign.status == status)
        if type:
            stmt = stmt.where(Campaign.type == type)
        if search:
            q = f"%{search.strip().lower()}%"
            stmt = stmt.where(
                or_(
                    func.lower(Campaign.name).like(q),
                    func.lower(Campaign.code).like(q),
                    func.lower(Campaign.utm_campaign).like(q),
                    func.lower(Campaign.utm_source).like(q),
                )
            )

        total = self.session.scalar(select(func.count()).select_from(stmt.subquery())) or 0
        rows = self.session.scalars(stmt.order_by(Campaign.created_at.desc()).offset(offset).limit(limit)).all()
        return [_campaign_view(c) for c in rows], total

    def update_campaign(
        self,
        campaign_id: uuid.UUID | str,
        name: str | None = None,
        status: str | None = None,
        type: str | None = None,
        budget: Decimal | float | None = None,
        actual_cost: Decimal | float | None = None,
        expected_revenue: Decimal | float | None = None,
        description: str | None = None,
        start_date: datetime | None = None,
        end_date: datetime | None = None,
    ) -> CampaignView:
        cid = to_uuid(campaign_id)
        camp = self.session.scalar(select(Campaign).where(Campaign.id == cid))
        if not camp:
            raise NotFound(f"Campaign {campaign_id} not found")

        if name is not None:
            camp.name = name.strip()
        if status is not None:
            camp.status = status
        if type is not None:
            camp.type = type
        if budget is not None:
            camp.budget = Decimal(str(budget))
        if actual_cost is not None:
            camp.actual_cost = Decimal(str(actual_cost))
        if expected_revenue is not None:
            camp.expected_revenue = Decimal(str(expected_revenue))
        if description is not None:
            camp.description = description
        if start_date is not None:
            camp.start_date = start_date
        if end_date is not None:
            camp.end_date = end_date

        camp.updated_at = utcnow()
        self.session.flush()
        return _campaign_view(camp)

    def record_attribution(
        self,
        campaign_id: uuid.UUID | str,
        lead_id: uuid.UUID | str | None = None,
        contact_id: uuid.UUID | str | None = None,
        deal_id: uuid.UUID | str | None = None,
        status: str = CampaignMemberStatus.RESPONDED,
        attributed_revenue: Decimal | float = 0,
    ) -> CampaignMemberView:
        cid = to_uuid(campaign_id)
        lid = to_uuid(lead_id) if lead_id else None
        ctid = to_uuid(contact_id) if contact_id else None
        did = to_uuid(deal_id) if deal_id else None

        member = CampaignMember(
            campaign_id=cid,
            lead_id=lid,
            contact_id=ctid,
            deal_id=did,
            status=status,
            attributed_revenue=Decimal(str(attributed_revenue or 0)),
        )
        self.session.add(member)
        self.session.flush()
        return CampaignMemberView(
            id=member.id,
            campaign_id=member.campaign_id,
            lead_id=member.lead_id,
            contact_id=member.contact_id,
            deal_id=member.deal_id,
            status=member.status,
            attributed_revenue=member.attributed_revenue,
            created_at=member.created_at,
        )

    def update_deal_attribution(
        self,
        deal_id: uuid.UUID | str,
        attributed_revenue: Decimal | float,
        status: str = CampaignMemberStatus.CONVERTED,
    ) -> None:
        did = to_uuid(deal_id)
        members = self.session.scalars(select(CampaignMember).where(CampaignMember.deal_id == did)).all()
        for m in members:
            m.attributed_revenue = Decimal(str(attributed_revenue or 0))
            m.status = status
        self.session.flush()

    def get_campaign_analytics(self, campaign_id: uuid.UUID | str) -> CampaignAnalyticsView:
        cid = to_uuid(campaign_id)
        camp = self.session.scalar(select(Campaign).where(Campaign.id == cid))
        if not camp:
            raise NotFound(f"Campaign {campaign_id} not found")

        members = self.session.scalars(select(CampaignMember).where(CampaignMember.campaign_id == cid)).all()

        lead_ids = {m.lead_id for m in members if m.lead_id}
        contact_ids = {m.contact_id for m in members if m.contact_id}
        deal_ids = {m.deal_id for m in members if m.deal_id}

        leads_count = len(lead_ids)
        contacts_count = len(contact_ids)
        deals_count = len(deal_ids)

        attributed_revenue = sum((m.attributed_revenue for m in members), Decimal("0.00"))
        pipeline_value = attributed_revenue  # can be extended if deal amounts vary

        actual_cost = camp.actual_cost or Decimal("0.00")
        budget = camp.budget or Decimal("0.00")

        conversion_rate = round((deals_count / leads_count * 100), 2) if leads_count > 0 else 0.0

        if actual_cost > Decimal("0.00"):
            roi = round(float((attributed_revenue - actual_cost) / actual_cost * 100), 2)
        else:
            roi = 100.0 if attributed_revenue > Decimal("0.00") else 0.0

        return CampaignAnalyticsView(
            campaign_id=camp.id,
            campaign_name=camp.name,
            campaign_code=camp.code,
            status=camp.status,
            budget=budget,
            actual_cost=actual_cost,
            expected_revenue=camp.expected_revenue or Decimal("0.00"),
            leads_count=leads_count,
            contacts_count=contacts_count,
            deals_count=deals_count,
            pipeline_value=pipeline_value,
            attributed_revenue=attributed_revenue,
            conversion_rate=conversion_rate,
            roi_percentage=roi,
        )

    def get_marketing_overview(self) -> dict:
        total_campaigns = self.session.scalar(select(func.count(Campaign.id))) or 0
        active_campaigns = (
            self.session.scalar(select(func.count(Campaign.id)).where(Campaign.status == CampaignStatus.ACTIVE)) or 0
        )
        total_budget = self.session.scalar(select(func.coalesce(func.sum(Campaign.budget), 0))) or Decimal("0.00")
        total_spend = self.session.scalar(select(func.coalesce(func.sum(Campaign.actual_cost), 0))) or Decimal("0.00")
        total_revenue = (
            self.session.scalar(select(func.coalesce(func.sum(CampaignMember.attributed_revenue), 0)))
            or Decimal("0.00")
        )
        total_leads = (
            self.session.scalar(
                select(func.count(func.distinct(CampaignMember.lead_id))).where(CampaignMember.lead_id.isnot(None))
            )
            or 0
        )

        roi = 0.0
        if total_spend > Decimal("0.00"):
            roi = round(float((total_revenue - total_spend) / total_spend * 100), 2)
        elif total_revenue > Decimal("0.00"):
            roi = 100.0

        return {
            "total_campaigns": total_campaigns,
            "active_campaigns": active_campaigns,
            "total_budget": float(total_budget),
            "total_spend": float(total_spend),
            "total_attributed_revenue": float(total_revenue),
            "overall_roi": roi,
            "total_leads_generated": total_leads,
        }

    # Audience Segmentation
    def create_segment(self, name: str, description: str | None = None, filter_criteria: dict | None = None) -> SegmentView:
        seg = AudienceSegment(
            name=name.strip(),
            description=description,
            filter_criteria=filter_criteria or {},
            member_count=0,
        )
        self.session.add(seg)
        self.session.flush()
        return SegmentView(
            id=seg.id,
            name=seg.name,
            description=seg.description,
            filter_criteria=seg.filter_criteria,
            member_count=seg.member_count,
            created_at=seg.created_at,
            updated_at=seg.updated_at,
        )

    # Embedded Web Forms (Multi-Form per Organization)
    def list_forms(self) -> list[WebFormView]:
        rows = self.session.scalars(select(WebForm).order_by(WebForm.created_at.desc())).all()
        return [_web_form_view(r) for r in rows]

    def get_form(self, form_id: uuid.UUID | str) -> WebFormView:
        fid = to_uuid(form_id)
        row = self.session.scalar(select(WebForm).where(WebForm.id == fid))
        if not row:
            raise NotFound(f"WebForm {form_id} not found")
        return _web_form_view(row)

    def get_form_by_slug(self, slug: str) -> WebFormView:
        clean_slug = slug.strip().lower()
        row = self.session.scalar(select(WebForm).where(WebForm.slug == clean_slug))
        if not row:
            raise NotFound(f"WebForm '{slug}' not found")
        return _web_form_view(row)

    def create_form(
        self,
        name: str,
        slug: str,
        description: str | None = None,
        heading: str = "Connect with Our Team",
        submit_label: str = "Submit Inquiry",
        success_message: str = "Thanks! Your inquiry has been received and our team will reach out shortly.",
        fields_config: dict | None = None,
        include_styles: bool = True,
        ret_url: str | None = None,
        campaign_id: uuid.UUID | str | None = None,
        lead_source: str = "Web-to-Lead",
        utm_source: str | None = None,
        utm_medium: str | None = None,
        utm_campaign: str | None = None,
        is_active: bool = True,
    ) -> WebFormView:
        clean_slug = "-".join(slug.strip().lower().split())
        if not clean_slug:
            raise ValidationFailed("Form slug is required")
        existing = self.session.scalar(select(WebForm).where(WebForm.slug == clean_slug))
        if existing:
            raise ValidationFailed(f"Form slug '{clean_slug}' is already in use")

        form = WebForm(
            name=name.strip(),
            slug=clean_slug,
            description=description,
            heading=heading.strip() or "Connect with Our Team",
            submit_label=submit_label.strip() or "Submit Inquiry",
            success_message=success_message.strip() or "Thanks! Your inquiry has been received.",
            fields_config=fields_config or {},
            include_styles=include_styles,
            ret_url=ret_url.strip() if ret_url else None,
            campaign_id=to_uuid(campaign_id) if campaign_id else None,
            lead_source=lead_source.strip() or "Web-to-Lead",
            utm_source=utm_source.strip() if utm_source else None,
            utm_medium=utm_medium.strip() if utm_medium else None,
            utm_campaign=utm_campaign.strip() if utm_campaign else None,
            is_active=is_active,
        )
        self.session.add(form)
        self.session.flush()
        return _web_form_view(form)

    def update_form(self, form_id: uuid.UUID | str, **fields) -> WebFormView:
        fid = to_uuid(form_id)
        form = self.session.scalar(select(WebForm).where(WebForm.id == fid))
        if not form:
            raise NotFound(f"WebForm {form_id} not found")

        if "slug" in fields and fields["slug"] is not None:
            new_slug = "-".join(str(fields["slug"]).strip().lower().split())
            if not new_slug:
                raise ValidationFailed("Form slug cannot be empty")
            conflict = self.session.scalar(
                select(WebForm).where(WebForm.slug == new_slug, WebForm.id != fid)
            )
            if conflict:
                raise ValidationFailed(f"Form slug '{new_slug}' is already in use")
            form.slug = new_slug

        for key in (
            "name",
            "description",
            "heading",
            "submit_label",
            "success_message",
            "fields_config",
            "include_styles",
            "ret_url",
            "lead_source",
            "utm_source",
            "utm_medium",
            "utm_campaign",
            "is_active",
        ):
            if key in fields and fields[key] is not None:
                setattr(form, key, fields[key])

        if "campaign_id" in fields:
            cid = fields["campaign_id"]
            form.campaign_id = to_uuid(cid) if cid else None

        form.updated_at = utcnow()
        self.session.flush()
        return _web_form_view(form)

    def delete_form(self, form_id: uuid.UUID | str) -> None:
        fid = to_uuid(form_id)
        form = self.session.scalar(select(WebForm).where(WebForm.id == fid))
        if not form:
            raise NotFound(f"WebForm {form_id} not found")
        self.session.delete(form)
        self.session.flush()

    def increment_form_submissions(self, form_id: uuid.UUID | str) -> None:
        fid = to_uuid(form_id)
        form = self.session.scalar(select(WebForm).where(WebForm.id == fid))
        if form:
            form.submission_count = (form.submission_count or 0) + 1
            form.updated_at = utcnow()
            self.session.flush()

    def list_segments(self) -> list[SegmentView]:
        rows = self.session.scalars(select(AudienceSegment).order_by(AudienceSegment.created_at.desc())).all()
        return [
            SegmentView(
                id=s.id,
                name=s.name,
                description=s.description,
                filter_criteria=s.filter_criteria,
                member_count=s.member_count,
                created_at=s.created_at,
                updated_at=s.updated_at,
            )
            for s in rows
        ]

    def get_segment(self, segment_id: uuid.UUID | str) -> SegmentView:
        sid = to_uuid(segment_id)
        seg = self.session.scalar(select(AudienceSegment).where(AudienceSegment.id == sid))
        if not seg:
            raise NotFound(f"Audience Segment {segment_id} not found")
        return SegmentView(
            id=seg.id,
            name=seg.name,
            description=seg.description,
            filter_criteria=seg.filter_criteria,
            member_count=seg.member_count,
            created_at=seg.created_at,
            updated_at=seg.updated_at,
        )

    # Embedded Web Forms (Multi-Form per Organization)
    def list_forms(self) -> list[WebFormView]:
        rows = self.session.scalars(select(WebForm).order_by(WebForm.created_at.desc())).all()
        return [_web_form_view(r) for r in rows]

    def get_form(self, form_id: uuid.UUID | str) -> WebFormView:
        fid = to_uuid(form_id)
        row = self.session.scalar(select(WebForm).where(WebForm.id == fid))
        if not row:
            raise NotFound(f"WebForm {form_id} not found")
        return _web_form_view(row)

    def get_form_by_slug(self, slug: str) -> WebFormView:
        clean_slug = slug.strip().lower()
        row = self.session.scalar(select(WebForm).where(WebForm.slug == clean_slug))
        if not row:
            raise NotFound(f"WebForm '{slug}' not found")
        return _web_form_view(row)

    def create_form(
        self,
        name: str,
        slug: str,
        description: str | None = None,
        heading: str = "Connect with Our Team",
        submit_label: str = "Submit Inquiry",
        success_message: str = "Thanks! Your inquiry has been received and our team will reach out shortly.",
        fields_config: dict | None = None,
        include_styles: bool = True,
        ret_url: str | None = None,
        campaign_id: uuid.UUID | str | None = None,
        lead_source: str = "Web-to-Lead",
        utm_source: str | None = None,
        utm_medium: str | None = None,
        utm_campaign: str | None = None,
        is_active: bool = True,
    ) -> WebFormView:
        clean_slug = "-".join(slug.strip().lower().split())
        if not clean_slug:
            raise ValidationFailed("Form slug is required")
        existing = self.session.scalar(select(WebForm).where(WebForm.slug == clean_slug))
        if existing:
            raise ValidationFailed(f"Form slug '{clean_slug}' is already in use")

        form = WebForm(
            name=name.strip(),
            slug=clean_slug,
            description=description,
            heading=heading.strip() or "Connect with Our Team",
            submit_label=submit_label.strip() or "Submit Inquiry",
            success_message=success_message.strip() or "Thanks! Your inquiry has been received.",
            fields_config=fields_config or {},
            include_styles=include_styles,
            ret_url=ret_url.strip() if ret_url else None,
            campaign_id=to_uuid(campaign_id) if campaign_id else None,
            lead_source=lead_source.strip() or "Web-to-Lead",
            utm_source=utm_source.strip() if utm_source else None,
            utm_medium=utm_medium.strip() if utm_medium else None,
            utm_campaign=utm_campaign.strip() if utm_campaign else None,
            is_active=is_active,
        )
        self.session.add(form)
        self.session.flush()
        return _web_form_view(form)

    def update_form(self, form_id: uuid.UUID | str, **fields) -> WebFormView:
        fid = to_uuid(form_id)
        form = self.session.scalar(select(WebForm).where(WebForm.id == fid))
        if not form:
            raise NotFound(f"WebForm {form_id} not found")

        if "slug" in fields and fields["slug"] is not None:
            new_slug = "-".join(str(fields["slug"]).strip().lower().split())
            if not new_slug:
                raise ValidationFailed("Form slug cannot be empty")
            conflict = self.session.scalar(
                select(WebForm).where(WebForm.slug == new_slug, WebForm.id != fid)
            )
            if conflict:
                raise ValidationFailed(f"Form slug '{new_slug}' is already in use")
            form.slug = new_slug

        for key in (
            "name",
            "description",
            "heading",
            "submit_label",
            "success_message",
            "fields_config",
            "include_styles",
            "ret_url",
            "lead_source",
            "utm_source",
            "utm_medium",
            "utm_campaign",
            "is_active",
        ):
            if key in fields and fields[key] is not None:
                setattr(form, key, fields[key])

        if "campaign_id" in fields:
            cid = fields["campaign_id"]
            form.campaign_id = to_uuid(cid) if cid else None

        form.updated_at = utcnow()
        self.session.flush()
        return _web_form_view(form)

    def delete_form(self, form_id: uuid.UUID | str) -> None:
        fid = to_uuid(form_id)
        form = self.session.scalar(select(WebForm).where(WebForm.id == fid))
        if not form:
            raise NotFound(f"WebForm {form_id} not found")
        self.session.delete(form)
        self.session.flush()

    def increment_form_submissions(self, form_id: uuid.UUID | str) -> None:
        fid = to_uuid(form_id)
        form = self.session.scalar(select(WebForm).where(WebForm.id == fid))
        if form:
            form.submission_count = (form.submission_count or 0) + 1
            form.updated_at = utcnow()
            self.session.flush()
