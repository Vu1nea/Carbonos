"""
Storage layer for CarbonOS.

An abstract Store interface and ship an InMemoryStore product. 

State held:
  - usage_events : list of enriched usage rows (one AI request each)
  - budgets      : per-team carbon budget + enforcement mode
  - users        : accounts with roles (admin vs developer) for auth
"""

from __future__ import annotations
import os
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


class SupabaseStore:
    """
    Supabase-backed store. Implements the SAME interface as InMemoryStore, so
    the rest of the app is unchanged. Persists across restarts (unlike memory).

    Table mapping:
      usage_metrics : one AI request per row (co2e_kg <-> estimated_co2e column)
      team_budgets  : per-team budget + mode
      users         : accounts with roles
    Run db/schema.sql in the Supabase SQL editor first.
    """

    _IMPOSSIBLE_UUID = "00000000-0000-0000-0000-000000000000"

    def __init__(self, url: str, key: str) -> None:
        from supabase import create_client
        self.client = create_client(url, key)
        # Fail fast: if the schema isn't set up or creds are wrong, this raises
        # and the factory falls back to in-memory instead of 500-ing mid-demo.
        self.client.table("team_budgets").select("team").limit(1).execute()

    # --- row mapping -------------------------------------------------------

    @staticmethod
    def _to_row(e: dict) -> dict:
        """Enriched event -> usage_metrics row (co2e_kg -> estimated_co2e)."""
        return {
            "timestamp": e.get("timestamp"),
            "developer_id": e.get("developer_id"),
            "developer_name": e.get("developer_name"),
            "team": e.get("team"),
            "model": e.get("model"),
            "provider": e.get("provider"),
            "endpoint": e.get("endpoint"),
            "use_case": e.get("use_case"),
            "tokens_in": int(e.get("tokens_in", 0) or 0),
            "tokens_out": int(e.get("tokens_out", 0) or 0),
            "tokens_total": int(e.get("tokens_total", 0) or 0),
            "energy_kwh": float(e.get("energy_kwh", 0) or 0),
            "estimated_co2e": float(e.get("co2e_kg", 0) or 0),
            "cost_usd": float(e.get("cost_usd", 0) or 0),
            "api_key_id": e.get("api_key_id"),
            "source": e.get("source"),
        }

    @staticmethod
    def _from_row(r: dict) -> dict:
        """usage_metrics row -> event shape the pipeline expects (adds co2e_kg)."""
        r = dict(r)
        r["co2e_kg"] = r.get("estimated_co2e", 0) or 0
        return r

    # --- usage events ------------------------------------------------------

    def add_events(self, events: list[dict]) -> int:
        if not events:
            return 0
        rows = [self._to_row(e) for e in events]
        CHUNK = 500  # stay well under payload limits for the CSV bulk case
        for i in range(0, len(rows), CHUNK):
            self.client.table("usage_metrics").insert(rows[i:i + CHUNK]).execute()
        return len(rows)

    def all_events(self) -> list[dict]:
        # PostgREST caps responses at 1000 rows, so page through them all.
        out: list[dict] = []
        page, size = 0, 1000
        while True:
            resp = (
                self.client.table("usage_metrics")
                .select("*")
                .range(page * size, (page + 1) * size - 1)
                .execute()
            )
            batch = resp.data or []
            out.extend(batch)
            if len(batch) < size:
                break
            page += 1
        return [self._from_row(r) for r in out]

    def events_for_developer(self, developer_id: str) -> list[dict]:
        resp = (
            self.client.table("usage_metrics")
            .select("*")
            .or_(f"developer_id.eq.{developer_id},developer_name.eq.{developer_id}")
            .execute()
        )
        return [self._from_row(r) for r in (resp.data or [])]

    def reset_events(self) -> None:
        # delete requires a filter; match everything except an impossible id.
        self.client.table("usage_metrics").delete().neq("metric_id", self._IMPOSSIBLE_UUID).execute()

    # --- budgets -----------------------------------------------------------

    def get_budgets(self) -> dict[str, dict]:
        resp = self.client.table("team_budgets").select("*").execute()
        return {
            r["team"]: {"budget_kg": r["budget_kg"], "mode": r.get("mode", "soft")}
            for r in (resp.data or [])
        }

    def set_budget(self, team: str, budget_kg: float, mode: str = "soft") -> dict:
        cfg = {"team": team, "budget_kg": float(budget_kg), "mode": mode}
        self.client.table("team_budgets").upsert(cfg, on_conflict="team").execute()
        return {"budget_kg": float(budget_kg), "mode": mode}

    # --- users -------------------------------------------------------------

    def get_user(self, email: str) -> Optional[dict]:
        resp = self.client.table("users").select("*").eq("email", email).limit(1).execute()
        data = resp.data or []
        return data[0] if data else None

    def list_users(self) -> list[dict]:
        resp = self.client.table("users").select("email,name,role,team").execute()
        return resp.data or []

    def add_user(self, email: str, role: str, team: str, name: str) -> dict:
        row = {"email": email, "role": role, "team": team, "name": name}
        self.client.table("users").upsert(row, on_conflict="email").execute()
        return row

    def team_for_email(self, email: str) -> Optional[str]:
        user = self.get_user(email)
        return user.get("team") if user else None


def _make_store():
    """
    Pick the store based on env: if SUPABASE_URL + SUPABASE_KEY are set AND the
    schema is reachable, use Supabase (persistent). Otherwise fall back to
    in-memory so the app always boots. (load_dotenv() runs in main.py first.)
    """
    url = os.getenv("SUPABASE_URL")
    key = os.getenv("SUPABASE_KEY")
    if url and key:
        try:
            store = SupabaseStore(url, key)
            print(f"[CarbonOS] Storage: Supabase ({url})")
            return store
        except Exception as exc:  # bad creds / schema not run yet / offline
            print(f"[CarbonOS] Supabase unavailable ({exc}); using in-memory.")
    else:
        print("[CarbonOS] Storage: in-memory (no SUPABASE_URL/KEY set).")
    return InMemoryStore()


# The single app-wide store instance.
STORE = _make_store()
