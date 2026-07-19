# CarbonOS Frontend Routes — Plan for Design Handoff

A screen-by-screen plan for a design agent to produce mockups from. Full
scope (marketing + Supabase auth + onboarding + dashboard/widget details +
admin), per `2026-07-18-frontend-routes-design.md`. 23 screens across 16
routes.

For every authenticated screen, apply the same visibility rule: **Admin**
sees org-wide, **Manager** sees their own team + self, **Developer** sees
only self. Mock each screen at least twice — once as Admin (fullest data),
once as Developer (narrowest) — since the two views differ in both data
volume and available actions (edit/invite controls hidden for Developer).

---

## Marketing

### 1. `/` — Landing page
- **Access:** public
- **Purpose:** product pitch + how it works
- **Key content:** hero (carbon tracking for AI coding tools), 3-ingestion-path explainer (Claude Code OTel / generic API / CSV), CTA → Sign up
- **States:** single state, no data

---

## Auth

### 2. `/login`
- **Access:** public
- **Content:** email + password fields, "forgot password" link, link to signup
- **States:** default, validation error, wrong-credentials error

### 3. `/signup`
- **Access:** public
- **Content:** email + password, first-time signup implies org creation
- **States:** default, validation error

### 4. `/forgot-password`
- **Access:** public
- **Content:** email field, submit → "check your email" confirmation state
- **States:** default, sent-confirmation

### 5. `/reset-password`
- **Access:** public (via emailed link)
- **Content:** new password + confirm field
- **States:** default, success, expired-link error

### 6. `/invite/[token]`
- **Access:** public (via emailed link)
- **Content:** "You've been invited to join [Org] as [Role]" + accept CTA (creates account if needed)
- **States:** valid invite, expired/invalid invite, already-a-member

---

## Onboarding (`/onboarding`, one route, 4 screens)

### 7. Screen 1 — Org setup
- **Content:** org name field, first team name field

### 8. Screen 2 — Connect Claude Code
- **Content:** pre-filled env var block (`CLAUDE_CODE_ENABLE_TELEMETRY`, `OTEL_EXPORTER_OTLP_ENDPOINT` = org's ingestion URL), copy-to-clipboard button

### 9. Screen 3 — Waiting for first event
- **Content:** live "listening for telemetry…" spinner/status, auto-advances on first event received

### 10. Screen 4 — Success
- **Content:** confirmation checkmark, "N events received", CTA → Dashboard

---

## Core app — Dashboard

### 11. `/dashboard` — Home
- **Access:** Admin, Manager, Developer (scoped)
- **Content:** KPI row (total kg CO2e, Green AI Score, teams over budget), 5 clickable widget cards:
  - Emissions by Developer (bar, red→green gradient, this month)
  - Emissions by Use Case (donut, % + kg)
  - Emissions Trend (line, last 30 days, budget overlay)
  - Team Budget Status (table/cards, green/yellow/red badges)
  - Green AI Score (gauge/big number)
- **Persistent widget:** floating chat button (Gemini insights), bottom-right, available on every `/dashboard/*` page
- **States:** loaded (Admin — many teams/devs), loaded (Developer — self only), empty (no data ingested yet, CTA → onboarding), loading

### 12. `/dashboard/developers` — Emissions by Developer detail
- **Access:** Admin (all devs), Manager (own team), Developer (redirect to own `[id]` page — nothing to compare)
- **Content:** date-range picker, full bar chart across range, sortable table beneath, sidebar: "What drives this — model tier, number of calls"
- **States:** loaded, empty, single-team (Manager view has fewer bars than Admin view)

### 13. `/dashboard/developers/[id]` — One developer's history
- **Access:** the developer themselves, their Manager, Admin
- **Content:** personal emissions trend line, model-mix breakdown, use-case-mix breakdown
- **States:** loaded, access-denied (viewing someone not below you — show a 403-style state)

### 14. `/dashboard/use-cases` — Emissions by Use Case detail
- **Access:** Admin, Manager, Developer (scoped)
- **Content:** date-range picker, stacked-area chart over time per use case, sidebar: "What drives this — context length"
- **States:** loaded, empty

### 15. `/dashboard/trend` — Emissions Trend detail
- **Access:** Admin, Manager, Developer (scoped)
- **Content:** zoomable line chart, custom date range, compare-to-previous-period toggle, budget-line overlay, sidebar: "What drives this — batch vs. real-time"
- **States:** loaded, loaded-with-comparison, empty

### 16. `/dashboard/budgets` — Team Budget Status
- **Access:** Admin (all teams, can edit), Manager (own team, read-only), Developer (own team, read-only)
- **Content:** table — team, budget (kg), used (kg), % used, status badge, days remaining; Admin-only inline edit for budget + enforcement mode (advisory/soft/hard)
- **States:** loaded (Admin, editable), loaded (Manager/Developer, read-only), over-budget-red-state, empty

### 17. `/dashboard/budgets/[team]` — One team's budget history
- **Access:** that team's Manager, that team's Developers (read-only), Admin
- **Content:** burn-down chart over time, days-remaining trend, history of budget changes
- **States:** loaded, access-denied (a different team you're not part of / not above)

### 18. `/dashboard/green-score` — Green AI Score detail
- **Access:** Admin, Manager, Developer (scoped)
- **Content:** score trend line over time, model-tier mix breakdown, sidebar: "What drives this — caching"
- **States:** loaded, empty

### 19. `/dashboard/sources` — Ingestion status
- **Access:** Admin, Manager, Developer (can see their own connection status)
- **Content:** live OTel connection health indicator, generic-API docs/snippet with the org's ingestion URL, CSV bulk-upload dropzone
- **States:** connected, not-yet-connected, upload-in-progress, upload-success, upload-error

---

## Admin / Settings (admin-only)

### 20. `/settings/team`
- **Content:** user list (name, email, role, team), invite-teammate button/modal, change-role/team controls per row
- **States:** loaded, invite-modal-open, empty (no teammates yet)

### 21. `/settings/org`
- **Content:** org name/profile fields, danger zone ("Reset demo data" button with confirm dialog)
- **States:** default, confirm-reset-dialog-open

### 22. `/settings/integrations`
- **Content:** ingestion endpoint/token display + regenerate button, list of connected AI tools (Claude Code status, "add another tool" for generic API)
- **States:** default, regenerate-confirm-dialog-open

---

## Persistent component (not a route)

### 23. Chat widget (Gemini insights)
- **Access:** Admin, Manager, Developer
- **Content:** floating button → slide-over panel, question input, rule-based/Gemini-generated answer bubbles
- **States:** closed, open-empty, open-with-conversation

---

## Handoff notes for the design agent

- Design system: Tailwind + shadcn/ui components (buttons, cards, tables, badges, dialogs already available — reuse, don't invent new primitives).
- Charting library: Recharts (bar, donut/pie, line/area, gauge).
- Color convention already fixed by `widgets.md`: red→green gradient for "high emitter → low emitter," green/yellow/red status badges for budget states.
- Every widget-detail page (11–13, 14, 15, 16–17, 18) shares one layout shell: date-range control top-right, chart/table center, explanatory sidebar right rail.
- Mock at least the Admin and Developer variants of screens 11–19 to show the visibility rule in the UI, not just describe it.
