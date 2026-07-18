# CarbonOS Frontend Routes — Design Spec

Purpose: enumerate every route the CarbonOS frontend needs, with enough detail
per route to hand this document to a design agent ("Claude design") and get
back mockups for the whole app in one pass. Stack per `DEV-2.md`: Next.js
(App Router) + Tailwind + shadcn/ui + Recharts, deployed on Vercel. Backend
is migrating to Supabase (Auth + Postgres); see `backend/README.md` for the
current FastAPI API contract.

## 1. Roles & visibility model

Three fixed roles (already present as `role` on `/api/users`): **Admin**,
**Manager**, **Developer**. Visibility is hierarchical and one-directional —
a user sees their own data plus everyone below them, never above:

- **Admin** — sees the whole org: all teams, all developers.
- **Manager** — sees their own team's developers, plus themselves. Cannot see
  other managers' teams or org-wide admin views.
- **Developer** — sees only their own data.

This is a single filter applied per-request, not separate route trees — the
same page renders for every role, scoped by the viewer's identity. It applies
uniformly across the main dashboard *and* every widget detail page below.

> **Backend dependency (not solved by this doc):** `backend/README.md`
> currently describes `/api/dashboard` as serving the full org view to both
> Admin and Manager, with no team-scoping for Manager. Enforcing "below, not
> above" for Managers requires a backend change (team-scoped query, likely
> during the Supabase migration) before these routes can be fully correct.
> Mockups can proceed against the intended (scoped) behavior now.

## 2. Routing approach

One Next.js route tree, role-gated rather than split into `/admin/*`,
`/manager/*`, `/developer/*` namespaces. Shared UI (nav, charts, tables)
renders once; role only changes *what data* comes back and *which actions*
(edit budget, invite user) are visible. Only admin-only management screens
(`/settings/*`) get dedicated routes, gated in the layout via the Supabase
Auth session's role claim.

## 3. Full route list

### Marketing (public, unauthenticated)

| Route | Purpose |
|---|---|
| `/` | Landing page: product pitch, "how it works" (3 ingestion paths: Claude Code OTel, generic API, CSV), CTA → Sign up |

### Auth (Supabase Auth)

| Route | Purpose |
|---|---|
| `/login` | Email/password sign-in |
| `/signup` | Account creation; a first-time signup also starts org creation |
| `/forgot-password` | Request password reset email |
| `/reset-password` | Landing point from the reset email, set new password |
| `/invite/[token]` | Accept a teammate invite link, joins an existing org + team |

`/auth/callback` exists for Supabase redirect handling but has no UI of its
own — no mockup needed.

### Onboarding (first-run wizard, one route, four screens)

| Route | Screen | Purpose |
|---|---|---|
| `/onboarding` | 1. Org setup | Name the org, name the first team |
| `/onboarding` | 2. Connect Claude Code | Show `CLAUDE_CODE_ENABLE_TELEMETRY` env vars pre-filled with the org's ingestion URL, copy-to-clipboard |
| `/onboarding` | 3. Waiting for first event | Live "listening…" state, polls until an event lands |
| `/onboarding` | 4. Success | Confirmation, CTA → Dashboard |

### Core app (authenticated, role-scoped per Section 1)

| Route | Purpose | Over-time? |
|---|---|---|
| `/dashboard` | Home: KPI row (total kg CO2e, Green AI Score, teams over budget), the 5 summary widgets below as clickable cards | Trend widget only |
| `/dashboard/developers` | Emissions-by-developer detail: full-history bar/trend across a selectable date range, sortable, red→green gradient | Yes |
| `/dashboard/developers/[id]` | One developer's own emissions history: trend, model mix, use-case mix | Yes |
| `/dashboard/use-cases` | Emissions-by-use-case detail: stacked-area over time per use case (code_gen, docs, analysis, chat, …) | Yes |
| `/dashboard/trend` | Expanded emissions trend: zoom, custom date range, compare-to-previous-period, budget-line overlay | Yes (native) |
| `/dashboard/budgets` | Team Budget Status: all teams' budget/used/%/status/days-remaining; Admin can edit budget + enforcement mode inline | Current snapshot |
| `/dashboard/budgets/[team]` | One team's budget burn-down over time, days-remaining trend, history of budget changes | Yes |
| `/dashboard/green-score` | Green AI Score detail: score trend over time, model-tier mix breakdown driving the score | Yes |
| `/dashboard/sources` | Ingestion status: live OTel connection health, generic-API docs/snippet, CSV bulk upload | — |

Each of the five widgets on `/dashboard` is a clickable card linking to its
detail page. Detail pages carry a short explanatory sidebar tying the metric
to the cost/emission drivers from `widgets.md`:

| Detail page | Sidebar explains |
|---|---|
| `/dashboard/developers[/...]` | Model tier, number of calls |
| `/dashboard/use-cases` | Context length |
| `/dashboard/trend` | Batch vs. real-time |
| `/dashboard/budgets[/...]` | — |
| `/dashboard/green-score` | Caching |

**Not a route:** the Gemini insights chatbot (`/api/chat`) is a floating
widget available across all `/dashboard/*` pages, not its own page.

### Admin/Settings (admin-only)

| Route | Purpose |
|---|---|
| `/settings/team` | List users, invite teammates, change role/team (maps to `GET`/`POST /api/users`) |
| `/settings/org` | Org profile; danger zone (reset demo data → `POST /api/reset`) |
| `/settings/integrations` | Regenerate ingestion endpoint/token; status of connected AI tools beyond Claude Code |

## 4. Route inventory (flat list, for the design handoff)

```
/
/login
/signup
/forgot-password
/reset-password
/invite/[token]
/onboarding                    (4 screens: org setup, connect, waiting, success)
/dashboard
/dashboard/developers
/dashboard/developers/[id]
/dashboard/use-cases
/dashboard/trend
/dashboard/budgets
/dashboard/budgets/[team]
/dashboard/green-score
/dashboard/sources
/settings/team
/settings/org
/settings/integrations
```

16 top-level routes (3 with sub-detail pages), the 4-screen onboarding
wizard, and 1 floating chat widget component — 23 screens total to mock.

## 5. Explicitly out of scope

- Billing/pricing pages — no backend support exists for this yet (YAGNI).
- Arbitrary org-chart depth (manager-of-managers) — visibility is a fixed
  3-tier role model per Section 1, not an arbitrary reporting graph.
- Enforcing Manager team-scoping server-side — flagged as a backend
  dependency in Section 1, not solved here.

## 6. Next steps

Hand this document to the design agent to produce mockups for all 23
screens listed in Section 4, organized by the section groupings above
(Marketing → Auth → Onboarding → Core app → Admin/Settings).
