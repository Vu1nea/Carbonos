"""
Storage layer for CarbonOS.

An abstract Store interface and ship an InMemoryStore product. 

State held:
  - usage_events : list of enriched usage rows (one AI request each)
  - budgets      : per-team carbon budget + enforcement mode
  - users        : accounts with roles (admin vs developer) for auth
"""

from __future__ import annotations
from typing import Optional


# --- Default seed data -----------

DEFAULT_BUDGETS = {
    # Monthly CO2e budget (kg) per team + enforcement mode. Calibrated to the
    # demo dataset so the dashboard shows a clear red/yellow/green spread:
    #   ML Engineering -> over budget (RED), Frontend -> approaching (YELLOW).
    # team          budget_kg   mode
    "ML Engineering": {"budget_kg": 12.0, "mode": "soft"},
    "Frontend":       {"budget_kg": 1.2,  "mode": "soft"},
    "Backend":        {"budget_kg": 0.5,  "mode": "hard"},
    "Data":           {"budget_kg": 0.3,  "mode": "advisory"},
}

DEFAULT_USERS = {
    # email                       role           team                name
    "admin@carbonos.io":   {"role": "admin",     "team": "Platform", "name": "Admin"},
    "jess@carbonos.io":    {"role": "developer", "team": "Backend",  "name": "Jess"},
}


class InMemoryStore:
    """Simple process-memory store. Data resets when the server restarts."""

    def __init__(self) -> None:
        self.usage_events: list[dict] = []
        self.budgets: dict[str, dict] = {
            team: dict(cfg) for team, cfg in DEFAULT_BUDGETS.items()
        }
        self.users: dict[str, dict] = {
            email: dict(cfg) for email, cfg in DEFAULT_USERS.items()
        }

    # --- usage events ------------------------------------------------------

    def add_events(self, events: list[dict]) -> int:
        """Append already-enriched events. Returns how many were added."""
        self.usage_events.extend(events)
        return len(events)

    def all_events(self) -> list[dict]:
        return list(self.usage_events)

    def events_for_developer(self, developer_id: str) -> list[dict]:
        """Used by the 'developer sees only their own stats' page."""
        return [
            e for e in self.usage_events
            if e.get("developer_id") == developer_id
            or e.get("developer_name") == developer_id
        ]

    def events_for_team(self, team: str) -> list[dict]:
        """Used by the per-team budget burn-down view."""
        return [e for e in self.usage_events if e.get("team") == team]

    def reset_events(self) -> None:
        self.usage_events = []

    # --- budgets (admin-managed) ------------------------------------------

    def get_budgets(self) -> dict[str, dict]:
        return {team: dict(cfg) for team, cfg in self.budgets.items()}

    def set_budget(self, team: str, budget_kg: float, mode: str = "soft") -> dict:
        self.budgets[team] = {"budget_kg": float(budget_kg), "mode": mode}
        return self.budgets[team]

    # --- users / auth ------------------------------------------------------

    def get_user(self, email: str) -> Optional[dict]:
        user = self.users.get(email)
        return dict(user) if user else None

    def list_users(self) -> list[dict]:
        return [{"email": e, **cfg} for e, cfg in self.users.items()]

    def add_user(self, email: str, role: str, team: str, name: str) -> dict:
        self.users[email] = {"role": role, "team": team, "name": name}
        return {"email": email, **self.users[email]}

    def team_for_email(self, email: str) -> Optional[str]:
        user = self.users.get(email)
        return user["team"] if user else None


# The single app-wide store instance. Swap this line for SupabaseStore() later.
STORE: InMemoryStore = InMemoryStore()
