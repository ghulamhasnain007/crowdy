# AGENTS.md — Developer & AI Agent Guide

This guide defines the architecture boundaries, AI integration conventions, and UX/copy standards for the **LeadCRM** repository.

## 1. Architecture Rules (Modular Monolith)

- **Backend**: FastAPI (`backend/app/`) organized as isolated domain modules under `backend/app/modules/`.
- **Strict Isolation**:
  - A module **never** imports another module's SQLAlchemy models, adapters, or internal services.
  - Cross-module orchestration happens **only** in `backend/app/workflow/` (`CRMWorkflow`) and `backend/app/container.py` (`Services`).
  - These rules are enforced by `backend/tests/test_boundaries.py`. Always keep it passing.
- **Ports & Adapters**: External integrations (AI, file storage, email, WhatsApp) sit behind `Protocol` ports (`ports.py`) with swappable adapters (`adapters/`).

## 2. How AI Works in This Project

- **Port & Service**: `backend/app/modules/ai/ports.py` (`AIEngine`) and `service.py` (`AIService`).
- **Adapters**:
  - `gemini` (`adapters/gemini.py`): Google Gemini via `google-genai` (`GEMINI_MODEL`, default `gemini-2.5-flash`). Uses JSON mode (`response_mime_type="application/json"`, `temperature=0`) for structured triage and lead scoring, with graceful fallbacks on failure.
  - `fake` (`adapters/fake.py`): Deterministic, keyless heuristic engine for local development and tests (`AI_PROVIDER=fake`).
- **Prompts & Grounding**: Prompts live in `backend/app/modules/ai/prompts.py`. Support triage and reply drafting inject `settings.knowledge_base` from the `settings` table.
- **Active AI Workflows**:
  1. `process_query_triage`: Background task on `POST /api/public/queries` — sets category, priority, customer tone, summary, and an initial reply draft.
  2. `generate_ai_draft`: On-demand via `POST /api/admin/queries/{query_id}/ai-draft` — drafts a reply from the conversation thread and knowledge base.
  3. `summarize_query_thread`: On-demand via `POST /api/admin/queries/{query_id}/summarize` — summarizes a query conversation thread into 3 bullet points.
  4. `process_lead_scoring`: Background task on `POST /api/public/leads`, `POST /api/public/web-to-lead`, and `POST /api/public/forms/{slug}/submit`, plus manual refresh via `POST /api/admin/leads/{lead_id}/rescore`.

## 3. UX & Copy Guardrails

Before adding or editing any UI text, labels, or settings:
- Read [`docs/UX.md`](docs/UX.md) and [`docs/Design.md`](docs/Design.md).
- **No enterprise/Salesforce/engineering jargon** in user-facing copy (e.g., avoid *Lightning*, *Sales/Service/Marketing Cloud*, *Omnichannel*, *SLA*, *Triage*, *Honeypot*, *retURL*, *true/false* text inputs).
- **Use real controls**: Booleans must use toggles/checkboxes, numbers must use `type="number"`, and enums must use `<select>` or radio/segmented controls.
- **No fake metrics**: Never render hardcoded status KPI cards (e.g., `"AI Engine: Operational"`). Every metric card must reflect live data.

## 4. Verification Commands

```powershell
# Backend module boundaries & tests
cd backend; .venv/Scripts/pytest.exe tests/test_boundaries.py -v

# Frontend TypeScript check & production build
cd frontend; npm run build
```
