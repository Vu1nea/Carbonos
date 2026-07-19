"""
Aggregation layer, turns the flat list of usage events into the shaped
objects the frontend dashboard consumes.

Slice emissions by developer, by team, by use_case (scenario), by model, 
and over time. 
"""

from __future__ import annotations
from collections import defaultdict
from datetime import datetime, timedelta

from app.config import (
    MODEL_FACTORS,
    DEFAULT_FACTOR,
    PROVIDER_TRANSPARENCY,
    PUE,
    CARBON_INTENSITY_G_PER_KWH,
    tier_for_model,
)


def _event_tokens(e: dict) -> int:
    return e.get("tokens_total", 0) or (e.get("tokens_in", 0) + e.get("tokens_out", 0))


def _event_date(e: dict) -> str:
    ts = e.get("timestamp") or ""
    return str(ts)[:10] if ts else "unknown"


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
    annotated with a transparency score. Supports the 'provider scorecard'
    novelty: teams can see which vendors are both dirty AND opaque.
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


def developer_rows(events: list[dict]) -> list[dict]:
    """
    Per-developer rows for the developers table: emissions, call volume, the
    team they belong to, and their dominant model tier (by tokens). Everything
    is derived from the stored events — no external metadata needed.
    """
    by_dev_kg: dict = defaultdict(float)
    by_dev_calls: dict = defaultdict(int)
    by_dev_team: dict = defaultdict(lambda: defaultdict(int))     # dev -> team -> count
    by_dev_tier: dict = defaultdict(lambda: defaultdict(int))     # dev -> tier -> tokens

    for e in events:
        dev = e.get("developer_name", "Unknown")
        by_dev_kg[dev] += e.get("co2e_kg", 0.0)
        by_dev_calls[dev] += 1
        by_dev_team[dev][e.get("team", "Unassigned")] += 1
        by_dev_tier[dev][tier_for_model(e.get("model", ""))] += _event_tokens(e)

    rows = []
    for dev, kg in by_dev_kg.items():
        team = max(by_dev_team[dev].items(), key=lambda x: x[1])[0]
        tiers = by_dev_tier[dev]
        tier = max(tiers.items(), key=lambda x: x[1])[0] if tiers else "unknown"
        rows.append({
            "name": dev,
            "kg": round(kg, 4),
            "team": team,
            "calls": by_dev_calls[dev],
            "tier": tier,
        })
    return sorted(rows, key=lambda r: -r["kg"])


def green_score_trend(events: list[dict]) -> list[dict]:
    """Green AI Score per calendar day (efficiency of model choices over time)."""
    by_date: dict = defaultdict(list)
    for e in events:
        by_date[_event_date(e)].append(e)
    return [
        {"date": d, "score": green_ai_score(evs)}
        for d, evs in sorted(by_date.items())
        if d != "unknown"
    ]


def use_case_trend(events: list[dict]) -> list[dict]:
    """
    Stacked daily emissions by use-case: one row per date, with a key per
    use-case → kg for that day. Use-case keys vary with the data.
    """
    by_date: dict = defaultdict(lambda: defaultdict(float))
    for e in events:
        d = _event_date(e)
        if d == "unknown":
            continue
        by_date[d][e.get("use_case", "general")] += e.get("co2e_kg", 0.0)
    return [
        {"date": d, **{uc: round(v, 4) for uc, v in ucs.items()}}
        for d, ucs in sorted(by_date.items())
    ]


def _window_totals(events: list[dict], start: datetime, end: datetime) -> tuple[float, float]:
    """(total kg, green score) for events with timestamp in [start, end)."""
    window = []
    for e in events:
        d = _event_date(e)
        if d == "unknown":
            continue
        try:
            ts = datetime.fromisoformat(d)
        except ValueError:
            continue
        if start <= ts < end:
            window.append(e)
    kg = sum(e.get("co2e_kg", 0.0) for e in window)
    return kg, green_ai_score(window)


def compute_deltas(events: list[dict]) -> dict:
    """
    Percentage change of total kg and Green Score, last 30 days vs the prior 30.
    Anchored to the latest date present in the data (so it works on demo data
    regardless of the current wall-clock date).
    """
    dates = [_event_date(e) for e in events]
    valid = sorted(d for d in dates if d != "unknown")
    if not valid:
        return {"totalKgPct": 0.0, "greenScorePct": 0.0}

    try:
        anchor = datetime.fromisoformat(valid[-1]) + timedelta(days=1)
    except ValueError:
        return {"totalKgPct": 0.0, "greenScorePct": 0.0}

    recent_start = anchor - timedelta(days=30)
    prior_start = anchor - timedelta(days=60)

    recent_kg, recent_score = _window_totals(events, recent_start, anchor)
    prior_kg, prior_score = _window_totals(events, prior_start, recent_start)

    def pct(recent: float, prior: float) -> float:
        if prior == 0:
            return 0.0
        return round((recent - prior) / prior * 100, 1)

    return {
        "totalKgPct": pct(recent_kg, prior_kg),
        "greenScorePct": pct(recent_score, prior_score),
    }


def build_dashboard(events: list[dict]) -> dict:
    """
    Produce the full dashboard payload the frontend expects. Budgets are added
    by the caller (main.py) so this module stays budget-agnostic.
    """
    by_dev = defaultdict(float)
    by_use_case = defaultdict(float)
    by_team = defaultdict(float)
    by_model = defaultdict(float)
    by_date = defaultdict(float)

    total_tokens = 0
    total_cost = 0.0

    for e in events:
        kg = e.get("co2e_kg", 0.0)
        by_dev[e.get("developer_name", "Unknown")] += kg
        by_use_case[e.get("use_case", "general")] += kg
        by_team[e.get("team", "Unassigned")] += kg
        by_model[e.get("model", "unknown")] += kg
        total_tokens += e.get("tokens_total", 0)
        total_cost += float(e.get("cost_usd", 0.0) or 0.0)

        ts = e.get("timestamp") or ""
        date = str(ts)[:10] if ts else "unknown"
        by_date[date] += kg

    total_kg = sum(by_dev.values())

    use_case_rows = [
        {
            "name": k,
            "kg": round(v, 4),
            "pct": round((v / total_kg * 100) if total_kg else 0, 1),
        }
        for k, v in sorted(by_use_case.items(), key=lambda x: -x[1])
    ]

    return {
        "totalKg": round(total_kg, 4),
        "totalTokens": total_tokens,
        "totalCostUsd": round(total_cost, 4),
        "rowCount": len(events),
        "greenAiScore": green_ai_score(events),
        "emissionsByDev": developer_rows(events),
        "emissionsByTeam": _round_list(by_team, "name"),
        "emissionsByModel": _round_list(by_model, "name"),
        "emissionsByUseCase": use_case_rows,
        "emissionsTrend": [
            {"date": k, "kg": round(v, 4)}
            for k, v in sorted(by_date.items())
        ],
        "greenScoreTrend": green_score_trend(events),
        "useCaseTrend": use_case_trend(events),
        "deltas": compute_deltas(events),
        "providerScorecard": provider_scorecard(events),
        "methodology": {
            "pue": PUE,
            "carbonIntensityGPerKwh": CARBON_INTENSITY_G_PER_KWH,
        },
    }