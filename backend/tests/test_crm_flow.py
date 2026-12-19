def test_submit_query_and_ai_triage(env):
    res = env.submit_query(
        first_name="Zack",
        last_name="Taylor",
        subject="Need urgent technical help with API",
        message="Our server keeps returning 500 error when uploading records. Urgent assistance needed!",
    )
    assert res.status_code == 202
    data = res.json()
    assert "ticket_number" in data
    ticket = data["ticket_number"]

    # Verify query status endpoint
    status_res = env.client.get(f"/api/public/queries/{ticket}")
    assert status_res.status_code == 200
    assert status_res.json()["ticket_number"] == ticket

    # Fetch admin query list
    list_res = env.client.get("/api/admin/queries", headers=env.auth)
    assert list_res.status_code == 200
    items = list_res.json()["items"]
    assert len(items) == 1
    query_id = items[0]["id"]

    # Process the persisted confirmation and triage jobs.
    env.workflow.process_pending_jobs()

    # Verify AI triage updated priority and sentiment
    detail_res = env.client.get(f"/api/admin/queries/{query_id}", headers=env.auth)
    assert detail_res.status_code == 200
    q = detail_res.json()["query"]
    assert q["priority"] == "urgent"
    assert q["sentiment"] == "urgent"
    assert q["ai_suggested_reply"] is not None

    # Test AI draft generation
    draft_res = env.client.post(f"/api/admin/queries/{query_id}/ai-draft", headers=env.auth)
    assert draft_res.status_code == 200
    assert "draft" in draft_res.json()

    # Staff sends a reply to the customer
    reply_res = env.client.post(
        f"/api/admin/queries/{query_id}/messages",
        headers=env.auth,
        json={"body": "We investigated and applied a patch to your instance.", "is_internal_note": False},
    )
    assert reply_res.status_code == 200
    assert reply_res.json()["sender_type"] == "agent"
    env.workflow.process_pending_jobs()

    # Verify query is now open and email was sent
    updated_q = env.client.get(f"/api/admin/queries/{query_id}", headers=env.auth).json()["query"]
    assert updated_q["status"] == "open"
    assert len(env.email.sent) >= 2  # initial confirmation + agent reply


def test_submit_lead_ai_score_and_convert(env):
    res = env.submit_lead(
        first_name="Elena",
        last_name="Rostova",
        email="elena@enterprisecloud.com",
        title="Enterprise CRM Contract",
        company_name="Enterprise Cloud Corp",
        job_title="Head of Procurement",
        estimated_value=50000,
        notes="Looking to migrate 200 agents to your platform immediately.",
    )
    assert res.status_code == 202
    data = res.json()
    assert "lead_number" in data
    lead_num = data["lead_number"]

    # Verify lead listed in admin
    list_res = env.client.get("/api/admin/leads", headers=env.auth)
    assert list_res.status_code == 200
    items = list_res.json()["items"]
    assert len(items) == 1
    lead_id = items[0]["id"]

    # Process the persisted confirmation and scoring jobs.
    env.workflow.process_pending_jobs()

    # Check scored lead
    detail_res = env.client.get(f"/api/admin/leads/{lead_id}", headers=env.auth)
    lead = detail_res.json()["lead"]
    assert lead["ai_score"] >= 80
    assert lead["score_grade"] == "hot"
    assert lead["stage"] == "new"

    # Move stage to contacted
    env.client.patch(f"/api/admin/leads/{lead_id}/stage", headers=env.auth, json={"stage": "contacted"})

    # Convert lead to deal
    convert_res = env.client.post(
        f"/api/admin/leads/{lead_id}/convert",
        headers=env.auth,
        json={"deal_title": "Enterprise Cloud 200 Seats", "amount": 50000, "currency": "USD"},
    )
    assert convert_res.status_code == 200
    deal = convert_res.json()
    assert deal["amount"] == 50000

    # Verify lead is now won
    updated_lead = env.client.get(f"/api/admin/leads/{lead_id}", headers=env.auth).json()["lead"]
    assert updated_lead["stage"] == "won"

    # Verify deal appears in deal list
    deals = env.client.get("/api/admin/deals", headers=env.auth).json()["items"]
    assert len(deals) == 1


def test_custom_lead_and_deal_pipelines(env):
    lead_defaults = env.client.get("/api/admin/pipelines?entity_type=lead", headers=env.auth).json()["items"]
    default_lead = next(pipeline for pipeline in lead_defaults if pipeline["is_default"])
    assert [stage["key"] for stage in default_lead["stages"]][:2] == ["new", "contacted"]

    lead_response = env.submit_lead(title="Custom pipeline test")
    assert lead_response.status_code == 202
    lead_number = lead_response.json()["lead_number"]
    lead = next(
        item for item in env.client.get("/api/admin/leads", headers=env.auth).json()["items"]
        if item["lead_number"] == lead_number
    )
    assert lead["pipeline_id"] == default_lead["id"]

    custom_lead_response = env.client.post(
        "/api/admin/pipelines",
        headers=env.auth,
        json={
            "entity_type": "lead",
            "name": "Partner Leads",
            "stages": [{"key": "incoming", "name": "Incoming"}, {"key": "review", "name": "In Review"}],
        },
    )
    assert custom_lead_response.status_code == 201, custom_lead_response.text
    custom_lead = custom_lead_response.json()

    moved = env.client.patch(
        f"/api/admin/leads/{lead['id']}/stage",
        headers=env.auth,
        json={"stage": "review", "pipeline_id": custom_lead["id"]},
    )
    assert moved.status_code == 200, moved.text
    assert moved.json()["pipeline_id"] == custom_lead["id"]
    assert moved.json()["stage"] == "review"

    renamed_pipeline_response = env.client.patch(
        f"/api/admin/pipelines/{custom_lead['id']}",
        headers=env.auth,
        json={
            "name": "Partner Leads",
            "stages": [{"key": "review", "name": "Reviewing"}, {"key": "incoming", "name": "Incoming"}],
        },
    )
    assert renamed_pipeline_response.status_code == 200, renamed_pipeline_response.text
    assert renamed_pipeline_response.json()["stages"][0]["name"] == "Reviewing"

    leads_in_custom_pipeline = env.client.get(
        f"/api/admin/leads?pipeline_id={custom_lead['id']}",
        headers=env.auth,
    ).json()["items"]
    assert [item["id"] for item in leads_in_custom_pipeline] == [lead["id"]]

    blocked_stage_removal = env.client.patch(
        f"/api/admin/pipelines/{custom_lead['id']}",
        headers=env.auth,
        json={"name": "Partner Leads", "stages": [{"key": "incoming", "name": "Incoming"}]},
    )
    assert blocked_stage_removal.status_code == 422
    assert "Move records out" in blocked_stage_removal.json()["detail"]

    default_deals = env.client.get("/api/admin/pipelines?entity_type=deal", headers=env.auth).json()["items"]
    default_deal = next(pipeline for pipeline in default_deals if pipeline["is_default"])
    converted = env.client.post(
        f"/api/admin/leads/{lead['id']}/convert",
        headers=env.auth,
        json={"deal_title": "Partner agreement"},
    )
    assert converted.status_code == 200, converted.text
    deal = converted.json()
    assert deal["pipeline_id"] == default_deal["id"]

    custom_deal_response = env.client.post(
        "/api/admin/pipelines",
        headers=env.auth,
        json={
            "entity_type": "deal",
            "name": "Partner Deals",
            "stages": [{"key": "qualifying", "name": "Qualifying"}, {"key": "signed", "name": "Signed"}],
        },
    )
    assert custom_deal_response.status_code == 201, custom_deal_response.text
    custom_deal = custom_deal_response.json()
    moved_deal = env.client.patch(
        f"/api/admin/deals/{deal['id']}/stage",
        headers=env.auth,
        json={"stage": "signed", "pipeline_id": custom_deal["id"]},
    )
    assert moved_deal.status_code == 200, moved_deal.text
    assert moved_deal.json()["stage"] == "signed"
    assert moved_deal.json()["pipeline_id"] == custom_deal["id"]

    # Verify lead remained in its custom pipeline after conversion
    reloaded_lead = env.client.get(f"/api/admin/leads/{lead['id']}", headers=env.auth).json()["lead"]
    assert reloaded_lead["pipeline_id"] == custom_lead["id"]

    # Verify stage_counts are returned for pipelines
    lead_pipelines = env.client.get("/api/admin/pipelines?entity_type=lead", headers=env.auth).json()["items"]
    assert len(lead_pipelines) == 2
    refreshed_custom_lead = next(p for p in lead_pipelines if p["id"] == custom_lead["id"])
    assert refreshed_custom_lead["stage_counts"]["review"] == 1

    # Verify default pipeline and non-empty custom pipeline cannot be deleted
    del_default = env.client.delete(f"/api/admin/pipelines/{default_lead['id']}", headers=env.auth)
    assert del_default.status_code == 422
    del_in_use = env.client.delete(f"/api/admin/pipelines/{custom_lead['id']}", headers=env.auth)
    assert del_in_use.status_code == 422

    # Move lead back to default pipeline, then delete empty custom pipeline
    env.client.patch(
        f"/api/admin/leads/{lead['id']}/stage",
        headers=env.auth,
        json={"stage": "new", "pipeline_id": default_lead["id"]},
    )
    del_empty = env.client.delete(f"/api/admin/pipelines/{custom_lead['id']}", headers=env.auth)
    assert del_empty.status_code == 204


def test_customer_360_view(env):
    # Submit both query and lead for same email
    env.submit_query(first_name="Marcus", last_name="Vance", email="marcus@global.com", subject="Question")
    env.submit_lead(first_name="Marcus", last_name="Vance", email="marcus@global.com", title="Contract Inquiry")

    contacts = env.client.get("/api/admin/contacts", headers=env.auth).json()["items"]
    assert len(contacts) == 1
    contact_id = contacts[0]["id"]

    # Load 360 profile
    profile = env.client.get(f"/api/admin/contacts/{contact_id}", headers=env.auth).json()
    assert profile["contact"]["email"] == "marcus@global.com"
    assert len(profile["queries"]) == 1
    assert len(profile["leads"]) == 1
    assert len(profile["activities"]) >= 1


def test_tasks_and_activities(env):
    env.submit_query(first_name="Alice", last_name="Brown", email="alice@test.com", subject="Billing")
    contact_id = env.client.get("/api/admin/contacts", headers=env.auth).json()["items"][0]["id"]

    # Log task
    act_res = env.client.post(
        "/api/admin/activities",
        headers=env.auth,
        json={
            "contact_id": contact_id,
            "type": "task",
            "summary": "Call customer regarding payment issue",
        },
    )
    assert act_res.status_code == 200
    act_id = act_res.json()["id"]

    # Check tasks list
    tasks = env.client.get("/api/admin/tasks", headers=env.auth).json()["items"]
    assert len(tasks) == 1
    assert tasks[0]["is_completed"] is False

    # Mark done
    env.client.patch(f"/api/admin/activities/{act_id}/done", headers=env.auth)
    tasks_done = env.client.get("/api/admin/tasks", headers=env.auth).json()["items"]
    assert len(tasks_done) == 0


def test_dashboard_summary(env):
    env.submit_query(subject="Inquiry 1")
    env.submit_lead(title="Lead 1")
    summary = env.client.get("/api/admin/summary", headers=env.auth).json()
    assert "queries" in summary
    assert "leads" in summary
    assert "deals" in summary


def test_auth_signup_and_login(env):
    res = env.client.post(
        "/api/auth/register",
        json={"email": "newuser@example.com", "password": "securepassword123", "role": "agent"},
    )
    assert res.status_code == 201
    data = res.json()
    assert "token" in data
    assert data["user"]["email"] == "newuser@example.com"
    assert data["user"]["role"] == "agent"

    # Verify user can access me endpoint with new token
    me_res = env.client.get("/api/auth/me", headers={"Authorization": f"Bearer {data['token']}"})
    assert me_res.status_code == 200
    assert me_res.json()["email"] == "newuser@example.com"
