# CarbonOS Frontend (Dev 2) — Design

## Context

CarbonOS is a hackathon project: an AI-usage carbon emissions dashboard. Users
upload a CSV of AI API usage logs, the backend computes emissions and budget
status, and the frontend presents it as a dashboard with charts, a team
budget table, and a CSRD-style audit PDF export.

This spec covers **Dev 2's scope only**: the Next.js frontend (upload page +
dashboard), as defined in `DEV-2.md`. The overall system contract (CSV
schema, emissions formula, budget model, `DashboardData` API shape) is
defined in `PLAN.md` and treated as given here.

Constraints for this build:
- Real hackathon clock — optimize for a working, demoable app over polish,
  test coverage, or extensibility.
- The backend (FastAPI, Dev 1's responsibility) is being built in parallel
  and is not guaranteed ready or stable during frontend development.

## Stack & Routes

Next.js 14 (App Router), TypeScript, Tailwind, shadcn/ui, Recharts, axios,
lucide-react — as specified in `DEV-2.md`.

Two routes:
- `/` — landing/upload page
- `/dashboard` — main dashboard

## Data Layer

All data access goes through a single module, `lib/api.ts`, gated by an env
flag:

- `NEXT_PUBLIC_USE_MOCK=true` (default) — `getDashboard()` returns a static
  object from `lib/mockData.ts`. Upload is faked (see below).
- `NEXT_PUBLIC_USE_MOCK=false` — `getDashboard()` calls
  `GET ${NEXT_PUBLIC_API_URL}/api/dashboard` via axios; upload POSTs to
  `${NEXT_PUBLIC_API_URL}/api/upload`.

`lib/types.ts` defines the `DashboardData` interface, copied verbatim from
PLAN.md's API contract:

```typescript
interface DashboardData {
  emissionsByDev: { name: string; kg: number }[];
  emissionsByUseCase: { name: string; kg: number; pct: number }[];
  emissionsTrend: { date: string; kg: number }[];
  teamBudgets: { team: string; budget: number; actual: number; pct: number; status: string }[];
  greenAiScore: number;
  totalKg: number;
}
```

Both mock data and the real backend must conform to this shape, so flipping
the env flag later is a one-line change, not a rewrite.

`lib/mockData.ts` is seeded to match the narrative in PLAN.md's synthetic
data story, so the demo makes sense even without a live backend:
- Alice Chen / ML Engineering — high emitter (red), team over budget
- Bob Smith / Frontend — efficient (green), team under budget
- Carol Williams / Backend — moderate/wasteful (yellow), team near limit
- David Lee / Data — self-hosted, very efficient (green), team under budget

## Upload Flow

`app/page.tsx` (as sketched in DEV-2.md), with one branch on `USE_MOCK`:

- **Mock mode**: skip the real POST, show the "Uploading…" state briefly
  (short artificial delay), then `router.push("/dashboard")`.
- **Real mode**: POST the file to `/api/upload` as written in DEV-2.md, then
  redirect on success.

No separate `CsvUpload` component — this stays inline in the page. Splitting
it out is premature for a single-use, single-page flow at this scope.

## Dashboard & Components

`app/dashboard/page.tsx` (as sketched in DEV-2.md) fetches via `lib/api.ts`
and renders:

- `components/EmissionsByDev.tsx` — Bar chart, red→green gradient by value
- `components/EmissionsByUseCase.tsx` — Pie/donut chart with % and kg
- `components/EmissionsTrend.tsx` — Line chart, last 30 days, with a budget
  reference line overlay
- `components/TeamBudgetTable.tsx` — table with green/yellow/red status
  badges
- `components/GreenAiScore.tsx` — big-number/gauge display

Each chart/table component is presentational only: it takes typed props
(slices of `DashboardData`) and does not fetch data itself. This keeps them
independently understandable and swappable.

## PDF Export

The "Export Audit Report" button stays wired to
`GET ${NEXT_PUBLIC_API_URL}/api/export-report`, unchanged from DEV-2.md. This
is explicitly out of scope to mock — it's a backend deliverable. In mock
mode, clicking it will not produce a report until Dev 1's endpoint exists.
This is a known, accepted gap for this sprint.

## Error Handling

Minimal by design, given the time constraint:
- Inline error text (e.g. "Upload failed", "Failed to load dashboard")
  instead of `alert()`.
- Simple `Loading…` text state, no skeleton loaders or spinners.
- No retry logic, no toast library.

## Deployment

Connect the repo to Vercel early (Hour 1–2, per DEV-2.md), with
`NEXT_PUBLIC_USE_MOCK=true` set in Vercel project env vars by default. This
guarantees a live, demoable link exists independent of backend status;
flipping to the real backend later is just an env var change
(`NEXT_PUBLIC_USE_MOCK=false` + `NEXT_PUBLIC_API_URL` set to the deployed
backend URL).

## Testing

No automated tests for this sprint — manual/visual verification only, given
the real deadline. This is a deliberate scope cut, not an oversight.

## Out of Scope

- Backend implementation (CSV parsing, emissions calc, budget logic, PDF
  generation) — Dev 1's responsibility, defined in PLAN.md.
- Making the PDF export functional without a real backend.
- Automated test suite.
- Any UI beyond the upload page and single dashboard page (no auth, no
  settings, no multi-page nav).
