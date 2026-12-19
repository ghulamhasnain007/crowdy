# UX.md — Usability & Plain-Language Guide

This document defines the user experience and copywriting standards for **LeadCRM** so that non-technical sales, support, and marketing staff—as well as end customers—can use the app without decoding engineering or enterprise jargon.

## 1. Core UX Principles

1. **Plain Language First**: Write labels as a helpful colleague would speak, not like a database schema or enterprise brochure.
2. **Real Controls Over Raw Text**:
   - Booleans use checkboxes or toggle switches—never ask a user to type `"true"` or `"false"`.
   - Numeric settings use `type="number"` with sensible `min`/`max` bounds.
   - Constrained choices (currencies, stages, priorities) use `<select>` or segmented buttons.
3. **Real Metrics Only**: Dashboard cards must display real counts or revenue from the API. Never add decorative or hardcoded status cards.
4. **Human-in-the-Loop AI**:
   - Always show *why* the AI assigned a lead score or summary.
   - AI-generated replies are always **drafts** that staff can review and edit before sending.
5. **Action-First Public Pages**: Customers visiting `/` want to submit an inquiry, request a quote, or check an existing ticket—keep those flows immediate and free of bloated marketing hype.

## 2. Plain-Language Glossary (Avoid → Use)

| Avoid (Jargon / Overdone) | Use Instead |
|---|---|
| `Enterprise Lightning` / `Lightning Console` | `Workspace` / `LeadCRM` |
| `Sales Cloud` / `Service Cloud` / `Marketing Cloud` | `Sales` / `Support` / `Marketing` |
| `Customer 360` | `Contacts` |
| `Deals (Opportunities)` | `Deals` |
| `Web-to-Lead` (in primary UI) | `Website Forms` |
| `AI Copilot Triage Analysis` | `AI Summary` |
| `Detected Intent` | `Topic` |
| `Sentiment` | `Customer Tone` |
| `Generate Smart Draft` | `Draft Reply` |
| `Run AI Qualification` | `Refresh Score` |
| `AI Qualification & Scoring` | `Lead Score` |
| `Kanban` / `Table` | `Board` / `List` |
| `SLA` / `SLA Response Target` | `Response Time Goal` |
| `Omnichannel intake` | `Incoming Inquiries` |
| `retURL` | `Thank-You Page URL` |
| `utm_source` / `utm_medium` / `utm_campaign` (bare labels) | `Traffic Source` / `Channel` / `Campaign Tag` (with short examples) |
| `Honeypot` (in user-facing copy) | `Hidden spam protection` |

## 3. Form & State Standards

- **Loading States**: Short, calm copy (`Loading workspace...`, `Loading leads...`).
- **Empty States**: Explain what will appear and offer the next action (`No inquiries yet.`, `No leads match your filter.`).
- **Error & Success Notices**: Use `.notice.ok` for confirmations and `.notice.bad` for actionable errors (`role="status"` / `role="alert"`).
- **Helper Text**: Keep field hints to one short sentence explaining *what* the value does and giving an example if helpful.
- **Pipeline Changes**: Keep stages ordered and named in plain language. Provide a selectable stage control as an alternative to drag and drop, and prevent removing stages that still contain records.
- **Website Form Sharing**: Show a direct hosted link for each saved form alongside its embed options, with clear open and copy actions.
