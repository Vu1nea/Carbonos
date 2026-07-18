"""
CSV ingestion path, used for bulk / historical upload.

Uses Python's stdlib `csv`. Only need to read a handful of columns, 
so the stdlib is faster to install and lighter to deploy.

Each parsed row is normalized to the same event shape every ingestion path
produces (see otel_parser.py). That normalized shape maps 1:1 onto the target
`AI Usage Metrics` table: developer_id->user_id, team->team_id, etc.

Expected columns (extra columns are kept, missing required ones raise):
    timestamp, developer_id, developer_name, team,
    model, tokens_in, tokens_out, use_case
Optional: endpoint, api_key_id, provider
"""

from __future__ import annotations
import csv
import io

REQUIRED_COLUMNS = [
    "timestamp", "developer_id", "developer_name", "team",
    "model", "tokens_in", "tokens_out", "use_case",
]


def parse_csv_bytes(content: bytes) -> list[dict]:
    """
    Parse raw CSV bytes into a list of normalized usage-event dicts.
    Raises ValueError if required columns are missing.
    """
    text = content.decode("utf-8-sig")  
    reader = csv.DictReader(io.StringIO(text))

    headers = set(reader.fieldnames or [])
    missing = set(REQUIRED_COLUMNS) - headers
    if missing:
        raise ValueError(f"Missing required columns: {sorted(missing)}")

    events: list[dict] = []
    for raw in reader:
        events.append({
            "timestamp": raw.get("timestamp"),
            "developer_id": raw.get("developer_id"),
            "developer_name": raw.get("developer_name"),
            "team": raw.get("team"),
            "model": raw.get("model"),
            "tokens_in": raw.get("tokens_in", 0),
            "tokens_out": raw.get("tokens_out", 0),
            "use_case": raw.get("use_case", "general"),
            "endpoint": raw.get("endpoint", "csv-import"),
            "api_key_id": raw.get("api_key_id", "n/a"),
            "provider": raw.get("provider", "n/a"),
            "source": "csv",
        })
    return events
