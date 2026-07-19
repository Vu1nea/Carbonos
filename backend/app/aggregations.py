"""
Aggregation layer, turns the flat list of usage events into the shaped
objects the frontend dashboard consumes.

Slice emissions by developer, by team, by use_case (scenario), by model,
and over time. The output shape mirrors DashboardResponse in the frontend
(client/src/lib/types.ts) exactly — keep the two in sync.
"""

from __future__ import annotations
from collections import defaultdict

from app.config import (
    MODEL_FACTORS,
    DEFAULT_FACTOR,
    PROVIDER_TRANSPARENCY,
    PUE,
    CARBON_INTENSITY_G_PER_KWH,
)

# Map each model to a cost/capability tier (drives the "tier" badge per dev).
PREMIUM_MODELS = {"gpt-4o", "claude-3-5-sonnet", "gemini-1-5-pro"}
MINI_MODELS = {"gpt-4o-mini", "claude-3-haiku", "llama-3-8b"}


def _model_tier(model: str) -> str:
    if model in PREMIUM_MODELS:
        return "premium"
    if model in MINI_MODELS:
        return "mini"
    if not model or model == "unknown":
        return "unknown"
    return "standard"


def _round_list(pairs: dict, key_name: str) -> list[dict]:
    """dict {name: kg} -> sorted list [{name, kg}] descending by kg."""
    return [
        {"name": k, "kg": round(v, 4)}
        for k, v in sorted(pairs.items(), key=lambda x: -x[1])
    ]


def green_ai_score(events: list[dict]) -> float:
    """
    Green AI Score (0-100): how carbon-efficient the team's MODEL CHOICES are,
    relative to the most carbon-intensive model available.

    Compute the token-weighted average emission factor actually used, then
    compare it to the worst-case factor. Using only the greenest models -> ~100;
    using only the dirtiest -> ~0.
    """
    if not events:
        return 100.0

    worst_factor = max(MODEL_FACTORS.values())
    total_tokens = 0
    weighted_factor = 0.0
    for e in events:
        factor = MODEL_FACTORS.get(e.get("model", ""), DEFAULT_FACTOR)
        toks = e.get("tokens_total", 0) or (e.get("tokens_in", 0) + e.get("tokens_out", 0))
        total_tokens += toks
        weighted_factor += factor * toks

    if total_tokens == 0:
        return 100.0

    avg_factor = weighted_factor / total_tokens
    score = 100.0 * (1 - (avg_factor / worst_factor))
    return round(max(0.0, min(100.0, score)), 1)


def provider_scorecard(events: list[dict]) -> list[dict]:
    """
    Rank the providers actually used by how much CO2 the team spent on each,
    annotated with a transparency score.
    """
    by_provider_kg = defaultdict(float)
    by_provider_tokens = defaultdict(int)
    for e in events:
        p = e.get("provider", "Unknown")
        by_provider_kg[p] += e.get("co2e_kg", 0.0)
        by_provider_tokens[p] += e.get("tokens_total", 0)

    rows = []
    for provider, kg in by_provider_kg.items():
        rows.append({
            "provider": provider,
            "kg": round(kg, 4),
            "tokens": by_provider_tokens[provider],
            "transparencyScore": PROVIDER_TRANSPARENCY.get(provider, 50),
        })
    return sorted(rows, key=lambda r: -r["kg"])


def _developer_rows(events: list[dict]) -> list[dict]:
    """Per-developer rows: {name, kg, team, calls, tier} (DeveloperRow)."""
    kg_by_dev: dict = defaultdict(float)
    calls_by_dev: dict = defaultdict(int)
    team_by_dev: dict = {}
    model_kg_by_dev: dict = defaultdict(lambda: defaultdict(float))

    for e in events:
        dev = e.get("developer_name", "Unknown")
        kg = e.get("co2e_kg", 0.0)
        kg_by_dev[dev] += kg
        calls_by_dev[dev] += 1
        team_by_dev.setdefault(dev, e.get("team", "Unassigned"))
        model_kg_by_dev[dev][e.get("model", "unknown")] += kg

    rows = []
    for dev, kg in kg_by_dev.items():
        # dominant model = the one this dev spent the most emissions on
        dominant = max(model_kg_by_dev[dev].items(), key=lambda x: x[1])[0] \
            if model_kg_by_dev[dev] else "unknown"
        rows.append({
            "name": dev,
            "kg": round(kg, 4),
            "team": team_by_dev.get(dev, "Unassigned"),
            "calls": calls_by_dev[dev],
            "tier": _model_tier(dominant),
        })
    return sorted(rows, key=lambda r: -r["kg"])


def _deltas(events_by_date: dict) -> dict:
    """
    Period-over-period change: split the date range in half and compare the
    later half to the earlier half. Gives the KPI tiles their up/down arrows.
    """
    dates = sorted(d for d in events_by_date if d != "unknown")
    if len(dates) < 2:
        return {"totalKgPct": 0.0, "greenScorePct": 0.0}

    mid = len(dates) // 2
    first_dates, second_dates = dates[:mid], dates[mid:]
    first_events = [e for d in first_dates for e in events_by_date[d]]
    second_events = [e for d in second_dates for e in events_by_date[d]]

    first_kg = sum(e.get("co2e_kg", 0.0) for e in first_events)
    second_kg = sum(e.get("co2e_kg", 0.0) for e in second_events)
    total_kg_pct = ((second_kg - first_kg) / first_kg * 100) if first_kg else 0.0

    first_score = green_ai_score(first_events)
    second_score = green_ai_score(second_events)
    green_pct = ((second_score - first_score) / first_score * 100) if first_score else 0.0

    return {
        "totalKgPct": round(total_kg_pct, 1),
        "greenScorePct": round(green_pct, 1),
    }


def build_dashboard(events: list[dict]) -> dict:
    """
    Produce the full dashboard payload (DashboardResponse). Budgets +
    teamsOverBudget are added by the caller (main.py).
    """
    by_use_case = defaultdict(float)
    by_team = defaultdict(float)
    by_model = defaultdict(float)
    by_date = defaultdict(float)
    events_by_date: dict = defaultdict(list)
    uc_by_date: dict = defaultdict(lambda: defaultdict(float))  # date -> uc -> kg

    total_tokens = 0
    total_cost = 0.0

    for e in events:
        kg = e.get("co2e_kg", 0.0)
        uc = e.get("use_case", "general")
        by_use_case[uc] += kg
        by_team[e.get("team", "Unassigned")] += kg
        by_model[e.get("model", "unknown")] += kg
        total_tokens += e.get("tokens_total", 0)
        total_cost += float(e.get("cost_usd", 0.0) or 0.0)

        ts = e.get("timestamp") or ""
        date = str(ts)[:10] if ts else "unknown"
        by_date[date] += kg
        events_by_date[date].append(e)
        uc_by_date[date][uc] += kg

    total_kg = sum(by_team.values())

    use_case_rows = [
        {
            "name": k,
            "kg": round(v, 4),
            "pct": round((v / total_kg * 100) if total_kg else 0, 1),
        }
        for k, v in sorted(by_use_case.items(), key=lambda x: -x[1])
    ]

    sorted_dates = sorted(by_date.keys())

    # Per-day green score trend
    green_score_trend = [
        {"date": d, "score": green_ai_score(events_by_date[d])}
        for d in sorted_dates
    ]

    # Per-day use-case trend: {date, <useCaseName>: kg, ...}
    use_case_trend = []
    for d in sorted_dates:
        row = {"date": d}
        for uc, kg in uc_by_date[d].items():
            row[uc] = round(kg, 4)
        use_case_trend.append(row)

    return {
        "totalKg": round(total_kg, 4),
        "totalTokens": total_tokens,
        "totalCostUsd": round(total_cost, 4),
        "rowCount": len(events),
        "greenAiScore": green_ai_score(events),
        "emissionsByDev": _developer_rows(events),
        "emissionsByTeam": _round_list(by_team, "name"),
        "emissionsByModel": _round_list(by_model, "name"),
        "emissionsByUseCase": use_case_rows,
        "emissionsTrend": [
            {"date": k, "kg": round(v, 4)} for k, v in sorted(by_date.items())
        ],
        "greenScoreTrend": green_score_trend,
        "useCaseTrend": use_case_trend,
        "deltas": _deltas(events_by_date),
        "providerScorecard": provider_scorecard(events),
        "methodology": {
            "pue": PUE,
            "carbonIntensityGPerKwh": CARBON_INTENSITY_G_PER_KWH,
        },
    }
