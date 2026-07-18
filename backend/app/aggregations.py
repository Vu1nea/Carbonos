"""
Aggregation layer, turns the flat list of usage events into the shaped
objects the frontend dashboard consumes.

Slice emissions by developer, by team, by use_case (scenario), by model, 
and over time. 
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
        "emissionsByDev": _round_list(by_dev, "name"),
        "emissionsByTeam": _round_list(by_team, "name"),
        "emissionsByModel": _round_list(by_model, "name"),
        "emissionsByUseCase": use_case_rows,
        "emissionsTrend": [
            {"date": k, "kg": round(v, 4)}
            for k, v in sorted(by_date.items())
        ],
        "providerScorecard": provider_scorecard(events),
        "methodology": {
            "pue": PUE,
            "carbonIntensityGPerKwh": CARBON_INTENSITY_G_PER_KWH,
        },
    }