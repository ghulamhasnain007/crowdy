# Design.md — Visual & UI Design System

This document captures the visual tokens, layout structure, and component conventions used in `frontend/src/styles.css` and `frontend/src/pages/`.

## 1. Color Palette (`:root` CSS Variables)

| Token | Hex | Usage |
|---|---|---|
| `--bg-app` | `#f8fafc` | Main workspace and public page background |
| `--bg-card` | `#ffffff` | Cards, panels, modals, inbox panes |
| `--bg-subtle` | `#f1f5f9` | Table headers, subtle containers |
| `--border` / `--border-strong` | `#e2e8f0` / `#cbd5e1` | Card borders, dividers, form inputs |
| `--text-primary` | `#0f172a` | Headings, primary body text |
| `--text-secondary` | `#475569` | Secondary labels |
| `--text-muted` | `#64748b` | Hints, timestamps, metadata |
| `--primary` / `--primary-hover` | `#0f766e` / `#115e59` | Primary buttons, active links, focus rings |
| `--primary-light` / `--primary-border` | `#f0fdfa` / `#ccfbf1` | AI summary banners, agent reply bubbles |
| `--sidebar-bg` / `--sidebar-border` | `#0f172a` / `#1e293b` | Admin dark left navigation sidebar |

### Semantic Badges & Pills
- **Success / Hot Lead (`grade-a`, `.ok`)**: `#ecfdf5` bg, `#065f46` text, `#a7f3d0` border.
- **Warning / Warm Lead (`grade-b`, `.warn`)**: `#fffbeb` bg, `#92400e` text, `#fde68a` border.
- **Neutral / Cold Lead (`grade-c`, `.neutral`)**: `#f1f5f9` bg, `#475569` text, `#cbd5e1` border.
- **Danger / Urgent (`.bad`)**: `#fff1f2` bg, `#9f1239` text, `#fecdd3` border.

## 2. Typography & Spacing

- **Sans**: `"Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif` (`15px` base, `1.5` line-height).
- **Mono**: `ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace` (used for ticket numbers `TCK-xxxxxx`, lead numbers `LD-xxxxxx`, and embed code).
- **Headings**: `h1` (`1.75rem`), `h2` (`1.35rem`), `h3` (`1.1rem`), `font-weight: 700`, `letter-spacing: -0.02em`.
- **Border Radius**: `6px` for inputs, buttons, and inner cards; `8px` for panels and modals; `14px` for featured hero containers.

## 3. Layout Shells

- **Admin Workspace (`.crm-layout`)**:
  - Fixed `260px` dark sidebar (`.crm-sidebar`) with brand header, grouped navigation links, and user/sign-out footer.
  - Flexible main content area with top search/action bar and `.page-head` (title + subtitle on the left, primary actions on the right).
- **Public Portal**:
  - Sticky `PublicHeader` + clean single-column sections with focused inquiry submission and ticket status lookup.

## 4. Core Component Patterns

- **KPI Metric Grid (`.metric-grid` / `.metric-card`)**: Equal-width cards showing a short title, large numeric value, and 1-line context subtext.
- **Board / List Views**: Leads and Deals use separately configurable pipelines with ordered stages. Records can move between stages by drag and drop or an accessible stage selector; Leads also retains its `Board` / `List` toggle.
- **Website Forms**: Each saved form exposes a hosted public link, with the existing iframe, widget, and raw-HTML embed options available from the form editor.
- **Split-Pane Inbox**: Left scrollable ticket list (`340px–380px`) + right conversation thread with AI summary banner and reply composer at the bottom.
- **Settings Panels**: Grouped white `.panel` cards with clear section titles, 1-line descriptions, native controls (checkboxes, number inputs, selects, textareas), and a sticky/top-right `Save Changes` button.
