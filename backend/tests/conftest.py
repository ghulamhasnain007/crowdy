import pytest
from fastapi.testclient import TestClient

from app.config import Config
from app.container import Adapters
from app.db import Base, make_engine, make_session_factory
from app.main import create_app
from app.modules.ai.adapters.fake import FakeAIEngine
from app.modules.documents.adapters.local import LocalStorage


class Recorder:
    def __init__(self):
        self.sent: list[tuple] = []
        self.fail = False

    def send(self, *args):
        if self.fail:
            raise RuntimeError("provider down")
        self.sent.append(args)
        return f"id-{len(self.sent)}"


class CRMEnv:
    def __init__(self, client, app, email, whatsapp, ai):
        self.client, self.app, self.email, self.whatsapp, self.ai = client, app, email, whatsapp, ai
        self.workflow = app.state.workflow
        self.session_factory = app.state.session_factory
        self.n = 0
        login_res = client.post(
            "/api/auth/login", json={"email": "admin@example.com", "password": "password123"}
        ).json()
        self.token = login_res["token"]
        self.auth = {"Authorization": f"Bearer {self.token}"}

    def submit_query(
        self,
        first_name="Sara",
        last_name="Ahmed",
        email=None,
        phone="+1234567890",
        subject="Enterprise Solution Inquiry",
        message="We are interested in pricing and implementation for 50 licenses.",
        company_name="Acme Corp",
        category="sales",
    ):
        self.n += 1
        return self.client.post(
            "/api/public/queries",
            json={
                "first_name": first_name,
                "last_name": last_name,
                "email": email or f"sara{self.n}@acme.com",
                "phone": phone,
                "subject": subject,
                "message": message,
                "company_name": company_name,
                "category": category,
            },
        )

    def submit_lead(
        self,
        first_name="John",
        last_name="Doe",
        email=None,
        phone="+1987654321",
        title="CRM Cloud Migration",
        company_name="TechStart Inc",
        job_title="CTO",
        estimated_value=15000,
        currency="USD",
        notes="High urgency project slated for Q3.",
    ):
        self.n += 1
        return self.client.post(
            "/api/public/leads",
            json={
                "first_name": first_name,
                "last_name": last_name,
                "email": email or f"john{self.n}@techstart.com",
                "phone": phone,
                "title": title,
                "company_name": company_name,
                "job_title": job_title,
                "estimated_value": estimated_value,
                "currency": currency,
                "notes": notes,
            },
        )


@pytest.fixture
def env(tmp_path):
    cfg = Config(
        database_url="sqlite://",
        scheduler_enabled=False,
        notify_retry_delays="0,0,0",
        admin_email="admin@example.com",
        admin_password="password123",
        storage_dir=str(tmp_path / "files"),
        public_rate_limit_per_minute=1000,
        jwt_secret="test-secret-that-is-long-enough-for-hs256",
    )
    engine = make_engine(cfg.database_url)
    Base.metadata.create_all(engine)
    sf = make_session_factory(engine)
    email, whatsapp, ai = Recorder(), Recorder(), FakeAIEngine()
    adapters = Adapters(LocalStorage(cfg.storage_dir), ai, email, whatsapp)
    app = create_app(cfg, adapters, sf)
    with TestClient(app) as client:
        yield CRMEnv(client, app, email, whatsapp, ai)
