"""
CarbonOS API — FastAPI application entry point.

Run locally:
    cd backend
    uvicorn main:app --reload --port 8000

Endpoints (grouped):

  Health
    GET  /health

  Ingestion (three ways data enters the pipeline)
    POST /v1/logs           <- Claude Code OTel events (the star path)
    POST /v1/metrics        <- Claude Code OTel metrics (acknowledged)
    POST /api/ingest        <- generic JSON event(s) from any agent/AI
    POST /api/upload        <- CSV bulk / historical import

  Dashboard / reporting
    GET  /api/dashboard          <- full aggregated dashboard (admin/manager)
    GET  /api/dashboard/me       <- one developer's own data (role-scoped)
    GET  /api/report.html        <- audit report as HTML
    GET  /api/export-report      <- audit report as PDF

  Governance
    GET  /api/budgets            <- current team budgets + status
    PUT  /api/budgets            <- admin sets a team's budget + mode
    POST /api/enforcement/check  <- allow/warn/block a projected request

  Insights & admin
    POST /api/chat               <- Gemini usage-reduction chatbot
    GET  /api/users              <- list users (admin)
    POST /api/users              <- add user (admin)
    POST /api/reset              <- clear ingested events (demo helper)
"""

from __future__ import annotations
import os

from fastapi import FastAPI, UploadFile, File, HTTPException, Request, Depends
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import Response, JSONResponse
from pydantic import BaseModel

from app.auth import require_user, require_admin
from app.store import STORE
from app.emissions import calculate_emissions
from app.csv_parser import parse_csv_bytes
from app.otel_parser import parse_logs_payload, summarize_metrics_payload
from app.aggregations import build_dashboard
from app.budgets import evaluate_budgets, teams_over_budget, check_request
from app.report import generate_report_html, generate_report_pdf
from app.chatbot import get_insight

app = FastAPI(title="CarbonOS API", version="0.1.0")

# --- CORS: let the Next.js frontend (local + Vercel) call us ---------------
_default_origins = [
    "http://localhost:3000",
    "http://127.0.0.1:3000",
    "http://localhost:8080",   # Vite dev server (client/)
    "http://127.0.0.1:8080",
]
_env_origins = os.getenv("CORS_ORIGINS", "")
origins = [o.strip() for o in _env_origins.split(",") if o.strip()] or _default_origins

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_origin_regex=r"https://.*\.vercel\.app",  # any Vercel preview/prod URL
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# --- Shared ingestion helper -----------------------------------------------

def ingest_events(raw_events: list[dict]) -> int:
    """
    Normalize -> run emissions engine -> persist. Every ingestion path
    (OTel, CSV, generic) funnels through here so the pipeline is identical
    regardless of source. Returns number of events stored.
    """
    enriched = [calculate_emissions(e) for e in raw_events]
    return STORE.add_events(enriched)


# --- Health ----------------------------------------------------------------

@app.get("/health")
def health():
    return {"status": "ok", "events_stored": len(STORE.all_events())}


# --- Ingestion: Claude Code OTel -------------------------------------------

@app.post("/v1/logs")
async def otel_logs(request: Request):
    """
    Receive OTLP/JSON log export from Claude Code. Each `claude_code.api_request`
    event becomes one usage row in our pipeline.
    """
    try:
        payload = await request.json()
    except Exception:
        raise HTTPException(status_code=400, detail="Invalid JSON body")

    events = parse_logs_payload(payload)
    stored = ingest_events(events) if events else 0
    # OTLP expects a 200 with a (partial)success body so the exporter is happy.
    return JSONResponse({"partialSuccess": {}, "carbonos": {"stored": stored}})


@app.post("/v1/metrics")
async def otel_metrics(request: Request):
    """
    Accept OTLP/JSON metrics so Claude Code's metrics exporter doesn't error.
    Per-request rows come from /v1/logs; here we just acknowledge + tally.
    """
    try:
        payload = await request.json()
    except Exception:
        raise HTTPException(status_code=400, detail="Invalid JSON body")
    summary = summarize_metrics_payload(payload)
    return JSONResponse({"partialSuccess": {}, "carbonos": summary})


# --- Ingestion: generic (any AI/agent) -------------------------------------

class IngestBody(BaseModel):
    # Accept either a single event or a list; both handled in the endpoint.
    events: list[dict] | None = None


@app.post("/api/ingest")
async def generic_ingest(request: Request):
    """
    Generic ingestion for any AI/agent that isn't Claude Code. POST either:
        {"events": [ {...}, {...} ]}   or   a single {...} event object.
    Missing fields are tolerated; the emissions engine defaults them.
    """
    body = await request.json()
    if isinstance(body, list):
        raw = body
    elif isinstance(body, dict) and "events" in body:
        raw = body["events"] or []
    elif isinstance(body, dict):
        raw = [body]
    else:
        raise HTTPException(status_code=400, detail="Unsupported body shape")

    for e in raw:
        e.setdefault("source", "api")
    stored = ingest_events(raw)
    return {"status": "ok", "stored": stored}


# --- Ingestion: CSV --------------------------------------------------------

@app.post("/api/upload")
async def upload_csv(file: UploadFile = File(...), _user: dict = Depends(require_user)):
    content = await file.read()
    try:
        events = parse_csv_bytes(content)
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc))
    stored = ingest_events(events)
    return {"status": "ok", "rows_processed": stored}


# --- Dashboard -------------------------------------------------------------

def _dashboard_with_budgets(events: list[dict]) -> dict:
    data = build_dashboard(events)
    budgets = STORE.get_budgets()
    budget_rows = evaluate_budgets(events, budgets)
    data["teamBudgets"] = budget_rows
    data["teamsOverBudget"] = teams_over_budget(budget_rows)
    return data


@app.get("/api/dashboard")
def get_dashboard(team: str | None = None, _user: dict = Depends(require_user)):
    """
    Full org-wide dashboard (for Admin / Manager views). Pass ?team= to scope
    the dashboard to a single team (powers the per-team budget burn-down).
    """
    events = STORE.events_for_team(team) if team else STORE.all_events()
    return _dashboard_with_budgets(events)


@app.get("/api/dashboard/me")
def get_my_dashboard(developer_id: str, _user: dict = Depends(require_user)):
    """
    Role-scoped dashboard: a Developer only sees their OWN usage.
    Frontend passes the logged-in developer_id (or name).
    """
    events = STORE.events_for_developer(developer_id)
    return _dashboard_with_budgets(events)


# --- Governance: budgets ---------------------------------------------------

@app.get("/api/budgets")
def get_budgets(_user: dict = Depends(require_user)):
    events = STORE.all_events()
    return {"budgets": evaluate_budgets(events, STORE.get_budgets())}


class BudgetBody(BaseModel):
    team: str
    budget_kg: float
    mode: str = "soft"  # soft | hard | advisory


@app.put("/api/budgets")
def set_budget(body: BudgetBody, _admin: dict = Depends(require_admin)):
    """Admin sets/updates a team's carbon budget and enforcement mode."""
    if body.mode not in ("soft", "hard", "advisory"):
        raise HTTPException(status_code=422, detail="mode must be soft|hard|advisory")
    cfg = STORE.set_budget(body.team, body.budget_kg, body.mode)
    return {"status": "ok", "team": body.team, **cfg}


class EnforcementBody(BaseModel):
    team: str
    projected_kg: float


@app.post("/api/enforcement/check")
def enforcement_check(body: EnforcementBody, _user: dict = Depends(require_user)):
    """Given a projected request cost, decide allow/warn/block for the team."""
    return check_request(
        body.team, body.projected_kg, STORE.all_events(), STORE.get_budgets()
    )


# --- Reporting -------------------------------------------------------------

@app.get("/api/report.html")
def report_html(_user: dict = Depends(require_user)):
    data = _dashboard_with_budgets(STORE.all_events())
    return Response(content=generate_report_html(data), media_type="text/html")


@app.get("/api/export-report")
def export_report(_user: dict = Depends(require_user)):
    data = _dashboard_with_budgets(STORE.all_events())
    try:
        pdf = generate_report_pdf(data)
    except RuntimeError:
        # PDF engine unavailable -> serve HTML so the demo still works.
        return Response(content=generate_report_html(data), media_type="text/html")
    return Response(
        content=pdf,
        media_type="application/pdf",
        headers={"Content-Disposition": "attachment; filename=carbonos_audit_report.pdf"},
    )


# --- Insights: Gemini chatbot ----------------------------------------------

class ChatBody(BaseModel):
    question: str


@app.post("/api/chat")
def chat(body: ChatBody, _user: dict = Depends(require_user)):
    data = _dashboard_with_budgets(STORE.all_events())
    return get_insight(data, body.question)


# --- Admin: users ----------------------------------------------------------

@app.get("/api/users")
def list_users(_user: dict = Depends(require_user)):
    return {"users": STORE.list_users()}


class UserBody(BaseModel):
    email: str
    role: str = "developer"   # admin | manager | developer
    team: str = "Unassigned"
    name: str = ""


@app.post("/api/users")
def add_user(body: UserBody, _admin: dict = Depends(require_admin)):
    name = body.name or body.email.split("@")[0]
    return {"status": "ok", "user": STORE.add_user(body.email, body.role, body.team, name)}


# --- Demo helper -----------------------------------------------------------

@app.post("/api/reset")
def reset(_admin: dict = Depends(require_admin)):
    STORE.reset_events()
    return {"status": "ok", "events_stored": 0}
