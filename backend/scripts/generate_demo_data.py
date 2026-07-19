"""
Generate synthetic AI-usage data for the demo.

Writes backend/data/demo_usage.csv with ~30 days of activity that tells a
clear story:
  - "Alice" (ML Engineering) is a heavy user of expensive models  -> high emissions
  - "Bob"   (Backend)        is a light, efficient user           -> low emissions
so the per-developer dashboard has an obvious narrative.

Deterministic (fixed seed) so the demo looks the same every run.

Usage:
    python scripts/generate_demo_data.py
"""

from __future__ import annotations
import csv
import os
import random
from datetime import datetime, timedelta

random.seed(42)  # reproducible demo

OUT_PATH = os.path.join(os.path.dirname(__file__), "..", "data", "demo_usage.csv")

# (name, team, favourite models, intensity multiplier, typical use cases)
DEVELOPERS = [
    ("Jessi", "ML Engineering", ["gpt-4o", "gemini-1-5-pro", "claude-3-5-sonnet"], 3.0,
     ["model-training", "data-analysis", "prototyping"]),
    ("Bob", "Backend", ["gpt-4o-mini", "claude-3-haiku"], 0.8,
     ["code-review", "debugging", "documentation"]),
    ("Carol", "Frontend", ["claude-3-5-sonnet", "gpt-4o-mini"], 1.2,
     ["ui-generation", "code-review", "debugging"]),
    ("Chloe", "Data", ["llama-3-8b", "gpt-4o-mini"], 0.6,
     ["data-analysis", "documentation"]),
    ("Vinodh", "ML Engineering", ["gpt-4o", "claude-3-5-sonnet"], 2.0,
     ["prototyping", "model-training", "code-review"]),
]

COLUMNS = [
    "timestamp", "developer_id", "developer_name", "team",
    "model", "provider", "tokens_in", "tokens_out",
    "use_case", "endpoint", "api_key_id",
]

PROVIDER = {
    "gpt-4o": "OpenAI", "gpt-4o-mini": "OpenAI",
    "claude-3-5-sonnet": "Anthropic", "claude-3-haiku": "Anthropic",
    "llama-3-8b": "Meta", "gemini-1-5-pro": "Google",
}


def main() -> None:
    rows = []
    start = datetime(2026, 6, 18, 9, 0, 0)  # ~30 days before the demo date

    for day in range(30):
        for idx, (name, team, models, intensity, use_cases) in enumerate(DEVELOPERS):
            # number of requests this dev makes today
            n_requests = max(0, int(random.gauss(6 * intensity, 2)))
            for _ in range(n_requests):
                ts = start + timedelta(
                    days=day, hours=random.randint(0, 8), minutes=random.randint(0, 59)
                )
                model = random.choice(models)
                # Token magnitudes reflect agentic coding (large context windows,
                # multi-step tool use). 
                tokens_in = int(random.gauss(22000, 6000) * intensity)
                tokens_out = int(random.gauss(10000, 3000) * intensity)
                rows.append({
                    "timestamp": ts.isoformat(),
                    "developer_id": f"dev-{idx+1:03d}",
                    "developer_name": name,
                    "team": team,
                    "model": model,
                    "provider": PROVIDER[model],
                    "tokens_in": max(1, tokens_in),
                    "tokens_out": max(1, tokens_out),
                    "use_case": random.choice(use_cases),
                    "endpoint": "anthropic/messages" if "claude" in model else "chat/completions",
                    "api_key_id": f"key-{team[:2].lower()}-{idx+1}",
                })

    rows.sort(key=lambda r: r["timestamp"])

    os.makedirs(os.path.dirname(OUT_PATH), exist_ok=True)
    with open(OUT_PATH, "w", newline="") as f:
        writer = csv.DictWriter(f, fieldnames=COLUMNS)
        writer.writeheader()
        writer.writerows(rows)

    print(f"Wrote {len(rows)} rows to {os.path.abspath(OUT_PATH)}")


if __name__ == "__main__":
    main()
