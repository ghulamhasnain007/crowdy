from enum import StrEnum


class Role(StrEnum):
    ADMIN = "admin"
    AGENT = "agent"
    REVIEWER = "reviewer"


class Channel(StrEnum):
    WEB_FORM = "web_form"
    API = "api"
    EMAIL = "email"
    WHATSAPP = "whatsapp"
    INTERNAL = "internal_note"


class QueryStatus(StrEnum):
    NEW = "new"
    OPEN = "open"
    PENDING = "pending"
    RESOLVED = "resolved"
    CLOSED = "closed"


class QueryPriority(StrEnum):
    LOW = "low"
    MEDIUM = "medium"
    HIGH = "high"
    URGENT = "urgent"


class QueryCategory(StrEnum):
    GENERAL = "general"
    SALES = "sales"
    PRICING = "pricing"
    TECHNICAL = "technical"
    BILLING = "billing"
    COMPLAINT = "complaint"


class Sentiment(StrEnum):
    POSITIVE = "positive"
    NEUTRAL = "neutral"
    NEGATIVE = "negative"
    URGENT = "urgent"


class LeadStage(StrEnum):
    NEW = "new"
    CONTACTED = "contacted"
    QUALIFIED = "qualified"
    PROPOSAL = "proposal"
    WON = "won"
    LOST = "lost"
    UNQUALIFIED = "unqualified"


class LeadScoreGrade(StrEnum):
    HOT = "hot"
    WARM = "warm"
    COLD = "cold"


class CampaignType(StrEnum):
    EMAIL = "email"
    WEB_FORM = "web_form"
    SOCIAL = "social"
    PPC = "ppc"
    EVENT = "event"
    REFERRAL = "referral"


class CampaignStatus(StrEnum):
    PLANNING = "planning"
    ACTIVE = "active"
    PAUSED = "paused"
    COMPLETED = "completed"
    CANCELLED = "cancelled"


class CampaignMemberStatus(StrEnum):
    SENT = "sent"
    OPENED = "opened"
    CLICKED = "clicked"
    RESPONDED = "responded"
    CONVERTED = "converted"


class DealStage(StrEnum):
    DISCOVERY = "discovery"
    PROPOSAL = "proposal"
    NEGOTIATION = "negotiation"
    WON = "won"
    LOST = "lost"


class ActivityType(StrEnum):
    NOTE = "note"
    CALL = "call"
    EMAIL = "email"
    MEETING = "meeting"
    STATUS_CHANGE = "status_change"
    TASK = "task"


class NotificationKind(StrEnum):
    QUERY_CONFIRMATION = "query_confirmation"
    QUERY_REPLY = "query_reply"
    LEAD_RECEIVED = "lead_received"
    AGENT_ALERT = "agent_alert"


class NotificationStatus(StrEnum):
    QUEUED = "queued"
    SENT = "sent"
    FAILED = "failed"
    SKIPPED = "skipped"


QUERY_STATUS_LABELS = {
    QueryStatus.NEW: "New",
    QueryStatus.OPEN: "Open",
    QueryStatus.PENDING: "Pending",
    QueryStatus.RESOLVED: "Resolved",
    QueryStatus.CLOSED: "Closed",
}

QUERY_PRIORITY_LABELS = {
    QueryPriority.LOW: "Low Priority",
    QueryPriority.MEDIUM: "Medium Priority",
    QueryPriority.HIGH: "High Priority",
    QueryPriority.URGENT: "Urgent Priority",
}

QUERY_CATEGORY_LABELS = {
    QueryCategory.GENERAL: "General Inquiry",
    QueryCategory.SALES: "Sales Inquiry",
    QueryCategory.PRICING: "Pricing & Quotation",
    QueryCategory.TECHNICAL: "Technical Support",
    QueryCategory.BILLING: "Billing & Accounts",
    QueryCategory.COMPLAINT: "Customer Concern",
}

LEAD_STAGE_LABELS = {
    LeadStage.NEW: "New Prospect",
    LeadStage.CONTACTED: "Contacted",
    LeadStage.QUALIFIED: "Sales Qualified",
    LeadStage.PROPOSAL: "Proposal Submitted",
    LeadStage.WON: "Closed Won",
    LeadStage.LOST: "Closed Lost",
    LeadStage.UNQUALIFIED: "Unqualified",
}

DEAL_STAGE_LABELS = {
    DealStage.DISCOVERY: "Discovery",
    DealStage.PROPOSAL: "Proposal",
    DealStage.NEGOTIATION: "Negotiation",
    DealStage.WON: "Closed Won",
    DealStage.LOST: "Closed Lost",
}

SCORE_GRADE_LABELS = {
    LeadScoreGrade.HOT: "Hot",
    LeadScoreGrade.WARM: "Warm",
    LeadScoreGrade.COLD: "Cold",
}

CAMPAIGN_TYPE_LABELS = {
    CampaignType.EMAIL: "Email Marketing",
    CampaignType.WEB_FORM: "Inbound Web Form",
    CampaignType.SOCIAL: "Social Media Campaign",
    CampaignType.PPC: "PPC & Paid Search",
    CampaignType.EVENT: "Webinar / Event",
    CampaignType.REFERRAL: "Partner & Referral",
}

CAMPAIGN_STATUS_LABELS = {
    CampaignStatus.PLANNING: "Planning",
    CampaignStatus.ACTIVE: "Active",
    CampaignStatus.PAUSED: "Paused",
    CampaignStatus.COMPLETED: "Completed",
    CampaignStatus.CANCELLED: "Cancelled",
}


def label(mapping: dict, value: str | None, default: str = "None") -> str:
    if not value:
        return default
    return mapping.get(value, value)
