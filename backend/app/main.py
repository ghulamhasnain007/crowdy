import logging
from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from app import models as _models  # noqa: F401  (registers tables)
from app.api import admin, public
from app.api.ratelimit import RateLimiter
from app.config import Config, get_config
from app.container import Adapters, Services, build_adapters
from app.db import Base, make_engine, make_session_factory
from app.errors import DomainError
from app.workflow.crm_workflow import CRMWorkflow

logging.basicConfig(level=logging.INFO)


def create_app(config: Config | None = None, adapters: Adapters | None = None, session_factory=None) -> FastAPI:
    cfg = config or get_config()
    if session_factory is None:
        engine = make_engine(cfg.database_url)
        session_factory = make_session_factory(engine)
    adapters = adapters or build_adapters(cfg)
    workflow = CRMWorkflow(session_factory, adapters, cfg)

    @asynccontextmanager
    async def lifespan(app: FastAPI):
        if cfg.auto_create_tables:
            from sqlalchemy import inspect, text

            bind = session_factory.kw["bind"]
            Base.metadata.create_all(bind)
            inspector = inspect(bind)
            if inspector.has_table("leads"):
                cols = {c["name"] for c in inspector.get_columns("leads")}
                with bind.begin() as conn:
                    if "form_id" not in cols:
                        conn.execute(text("ALTER TABLE leads ADD COLUMN form_id UUID"))
                        conn.execute(text("CREATE INDEX IF NOT EXISTS ix_leads_form_id ON leads (form_id)"))
                    if "pipeline_id" not in cols:
                        conn.execute(text("ALTER TABLE leads ADD COLUMN pipeline_id UUID"))
                        conn.execute(text("CREATE INDEX IF NOT EXISTS ix_leads_pipeline_id ON leads (pipeline_id)"))
            if inspector.has_table("deals"):
                cols = {c["name"] for c in inspector.get_columns("deals")}
                if "pipeline_id" not in cols:
                    with bind.begin() as conn:
                        conn.execute(text("ALTER TABLE deals ADD COLUMN pipeline_id UUID"))
                        conn.execute(text("CREATE INDEX IF NOT EXISTS ix_deals_pipeline_id ON deals (pipeline_id)"))
        with session_factory() as session:
            sv = Services(session, adapters, cfg)
            sv.settings.seed_defaults()
            sv.pipelines.ensure_defaults()
            sv.auth.ensure_admin(cfg.admin_email, cfg.admin_password)
            sv.commit()
        scheduler = None
        if cfg.scheduler_enabled:
            from app.scheduler import start_scheduler

            scheduler = start_scheduler(workflow, cfg)
        yield
        if scheduler:
            scheduler.shutdown(wait=False)

    app = FastAPI(title="AI Customer Relationship Management (CRM)", lifespan=lifespan)
    app.state.config, app.state.adapters = cfg, adapters
    app.state.session_factory, app.state.workflow = session_factory, workflow
    app.state.rate_limiter = RateLimiter(cfg.public_rate_limit_per_minute)

    app.add_middleware(
        CORSMiddleware,
        allow_origins=[o.strip() for o in cfg.cors_origins.split(",") if o.strip()],
        allow_methods=["*"],
        allow_headers=["*"],
    )

    @app.exception_handler(DomainError)
    async def domain_error(_: Request, exc: DomainError):
        return JSONResponse({"detail": exc.message}, status_code=exc.status_code)

    @app.get("/api/health")
    def health():
        return {"status": "ok"}

    app.include_router(public.router)
    app.include_router(admin.router)

    # Mount static frontend build if available (FastAPI Cloud & unified full-stack serving)
    backend_dist = Path(__file__).resolve().parent.parent / "dist"
    frontend_dist = Path(__file__).resolve().parent.parent.parent / "frontend" / "dist"
    dist_dir = backend_dist if backend_dist.exists() else frontend_dist

    if dist_dir.exists():
        app.frontend("/", directory=str(dist_dir), fallback="index.html")

    return app


app = create_app()

