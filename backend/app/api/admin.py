import uuid

from fastapi import APIRouter, Depends, Query, Request

from app.api.deps import current_user, get_services, require_admin
from app.api.schemas import (
    ActivityCreateIn,
    ActivityOut,
    CampaignAnalyticsOut,
    CampaignCreateIn,
    CampaignOut,
    CampaignUpdateIn,
    ContactOut,
    ContactUpdateIn,
    DealCreateIn,
    DealOut,
    DealStageIn,
    LeadAssignIn,
    LeadConvertIn,
    LeadOut,
    LeadScoreReviewIn,
    LeadStageIn,
    LoginIn,
    MessageOut,
    PipelineCreateIn,
    PipelineOut,
    PipelineUpdateIn,
    QueryAssignIn,
    QueryMessageIn,
    QueryOut,
    QueryPriorityIn,
    QueryStatusIn,
    SegmentCreateIn,
    SegmentOut,
    WebFormCreateIn,
    WebFormOut,
    WebFormUpdateIn,
    SettingsIn,
    SignUpIn,
    UserIn,
)
from app.container import Services
from app.errors import ValidationFailed
from app.modules.auth.service import UserView
from app.shared.enums import (
    CampaignStatus,
    CampaignType,
    QueryPriority,
    QueryStatus,
    Role,
)
from app.workflow.crm_workflow import CRMWorkflow

router = APIRouter(prefix="/api")


# ---------------------------------------------------------------------------
# Auth
# ---------------------------------------------------------------------------
@router.post("/auth/login")
def login(body: LoginIn, sv: Services = Depends(get_services)):
    token, user = sv.auth.login(body.email, body.password)
    return {"token": token, "user": {"id": user.id, "email": user.email, "role": user.role}}


@router.post("/auth/register", status_code=201)
@router.post("/auth/signup", status_code=201)
def signup(body: SignUpIn, sv: Services = Depends(get_services)):
    role = Role.ADMIN if body.role == "admin" else Role.AGENT
    created = sv.auth.create_user(body.email, body.password, role=role)
    sv.commit()
    token, user = sv.auth.login(body.email, body.password)
    return {"token": token, "user": {"id": user.id, "email": user.email, "role": user.role}}


@router.get("/auth/me")
def me(user: UserView = Depends(current_user)):
    return {"id": user.id, "email": user.email, "role": user.role}


@router.post("/admin/users", status_code=201)
def create_user(body: UserIn, _: UserView = Depends(require_admin), sv: Services = Depends(get_services)):
    if body.role not in {r.value for r in Role}:
        raise ValidationFailed("Role must be admin or agent")
    created = sv.auth.create_user(body.email, body.password, Role(body.role))
    sv.commit()
    return {"id": created.id, "email": created.email, "role": created.role}


# ---------------------------------------------------------------------------
# Dashboard Summary
# ---------------------------------------------------------------------------
@router.get("/admin/summary")
def summary(_: UserView = Depends(current_user), sv: Services = Depends(get_services)):
    return {
        "queries": sv.queries.counts(),
        "leads": sv.leads.counts(),
        "deals": sv.deals.counts(),
        "marketing": sv.marketing.get_marketing_overview(),
    }


# ---------------------------------------------------------------------------
# Queries / Ticketing
# ---------------------------------------------------------------------------
@router.get("/admin/queries")
def list_queries(
    status: str | None = None,
    priority: str | None = None,
    category: str | None = None,
    q: str | None = None,
    limit: int = Query(50, le=200),
    offset: int = 0,
    _: UserView = Depends(current_user),
    sv: Services = Depends(get_services),
):
    items, total = sv.queries.list_queries(
        status=status,
        priority=priority,
        category=category,
        search=q,
        limit=limit,
        offset=offset,
    )
    return {"items": [QueryOut.model_validate(item) for item in items], "total": total}


@router.get("/admin/queries/{query_id}")
def query_detail(
    query_id: uuid.UUID,
    _: UserView = Depends(current_user),
    sv: Services = Depends(get_services),
):
    query = sv.queries.get(query_id)
    contact = sv.contacts.get(query.contact_id)
    messages = sv.queries.list_messages(query_id)
    activities = sv.activities.list_for_entity(query_id=query_id)
    notifications = sv.notifications.list_for_query(query_id)
    return {
        "query": QueryOut.model_validate(query),
        "contact": ContactOut.model_validate(contact),
        "messages": [MessageOut.model_validate(m) for m in messages],
        "activities": [ActivityOut.model_validate(a) for a in activities],
        "notifications": notifications,
    }


@router.post("/admin/queries/{query_id}/messages")
def post_query_message(
    query_id: uuid.UUID,
    body: QueryMessageIn,
    request: Request,
    user: UserView = Depends(current_user),
):
    workflow: CRMWorkflow = request.app.state.workflow
    msg = workflow.reply_to_query(
        query_id=query_id,
        agent_id=user.id,
        body=body.body,
        is_internal_note=body.is_internal_note,
    )
    return MessageOut.model_validate(msg)


@router.patch("/admin/queries/{query_id}/status")
def update_query_status(
    query_id: uuid.UUID,
    body: QueryStatusIn,
    _: UserView = Depends(current_user),
    sv: Services = Depends(get_services),
):
    if body.status not in {s.value for s in QueryStatus}:
        raise ValidationFailed("Invalid query status")
    query = sv.queries.update_status(query_id, body.status)
    sv.commit()
    return QueryOut.model_validate(query)


@router.patch("/admin/queries/{query_id}/priority")
def update_query_priority(
    query_id: uuid.UUID,
    body: QueryPriorityIn,
    _: UserView = Depends(current_user),
    sv: Services = Depends(get_services),
):
    if body.priority not in {p.value for p in QueryPriority}:
        raise ValidationFailed("Invalid query priority")
    query = sv.queries.update_priority(query_id, body.priority)
    sv.commit()
    return QueryOut.model_validate(query)


@router.patch("/admin/queries/{query_id}/assign")
def assign_query_agent(
    query_id: uuid.UUID,
    body: QueryAssignIn,
    _: UserView = Depends(current_user),
    sv: Services = Depends(get_services),
):
    query = sv.queries.assign_agent(query_id, body.agent_id)
    sv.commit()
    return QueryOut.model_validate(query)


@router.post("/admin/queries/{query_id}/ai-draft")
def generate_ai_draft(
    query_id: uuid.UUID,
    request: Request,
    _: UserView = Depends(current_user),
):
    workflow: CRMWorkflow = request.app.state.workflow
    draft = workflow.generate_ai_draft(query_id)
    return {"draft": draft}


@router.post("/admin/queries/{query_id}/summarize")
def summarize_query(
    query_id: uuid.UUID,
    request: Request,
    _: UserView = Depends(current_user),
):
    workflow: CRMWorkflow = request.app.state.workflow
    summary = workflow.summarize_query_thread(query_id)
    return {"summary": summary}


# ---------------------------------------------------------------------------
# Leads
# ---------------------------------------------------------------------------
@router.get("/admin/leads")
def list_leads(
    stage: str | None = None,
    pipeline_id: uuid.UUID | None = None,
    score_grade: str | None = None,
    q: str | None = None,
    limit: int = Query(50, le=200),
    offset: int = 0,
    _: UserView = Depends(current_user),
    sv: Services = Depends(get_services),
):
    items, total = sv.leads.list_leads(
        stage=stage,
        pipeline_id=pipeline_id,
        score_grade=score_grade,
        search=q,
        limit=limit,
        offset=offset,
    )
    return {"items": [LeadOut.model_validate(item) for item in items], "total": total}


@router.get("/admin/leads/{lead_id}")
def lead_detail(
    lead_id: uuid.UUID,
    _: UserView = Depends(current_user),
    sv: Services = Depends(get_services),
):
    lead = sv.leads.get(lead_id)
    contact = sv.contacts.get(lead.contact_id)
    activities = sv.activities.list_for_entity(lead_id=lead_id)
    notifications = sv.notifications.list_for_lead(lead_id)
    return {
        "lead": LeadOut.model_validate(lead),
        "contact": ContactOut.model_validate(contact),
        "activities": [ActivityOut.model_validate(a) for a in activities],
        "notifications": notifications,
    }


@router.patch("/admin/leads/{lead_id}/stage")
def update_lead_stage(
    lead_id: uuid.UUID,
    body: LeadStageIn,
    request: Request,
    user: UserView = Depends(current_user),
):
    workflow: CRMWorkflow = request.app.state.workflow
    lead = workflow.update_lead_stage(lead_id, body.stage, pipeline_id=body.pipeline_id, agent_id=user.id)
    return LeadOut.model_validate(lead)


@router.patch("/admin/leads/{lead_id}/assign")
def assign_lead_agent(
    lead_id: uuid.UUID,
    body: LeadAssignIn,
    _: UserView = Depends(current_user),
    sv: Services = Depends(get_services),
):
    lead = sv.leads.assign_agent(lead_id, body.agent_id)
    sv.commit()
    return LeadOut.model_validate(lead)


@router.post("/admin/leads/{lead_id}/rescore")
def rescore_lead(
    lead_id: uuid.UUID,
    request: Request,
    _: UserView = Depends(current_user),
):
    workflow: CRMWorkflow = request.app.state.workflow
    lead = workflow.queue_lead_scoring(lead_id)
    return LeadOut.model_validate(lead)


@router.post("/admin/leads/{lead_id}/review-score")
def review_lead_score(
    lead_id: uuid.UUID,
    body: LeadScoreReviewIn,
    request: Request,
    user: UserView = Depends(current_user),
):
    workflow: CRMWorkflow = request.app.state.workflow
    lead = workflow.review_lead_score(
        lead_id,
        user.id,
        apply_suggested_stage=body.apply_suggested_stage,
    )
    return LeadOut.model_validate(lead)


@router.post("/admin/leads/{lead_id}/convert")
def convert_lead(
    lead_id: uuid.UUID,
    body: LeadConvertIn,
    request: Request,
    user: UserView = Depends(current_user),
):
    workflow: CRMWorkflow = request.app.state.workflow
    deal = workflow.convert_lead_to_deal(
        lead_id=lead_id,
        agent_id=user.id,
        deal_title=body.deal_title,
        amount=body.amount,
        currency=body.currency,
    )
    return DealOut.model_validate(deal)


# ---------------------------------------------------------------------------
# Contacts (Customer 360)
# ---------------------------------------------------------------------------
@router.get("/admin/contacts")
def list_contacts(
    q: str | None = None,
    limit: int = Query(50, le=200),
    offset: int = 0,
    _: UserView = Depends(current_user),
    sv: Services = Depends(get_services),
):
    items, total = sv.contacts.list(search=q, limit=limit, offset=offset)
    return {"items": [ContactOut.model_validate(c) for c in items], "total": total}


@router.get("/admin/contacts/{contact_id}")
def contact_360(
    contact_id: uuid.UUID,
    _: UserView = Depends(current_user),
    sv: Services = Depends(get_services),
):
    contact = sv.contacts.get(contact_id)
    queries, _ = sv.queries.list_queries(contact_id=contact_id, limit=50)
    leads, _ = sv.leads.list_leads(contact_id=contact_id, limit=50)
    deals, _ = sv.deals.list_deals(contact_id=contact_id, limit=50)
    activities = sv.activities.list_for_entity(contact_id=contact_id, limit=100)
    return {
        "contact": ContactOut.model_validate(contact),
        "queries": [QueryOut.model_validate(q) for q in queries],
        "leads": [LeadOut.model_validate(l) for l in leads],
        "deals": [DealOut.model_validate(d) for d in deals],
        "activities": [ActivityOut.model_validate(a) for a in activities],
    }


@router.patch("/admin/contacts/{contact_id}")
def update_contact(
    contact_id: uuid.UUID,
    body: ContactUpdateIn,
    _: UserView = Depends(current_user),
    sv: Services = Depends(get_services),
):
    updated = sv.contacts.update(contact_id, **body.model_dump(exclude_unset=True))
    sv.commit()
    return ContactOut.model_validate(updated)


# ---------------------------------------------------------------------------
# Deals / Pipeline
# ---------------------------------------------------------------------------
@router.get("/admin/deals")
def list_deals(
    stage: str | None = None,
    pipeline_id: uuid.UUID | None = None,
    q: str | None = None,
    limit: int = Query(50, le=200),
    offset: int = 0,
    _: UserView = Depends(current_user),
    sv: Services = Depends(get_services),
):
    items, total = sv.deals.list_deals(
        stage=stage,
        pipeline_id=pipeline_id,
        search=q,
        limit=limit,
        offset=offset,
    )
    return {"items": [DealOut.model_validate(d) for d in items], "total": total}


@router.post("/admin/deals")
def create_deal(
    body: DealCreateIn,
    user: UserView = Depends(current_user),
    sv: Services = Depends(get_services),
):
    default_deal_pipeline = sv.pipelines.default_pipeline("deal")
    deal = sv.deals.create_deal(
        contact_id=body.contact_id,
        title=body.title,
        pipeline_id=default_deal_pipeline.id,
        initial_stage=sv.pipelines.first_stage_key(default_deal_pipeline.id),
        lead_id=body.lead_id,
        amount=body.amount,
        currency=body.currency,
        probability=body.probability,
        expected_close_date=body.expected_close_date,
        assigned_agent_id=user.id,
    )
    sv.commit()
    return DealOut.model_validate(deal)


@router.patch("/admin/deals/{deal_id}/stage")
def update_deal_stage(
    deal_id: uuid.UUID,
    body: DealStageIn,
    request: Request,
    user: UserView = Depends(current_user),
):
    workflow: CRMWorkflow = request.app.state.workflow
    deal = workflow.update_deal_stage(deal_id, body.stage, pipeline_id=body.pipeline_id, agent_id=user.id)
    return DealOut.model_validate(deal)


@router.get("/admin/pipelines")
def list_pipelines(
    entity_type: str,
    _: UserView = Depends(current_user),
    sv: Services = Depends(get_services),
):
    pipelines = sv.pipelines.list_pipelines(entity_type)
    sv.commit()
    items = []
    for item in pipelines:
        counts = (
            sv.leads.count_by_stage(item.id)
            if entity_type == "lead"
            else sv.deals.count_by_stage(item.id)
        )
        out = PipelineOut.model_validate(item).model_copy(update={"stage_counts": counts})
        items.append(out)
    return {"items": items}


@router.post("/admin/pipelines", status_code=201)
def create_pipeline(
    body: PipelineCreateIn,
    _: UserView = Depends(current_user),
    sv: Services = Depends(get_services),
):
    pipeline = sv.pipelines.create_pipeline(
        body.entity_type,
        body.name,
        [stage.model_dump() for stage in body.stages],
    )
    sv.commit()
    return PipelineOut.model_validate(pipeline)


@router.patch("/admin/pipelines/{pipeline_id}")
def update_pipeline(
    pipeline_id: uuid.UUID,
    body: PipelineUpdateIn,
    request: Request,
    _: UserView = Depends(current_user),
    sv: Services = Depends(get_services),
):
    workflow: CRMWorkflow = request.app.state.workflow
    pipeline = workflow.update_pipeline(
        pipeline_id,
        body.name,
        [stage.model_dump() for stage in body.stages],
    )
    counts = (
        sv.leads.count_by_stage(pipeline.id)
        if pipeline.entity_type == "lead"
        else sv.deals.count_by_stage(pipeline.id)
    )
    return PipelineOut.model_validate(pipeline).model_copy(update={"stage_counts": counts})


@router.delete("/admin/pipelines/{pipeline_id}", status_code=204)
def delete_pipeline(
    pipeline_id: uuid.UUID,
    request: Request,
    _: UserView = Depends(current_user),
):
    workflow: CRMWorkflow = request.app.state.workflow
    workflow.delete_pipeline(pipeline_id)


# ---------------------------------------------------------------------------
# Activities & Tasks
# ---------------------------------------------------------------------------
@router.post("/admin/activities")
def create_activity(
    body: ActivityCreateIn,
    user: UserView = Depends(current_user),
    sv: Services = Depends(get_services),
):
    act = sv.activities.log(
        contact_id=body.contact_id,
        type=body.type,
        summary=body.summary,
        detail=body.detail,
        lead_id=body.lead_id,
        query_id=body.query_id,
        deal_id=body.deal_id,
        author_user_id=user.id,
        due_at=body.due_at,
    )
    sv.commit()
    return ActivityOut.model_validate(act)


@router.get("/admin/tasks")
def list_tasks(
    completed: bool = False,
    _: UserView = Depends(current_user),
    sv: Services = Depends(get_services),
):
    tasks = sv.activities.list_tasks(completed=completed)
    return {"items": [ActivityOut.model_validate(t) for t in tasks]}


@router.patch("/admin/activities/{activity_id}/done")
def mark_task_done(
    activity_id: uuid.UUID,
    _: UserView = Depends(current_user),
    sv: Services = Depends(get_services),
):
    act = sv.activities.complete_task(activity_id)
    sv.commit()
    return ActivityOut.model_validate(act)


# ---------------------------------------------------------------------------
# Settings & Audit
# ---------------------------------------------------------------------------
@router.get("/admin/settings")
def get_settings(_: UserView = Depends(current_user), sv: Services = Depends(get_services)):
    return {"items": sv.settings.list_items()}


@router.put("/admin/settings")
def put_settings(body: SettingsIn, _: UserView = Depends(require_admin), sv: Services = Depends(get_services)):
    sv.settings.update(body.values)
    sv.commit()
    return {"items": sv.settings.list_items()}


@router.get("/admin/audit")
def audit_log(
    event_type: str | None = None,
    limit: int = Query(100, le=500),
    offset: int = 0,
    _: UserView = Depends(current_user),
    sv: Services = Depends(get_services),
):
    items, total = sv.audit.list(event_type=event_type, limit=limit, offset=offset)
    return {"items": items, "total": total}


# ---------------------------------------------------------------------------
# Marketing & Campaigns
# ---------------------------------------------------------------------------
@router.get("/admin/marketing/overview")
def marketing_overview(_: UserView = Depends(current_user), sv: Services = Depends(get_services)):
    return sv.marketing.get_marketing_overview()


@router.get("/admin/campaigns")
def list_campaigns(
    status: str | None = None,
    type: str | None = None,
    q: str | None = None,
    limit: int = Query(50, le=200),
    offset: int = 0,
    _: UserView = Depends(current_user),
    sv: Services = Depends(get_services),
):
    items, total = sv.marketing.list_campaigns(
        status=status,
        type=type,
        search=q,
        limit=limit,
        offset=offset,
    )
    return {"items": [CampaignOut.model_validate(c) for c in items], "total": total}


@router.post("/admin/campaigns", status_code=201)
def create_campaign(
    body: CampaignCreateIn,
    _: UserView = Depends(current_user),
    sv: Services = Depends(get_services),
):
    if body.type not in {t.value for t in CampaignType}:
        raise ValidationFailed("Invalid campaign type")
    if body.status not in {s.value for s in CampaignStatus}:
        raise ValidationFailed("Invalid campaign status")

    camp = sv.marketing.create_campaign(
        name=body.name,
        code=body.code,
        type=body.type,
        status=body.status,
        budget=body.budget,
        actual_cost=body.actual_cost,
        expected_revenue=body.expected_revenue,
        start_date=body.start_date,
        end_date=body.end_date,
        utm_source=body.utm_source,
        utm_medium=body.utm_medium,
        utm_campaign=body.utm_campaign,
        description=body.description,
    )
    sv.commit()
    return CampaignOut.model_validate(camp)


@router.get("/admin/campaigns/{campaign_id}")
def get_campaign(
    campaign_id: uuid.UUID,
    _: UserView = Depends(current_user),
    sv: Services = Depends(get_services),
):
    camp = sv.marketing.get_campaign(campaign_id)
    analytics = sv.marketing.get_campaign_analytics(campaign_id)
    return {
        "campaign": CampaignOut.model_validate(camp),
        "analytics": CampaignAnalyticsOut.model_validate(analytics),
    }


@router.patch("/admin/campaigns/{campaign_id}")
def update_campaign(
    campaign_id: uuid.UUID,
    body: CampaignUpdateIn,
    _: UserView = Depends(current_user),
    sv: Services = Depends(get_services),
):
    if body.status and body.status not in {s.value for s in CampaignStatus}:
        raise ValidationFailed("Invalid campaign status")
    if body.type and body.type not in {t.value for t in CampaignType}:
        raise ValidationFailed("Invalid campaign type")

    camp = sv.marketing.update_campaign(
        campaign_id=campaign_id,
        name=body.name,
        status=body.status,
        type=body.type,
        budget=body.budget,
        actual_cost=body.actual_cost,
        expected_revenue=body.expected_revenue,
        description=body.description,
        start_date=body.start_date,
        end_date=body.end_date,
    )
    sv.commit()
    return CampaignOut.model_validate(camp)


@router.get("/admin/campaigns/{campaign_id}/analytics")
def get_campaign_analytics(
    campaign_id: uuid.UUID,
    _: UserView = Depends(current_user),
    sv: Services = Depends(get_services),
):
    analytics = sv.marketing.get_campaign_analytics(campaign_id)
    return CampaignAnalyticsOut.model_validate(analytics)


@router.get("/admin/segments")
def list_segments(_: UserView = Depends(current_user), sv: Services = Depends(get_services)):
    segments = sv.marketing.list_segments()
    return {"items": [SegmentOut.model_validate(s) for s in segments]}


@router.post("/admin/segments", status_code=201)
def create_segment(
    body: SegmentCreateIn,
    _: UserView = Depends(current_user),
    sv: Services = Depends(get_services),
):
    seg = sv.marketing.create_segment(
        name=body.name,
        description=body.description,
        filter_criteria=body.filter_criteria,
    )
    sv.commit()
    return SegmentOut.model_validate(seg)


@router.get("/admin/segments/{segment_id}")
def get_segment(
    segment_id: uuid.UUID,
    _: UserView = Depends(current_user),
    sv: Services = Depends(get_services),
):
    seg = sv.marketing.get_segment(segment_id)
    return SegmentOut.model_validate(seg)


# ---------------------------------------------------------------------------
# Embedded Web Forms (Multi-Form per Organization)
# ---------------------------------------------------------------------------
@router.get("/admin/forms")
def list_forms(_: UserView = Depends(current_user), sv: Services = Depends(get_services)):
    forms = sv.marketing.list_forms()
    return {"items": [WebFormOut.model_validate(f) for f in forms]}


@router.post("/admin/forms", status_code=201)
def create_form(
    body: WebFormCreateIn,
    _: UserView = Depends(current_user),
    sv: Services = Depends(get_services),
):
    form = sv.marketing.create_form(**body.model_dump())
    sv.commit()
    return WebFormOut.model_validate(form)


@router.get("/admin/forms/{form_id}")
def get_form(
    form_id: uuid.UUID,
    _: UserView = Depends(current_user),
    sv: Services = Depends(get_services),
):
    form = sv.marketing.get_form(form_id)
    return WebFormOut.model_validate(form)


@router.patch("/admin/forms/{form_id}")
def update_form(
    form_id: uuid.UUID,
    body: WebFormUpdateIn,
    _: UserView = Depends(current_user),
    sv: Services = Depends(get_services),
):
    form = sv.marketing.update_form(form_id, **body.model_dump(exclude_unset=True))
    sv.commit()
    return WebFormOut.model_validate(form)


@router.delete("/admin/forms/{form_id}", status_code=204)
def delete_form(
    form_id: uuid.UUID,
    _: UserView = Depends(current_user),
    sv: Services = Depends(get_services),
):
    sv.marketing.delete_form(form_id)
    sv.commit()
