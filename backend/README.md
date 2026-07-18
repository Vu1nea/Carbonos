# CarbonOS — Backend

AI Sustainability Observability + Governance for CSRD compliance.

This service **ingests AI usage** (the headline path: live Claude Code
telemetry), **calculates carbon emissions** per request, **aggregates** them
per developer / team / use-case, **enforces team carbon budgets**, and
**exports CSRD-ready audit reports**.

---

## 1. Quick start

```bash
cd backend
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt

# generate demo data (writes data/demo_usage.csv)
python scripts/generate_demo_data.py

# run the API
uvicorn main:app --reload --port 8000
```

Open http://localhost:8000/docs for interactive Swagger docs.

Load the demo data:
```bash
curl -X POST http://localhost:8000/api/upload -F "file=@data/demo_usage.csv"
```

---

## 2. How Claude Code usage reaches the database (the star feature)

Claude Code has **native OpenTelemetry (OTel)** support. When enabled, it
POSTs a `claude_code.api_request` event for **every API call it makes** to any
OTLP endpoint you configure — including this backend's `/v1/logs`.

On the developer's machine:

```bash
export CLAUDE_CODE_ENABLE_TELEMETRY=1
export OTEL_LOGS_EXPORTER=otlp
export OTEL_METRICS_EXPORTER=otlp
export OTEL_EXPORTER_OTLP_PROTOCOL=http/json          # plain JSON (easy to parse)
export OTEL_EXPORTER_OTLP_ENDPOINT=http://localhost:8000   # or your public URL
export OTEL_LOGS_EXPORT_INTERVAL=5000                 # flush events every 5s

# Telemetry has no 'team'/'name'; inject them as OTel resource attributes:
export OTEL_RESOURCE_ATTRIBUTES=team=Backend,developer_name=Jess
```

Now every prompt in that Claude Code session streams usage into CarbonOS.
For a live demo across the internet, expose the backend with a tunnel
(`ngrok http 8000`) and point `OTEL_EXPORTER_OTLP_ENDPOINT` at the ngrok URL.

**Field mapping** (Claude Code telemetry → our DB):

| Our column        | Claude Code field                         |
|-------------------|-------------------------------------------|
| `model`           | `model`                                   |
| `tokens_in`       | `input_tokens`                            |
| `tokens_out`      | `output_tokens`                           |
| `timestamp`       | `event.timestamp` (ISO 8601)              |
| `developer_id`    | `user.account_uuid` / `user.email`        |
| `developer_name`  | `OTEL_RESOURCE_ATTRIBUTES` (or from email)|
| `team`            | `OTEL_RESOURCE_ATTRIBUTES` (or users map) |
| `use_case`        | derived from `agent.name`/`skill.name`/`query_source` |
| `estimated_co2e`  | computed by our emissions engine          |
| (bonus)           | `cost_usd`, `cache_read_tokens`, `duration_ms` |

**No real Claude Code session? Simulate the exact payload:**
```bash
python scripts/send_test_otel.py 5   # sends 5 fake api_request events to /v1/logs
```

Because it's the open OTel standard, the **same** `/v1/logs` endpoint can later
ingest any other OTel-instrumented AI tool — that's the "expand to other AIs"
story for free.

---

## 3. Architecture

```
 Ingestion (3 paths)                Pipeline                     Storage
 ─────────────────────             ─────────────────            ─────────
 Claude Code OTel ─► /v1/logs  ─┐
 Other agents     ─► /api/ingest ┼─► normalize ─► emissions ─►  Store
 CSV bulk import  ─► /api/upload ─┘   (one schema)  engine       (in-memory;
                                                                  Supabase-ready)
                                          │
        Frontend  ◄──  aggregation · budgets(soft/hard/advisory) · Green AI Score
                       PDF report · Gemini chatbot
```

Every ingestion path normalizes to one event schema, then runs through the
**same** emissions engine and store — so adding a source never touches the
pipeline. Swapping the in-memory store for Supabase is a single-file change
(`app/store.py`): implement the same methods against the tables in the schema
doc and reassign `STORE`.

---

## 4. API contract (for the frontend)

Base URL: `http://localhost:8000`

### Ingestion
| Method | Path             | Body                              | Purpose |
|--------|------------------|-----------------------------------|---------|
| POST   | `/v1/logs`       | OTLP/JSON                          | Claude Code telemetry |
| POST   | `/v1/metrics`    | OTLP/JSON                          | Claude Code metrics (ack) |
| POST   | `/api/ingest`    | `{event}` or `{"events":[...]}`   | Any agent/AI |
| POST   | `/api/upload`    | multipart file (CSV)              | Bulk import |

### Dashboard / reporting
| Method | Path                          | Purpose |
|--------|-------------------------------|---------|
| GET    | `/api/dashboard`              | Full org dashboard (admin/manager) |
| GET    | `/api/dashboard/me?developer_id=` | One developer's own data |
| GET    | `/api/report.html`            | Audit report (HTML) |
| GET    | `/api/export-report`          | Audit report (PDF download) |

### Governance
| Method | Path                        | Body | Purpose |
|--------|-----------------------------|------|---------|
| GET    | `/api/budgets`              | —    | Team budget status table |
| PUT    | `/api/budgets`              | `{team, budget_kg, mode}` | Admin sets budget |
| POST   | `/api/enforcement/check`    | `{team, projected_kg}` | allow/warn/block a request |

### Insights & admin
| Method | Path            | Body | Purpose |
|--------|-----------------|------|---------|
| POST   | `/api/chat`     | `{question}` | Gemini reduction insights |
| GET    | `/api/users`    | —    | List users (roles) |
| POST   | `/api/users`    | `{email, role, team, name}` | Add user |
| POST   | `/api/reset`    | —    | Clear ingested events (demo) |

### `GET /api/dashboard` response shape
```json
{
  "totalKg": 16.54,
  "totalTokens": 5734483,
  "totalCostUsd": 0.08,
  "rowCount": 1268,
  "greenAiScore": 17.1,
  "teamsOverBudget": 1,
  "emissionsByDev":     [{"name": "Alice", "kg": 10.4}, ...],
  "emissionsByTeam":    [{"name": "ML Engineering", "kg": 15.2}, ...],
  "emissionsByModel":   [{"name": "gpt-4o", "kg": 6.5}, ...],
  "emissionsByUseCase": [{"name": "model-training", "kg": 5.1, "pct": 30.7}, ...],
  "emissionsTrend":     [{"date": "2026-06-18", "kg": 0.5}, ...],
  "providerScorecard":  [{"provider": "OpenAI", "kg": 6.5, "transparencyScore": 45}, ...],
  "teamBudgets":        [{"team": "...", "budget": 12.0, "actual": 15.2, "pct": 126.9, "mode": "soft", "status": "red", "overBudget": true}, ...],
  "methodology": {"pue": 1.2, "carbonIntensityGPerKwh": 400}
}
```

---

## 5. Emissions methodology (defensible in Q&A)

For each request:
```
total_tokens = tokens_in + tokens_out
energy_kwh   = (total_tokens / 1000) * model_energy_factor
energy_kwh  *= PUE                        # data-centre overhead (1.2)
co2e_kg      = energy_kwh * carbon_intensity(gCO2/kWh) / 1000
```
- **Model energy factors** (`app/config.py`): kWh per 1,000 tokens, per model.
- **PUE = 1.2**: 20% data-centre overhead (typical hyperscaler).
- **Carbon intensity = 400 gCO2e/kWh**: EU grid average (swap per region).

**Green AI Score (0–100):** token-weighted average emission factor vs. the
worst available model. It isolates *model choice* (what a team controls) from
*volume*. Using only efficient models → ~100; only heavy models → ~0.

**Enforcement modes:**
- `advisory` — visibility only, never blocks.
- `soft` — warns at ≥80% and when over budget, still allows.
- `hard` — blocks new requests once the budget is exceeded.

---

## 6. Optional: enable the real Gemini chatbot

```bash
export GEMINI_API_KEY=your_key   # get from Google AI Studio
```
Without a key, `/api/chat` returns deterministic rule-based advice (same shape),
so the demo never breaks.

---

## 7. Swapping to Supabase (later)

`app/store.py` is the only file that knows how data is persisted. Implement a
`SupabaseStore` with the same method names (`add_events`, `all_events`,
`get_budgets`, `set_budget`, users…) against the tables in the schema doc
(Companies, Users, Teams, AI Usage Metrics, Carbon Budgets, Automation
Settings, Reports), then set `STORE = SupabaseStore()`. Nothing else changes.
```
