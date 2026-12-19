# AI-Powered Customer Relationship Management (CRM)

FastAPI modular monolith + React (Vite + TypeScript). Manage leads, customer inquiries & ticketing, deals, and activities with AI capabilities powered by Google Gemini (intent classification, AI Copilot reply drafts, and automated lead scoring).

See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for the design, module boundaries, and ERD.

## Features

- **Customer Inquiries & Ticketing Inbox**: Omnichannel message threads with automatic AI triage (category, priority, sentiment detection) and SLA response tracking.
- **AI Copilot**: One-click contextual draft response generator grounded in your company's knowledge base and conversation history.
- **Leads Pipeline**: Visual Kanban board and table views with automated AI qualification and lead scoring (0–100, Hot/Warm/Cold) and one-click Deal conversion.
- **Customer 360 View**: Consolidated customer profile showing linked tickets, sales leads, revenue deals, and activity interaction timelines (calls, notes, tasks, emails).
- **Sales Deals & Revenue Tracking**: Pipeline stages (`Discovery` → `Proposal` → `Negotiation` → `Closed Won` / `Lost`) with probability and revenue metrics.
- **Public Customer Portal**: Public web forms for submitting inquiries and leads, plus a real-time ticket reference tracker (`TCK-xxxxxx`).

## Run Locally (No API keys needed)

```bash
# backend
cd backend
python -m venv .venv && source .venv/bin/activate    # On Windows: .venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env            # set DATABASE_URL=sqlite:///./dev.db and AUTO_CREATE_TABLES=true
uvicorn app.main:create_app --factory --reload

# frontend (second terminal)
cd frontend && npm install && npm run dev      # http://localhost:5173
```

Staff sign in: `/admin` with `ADMIN_EMAIL` / `ADMIN_PASSWORD` from `.env`.

With `AI_PROVIDER=fake`, the AI Copilot runs offline and keyless, generating realistic triages and drafts for instant local demonstration.

## Embedded Form Demo Site

To demonstrate embedding the CRM Web-to-Lead form on an external third-party website, serve `demo-site/` on port `3000`:

```bash
python -m http.server 3000 --directory demo-site   # http://localhost:3000
```

See [demo-site/README.md](demo-site/README.md) for the full walkthrough.

## Docker (PostgreSQL)

```bash
cp backend/.env.example backend/.env
docker compose up --build               # site and admin on http://localhost:8080
```

The backend container runs `alembic upgrade head` on start.
For deployments outside Docker, run `cd backend && alembic upgrade head` before starting the backend. The application does not create or patch production tables at startup.
PostgreSQL is the supported deployment database; SQLite remains available for isolated tests.

## Tests

```bash
cd backend && pytest        # Module boundaries and end-to-end CRM workflows
cd frontend && npm run build   # TypeScript check & production Vite build
```

## Going Live Checklist

- Set `AI_PROVIDER=gemini`, `GEMINI_API_KEY`, and `GEMINI_MODEL=gemini-2.5-flash`.
- Set `EMAIL_PROVIDER=smtp` for real customer email delivery.
- Set `WHATSAPP_PROVIDER=twilio` for Phase 2 WhatsApp integration.
- Replace `JWT_SECRET`, admin credentials, and `PUBLIC_APP_URL`.
