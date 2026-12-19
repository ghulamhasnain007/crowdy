import type {
  ActivityItem,
  CRMSummary,
  CampaignAnalytics,
  CampaignItem,
  Contact360,
  ContactItem,
  DealItem,
  LeadDetail,
  LeadItem,
  MarketingOverview,
  PublicFormConfig,
  PipelineItem,
  PublicInfo,
  PublicQueryStatus,
  QueryDetail,
  QueryItem,
  QueryMessage,
  SegmentItem,
  SettingItem,
  User,
  WebFormItem,
} from "./types";

const TOKEN_KEY = "admin_token";

export const session = {
  get: () => localStorage.getItem(TOKEN_KEY),
  set: (token: string) => localStorage.setItem(TOKEN_KEY, token),
  clear: () => localStorage.removeItem(TOKEN_KEY),
};

export class ApiError extends Error {
  constructor(public status: number, message: string, public field?: string) {
    super(message);
  }
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers);
  const token = session.get();
  if (token) headers.set("Authorization", `Bearer ${token}`);
  if (init.body && !(init.body instanceof FormData)) headers.set("Content-Type", "application/json");

  let res: Response;
  try {
    res = await fetch(`/api${path}`, { ...init, headers });
  } catch {
    throw new ApiError(0, "Cannot reach the server. Check your connection and try again");
  }
  if (res.status === 401 && token && !path.startsWith("/auth/login")) {
    session.clear();
    window.location.assign("/admin/login");
  }
  if (!res.ok) {
    let body: { detail?: unknown; field?: string } = {};
    try {
      body = await res.json();
    } catch {
      /* not JSON */
    }
    const message =
      typeof body.detail === "string"
        ? body.detail
        : "The request was not accepted. Check the fields and try again";
    throw new ApiError(res.status, message, body.field);
  }
  return res.json() as Promise<T>;
}

const json = (method: string, body: unknown): RequestInit => ({ method, body: JSON.stringify(body) });

export const api = {
  // Public
  info: () => request<PublicInfo>("/public/info"),
  submitQuery: (data: {
    first_name: string;
    last_name: string;
    email: string;
    phone: string;
    subject: string;
    message: string;
    company_name?: string;
    category?: string;
    website?: string;
  }) => request<{ ticket_number: string; status: string }>("/public/queries", json("POST", data)),
  submitLead: (data: {
    first_name: string;
    last_name: string;
    email: string;
    phone: string;
    title: string;
    company_name?: string;
    job_title?: string;
    estimated_value?: number;
    currency?: string;
    notes?: string;
    website?: string;
    campaign_id?: string;
    utm_source?: string;
    utm_medium?: string;
    utm_campaign?: string;
  }) => request<{ lead_number: string; status: string }>("/public/leads", json("POST", data)),
  queryStatus: (ticketNumber: string) =>
    request<PublicQueryStatus>(`/public/queries/${encodeURIComponent(ticketNumber)}`),

  // Auth
  login: (email: string, password: string) =>
    request<{ token: string; user: User }>("/auth/login", json("POST", { email, password })),
  signup: (data: { email: string; password: string; full_name?: string; role?: string }) =>
    request<{ token: string; user: User }>("/auth/signup", json("POST", data)),
  me: () => request<User>("/auth/me"),

  // Dashboard
  summary: () => request<CRMSummary>("/admin/summary"),

  // Queries
  queries: (params: { status?: string; priority?: string; category?: string; q?: string }) => {
    const query = new URLSearchParams();
    if (params.status) query.set("status", params.status);
    if (params.priority) query.set("priority", params.priority);
    if (params.category) query.set("category", params.category);
    if (params.q) query.set("q", params.q);
    return request<{ items: QueryItem[]; total: number }>(`/admin/queries?${query}`);
  },
  query: (id: string) => request<QueryDetail>(`/admin/queries/${id}`),
  sendQueryMessage: (id: string, body: string, is_internal_note = false) =>
    request<QueryMessage>(`/admin/queries/${id}/messages`, json("POST", { body, is_internal_note })),
  updateQueryStatus: (id: string, status: string) =>
    request<QueryItem>(`/admin/queries/${id}/status`, json("PATCH", { status })),
  updateQueryPriority: (id: string, priority: string) =>
    request<QueryItem>(`/admin/queries/${id}/priority`, json("PATCH", { priority })),
  aiDraft: (id: string) => request<{ draft: string }>(`/admin/queries/${id}/ai-draft`, json("POST", {})),
  summarizeQuery: (id: string) => request<{ summary: string }>(`/admin/queries/${id}/summarize`, json("POST", {})),

  // Leads
  leads: (params: { stage?: string; pipeline_id?: string; score_grade?: string; q?: string; limit?: number }) => {
    const query = new URLSearchParams();
    if (params.stage) query.set("stage", params.stage);
    if (params.pipeline_id) query.set("pipeline_id", params.pipeline_id);
    if (params.score_grade) query.set("score_grade", params.score_grade);
    if (params.q) query.set("q", params.q);
    if (params.limit) query.set("limit", String(params.limit));
    return request<{ items: LeadItem[]; total: number }>(`/admin/leads?${query}`);
  },
  lead: (id: string) => request<LeadDetail>(`/admin/leads/${id}`),
  updateLeadStage: (id: string, stage: string, pipeline_id?: string) =>
    request<LeadItem>(`/admin/leads/${id}/stage`, json("PATCH", { stage, pipeline_id })),
  rescoreLead: (id: string) => request<LeadItem>(`/admin/leads/${id}/rescore`, json("POST", {})),
  reviewLeadScore: (id: string, apply_suggested_stage = false) =>
    request<LeadItem>(`/admin/leads/${id}/review-score`, json("POST", { apply_suggested_stage })),
  convertLead: (id: string, data: { deal_title: string; amount?: number; currency?: string }) =>
    request<DealItem>(`/admin/leads/${id}/convert`, json("POST", data)),

  // Contacts
  contacts: (params: { q?: string }) => {
    const query = new URLSearchParams();
    if (params.q) query.set("q", params.q);
    return request<{ items: ContactItem[]; total: number }>(`/admin/contacts?${query}`);
  },
  contact360: (id: string) => request<Contact360>(`/admin/contacts/${id}`),
  updateContact: (id: string, data: Partial<ContactItem>) =>
    request<ContactItem>(`/admin/contacts/${id}`, json("PATCH", data)),

  // Deals
  deals: (params: { stage?: string; pipeline_id?: string; q?: string }) => {
    const query = new URLSearchParams();
    if (params.stage) query.set("stage", params.stage);
    if (params.pipeline_id) query.set("pipeline_id", params.pipeline_id);
    if (params.q) query.set("q", params.q);
    return request<{ items: DealItem[]; total: number }>(`/admin/deals?${query}`);
  },
  createDeal: (data: { contact_id: string; title: string; amount?: number; currency?: string; probability?: number }) =>
    request<DealItem>("/admin/deals", json("POST", data)),
  updateDealStage: (id: string, stage: string, pipeline_id?: string) =>
    request<DealItem>(`/admin/deals/${id}/stage`, json("PATCH", { stage, pipeline_id })),

  // Pipelines
  pipelines: (entity_type: "lead" | "deal") =>
    request<{ items: PipelineItem[] }>(`/admin/pipelines?entity_type=${entity_type}`),
  createPipeline: (data: {
    entity_type: "lead" | "deal";
    name: string;
    stages: { key: string; name: string }[];
  }) => request<PipelineItem>("/admin/pipelines", json("POST", data)),
  updatePipeline: (id: string, data: { name: string; stages: { key: string; name: string }[] }) =>
    request<PipelineItem>(`/admin/pipelines/${id}`, json("PATCH", data)),
  deletePipeline: (id: string) => request<void>(`/admin/pipelines/${id}`, { method: "DELETE" }),

  // Activities
  createActivity: (data: {
    contact_id: string;
    type: string;
    summary: string;
    detail?: string;
    lead_id?: string;
    query_id?: string;
    deal_id?: string;
    due_at?: string;
  }) => request<ActivityItem>("/admin/activities", json("POST", data)),
  tasks: (completed = false) => request<{ items: ActivityItem[] }>(`/admin/tasks?completed=${completed}`),
  completeTask: (id: string) => request<ActivityItem>(`/admin/activities/${id}/done`, json("PATCH", {})),

  // Settings & Audit
  settings: () => request<{ items: SettingItem[] }>("/admin/settings"),
  saveSettings: (values: Record<string, string>) =>
    request<{ items: SettingItem[] }>("/admin/settings", json("PUT", { values })),
  audit: (eventType?: string) =>
    request<{ items: Record<string, unknown>[]; total: number }>(
      `/admin/audit?limit=200${eventType ? `&event_type=${eventType}` : ""}`
    ),

  // Marketing & Campaigns
  campaigns: (params: { status?: string; type?: string; q?: string } = {}) => {
    const query = new URLSearchParams();
    if (params.status) query.set("status", params.status);
    if (params.type) query.set("type", params.type);
    if (params.q) query.set("q", params.q);
    return request<{ items: CampaignItem[]; total: number }>(`/admin/campaigns?${query}`);
  },
  campaign: (id: string) =>
    request<{ campaign: CampaignItem; analytics: CampaignAnalytics }>(`/admin/campaigns/${id}`),
  createCampaign: (data: Partial<CampaignItem>) =>
    request<CampaignItem>("/admin/campaigns", json("POST", data)),
  updateCampaign: (id: string, data: Partial<CampaignItem>) =>
    request<CampaignItem>(`/admin/campaigns/${id}`, json("PATCH", data)),
  campaignAnalytics: (id: string) => request<CampaignAnalytics>(`/admin/campaigns/${id}/analytics`),
  marketingOverview: () => request<MarketingOverview>("/admin/marketing/overview"),
  segments: () => request<{ items: SegmentItem[] }>("/admin/segments"),
  createSegment: (data: { name: string; description?: string; filter_criteria: Record<string, any> }) =>
    request<SegmentItem>("/admin/segments", json("POST", data)),
  segment: (id: string) => request<SegmentItem>(`/admin/segments/${id}`),

  // Embedded Web Forms (Multi-Form per Organization)
  forms: () => request<{ items: WebFormItem[] }>("/admin/forms"),
  createForm: (data: Partial<WebFormItem>) => request<WebFormItem>("/admin/forms", json("POST", data)),
  updateForm: (id: string, data: Partial<WebFormItem>) =>
    request<WebFormItem>(`/admin/forms/${id}`, json("PATCH", data)),
  deleteForm: (id: string) => request<void>(`/admin/forms/${id}`, { method: "DELETE" }),
  publicForm: (slug: string) => request<PublicFormConfig>(`/public/forms/${encodeURIComponent(slug)}`),
  submitPublicForm: (slug: string, data: Record<string, unknown>) =>
    request<{ lead_number: string; status: string; message: string; ret_url?: string | null }>(
      `/public/forms/${encodeURIComponent(slug)}/submit`,
      json("POST", data)
    ),
};
