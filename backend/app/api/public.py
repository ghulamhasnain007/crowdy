from fastapi import APIRouter, BackgroundTasks, Depends, Request
from fastapi.responses import RedirectResponse, Response

from app.api.deps import get_services
from app.api.schemas import LeadSubmitIn, QuerySubmitIn
from app.container import Services
from app.errors import NotFound, ValidationFailed
from app.workflow.crm_workflow import CRMWorkflow

router = APIRouter(prefix="/api")


@router.post("/public/queries", status_code=202)
def submit_query(
    body: QuerySubmitIn,
    request: Request,
    background: BackgroundTasks,
):
    request.app.state.rate_limiter.check(request.client.host if request.client else "unknown")
    if body.website:  # honeypot tripped
        return {"ticket_number": "TCK-000000", "status": "received"}

    if not body.first_name.strip() or not body.last_name.strip():
        raise ValidationFailed("First and last name are required")
    if "@" not in body.email:
        raise ValidationFailed("A valid email address is required")
    if not body.subject.strip() or not body.message.strip():
        raise ValidationFailed("Subject and message are required")

    workflow: CRMWorkflow = request.app.state.workflow
    res = workflow.accept_query(
        first_name=body.first_name,
        last_name=body.last_name,
        email=body.email,
        phone=body.phone,
        subject=body.subject,
        message=body.message,
        company_name=body.company_name,
        category=body.category or "general",
        channel="web_form",
    )
    background.add_task(workflow.process_query_triage, res.query_id)
    return {"ticket_number": res.ticket_number, "status": "received"}


@router.post("/public/leads", status_code=202)
def submit_lead(
    body: LeadSubmitIn,
    request: Request,
    background: BackgroundTasks,
):
    request.app.state.rate_limiter.check(request.client.host if request.client else "unknown")
    if body.website:  # honeypot tripped
        return {"lead_number": "LD-000000", "status": "received"}

    if not body.first_name.strip() or not body.last_name.strip():
        raise ValidationFailed("First and last name are required")
    if "@" not in body.email:
        raise ValidationFailed("A valid email address is required")
    if not body.title.strip():
        raise ValidationFailed("Title or inquiry subject is required")

    workflow: CRMWorkflow = request.app.state.workflow
    res = workflow.accept_lead(
        first_name=body.first_name,
        last_name=body.last_name,
        email=body.email,
        phone=body.phone,
        title=body.title,
        company_name=body.company_name,
        job_title=body.job_title,
        estimated_value=body.estimated_value,
        currency=body.currency or "USD",
        notes=body.notes,
        source="web_form",
        campaign_id=body.campaign_id,
        utm_source=body.utm_source,
        utm_medium=body.utm_medium,
        utm_campaign=body.utm_campaign,
    )
    background.add_task(workflow.process_lead_scoring, res.lead_id)
    return {"lead_number": res.lead_number, "status": "received"}


def _is_safe_redirect_url(url: str | None) -> bool:
    """Allow only http(s) redirects so browsers never block with ERR_UNSAFE_REDIRECT."""
    if not url or not isinstance(url, str):
        return False
    lower = url.strip().lower()
    return lower.startswith("http://") or lower.startswith("https://")


def _build_redirect(ret_url: str, lead_number: str) -> RedirectResponse:
    separator = "&" if "?" in ret_url else "?"
    return RedirectResponse(url=f"{ret_url.strip()}{separator}lead_number={lead_number}", status_code=303)


@router.post("/public/web-to-lead")
async def web_to_lead(
    request: Request,
    background: BackgroundTasks,
):
    """-compatible Web-to-Lead endpoint.
    Accepts application/x-www-form-urlencoded, multipart/form-data, and JSON.
    Supports retURL redirection, honeypot protection, and campaign attribution.
    """
    request.app.state.rate_limiter.check(request.client.host if request.client else "unknown")

    content_type = request.headers.get("content-type", "")
    if "application/json" in content_type:
        data = await request.json()
    else:
        form = await request.form()
        data = dict(form)

    ret_url = data.get("retURL") or data.get("ret_url") or data.get("return_url")
    website = data.get("website") or data.get("honeypot") or ""

    if website:  # Spam honeypot tripped
        if _is_safe_redirect_url(ret_url):
            return RedirectResponse(url=ret_url.strip(), status_code=303)
        return {"lead_number": "LD-000000", "status": "received"}

    first_name = str(data.get("first_name") or "").strip()
    last_name = str(data.get("last_name") or "").strip()
    email = str(data.get("email") or "").strip()
    phone = str(data.get("phone") or "").strip()
    company = str(data.get("company") or data.get("company_name") or "").strip() or None
    job_title = str(data.get("title") or data.get("job_title") or "").strip() or None

    lead_title = str(data.get("lead_title") or data.get("subject") or "").strip()
    if not lead_title:
        lead_title = f"Web-to-Lead: {company or f'{first_name} {last_name}'}"

    est_val_str = data.get("estimated_value") or data.get("revenue") or None
    estimated_value = None
    if est_val_str:
        try:
            estimated_value = float(est_val_str)
        except ValueError:
            estimated_value = None

    notes = str(data.get("notes") or data.get("description") or "").strip() or None
    source = str(data.get("lead_source") or data.get("source") or "Web-to-Lead").strip()

    campaign_id = data.get("campaign_id") or data.get("Campaign_ID") or None
    form_id = data.get("form_id") or None
    utm_source = str(data.get("utm_source") or "") or None
    utm_medium = str(data.get("utm_medium") or "") or None
    utm_campaign = str(data.get("utm_campaign") or "") or None

    if not first_name or not last_name:
        raise ValidationFailed("First and last name are required")
    if "@" not in email:
        raise ValidationFailed("A valid email address is required")

    workflow: CRMWorkflow = request.app.state.workflow
    res = workflow.accept_lead(
        first_name=first_name,
        last_name=last_name,
        email=email,
        phone=phone or "+0000000000",
        title=lead_title,
        company_name=company,
        job_title=job_title,
        estimated_value=estimated_value,
        currency=str(data.get("currency") or "USD"),
        notes=notes,
        source=source,
        campaign_id=campaign_id,
        form_id=form_id,
        utm_source=utm_source,
        utm_medium=utm_medium,
        utm_campaign=utm_campaign,
    )
    background.add_task(workflow.process_lead_scoring, res.lead_id)

    if _is_safe_redirect_url(ret_url):
        return _build_redirect(str(ret_url), res.lead_number)

    return {
        "lead_number": res.lead_number,
        "lead_id": str(res.lead_id),
        "status": "received",
        "message": "Lead successfully created via Web-to-Lead",
    }


@router.get("/public/forms/{slug}")
def get_public_form(slug: str, sv: Services = Depends(get_services)):
    form = sv.marketing.get_form_by_slug(slug)
    if not form.is_active:
        raise NotFound("This form is currently paused")
    return {
        "id": str(form.id),
        "name": form.name,
        "slug": form.slug,
        "heading": form.heading,
        "submit_label": form.submit_label,
        "success_message": form.success_message,
        "fields_config": form.fields_config,
        "include_styles": form.include_styles,
        "ret_url": form.ret_url,
    }


@router.post("/public/forms/{slug}/submit")
async def submit_public_form(
    slug: str,
    request: Request,
    background: BackgroundTasks,
    sv: Services = Depends(get_services),
):
    request.app.state.rate_limiter.check(request.client.host if request.client else "unknown")
    form = sv.marketing.get_form_by_slug(slug)
    if not form.is_active:
        raise NotFound("This form is currently paused")

    content_type = request.headers.get("content-type", "")
    is_json_req = "application/json" in content_type or "application/json" in request.headers.get("accept", "")
    if "application/json" in content_type:
        data = await request.json()
    else:
        parsed_form = await request.form()
        data = dict(parsed_form)

    ret_url = data.get("retURL") or data.get("ret_url") or form.ret_url
    website = data.get("website") or data.get("honeypot") or ""
    if website:
        if not is_json_req and _is_safe_redirect_url(ret_url):
            return RedirectResponse(url=str(ret_url).strip(), status_code=303)
        return {"lead_number": "LD-000000", "status": "received", "message": form.success_message}

    first_name = str(data.get("first_name") or "").strip()
    last_name = str(data.get("last_name") or "").strip()
    email = str(data.get("email") or "").strip()
    phone = str(data.get("phone") or "").strip()
    company = str(data.get("company") or data.get("company_name") or "").strip() or None
    job_title = str(data.get("title") or data.get("job_title") or "").strip() or None
    lead_title = str(data.get("lead_title") or data.get("subject") or "").strip()
    if not lead_title:
        lead_title = f"{form.name}: {company or f'{first_name} {last_name}'}"

    est_val_str = data.get("estimated_value") or data.get("revenue") or None
    estimated_value = None
    if est_val_str:
        try:
            estimated_value = float(est_val_str)
        except ValueError:
            estimated_value = None

    notes = str(data.get("notes") or data.get("description") or "").strip() or None

    if not first_name or not last_name:
        raise ValidationFailed("First and last name are required")
    if "@" not in email:
        raise ValidationFailed("A valid email address is required")

    workflow: CRMWorkflow = request.app.state.workflow
    res = workflow.accept_lead(
        first_name=first_name,
        last_name=last_name,
        email=email,
        phone=phone or "+0000000000",
        title=lead_title,
        company_name=company,
        job_title=job_title,
        estimated_value=estimated_value,
        currency=str(data.get("currency") or "USD"),
        notes=notes,
        source=form.lead_source or "Web-to-Lead",
        campaign_id=data.get("campaign_id") or form.campaign_id,
        form_id=form.id,
        utm_source=str(data.get("utm_source") or form.utm_source or "") or None,
        utm_medium=str(data.get("utm_medium") or form.utm_medium or "") or None,
        utm_campaign=str(data.get("utm_campaign") or form.utm_campaign or "") or None,
    )
    background.add_task(workflow.process_lead_scoring, res.lead_id)

    if not is_json_req and _is_safe_redirect_url(ret_url):
        return _build_redirect(str(ret_url), res.lead_number)

    return {
        "lead_number": res.lead_number,
        "lead_id": str(res.lead_id),
        "status": "received",
        "message": form.success_message,
        "ret_url": ret_url if _is_safe_redirect_url(ret_url) else None,
    }


@router.get("/public/embed.js")
def embed_widget_js(request: Request):
    """Lightweight JS widget loader that mounts responsive LeadCRM iframes."""
    origin = str(request.base_url).rstrip("/")
    js = f"""(function() {{
  var baseUrl = "{origin}";
  var scripts = document.getElementsByTagName("script");
  for (var i = 0; i < scripts.length; i++) {{
    if (scripts[i].src && scripts[i].src.indexOf("/api/public/embed.js") !== -1) {{
      try {{
        baseUrl = new URL(scripts[i].src).origin;
      }} catch (e) {{}}
    }}
  }}
  var containers = document.querySelectorAll("[data-leadcrm-form]");
  containers.forEach(function(el) {{
    if (el.dataset.leadcrmMounted) return;
    el.dataset.leadcrmMounted = "1";
    var slug = el.getAttribute("data-leadcrm-form");
    var customBase = el.getAttribute("data-leadcrm-origin") || baseUrl;
    if (!slug) return;
    var iframe = document.createElement("iframe");
    iframe.src = customBase.replace(/\\/+$/, "") + "/embed/forms/" + encodeURIComponent(slug);
    iframe.style.width = "100%";
    iframe.style.border = "0";
    iframe.style.minHeight = "540px";
    iframe.style.background = "transparent";
    iframe.setAttribute("title", "LeadCRM Form - " + slug);
    el.innerHTML = "";
    el.appendChild(iframe);
  }});
  window.addEventListener("message", function(event) {{
    if (!event.data || event.data.type !== "leadcrm-resize") return;
    var iframes = document.querySelectorAll("iframe[src*='/embed/forms/']");
    iframes.forEach(function(frame) {{
      if (frame.contentWindow === event.source && event.data.height) {{
        frame.style.height = event.data.height + "px";
      }}
    }});
  }});
}})();
"""
    return Response(content=js, media_type="application/javascript")


@router.get("/public/queries/{ticket_number}")
def public_query_status(ticket_number: str, sv: Services = Depends(get_services)):
    query = sv.queries.get_by_ticket_number(ticket_number)
    if not query:
        raise NotFound("Ticket not found")
    return {
        "ticket_number": query.ticket_number,
        "subject": query.subject,
        "status": query.status,
        "status_label": query.status_label,
        "category_label": query.category_label,
        "created_at": query.created_at,
        "resolved_at": query.resolved_at,
    }


@router.get("/public/info")
def public_info(sv: Services = Depends(get_services)):
    s = sv.settings.snapshot()
    return {
        "company_name": s.company_name,
        "currency": s.currency,
        "support_email": s.support_email,
        "sales_email": s.sales_email,
        "sla_response_hours": s.sla_response_hours,
    }
