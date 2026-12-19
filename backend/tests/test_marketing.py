def test_campaign_lifecycle_and_attribution(env):
    # 1. Create a marketing campaign
    camp_payload = {
        "name": "Q1 2026 Cloud Growth",
        "code": "CAMP-2026-Q1",
        "type": "ppc",
        "status": "active",
        "budget": 5000.0,
        "actual_cost": 2000.0,
        "expected_revenue": 25000.0,
        "utm_source": "google",
        "utm_medium": "cpc",
        "utm_campaign": "q1_cloud",
        "description": "Paid search campaign for enterprise cloud migrations",
    }
    res = env.client.post("/api/admin/campaigns", json=camp_payload, headers=env.auth)
    assert res.status_code == 201
    camp = res.json()
    assert camp["code"] == "CAMP-2026-Q1"
    assert camp["budget"] == 5000.0
    camp_id = camp["id"]

    # 2. List campaigns
    list_res = env.client.get("/api/admin/campaigns", headers=env.auth)
    assert list_res.status_code == 200
    assert len(list_res.json()["items"]) >= 1

    # 3. Submit an inbound lead tagged with the campaign code / utm_campaign
    lead_res = env.client.post(
        "/api/public/leads",
        json={
            "first_name": "Alice",
            "last_name": "Smith",
            "email": "alice.smith@enterprise.org",
            "phone": "+14155550199",
            "title": "Cloud Infrastructure Modernization",
            "company_name": "Global Retailers Ltd",
            "job_title": "VP Engineering",
            "estimated_value": 30000.0,
            "currency": "USD",
            "notes": "Looking for immediate deployment",
            "utm_campaign": "q1_cloud",
            "utm_source": "google",
            "utm_medium": "cpc",
        },
    )
    assert lead_res.status_code == 202
    lead_number = lead_res.json()["lead_number"]

    # Retrieve lead via admin
    leads = env.client.get("/api/admin/leads", headers=env.auth).json()["items"]
    target_lead = next(l for l in leads if l["lead_number"] == lead_number)
    assert target_lead["campaign_id"] == camp_id
    assert target_lead["utm_campaign"] == "q1_cloud"

    # 4. Check campaign analytics before conversion
    analytics_res = env.client.get(f"/api/admin/campaigns/{camp_id}/analytics", headers=env.auth)
    assert analytics_res.status_code == 200
    analytics = analytics_res.json()
    assert analytics["leads_count"] == 1
    assert analytics["deals_count"] == 0
    assert analytics["attributed_revenue"] == 0.0

    # 5. Convert lead to deal
    convert_res = env.client.post(
        f"/api/admin/leads/{target_lead['id']}/convert",
        json={"deal_title": "Global Retailers - Enterprise Contract", "amount": 35000.0},
        headers=env.auth,
    )
    assert convert_res.status_code == 200
    deal_data = convert_res.json()
    deal_id = deal_data["id"]
    assert deal_data["campaign_id"] == camp_id

    # 6. Check campaign analytics after conversion to won deal
    # Converting marked it won and attributed $35,000 against $2,000 actual cost
    analytics_after = env.client.get(f"/api/admin/campaigns/{camp_id}/analytics", headers=env.auth).json()
    assert analytics_after["leads_count"] == 1
    assert analytics_after["deals_count"] == 1
    assert analytics_after["attributed_revenue"] == 35000.0
    # ROI: ((35000 - 2000) / 2000) * 100 = 1650.0%
    assert analytics_after["roi_percentage"] == 1650.0
    assert analytics_after["conversion_rate"] == 100.0

    # 7. Check Marketing Overview metrics
    overview = env.client.get("/api/admin/marketing/overview", headers=env.auth).json()
    assert overview["total_campaigns"] >= 1
    assert overview["total_attributed_revenue"] >= 35000.0
    assert overview["total_leads_generated"] >= 1


def test_audience_segments(env):
    seg_payload = {
        "name": "High Value Enterprise Prospects",
        "description": "Leads with score grade Hot or estimated value > $20k",
        "filter_criteria": {
            "score_grade": "hot",
            "min_value": 20000,
        },
    }
    create_res = env.client.post("/api/admin/segments", json=seg_payload, headers=env.auth)
    assert create_res.status_code == 201
    seg = create_res.json()
    assert seg["name"] == "High Value Enterprise Prospects"
    assert seg["filter_criteria"]["score_grade"] == "hot"

    list_res = env.client.get("/api/admin/segments", headers=env.auth)
    assert list_res.status_code == 200
    assert len(list_res.json()["items"]) >= 1


def test_web_to_lead_capture(env):
    # Test -compatible HTML form submission with retURL redirect
    form_data = {
        "first_name": "Marcus",
        "last_name": "Vance",
        "email": "marcus.vance@enterprise-tech.com",
        "phone": "+16505550188",
        "company": "Enterprise Tech Corp",
        "title": "Director of IT",
        "lead_title": "Enterprise Cloud Migration Deal",
        "estimated_value": "50000",
        "lead_source": "Web-to-Lead",
        "retURL": "https://example.com/thank-you",
        "utm_source": "google_search",
        "utm_campaign": "q1_cloud",
    }
    res = env.client.post("/api/public/web-to-lead", data=form_data, follow_redirects=False)
    assert res.status_code == 303
    assert res.headers["location"].startswith("https://example.com/thank-you?lead_number=LD-")

    # Verify lead was created and scored in database
    leads = env.client.get("/api/admin/leads?q=Enterprise", headers=env.auth).json()["items"]
    assert len(leads) >= 1
    lead = leads[0]
    assert lead["title"] == "Enterprise Cloud Migration Deal"
    assert lead["source"] == "Web-to-Lead"
    assert lead["estimated_value"] == 50000.0


def test_multi_forms_and_safe_redirect(env):
    # 1. Create two distinct forms in the same organization
    f1 = env.client.post(
        "/api/admin/forms",
        headers=env.auth,
        json={
            "name": "Demo Request",
            "slug": "demo-request",
            "heading": "Book a Demo",
            "lead_source": "Demo Form",
            "utm_source": "demo_page",
        },
    )
    assert f1.status_code == 201, f1.text
    f2 = env.client.post(
        "/api/admin/forms",
        headers=env.auth,
        json={
            "name": "Partner Inquiry",
            "slug": "partner-inquiry",
            "heading": "Become a Partner",
            "lead_source": "Partner Portal",
        },
    )
    assert f2.status_code == 201, f2.text

    forms_list = env.client.get("/api/admin/forms", headers=env.auth).json()["items"]
    assert len(forms_list) >= 2

    # 2. Fetch public form config and submit a lead to demo-request
    pub = env.client.get("/api/public/forms/demo-request")
    assert pub.status_code == 200
    assert pub.json()["heading"] == "Book a Demo"

    sub = env.client.post(
        "/api/public/forms/demo-request/submit",
        json={
            "first_name": "Elena",
            "last_name": "Rostova",
            "email": "elena@partnercorp.io",
            "company": "PartnerCorp",
        },
    )
    assert sub.status_code == 200, sub.text
    assert sub.json()["lead_number"].startswith("LD-")

    # 3. Verify submission_count incremented on demo-request only
    updated_f1 = env.client.get(f"/api/admin/forms/{f1.json()['id']}", headers=env.auth).json()
    updated_f2 = env.client.get(f"/api/admin/forms/{f2.json()['id']}", headers=env.auth).json()
    assert updated_f1["submission_count"] == 1
    assert updated_f2["submission_count"] == 0

    # 4. Verify embed.js endpoint returns JavaScript
    js_res = env.client.get("/api/public/embed.js")
    assert js_res.status_code == 200
    assert "data-leadcrm-form" in js_res.text

    # 5. Verify unsafe file:// retURL does NOT issue a 303 redirect (prevents ERR_UNSAFE_REDIRECT)
    unsafe_res = env.client.post(
        "/api/public/web-to-lead",
        data={
            "first_name": "Safe",
            "last_name": "Redirect",
            "email": "safe@example.com",
            "retURL": "file:///C:/demo-site/thank-you.html",
        },
        follow_redirects=False,
    )
    assert unsafe_res.status_code == 200
    assert unsafe_res.json()["lead_number"].startswith("LD-")
