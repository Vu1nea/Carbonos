"""
Send a realistic Claude Code OTLP/JSON log payload to the backend.

This SIMULATES exactly what Claude Code POSTs to /v1/logs when telemetry is on,
proves the star ingestion path works without configuring a real Claude Code session. 

Usage:
    python scripts/send_test_otel.py                 # sends 1 api_request event
    python scripts/send_test_otel.py 5               # sends 5 events
    BACKEND=http://localhost:8000 python scripts/send_test_otel.py
"""

from __future__ import annotations
import json
import os
import sys
import random
import urllib.request
from datetime import datetime, timedelta, timezone

BACKEND = os.getenv("BACKEND", "http://localhost:8000")

MODELS = ["claude-3-5-sonnet", "claude-3-haiku", "gpt-4o", "gpt-4o-mini"]
USE_CASES = ["code-review", "debugging", "refactoring", "documentation"]


def _kv(key, value):
    """Build one OTLP attribute {key, value:{typedValue}}."""
    if isinstance(value, bool):
        return {"key": key, "value": {"boolValue": value}}
    if isinstance(value, int):
        # OTLP/JSON encodes ints as strings
        return {"key": key, "value": {"intValue": str(value)}}
    if isinstance(value, float):
        return {"key": key, "value": {"doubleValue": value}}
    return {"key": key, "value": {"stringValue": str(value)}}


def build_payload(n: int) -> dict:
    """Construct an OTLP/JSON logs export with n api_request events."""
    log_records = []
    now = datetime.now(timezone.utc)
    for i in range(n):
        ts = (now - timedelta(minutes=i)).isoformat()
        tokens_in = random.randint(800, 4000)
        tokens_out = random.randint(300, 2000)
        model = random.choice(MODELS)
        record_attrs = [
            _kv("event.name", "claude_code.api_request"),
            _kv("event.timestamp", ts),
            _kv("model", model),
            _kv("input_tokens", tokens_in),
            _kv("output_tokens", tokens_out),
            _kv("cache_read_tokens", random.randint(0, 500)),
            _kv("cost_usd", round(random.uniform(0.002, 0.05), 5)),
            _kv("duration_ms", random.randint(500, 4000)),
            _kv("request_id", f"req_{random.randint(10000, 99999)}"),
            _kv("query_source", random.choice(["main", "subagent"])),
        ]
        log_records.append({
            "timeUnixNano": str(int(now.timestamp() * 1e9)),
            "body": {"stringValue": "claude_code.api_request"},
            "attributes": record_attrs,
        })

    # Resource attributes: identity + injected team/name (OTEL_RESOURCE_ATTRIBUTES)
    resource_attrs = [
        _kv("user.email", "jess@carbonos.io"),
        _kv("user.account_uuid", "uuid-jess-001"),
        _kv("team", "Backend"),
        _kv("developer_name", "Jess"),
        _kv("service.name", "claude-code"),
    ]

    return {
        "resourceLogs": [{
            "resource": {"attributes": resource_attrs},
            "scopeLogs": [{
                "scope": {"name": "com.anthropic.claude_code"},
                "logRecords": log_records,
            }],
        }],
    }


def main() -> None:
    n = int(sys.argv[1]) if len(sys.argv) > 1 else 1
    payload = build_payload(n)
    data = json.dumps(payload).encode("utf-8")
    url = f"{BACKEND}/v1/logs"
    req = urllib.request.Request(
        url, data=data, headers={"Content-Type": "application/json"}, method="POST"
    )
    with urllib.request.urlopen(req, timeout=15) as resp:
        print(f"POST {url} -> {resp.status}")
        print(resp.read().decode("utf-8"))


if __name__ == "__main__":
    main()