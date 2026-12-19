"""
Seed script to populate realistic enterprise demo data across all CRM modules:
- Campaigns & Attribution
- Contacts
- Leads & AI Scores
- Deals (Opportunities)
- Inquiries & Support Cases
- Activities & Tasks
"""
import sys
from datetime import datetime, timedelta, timezone
from decimal import Decimal
from pathlib import Path

# Ensure backend root is on sys.path
backend_dir = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(backend_dir))

from app.config import Config
from app.container import build_adapters, Services
from app.db import make_engine, make_session_factory
from app.shared.enums import (
    CampaignStatus,
    CampaignType,
    DealStage,
    LeadStage,
    QueryPriority,
    QueryStatus,
    Role,
)


def seed():
    cfg = Config()
    engine = make_engine(cfg.database_url)
    session_factory = make_session_factory(engine)

    with session_factory() as session:
        adapters = build_adapters(cfg)
        sv = Services(session, adapters, cfg)

        print("[1/6] Ensuring admin user...")
        sv.auth.ensure_admin(cfg.admin_email or "admin@example.com", cfg.admin_password or "admin1234")
        session.flush()

        print("[2/6] Seeding marketing campaigns...")
        now = datetime.now(timezone.utc)
        campaigns_data = [
            {
                "name": "Q1 Enterprise Cloud Growth",
                "code": "CAMP-CLOUD-Q1",
                "type": CampaignType.PPC,
                "status": CampaignStatus.ACTIVE,
                "budget": Decimal("15000.00"),
                "actual_cost": Decimal("8200.00"),
                "expected_revenue": Decimal("95000.00"),
                "utm_source": "google",
                "utm_medium": "cpc",
                "utm_campaign": "cloud_growth",
                "description": "Targeted enterprise search and display campaign for hybrid cloud infrastructure.",
            },
            {
                "name": "Global SaaS Leadership Summit",
                "code": "CAMP-SUMMIT-26",
                "type": CampaignType.EVENT,
                "status": CampaignStatus.ACTIVE,
                "budget": Decimal("25000.00"),
                "actual_cost": Decimal("21500.00"),
                "expected_revenue": Decimal("140000.00"),
                "utm_source": "summit",
                "utm_medium": "sponsor",
                "utm_campaign": "enterprise_summit",
                "description": "Executive sponsor booth, keynote presentation, and VIP networking lounge.",
            },
            {
                "name": "Inbound Technical Content Engine",
                "code": "CAMP-CONTENT-26",
                "type": CampaignType.EMAIL,
                "status": CampaignStatus.ACTIVE,
                "budget": Decimal("6000.00"),
                "actual_cost": Decimal("4100.00"),
                "expected_revenue": Decimal("48000.00"),
                "utm_source": "organic",
                "utm_medium": "blog",
                "utm_campaign": "seo_inbound",
                "description": "Deep-dive technical whitepapers on autonomous revenue architectures.",
            },
            {
                "name": "Executive B2B LinkedIn Outreach",
                "code": "CAMP-LI-OUTREACH",
                "type": CampaignType.SOCIAL,
                "status": CampaignStatus.ACTIVE,
                "budget": Decimal("8500.00"),
                "actual_cost": Decimal("6400.00"),
                "expected_revenue": Decimal("62000.00"),
                "utm_source": "linkedin",
                "utm_medium": "sponsored",
                "utm_campaign": "b2b_outreach",
                "description": "Sponsored InMail and thought leadership carousels targeting RevOps leaders.",
            },
        ]

        camp_map = {}
        for c in campaigns_data:
            existing = sv.marketing.find_by_utm_or_code(None, code=c["code"])
            if not existing:
                camp = sv.marketing.create_campaign(
                    name=c["name"],
                    code=c["code"],
                    type=c["type"],
                    status=c["status"],
                    budget=c["budget"],
                    actual_cost=c["actual_cost"],
                    expected_revenue=c["expected_revenue"],
                    utm_source=c["utm_source"],
                    utm_medium=c["utm_medium"],
                    utm_campaign=c["utm_campaign"],
                    description=c["description"],
                )
                camp_map[c["code"]] = camp.id
            else:
                camp_map[c["code"]] = existing.id

        print("[3/6] Seeding customer contacts...")
        contacts_data = [
            ("Elena", "Rostova", "elena.rostova@fintechdynamics.com", "+1 415 555 0144", "FinTech Dynamics Corp", "VP Product Operations"),
            ("Marcus", "Vance", "marcus.vance@apexinnovations.io", "+1 206 555 0192", "Apex Innovations", "Chief Technology Officer"),
            ("Sarah", "Jenkins", "sarah.j@hyperscaleglobal.com", "+1 650 555 0178", "HyperScale Global", "Head of Revenue Operations"),
            ("David", "Kim", "david.kim@beaconretail.com", "+1 312 555 0135", "Beacon Retail Labs", "Director of IT Systems"),
            ("Carlos", "Mendez", "cmendez@nexuslogistics.org", "+1 713 555 0188", "Nexus Logistics", "VP Engineering"),
            ("Amanda", "Chen", "amanda.chen@vertexmedia.net", "+1 212 555 0163", "Vertex Media Group", "Chief Architect"),
        ]

        contact_map = {}
        for fn, ln, em, ph, comp, title in contacts_data:
            c = sv.contacts.upsert_contact(
                first_name=fn,
                last_name=ln,
                email=em,
                phone=ph,
                company_name=comp,
                job_title=title,
                source="Enterprise Inbound",
            )
            contact_map[em] = c.id

        print("[4/6] Seeding leads with AI qualification scores...")
        leads_data = [
            {
                "first_name": "Elena",
                "last_name": "Rostova",
                "email": "elena.rostova@fintechdynamics.com",
                "phone": "+1 415 555 0144",
                "title": "FinTech Hybrid Cloud Modernization",
                "company_name": "FinTech Dynamics Corp",
                "job_title": "VP Product Operations",
                "estimated_value": Decimal("45000.00"),
                "notes": "Looking to migrate core transaction pipelines. Executive board approved Q2 budget.",
                "stage": LeadStage.QUALIFIED,
                "ai_score": 94,
                "score_grade": "Grade A",
                "score_rationale": "High intent: Enterprise budget confirmed ($45k), C-level engagement, 30-day decision horizon.",
                "campaign_id": camp_map.get("CAMP-CLOUD-Q1"),
                "utm_source": "google",
                "utm_medium": "cpc",
                "utm_campaign": "cloud_growth",
            },
            {
                "first_name": "Marcus",
                "last_name": "Vance",
                "email": "marcus.vance@apexinnovations.io",
                "phone": "+1 206 555 0192",
                "title": "Autonomous Revenue Workflow Architecture",
                "company_name": "Apex Innovations",
                "job_title": "Chief Technology Officer",
                "estimated_value": Decimal("28000.00"),
                "notes": "Requires live demonstration of Web-to-Lead and automated lead scoring API.",
                "stage": LeadStage.CONTACTED,
                "ai_score": 86,
                "score_grade": "Grade B",
                "score_rationale": "Strong technical qualification with established engineering requirements.",
                "campaign_id": camp_map.get("CAMP-SUMMIT-26"),
                "utm_source": "summit",
                "utm_medium": "sponsor",
                "utm_campaign": "enterprise_summit",
            },
            {
                "first_name": "David",
                "last_name": "Kim",
                "email": "david.kim@beaconretail.com",
                "phone": "+1 312 555 0135",
                "title": "Omnichannel Service Cloud Ticket Dispatch",
                "company_name": "Beacon Retail Labs",
                "job_title": "Director of IT Systems",
                "estimated_value": Decimal("55000.00"),
                "notes": "Transitioning 120 customer support seats from legacy Zendesk instance.",
                "stage": LeadStage.NEW,
                "ai_score": 92,
                "score_grade": "Grade A",
                "score_rationale": "Sub-1.2s AI triage detected urgent need for omnichannel SLA ticketing and high volume seat count.",
                "campaign_id": camp_map.get("CAMP-CONTENT-26"),
                "utm_source": "organic",
                "utm_medium": "blog",
                "utm_campaign": "seo_inbound",
            },
            {
                "first_name": "Amanda",
                "last_name": "Chen",
                "email": "amanda.chen@vertexmedia.net",
                "phone": "+1 212 555 0163",
                "title": "SOC 2 Type II Security & Compliance Expansion",
                "company_name": "Vertex Media Group",
                "job_title": "Chief Architect",
                "estimated_value": Decimal("65000.00"),
                "notes": "Needs rigorous role-based permission boundaries and dual database PostgreSQL capability.",
                "stage": LeadStage.QUALIFIED,
                "ai_score": 88,
                "score_grade": "Grade B",
                "score_rationale": "Qualified enterprise prospect with strict compliance timeline.",
                "campaign_id": camp_map.get("CAMP-SUMMIT-26"),
                "utm_source": "summit",
                "utm_medium": "sponsor",
                "utm_campaign": "enterprise_summit",
            },
            {
                "first_name": "Carlos",
                "last_name": "Mendez",
                "email": "cmendez@nexuslogistics.org",
                "phone": "+1 713 555 0188",
                "title": "Automated Web-to-Lead Ingestion Endpoint",
                "company_name": "Nexus Logistics",
                "job_title": "VP Engineering",
                "estimated_value": Decimal("18500.00"),
                "notes": "Evaluating anti-spam honeypot and multi-channel campaign attribution.",
                "stage": LeadStage.NEW,
                "ai_score": 74,
                "score_grade": "Grade C",
                "score_rationale": "Standard developer exploration with early-stage exploratory inquiry.",
                "campaign_id": camp_map.get("CAMP-CLOUD-Q1"),
                "utm_source": "google",
                "utm_medium": "cpc",
                "utm_campaign": "cloud_growth",
            },
        ]

        lead_map = {}
        for ld in leads_data:
            contact_id = contact_map[ld["email"]]
            lead = sv.leads.create_lead(
                contact_id=contact_id,
                title=ld["title"],
                source="Web-to-Lead",
                estimated_value=ld["estimated_value"],
                currency="USD",
                notes=ld["notes"],
                campaign_id=ld["campaign_id"],
                utm_source=ld["utm_source"],
                utm_medium=ld["utm_medium"],
                utm_campaign=ld["utm_campaign"],
            )
            # Update stage and score
            sv.leads.record_ai_score(
                lead.id,
                score=ld["ai_score"],
                score_grade=ld["score_grade"],
                rationale=ld["score_rationale"],
                suggested_stage=ld["stage"],
            )
            sv.leads.update_stage(lead.id, ld["stage"])
            lead_map[ld["title"]] = lead.id

        print("[5/6] Seeding deals and opportunities...")
        deals_data = [
            {
                "contact_email": "sarah.j@hyperscaleglobal.com",
                "title": "HyperScale Global Revenue Cloud Contract",
                "stage": DealStage.WON,
                "amount": Decimal("120000.00"),
                "probability": 100,
                "campaign_code": "CAMP-LI-OUTREACH",
                "expected_close_date": now - timedelta(days=5),
            },
            {
                "contact_email": "elena.rostova@fintechdynamics.com",
                "title": "FinTech Dynamics Cloud Modernization License",
                "stage": DealStage.NEGOTIATION,
                "amount": Decimal("45000.00"),
                "probability": 80,
                "campaign_code": "CAMP-CLOUD-Q1",
                "expected_close_date": now + timedelta(days=14),
            },
            {
                "contact_email": "david.kim@beaconretail.com",
                "title": "Beacon Retail Support Cloud Rollout",
                "stage": DealStage.PROPOSAL,
                "amount": Decimal("55000.00"),
                "probability": 60,
                "campaign_code": "CAMP-CONTENT-26",
                "expected_close_date": now + timedelta(days=30),
            },
            {
                "contact_email": "amanda.chen@vertexmedia.net",
                "title": "Vertex Media Enterprise Architecture License",
                "stage": DealStage.DISCOVERY,
                "amount": Decimal("65000.00"),
                "probability": 40,
                "campaign_code": "CAMP-SUMMIT-26",
                "expected_close_date": now + timedelta(days=45),
            },
            {
                "contact_email": "marcus.vance@apexinnovations.io",
                "title": "Apex Innovations Workflow Automation Pilot",
                "stage": DealStage.PROPOSAL,
                "amount": Decimal("28000.00"),
                "probability": 50,
                "campaign_code": "CAMP-SUMMIT-26",
                "expected_close_date": now + timedelta(days=21),
            },
        ]

        for dl in deals_data:
            contact_id = contact_map[dl["contact_email"]]
            camp_id = camp_map.get(dl["campaign_code"])
            deal = sv.deals.create_deal(
                contact_id=contact_id,
                title=dl["title"],
                campaign_id=camp_id,
                amount=dl["amount"],
                currency="USD",
                probability=dl["probability"],
                expected_close_date=dl["expected_close_date"],
            )
            sv.deals.update_stage(deal.id, dl["stage"])

        print("[6/6] Seeding support inquiries & ticketing...")
        queries_data = [
            {
                "email": "elena.rostova@fintechdynamics.com",
                "subject": "Urgent: Webhook rate limit configuration for multi-region clusters",
                "category": "technical",
                "priority": QueryPriority.URGENT,
                "status": QueryStatus.OPEN,
                "sentiment": "urgent",
                "channel": "web",
                "message": "Our production ingest cluster is experiencing 429 throttling spikes during peak hour traffic. Need immediate whitelist adjustment.",
                "ai_reply": "We have reviewed your request. You can increase `public_rate_limit_per_minute` in `.env` or assign dedicated API tokens for bypass.",
            },
            {
                "email": "marcus.vance@apexinnovations.io",
                "subject": "Assistance with custom CSS for embedded Web-to-Lead forms",
                "category": "onboarding",
                "priority": QueryPriority.HIGH,
                "status": QueryStatus.OPEN,
                "sentiment": "neutral",
                "channel": "web",
                "message": "We generated the HTML form in Setup > Web-to-Lead. Can we customize the input radius and brand color tokens to match our design system?",
                "ai_reply": "Yes! The generated HTML includes clean scoped CSS classes (`.lead-form-container`, `.lead-form-group`) that can be overridden.",
            },
            {
                "email": "david.kim@beaconretail.com",
                "subject": "Documentation request: Enterprise SLA guarantees and omnichannel routing",
                "category": "billing",
                "priority": QueryPriority.MEDIUM,
                "status": QueryStatus.RESOLVED,
                "sentiment": "positive",
                "channel": "email",
                "message": "Could your team share the standard 4-hour SLA response documentation for our compliance audit?",
                "ai_reply": "Certainly! Our standard SLA response target is 4 hours across email, WhatsApp, and API channels with automated escalation.",
            },
            {
                "email": "amanda.chen@vertexmedia.net",
                "subject": "Inquiry regarding PostgreSQL migration scripts and schema governance",
                "category": "security",
                "priority": QueryPriority.HIGH,
                "status": QueryStatus.PENDING,
                "sentiment": "neutral",
                "channel": "whatsapp",
                "message": "Confirming whether the Alembic version tree supports automated rollback during zero-downtime blue/green deployment.",
                "ai_reply": "All Alembic revisions (including `0003_marketing_schema` and `sync_models`) include comprehensive `downgrade()` routines.",
            },
        ]

        for q in queries_data:
            contact_id = contact_map[q["email"]]
            query, _ = sv.queries.create_query(
                contact_id=contact_id,
                subject=q["subject"],
                initial_message=q["message"],
                category=q["category"],
                priority=q["priority"],
                channel=q["channel"],
            )
            sv.queries.update_priority(query.id, q["priority"])
            sv.queries.update_status(query.id, q["status"])
            sv.queries.record_ai_triage(
                query.id,
                category=q["category"],
                priority=q["priority"].value if hasattr(q["priority"], "value") else str(q["priority"]),
                sentiment=q["sentiment"],
                ai_metadata={},
                suggested_reply=q["ai_reply"],
            )

        # Seed activities
        for c_email, c_id in contact_map.items():
            sv.activities.log(
                contact_id=c_id,
                type="task",
                summary=f"Quarterly Business Review with {c_email.split('@')[1]} leadership team",
                detail="Review customer health score, SLA performance, and upcoming expansion opportunities.",
                due_at=now + timedelta(days=7),
            )

        sv.commit()
        print("[OK] Enterprise demo data seeded successfully!")


if __name__ == "__main__":
    seed()
