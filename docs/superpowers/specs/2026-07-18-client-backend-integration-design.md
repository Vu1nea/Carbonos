# CarbonOS — Client ↔ Backend Integration (with Supabase Auth)

**Date:** 2026-07-18
**Status:** Design — pending approval
**Author:** Vinodh + Claude

## 1. Problem & context

The `client/` (TanStack Start + React 19, react-query available) currently renders
**entirely from sample data**: every dashboard/settings screen reads from
`@/lib/mockData` or from inline hardcoded arrays. There are **zero** API calls to
the `backend/` FastAPI service, which is fully built (ingestion, emissions engine,
aggregation, budgets, chat, users, reporting) but never consumed.

Goal: wire the client to the backend so **all functional data comes from the
server**, remove every trace of sample data, and add **real authentication via
Supabase** (email/password, sessions, password reset, invites) with the FastAPI
backend **verifying the Supabase JWT** on protected endpoints.

### 1.1 Critical blocker discovered

The entire `client/src/lib/` directory is **missing on disk** and was never
committed, because the **root `.gitignore` line 17 (`lib/`, from a Python
template) silently ignores it**. This takes down four files the app imports:

| File | Imported by | Fix |
|------|-------------|-----|
| `lib/utils.ts` (`cn`) | 43 files (all shadcn UI) | recreate (standard shadcn helper) |
| `lib/mockData` | 11 route files | **delete** — replaced by server data |
| `lib/error-capture` | `start.ts`, `server.ts` | recreate (TanStack Start template) |
| `lib/error-page` | `start.ts`, `server.ts` | recreate (TanStack Start template) |

`npx tsc --noEmit` confirms the client does not compile today. Fixing this is
step 0 of Phase 1, and the `.gitignore` rule must be narrowed so `client/src/lib/`
is tracked going forward (change `lib/` → `/lib/` and `/lib64/` so it only
ignores repo-root Python build dirs, not nested source).

## 2. Goals / non-goals

**Goals**
- No sample/mock data anywhere in shipped client code. `@/lib/mockData` deleted.
- Every dashboard/settings widget backed by a real FastAPI endpoint, or an
  honest empty/"not available" state when the API genuinely can't back it.
- Typed API client + react-query hooks as the single data-access layer.
- Real auth: Supabase in the browser; FastAPI validates the Supabase JWT.
- Role-gating (admin/manager/developer) driven by the authenticated user.
- Backend extended **only** for fields derivable from already-stored events.

**Non-goals (explicitly flagged, not built this pass)**
- Persisting org profile, integrations config, or budget change-log history
  (no tables/endpoints exist; in-memory store would lose them on restart).
- Building Slack/GitHub/PagerDuty/etc. integrations.
- Replacing the in-memory store with a Supabase Postgres data store (the README's
  future `SupabaseStore`). Auth uses Supabase; **data stays in the FastAPI
  in-memory store** this pass.

## 3. Architecture overview

```
Browser (TanStack Start SSR + hydration)
  ├─ SupabaseAuthProvider  → @supabase/supabase-js (session in browser)
  │     exposes useAuth(): { user, role, team, session, signIn, signUp, signOut, ... }
  ├─ react-query hooks (useDashboard, useBudgets, useUsers, useChat, ...)
  └─ apiClient(path, opts)  → attaches `Authorization: Bearer <supabase access_token>`
                                    │
                                    ▼  (cross-origin :8080 → :8000)
FastAPI backend
  ├─ auth middleware: verify Supabase JWT (JWKS / shared secret) → request.user
  ├─ existing: /api/dashboard, /api/dashboard/me, /api/budgets, /api/chat,
  │            /api/users, /api/upload, /api/reset, /health
  └─ extended aggregations: per-dev calls/tier/team, greenScoreTrend,
                            useCaseTrend, deltas, team-scoped dashboard
```

**Data-fetch strategy:** all data fetching is **client-side react-query** (runs
after hydration in the browser), *not* SSR route loaders. Rationale: the Supabase
session and its access token live in the browser; client-side fetching lets the
API client read the token and attach it without shipping auth state through SSR.
SSR renders skeletons; react-query hydrates with real data. Simpler and avoids
server-side token plumbing.

**CORS/ports:** client dev server is `:8080`, backend is `:8000`. Add
`http://localhost:8080` (and `http://127.0.0.1:8080`) to the backend's default
CORS origins in `main.py` (dev), keeping `CORS_ORIGINS` env override intact.

## 4. Phase 1 — Data plane (auth-independent)

### 4.1 Recreate `lib/` + fix gitignore
- Narrow root `.gitignore` `lib/`/`lib64/` → `/lib/` `/lib64/`.
- `client/src/lib/utils.ts` — standard `cn()` (clsx + tailwind-merge; both already
  in `package.json`).
- `client/src/lib/error-capture.ts`, `client/src/lib/error-page.ts` — recreate the
  minimal TanStack Start template versions to satisfy `start.ts`/`server.ts`.
- Delete `@/lib/mockData` (create nothing to replace it; data comes from hooks).

### 4.2 API client + config
- `client/src/lib/config.ts` — `API_BASE_URL` from `import.meta.env.VITE_API_URL`
  (default `http://localhost:8000`).
- `client/src/lib/api.ts` — `apiClient<T>(path, { method, body, signal })`:
  JSON in/out, throws typed `ApiError` on non-2xx, and (Phase 2) attaches the
  Supabase bearer token. FormData path for CSV upload.
- `client/src/lib/types.ts` — TS types mirroring the backend response shapes
  (`DashboardResponse`, `BudgetRow`, `UseCaseRow`, `TrendPoint`, `User`, etc.).

### 4.3 react-query hooks
`client/src/hooks/api/`:
- `useDashboard()` → `GET /api/dashboard`
- `useMyDashboard(developerId)` → `GET /api/dashboard/me?developer_id=`
- `useBudgets()` → `GET /api/budgets`; `useSetBudget()` mutation → `PUT /api/budgets`
- `useUsers()` → `GET /api/users`; `useAddUser()` mutation → `POST /api/users`
- `useChat()` mutation → `POST /api/chat`
- `useHealth()` → `GET /health`
- `useUploadCsv()` mutation → `POST /api/upload`
- `useResetDemo()` mutation → `POST /api/reset`

Shared `queryKeys` map; mutations invalidate the relevant keys.
Every consuming screen renders three states: **loading** (skeleton), **error**
(inline retry), **empty** (no events yet → friendly "ingest data" prompt).

### 4.4 Screen-by-screen wiring

| Screen | mockData/hardcoded → source |
|--------|------------------------------|
| `dashboard.index` (overview) | `KPIS.totalKg`→`totalKg`; `greenScore`→`greenAiScore`; topDevs→`emissionsByDev`; use-case donut→`emissionsByUseCase`; teamBudgets→`teamBudgets`. "N developers over baseline" derived from data. `deltaPct`→`deltas` (new). |
| `dashboard.developers.index` | table + bar → `emissionsByDev` **extended** with `team`,`calls`,`tier` (new). |
| `dashboard.developers.$id` | `GET /api/dashboard/me?developer_id=<name>` → trend, model mix (`emissionsByModel`), use-case mix. Link params encode developer name/id. |
| `dashboard.use-cases` | totals → `emissionsByUseCase`; stacked area → `useCaseTrend` (new); series keys derived dynamically from data (no hardcoded `cats`). |
| `dashboard.trend` | line → `emissionsTrend`; prev-period compare → `deltas`/prior-window (new, optional); per-day budget line derived from monthly budget ÷ days-in-month. |
| `dashboard.budgets.index` | table → `teamBudgets`; mode edit → `useSetBudget` (`PUT`); `daysLeft` computed client-side (today→month end). |
| `dashboard.budgets.$team` | burn-down → team-scoped `emissionsTrend` (new `?team=` on dashboard), cumulative computed client-side; **change log → flagged, empty state**. |
| `dashboard.green-score` | current score → `greenAiScore`; trend → `greenScoreTrend` (new); model tier mix → `emissionsByModel` (+ client-side share%). |
| `dashboard.sources` | CSV upload → `useUploadCsv`; connection/event count → `useHealth` (`events_stored`); **per-source 24h stats → flagged, hidden/empty**; generic-API snippet stays (it is docs, not data). |
| `settings.team` | list → `useUsers`; role/team edit + invite → `useAddUser` (Phase 2 wires Supabase invite); **delete user → flagged (no endpoint)**. |
| `settings.org` | reset → `useResetDemo`; **org name/slug/tz → flagged, disabled with note**. |
| `settings.integrations` | **no backend → flagged; render honest "Not available yet" state**. |
| `ChatWidget` | canned Q&A → `useChat` (`POST /api/chat`), renders `reply`. |
| `index` (landing) | pre-auth marketing page; hero numbers relabeled as clearly **illustrative** (no session/org context here). Not counted as dashboard sample data. |

### 4.5 Backend aggregation extensions (`backend/app/aggregations.py`, `config.py`, `main.py`)
Only fields derivable from already-stored events:
- `emissionsByDev` rows gain `team`, `calls` (event count), `tier` (dominant
  model tier by tokens). Add `MODEL_TIER` map to `config.py`
  (premium/standard/mini) keyed by existing `MODEL_FACTORS`.
- `greenScoreTrend`: `green_ai_score` computed per calendar day →
  `[{date, score}]`.
- `useCaseTrend`: per-date use_case→kg → `[{date, <usecase>: kg, ...}]`.
- `deltas`: last-30-days vs prior-30-days for `totalKg` and `greenAiScore` →
  `{totalKgPct, greenScorePct}`.
- Team scoping: `GET /api/dashboard` accepts optional `?team=` (mirrors the
  existing `/me` pattern) to power the per-team budget burn-down.

These are additive; existing response keys are unchanged.

## 5. Phase 2 — Supabase auth (client + backend JWT verification)

### 5.1 Client
- Add `@supabase/supabase-js`. `client/src/lib/supabase.ts` creates the browser
  client from `VITE_SUPABASE_URL` + `VITE_SUPABASE_ANON_KEY`.
- `SupabaseAuthProvider` + `useAuth()` (in `__root.tsx` tree): exposes
  `user`, `session`, `role`, `team`, `signIn`, `signUp`, `signOut`,
  `resetPassword`, loading state. Role/team read from Supabase **user metadata**
  (`user.user_metadata.role` / `.team`), the single source of truth for authz.
- `apiClient` attaches `Authorization: Bearer <session.access_token>`; on 401 it
  triggers sign-out/redirect to `/login`.
- Auth screens become functional:
  - `login` → `signInWithPassword`
  - `signup` → `signUp` (first signup path → onboarding)
  - `forgot-password` → `resetPasswordForEmail`
  - `reset-password` → `updateUser({ password })` from recovery link
  - `invite/$token` → accept via Supabase invite flow (or signUp w/ metadata)
  - `onboarding` → sets org/team metadata, then dashboard
- **Route guards:** `/dashboard/*` and `/settings/*` require a session (redirect
  to `/login` if none). `/settings/*` additionally requires `role === "admin"`.
- Role-gating replaces `CURRENT_USER`: sidebar/header avatar, budget mode editing
  (`canEdit = role === "admin"`), settings visibility all read `useAuth()`.
- `/api/dashboard/me` uses the session's email/id as `developer_id`; this must
  line up with telemetry `developer_id`/`developer_name` (documented for the
  operator setting `OTEL_RESOURCE_ATTRIBUTES`).

### 5.2 Backend JWT verification
- Add `pyjwt[crypto]` (or `python-jose`) to `requirements.txt`; uncomment/add
  Supabase config in `.env`.
- `backend/app/auth.py`: FastAPI dependency `require_user` that verifies the
  Supabase JWT (via project JWKS URL, or the shared `SUPABASE_JWT_SECRET` for
  HS256), extracts `sub`/`email`/`user_metadata` → `request.user` with role/team.
  `require_admin` dependency for admin-only routes.
- Apply `require_user` to data endpoints (`/api/dashboard*`, `/api/budgets` GET,
  `/api/chat`, `/api/users` GET, `/api/upload`), `require_admin` to mutations
  (`PUT /api/budgets`, `POST /api/users`, `POST /api/reset`).
- Ingestion endpoints (`/v1/logs`, `/v1/metrics`, `/api/ingest`) stay open (they
  receive machine telemetry, not user sessions).
- CORS `allow_credentials` already true; keep bearer-token model (no cookies).

### 5.3 Credentials needed from operator (hard dependency)
1. `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` → `client/.env`.
2. Backend: `SUPABASE_URL`, and **JWT verification secret** — either
   `SUPABASE_JWT_SECRET` (Project Settings → API → JWT secret) or the project
   JWKS URL → `backend/.env`.
3. Enable **Email** auth provider in the Supabase dashboard; set redirect URLs
   for password-reset/invite to the client origin.
I cannot create the Supabase project; these must be provided before Phase 2 runs.

## 6. Error handling
- `apiClient` throws `ApiError{status, detail}`; hooks surface it; screens show
  inline error + retry (never a blank/white screen).
- Empty state (no events ingested) is a first-class UI state, distinct from error.
- 401 → sign out + redirect to `/login` (Phase 2).
- Backend keeps returning existing shapes; new keys are additive so a stale
  client never breaks.

## 7. Testing / verification
- `npx tsc --noEmit` and `npm run lint` clean in `client/`.
- `npm run build` (client) succeeds.
- Backend: run `uvicorn`, load demo CSV (`/api/upload`), hit each endpoint incl.
  new fields via `curl`/Swagger; assert new aggregation keys present and shaped.
- Manual: every screen renders real data with the demo dataset; loading/empty/
  error states verified (empty via `/api/reset`).
- Phase 2: sign-up → session → protected fetch carries token → backend accepts;
  tampered/absent token → 401; non-admin blocked from `/settings` + mutations.

## 8. Flagged API gaps (require your decision / future backend work)
1. **Budget change-log / history** — no persistence; rendered as empty state.
2. **Integrations (Slack/GitHub/…)** — no backend; "Not available yet" state.
3. **Org profile (name/slug/timezone)** — no endpoint; disabled with note.
4. **Per-source 24h live stats** (events/24h, last-event time) — only total
   `events_stored` from `/health`; the rest hidden.
5. **Delete user** — no endpoint (only add/list); delete action omitted.
6. **prior-period trend compare** — approximated from `deltas`/prior 30-day
   window; if you want arbitrary period comparison, needs a ranged endpoint.

## 9. Rollout / sequencing
1. Phase 1 step 0: `.gitignore` fix + recreate `lib/` → client compiles.
2. Phase 1: API client, hooks, backend aggregation extensions, screen wiring,
   empty states. **Ship / review here — dashboard live on real data.**
3. Phase 2: Supabase client + auth screens + guards + role-gating + backend JWT
   verification. Requires operator credentials (§5.3).
