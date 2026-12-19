import uuid
from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field


# ---------------------------------------------------------------------------
# Auth & User
# ---------------------------------------------------------------------------
class LoginIn(BaseModel):
    email: str
    password: str


class SignUpIn(BaseModel):
    email: str
    password: str
    full_name: str | None = None
    role: str = "agent"


class UserIn(BaseModel):
    email: str
    password: str
    role: str = "agent"


# ---------------------------------------------------------------------------
# Queries / Ticketing
# ---------------------------------------------------------------------------
class QuerySubmitIn(BaseModel):
    first_name: str
    last_name: str
    email: str
    phone: str
    subject: str
    message: str
    company_name: str | None = None
    category: str = "general"
    consent: bool = True
    website: str = ""  # honeypot


class QueryMessageIn(BaseModel):
    body: str
    is_internal_note: bool = False


class QueryStatusIn(BaseModel):
    status: str


class QueryPriorityIn(BaseModel):
    priority: str


class QueryAssignIn(BaseModel):
    agent_id: uuid.UUID | None = None


class MessageOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    query_id: uuid.UUID
    sender_user_id: uuid.UUID | None
    sender_type: str
    body: str
    channel: str
    is_internal_note: bool
    created_at: datetime


class QueryOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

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


# ---------------------------------------------------------------------------
# Leads
# ---------------------------------------------------------------------------
class LeadSubmitIn(BaseModel):
    first_name: str
    last_name: str
    email: str
    phone: str
    title: str
    company_name: str | None = None
    job_title: str | None = None
    estimated_value: float | None = None
    currency: str = "USD"
    notes: str | None = None
    consent: bool = True
    website: str = ""  # honeypot
    campaign_id: uuid.UUID | None = None
    utm_source: str | None = None
    utm_medium: str | None = None
    utm_campaign: str | None = None


class LeadStageIn(BaseModel):
    stage: str
    pipeline_id: uuid.UUID | None = None


class LeadScoreReviewIn(BaseModel):
    apply_suggested_stage: bool = False


class LeadAssignIn(BaseModel):
    agent_id: uuid.UUID | None = None


class LeadConvertIn(BaseModel):
    deal_title: str
    amount: float | None = None
    currency: str = "USD"


class LeadOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    lead_number: str
    contact_id: uuid.UUID
    assigned_agent_id: uuid.UUID | None
    title: str
    source: str
    stage: str
    stage_label: str
    pipeline_id: uuid.UUID
    campaign_id: uuid.UUID | None = None
    utm_source: str | None = None
    utm_medium: str | None = None
    utm_campaign: str | None = None
    ai_score: int
    score_grade: str
    score_grade_label: str
    score_rationale: str | None
    ai_score_status: str
    suggested_stage: str | None
    score_reviewed_at: datetime | None
    score_reviewed_by: uuid.UUID | None
    estimated_value: float | None
    currency: str
    notes: str | None
    next_follow_up_at: datetime | None
    created_at: datetime
    updated_at: datetime


# ---------------------------------------------------------------------------
# Contacts
# ---------------------------------------------------------------------------
class ContactUpdateIn(BaseModel):
    first_name: str | None = None
    last_name: str | None = None
    email: str | None = None
    phone: str | None = None
    company_name: str | None = None
    job_title: str | None = None
    status: str | None = None


class ContactOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    first_name: str
    last_name: str
    email: str
    phone: str
    company_name: str | None
    job_title: str | None
    status: str
    source: str
    consent_given: bool
    created_at: datetime
    updated_at: datetime
    full_name: str


# ---------------------------------------------------------------------------
# Deals
# ---------------------------------------------------------------------------
class DealCreateIn(BaseModel):
    contact_id: uuid.UUID
    title: str
    lead_id: uuid.UUID | None = None
    amount: float | None = None
    currency: str = "USD"
    probability: int = 50
    expected_close_date: datetime | None = None


class DealStageIn(BaseModel):
    stage: str
    pipeline_id: uuid.UUID | None = None


class PipelineStageIn(BaseModel):
    key: str
    name: str


class PipelineCreateIn(BaseModel):
    entity_type: str
    name: str = Field(min_length=1, max_length=120)
    stages: list[PipelineStageIn]


class PipelineUpdateIn(BaseModel):
    name: str = Field(min_length=1, max_length=120)
    stages: list[PipelineStageIn]


class PipelineStageOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    key: str
    name: str
    position: int


class PipelineOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    entity_type: str
    name: str
    is_default: bool
    stages: list[PipelineStageOut]
    stage_counts: dict[str, int] = Field(default_factory=dict)
    created_at: datetime
    updated_at: datetime


class DealOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    contact_id: uuid.UUID
    lead_id: uuid.UUID | None
    campaign_id: uuid.UUID | None = None
    assigned_agent_id: uuid.UUID | None
    title: str
    stage: str
    stage_label: str
    pipeline_id: uuid.UUID
    amount: float | None
    currency: str
    probability: int
    expected_close_date: datetime | None
    closed_at: datetime | None
    created_at: datetime
    updated_at: datetime


# ---------------------------------------------------------------------------
# Activities
# ---------------------------------------------------------------------------
class ActivityCreateIn(BaseModel):
    contact_id: uuid.UUID
    type: str  # note, call, email, meeting, status_change, task
    summary: str
    detail: str | None = None
    lead_id: uuid.UUID | None = None
    query_id: uuid.UUID | None = None
    deal_id: uuid.UUID | None = None
    due_at: datetime | None = None


class ActivityOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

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


# ---------------------------------------------------------------------------
# Settings
# ---------------------------------------------------------------------------
class SettingsIn(BaseModel):
    values: dict[str, str]


# ---------------------------------------------------------------------------
# Marketing & Campaigns
# ---------------------------------------------------------------------------
class CampaignCreateIn(BaseModel):
    name: str
    code: str
    type: str = "web_form"
    status: str = "active"
    budget: float = 0.0
    actual_cost: float = 0.0
    expected_revenue: float = 0.0
    start_date: datetime | None = None
    end_date: datetime | None = None
    utm_source: str | None = None
    utm_medium: str | None = None
    utm_campaign: str | None = None
    description: str | None = None


class CampaignUpdateIn(BaseModel):
    name: str | None = None
    status: str | None = None
    type: str | None = None
    budget: float | None = None
    actual_cost: float | None = None
    expected_revenue: float | None = None
    description: str | None = None
    start_date: datetime | None = None
    end_date: datetime | None = None


class CampaignOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    name: str
    code: str
    type: str
    type_label: str
    status: str
    status_label: str
    budget: float
    actual_cost: float
    expected_revenue: float
    start_date: datetime | None
    end_date: datetime | None
    utm_source: str | None
    utm_medium: str | None
    utm_campaign: str | None
    description: str | None
    created_at: datetime
    updated_at: datetime


class CampaignAnalyticsOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    campaign_id: uuid.UUID
    campaign_name: str
    campaign_code: str
    status: str
    budget: float
    actual_cost: float
    expected_revenue: float
    leads_count: int
    contacts_count: int
    deals_count: int
    pipeline_value: float
    attributed_revenue: float
    conversion_rate: float
    roi_percentage: float


class SegmentCreateIn(BaseModel):
    name: str
    description: str | None = None
    filter_criteria: dict = {}


class SegmentOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    name: str
    description: str | None
    filter_criteria: dict
    member_count: int
    created_at: datetime
    updated_at: datetime


# ---------------------------------------------------------------------------
# Embedded Web Forms (Multi-Form per Organization)
# ---------------------------------------------------------------------------
class WebFormCreateIn(BaseModel):
    name: str
    slug: str
    description: str | None = None
    heading: str = "Connect with Our Team"
    submit_label: str = "Submit Inquiry"
    success_message: str = "Thanks! Your inquiry has been received and our team will reach out shortly."
    fields_config: dict = {}
    include_styles: bool = True
    ret_url: str | None = None
    campaign_id: uuid.UUID | None = None
    lead_source: str = "Web-to-Lead"
    utm_source: str | None = None
    utm_medium: str | None = None
    utm_campaign: str | None = None
    is_active: bool = True


class WebFormUpdateIn(BaseModel):
    name: str | None = None
    slug: str | None = None
    description: str | None = None
    heading: str | None = None
    submit_label: str | None = None
    success_message: str | None = None
    fields_config: dict | None = None
    include_styles: bool | None = None
    ret_url: str | None = None
    campaign_id: uuid.UUID | None = None
    lead_source: str | None = None
    utm_source: str | None = None
    utm_medium: str | None = None
    utm_campaign: str | None = None
    is_active: bool | None = None


class WebFormOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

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
