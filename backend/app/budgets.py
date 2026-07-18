"""
Budget & governance layer.

Admins set a monthly carbon budget (kg CO2e) per team plus an enforcement MODE. 
The mode decides what happens as a team approaches / exceeds its budget:

    advisory : never blocks. Purely informational. (visibility only)
    soft     : warns past a threshold, flags when over, but still allows.
    hard     : would BLOCK new requests once the budget is exceeded.

The status colour (green/yellow/red) drives the dashboard table, and
check_request() is what an enforcement gateway would call before letting a new
AI request through — it returns allow/warn/block for a projected cost.
"""

from __future__ import annotations
from collections import defaultdict

# Warn once a team passes this fraction of its budget (yellow zone).
WARNING_THRESHOLD = 0.80


def _status_for(pct: float) -> str:
    if pct < WARNING_THRESHOLD * 100:
        return "green"
    if pct < 100:
        return "yellow"
    return "red"


def evaluate_budgets(events: list[dict], budgets: dict[str, dict]) -> list[dict]:
    """
    Compare each team's actual emissions against its budget.

    events  : enriched usage events (need team + co2e_kg)
    budgets : {team: {"budget_kg": float, "mode": str}}
    Returns one row per budgeted team for the dashboard table.
    """
    actual_by_team = defaultdict(float)
    for e in events:
        actual_by_team[e.get("team", "Unassigned")] += e.get("co2e_kg", 0.0)

    rows = []
    for team, cfg in budgets.items():
        budget_kg = float(cfg.get("budget_kg", 0.0))
        mode = cfg.get("mode", "soft")
        actual = actual_by_team.get(team, 0.0)
        pct = (actual / budget_kg * 100) if budget_kg else 0.0
        rows.append({
            "team": team,
            "budget": round(budget_kg, 2),
            "actual": round(actual, 2),
            "pct": round(pct, 1),
            "mode": mode,
            "status": _status_for(pct),
            "overBudget": actual > budget_kg,
        })
    return sorted(rows, key=lambda r: -r["pct"])


def teams_over_budget(budget_rows: list[dict]) -> int:
    return sum(1 for r in budget_rows if r["overBudget"])


def check_request(
    team: str,
    projected_kg: float,
    events: list[dict],
    budgets: dict[str, dict],
) -> dict:
    """
    Enforcement gateway: given a team about to spend `projected_kg` more,
    decide allow / warn / block based on its budget + mode.
    """
    cfg = budgets.get(team)
    if not cfg:
        return {"decision": "allow", "reason": f"No budget set for team '{team}'."}

    budget_kg = float(cfg.get("budget_kg", 0.0))
    mode = cfg.get("mode", "soft")

    current = sum(e.get("co2e_kg", 0.0) for e in events if e.get("team") == team)
    projected_total = current + projected_kg
    pct = (projected_total / budget_kg * 100) if budget_kg else 0.0

    over = projected_total > budget_kg
    warning = pct >= WARNING_THRESHOLD * 100

    if mode == "advisory":
        decision = "allow"
    elif mode == "hard":
        decision = "block" if over else ("warn" if warning else "allow")
    else:  # soft
        decision = "warn" if (over or warning) else "allow"

    return {
        "team": team,
        "mode": mode,
        "decision": decision,
        "currentKg": round(current, 4),
        "projectedKg": round(projected_total, 4),
        "budgetKg": round(budget_kg, 2),
        "pct": round(pct, 1),
        "reason": (
            f"Team at {round(pct, 1)}% of budget under '{mode}' mode "
            f"-> {decision}."
        ),
    }