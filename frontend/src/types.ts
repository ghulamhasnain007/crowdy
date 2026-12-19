export type QueryStatus = "new" | "open" | "pending" | "resolved" | "closed";
export type QueryPriority = "low" | "medium" | "high" | "urgent";
export type LeadScoreGrade = "hot" | "warm" | "cold";

export interface QueryItem {
  id: string;
  ticket_number: string;
  contact_id: string;
  assigned_agent_id: string | null;
  subject: string;
  category: string;
  category_label: string;
  priority: QueryPriority;
  priority_label: string;
  status: QueryStatus;
  status_label: string;
  channel: string;
  sentiment: string | null;
  ai_triage_status: "pending" | "completed" | "failed" | "legacy" | "disabled";
  ai_metadata: { summary?: string; detected_intent?: string; suggested_tags?: string[] } | null;
  ai_suggested_reply: string | null;
  first_response_at: string | null;
  resolved_at: string | null;
  sla_due_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface QueryMessage {
  id: string;
  query_id: string;
  sender_user_id: string | null;
  sender_type: "customer" | "agent" | "ai_system";
  body: string;
  channel: string;
  is_internal_note: boolean;
  created_at: string;
}

export interface LeadItem {
  id: string;
  lead_number: string;
  contact_id: string;
  assigned_agent_id: string | null;
  title: string;
  source: string;
  stage: string;
  stage_label: string;
  pipeline_id: string;
  campaign_id?: string | null;
  utm_source?: string | null;
  utm_medium?: string | null;
  utm_campaign?: string | null;
  ai_score: number;
  score_grade: LeadScoreGrade;
  score_grade_label: string;
  score_rationale: string | null;
  ai_score_status: "pending" | "completed" | "failed" | "legacy";
  suggested_stage: string | null;
  score_reviewed_at: string | null;
  score_reviewed_by: string | null;
  estimated_value: number | null;
  currency: string;
  notes: string | null;
  next_follow_up_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface ContactItem {
  id: string;
  first_name: string;
  last_name: string;
  email: string;
  phone: string;
  company_name: string | null;
  job_title: string | null;
  status: string;
  source: string;
  consent_given: boolean;
  created_at: string;
  updated_at: string;
  full_name: string;
}

export interface DealItem {
  id: string;
  contact_id: string;
  lead_id: string | null;
  campaign_id?: string | null;
  assigned_agent_id: string | null;
  title: string;
  stage: string;
  stage_label: string;
  pipeline_id: string;
  amount: number | null;
  currency: string;
  probability: number;
  expected_close_date: string | null;
  closed_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface ActivityItem {
  id: string;
  contact_id: string;
  lead_id: string | null;
  query_id: string | null;
  deal_id: string | null;
  author_user_id: string | null;
  type: "note" | "call" | "email" | "meeting" | "status_change" | "task";
  summary: string;
  detail: string | null;
  due_at: string | null;
  is_completed: boolean;
  created_at: string;
}

export interface NotificationRow {
  id: string;
  channel: "email" | "whatsapp";
  kind: string;
  recipient: string;
  status: "queued" | "sent" | "failed" | "skipped";
  sent_at: string | null;
  error_text: string | null;
}

export interface QueryDetail {
  query: QueryItem;
  contact: ContactItem;
  messages: QueryMessage[];
  activities: ActivityItem[];
  notifications: NotificationRow[];
}

export interface LeadDetail {
  lead: LeadItem;
  contact: ContactItem;
  activities: ActivityItem[];
  notifications: NotificationRow[];
}

export interface Contact360 {
  contact: ContactItem;
  queries: QueryItem[];
  leads: LeadItem[];
  deals: DealItem[];
  activities: ActivityItem[];
}

export interface SettingItem {
  key: string;
  value: string;
  type: "str" | "int" | "decimal" | "bool";
  description: string;
}

export interface User {
  id: string;
  email: string;
  role: "admin" | "agent" | "reviewer";
}

export interface PublicInfo {
  company_name: string;
  currency: string;
  support_email: string;
  sales_email: string;
  sla_response_hours: number;
}

export interface PublicQueryStatus {
  ticket_number: string;
  subject: string;
  status: string;
  status_label: string;
  category_label: string;
  created_at: string;
  resolved_at: string | null;
}

export interface CampaignItem {
  id: string;
  name: string;
  code: string;
  type: "email" | "web_form" | "social" | "ppc" | "event" | "referral";
  type_label: string;
  status: "planning" | "active" | "paused" | "completed" | "cancelled";
  status_label: string;
  budget: number;
  actual_cost: number;
  expected_revenue: number;
  start_date: string | null;
  end_date: string | null;
  utm_source: string | null;
  utm_medium: string | null;
  utm_campaign: string | null;
  description: string | null;
  created_at: string;
  updated_at: string;
}

export interface CampaignAnalytics {
  campaign_id: string;
  campaign_name: string;
  campaign_code: string;
  status: string;
  budget: number;
  actual_cost: number;
  expected_revenue: number;
  leads_count: number;
  contacts_count: number;
  deals_count: number;
  pipeline_value: number;
  attributed_revenue: number;
  conversion_rate: number;
  roi_percentage: number;
}

export interface MarketingOverview {
  total_campaigns: number;
  active_campaigns: number;
  total_budget: number;
  total_spend: number;
  total_attributed_revenue: number;
  overall_roi: number;
  total_leads_generated: number;
}

export interface SegmentItem {
  id: string;
  name: string;
  description: string | null;
  filter_criteria: Record<string, any>;
  member_count: number;
  created_at: string;
  updated_at: string;
}

export interface CRMSummary {
  queries: Record<string, number>;
  leads: Record<string, number>;
  deals: Record<string, number>;
  marketing?: MarketingOverview;
}

export interface WebFormItem {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  heading: string;
  submit_label: string;
  success_message: string;
  fields_config: Record<string, boolean>;
  include_styles: boolean;
  ret_url: string | null;
  campaign_id: string | null;
  lead_source: string;
  utm_source: string | null;
  utm_medium: string | null;
  utm_campaign: string | null;
  is_active: boolean;
  submission_count: number;
  created_at: string;
  updated_at: string;
}

export interface PublicFormConfig {
  id: string;
  name: string;
  slug: string;
  heading: string;
  submit_label: string;
  success_message: string;
  fields_config: Record<string, boolean>;
  include_styles: boolean;
  ret_url: string | null;
}

export interface PipelineStageItem {
  key: string;
  name: string;
  position: number;
}

export interface PipelineItem {
  id: string;
  entity_type: "lead" | "deal";
  name: string;
  is_default: boolean;
  stages: PipelineStageItem[];
  stage_counts?: Record<string, number>;
  created_at: string;
  updated_at: string;
}
