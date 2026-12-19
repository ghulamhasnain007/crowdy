# Architecture: AI-Powered Customer Relationship Management (CRM)

Diagrams: [`architecture.mermaid`](architecture.mermaid) and [`erd.mermaid`](erd.mermaid).

## Overview & Decisions

| Area | Decision |
|---|---|
| Shape | Modular monolith, one deployable FastAPI app, one database (SQLite dev / PostgreSQL prod) |
| Frontend | React + Vite + TypeScript. Public contact & query portal at `/`, staff CRM workspace at `/admin` |
| AI Engine | Gemini 2.5 Flash behind an `AIEngine` port (JSON mode). A `fake` adapter runs offline and tests without an API key |
| Queries & Ticketing | Omnichannel ticket threads, SLA response tracking, priority & sentiment detection, AI Copilot response drafting |
| Leads Pipeline | Multi-channel lead capture, automated AI qualification & scoring (0–100, Hot/Warm/Cold), conversion to Deals |
| Customer 360 | Centralized contact directory consolidating inquiries, leads, deals, and activity interaction timelines |
| Architecture Guardrails | Strict module boundaries enforced by `tests/test_boundaries.py` |

## Module Ownership & Rules

| Module | Owns | Public Interface |
|---|---|---|
| `contacts` | `contacts` table (profiles, companies, preferences) | `ContactsService` |
| `queries` | `queries`, `query_messages` (tickets, conversation threads, SLAs) | `QueriesService` |
| `leads` | `leads` (sales pipeline, AI scoring, qualification, UTM attribution) | `LeadsService` |
| `deals` | `deals` (revenue opportunities, stages, probability, campaign attribution) | `DealsService` |
| `marketing` | `campaigns`, `campaign_members`, `audience_segments` (UTM tracking, ROI, segmentation) | `MarketingService` |
| `activities` | `activities` (notes, calls, meetings, tasks) | `ActivitiesService` |
| `ai` | No tables; `AIEngine` port, prompts, response parsing | `AIService` |
| `notifications` | `notifications` (email and WhatsApp ports, templates) | `NotificationsService` |
| `settings` | `settings` table (typed snapshot, knowledge base for AI Copilot) | `SettingsService.snapshot()` |
| `audit` | `audit_logs` table (system events, telemetry) | `AuditService` |
| `auth` | `users` table (JWT, roles: admin, agent) | `AuthService` |

1. **Isolation**: A module never reads or writes another module's tables.
2. **No Sideways Imports**: Modules never import each other directly. Only `app/workflow/` and `app/container.py` combine them.
3. **Pure Ports & Adapters**: External dependencies (AI, storage, email, WhatsApp) sit behind protocol ports. Swapping an adapter requires zero domain changes.

## Workflows

- **`QueryWorkflow`**:
  1. Customer submits query at `/api/public/queries` (or external API).
  2. Contact is upserted, query ticket is created, immediate acknowledgment email is sent.
  3. Background task triggers AI Triage: categorizes query, assigns priority, analyzes sentiment, and generates an initial AI response draft.
  4. Agent opens the ticket in the Inbox, clicks "Generate Smart Draft" to review the contextual reply, edits if desired, and clicks "Send Reply" (dispatches email).
- **`LeadWorkflow`**:
  1. Lead captured via `/api/public/leads` with title, budget, requirements, and optional UTM tags (`utm_source`, `utm_medium`, `utm_campaign`).
  2. Contact is upserted, lead is registered, campaign attribution is linked, and confirmation is sent.
  3. Background task triggers AI Lead Scoring: evaluates business fit, assigns score (0-100), qualification grade (Grade A / Grade B / Grade C), rationale, and next best action.
  4. Agent tracks lead across Kanban pipeline and converts qualified prospects into Deals in one click.
- **`MarketingAttributionWorkflow`**:
  1. Marketing teams create campaigns with budget, spend, and tracking codes at `/admin/campaigns`.
  2. Inbound leads from ads or landing pages matching UTM parameters are automatically attributed.
  3. When an agent converts an attributed lead into a Deal and marks it Closed Won, the full deal value credits the campaign's attributed revenue, calculating conversion rate and ROI % in real time.
