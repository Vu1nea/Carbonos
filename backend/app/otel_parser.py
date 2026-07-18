"""
OpenTelemetry (OTLP/JSON) parser — the Claude Code ingestion core.

Claude Code, when configured with:
    CLAUDE_CODE_ENABLE_TELEMETRY=1
    OTEL_LOGS_EXPORTER=otlp
    OTEL_EXPORTER_OTLP_PROTOCOL=http/json
    OTEL_EXPORTER_OTLP_ENDPOINT=http://<our-backend>:8000
...POSTs OTLP/JSON log payloads to  <endpoint>/v1/logs  every few seconds.

Each AI request Claude Code makes produces a `claude_code.api_request` event
(an OTLP "log record") whose attributes carry the token counts, model, cost,
etc. This module flattens that nested OTLP envelope into our flat, normalized
usage-event schema so the rest of the pipeline (emissions -> store -> API)
doesn't need to know anything about OpenTelemetry.

Normalized event schema (also used by CSV + generic ingest):
    timestamp, developer_id, developer_name, team, model,
    tokens_in, tokens_out, use_case, endpoint, api_key_id, source
"""

from __future__ import annotations
from typing import Any

from app.store import STORE

# The Claude Code event that carries per-request token usage.
API_REQUEST_EVENT = "claude_code.api_request"


def _attr_value(value_obj: dict) -> Any:
    """
    OTLP encodes every attribute value with a type tag, e.g.
        {"stringValue": "gpt-4o"}
        {"intValue": "1234"}      <- note: ints arrive as STRINGS in OTLP/JSON
        {"doubleValue": 0.42}
        {"boolValue": true}
    Return the plain Python value.
    """
    if not isinstance(value_obj, dict):
        return value_obj
    if "stringValue" in value_obj:
        return value_obj["stringValue"]
    if "intValue" in value_obj:
        try:
            return int(value_obj["intValue"])
        except (TypeError, ValueError):
            return 0
    if "doubleValue" in value_obj:
        try:
            return float(value_obj["doubleValue"])
        except (TypeError, ValueError):
            return 0.0
    if "boolValue" in value_obj:
        return bool(value_obj["boolValue"])
    return value_obj.get("stringValue")


def _attrs_to_dict(attributes: list[dict] | None) -> dict:
    """Turn OTLP's [{"key":..,"value":{..}}, ...] list into a flat dict."""
    out: dict = {}
    for attr in attributes or []:
        key = attr.get("key")
        if key is not None:
            out[key] = _attr_value(attr.get("value", {}))
    return out


def _iso_from_nano(time_unix_nano: str | int | None) -> str | None:
    """
    OTLP timestamps are nanoseconds-since-epoch (often as a string).
    We keep it simple and defer real datetime formatting to callers; here we
    return None if absent so the caller can fall back to the event.timestamp
    attribute (which Claude Code sends as ISO 8601).
    """
    return None  # we prefer the ISO event.timestamp attribute (see below)


def _derive_use_case(record_attrs: dict) -> str:
    """
    Claude Code telemetry has no explicit 'use_case', but it DOES attribute
    each request to a subagent / skill / query source. We map those to a
    human-friendly scenario label. Falls back to 'general'.
    """
    if record_attrs.get("agent.name"):
        return f"agent:{record_attrs['agent.name']}"
    if record_attrs.get("skill.name"):
        return f"skill:{record_attrs['skill.name']}"
    qs = record_attrs.get("query_source")
    if qs and qs != "main":
        return qs  # e.g. "subagent", "auxiliary"
    return "general"


def parse_logs_payload(payload: dict) -> list[dict]:
    """
    Convert an OTLP/JSON logs export into a list of normalized usage events.
    Only `claude_code.api_request` records (which carry tokens) become events;
    everything else is ignored.
    """
    events: list[dict] = []

    for resource_log in payload.get("resourceLogs", []):
        # Resource-level attributes carry user identity + anything set via
        # OTEL_RESOURCE_ATTRIBUTES (we use that to inject team + developer_name).
        resource = resource_log.get("resource", {})
        resource_attrs = _attrs_to_dict(resource.get("attributes"))

        for scope_log in resource_log.get("scopeLogs", []):
            for record in scope_log.get("logRecords", []):
                record_attrs = _attrs_to_dict(record.get("attributes"))

                # Event name may be an attribute or the log body.
                event_name = record_attrs.get("event.name")
                if not event_name:
                    body = record.get("body", {})
                    event_name = body.get("stringValue") if isinstance(body, dict) else None

                if event_name != API_REQUEST_EVENT:
                    continue

                # Merge resource + record attributes (record wins on conflict).
                a = {**resource_attrs, **record_attrs}

                email = a.get("user.email") or a.get("developer_id") or "unknown@unknown"
                # team: explicit resource attr wins; else map via users table.
                team = a.get("team") or STORE.team_for_email(email) or "Unassigned"
                dev_name = a.get("developer_name") or email.split("@")[0]

                event = {
                    "timestamp": a.get("event.timestamp"),  # ISO 8601 from Claude Code
                    "developer_id": a.get("user.account_uuid") or email,
                    "developer_name": dev_name,
                    "team": team,
                    "model": a.get("model", "unknown"),
                    "tokens_in": a.get("input_tokens", 0),
                    "tokens_out": a.get("output_tokens", 0),
                    "use_case": _derive_use_case(a),
                    "endpoint": a.get("endpoint") or "anthropic/messages",
                    "api_key_id": a.get("api_key_id") or a.get("request_id") or "n/a",
                    "source": "claude_code",
                    # bonus fields Claude Code gives us for free:
                    "cost_usd": a.get("cost_usd", 0.0),
                    "cache_read_tokens": a.get("cache_read_tokens", 0),
                    "duration_ms": a.get("duration_ms", 0),
                }
                events.append(event)

    return events


def summarize_metrics_payload(payload: dict) -> dict:
    """
    We accept /v1/metrics so Claude Code's metrics exporter doesn't error, but
    per-request rows come from the LOGS (events) path above. Here we just tally
    the total tokens reported in the `claude_code.token.usage` counter so the
    endpoint can return a useful acknowledgement. Not stored as events.
    """
    total_tokens = 0
    for rm in payload.get("resourceMetrics", []):
        for sm in rm.get("scopeMetrics", []):
            for metric in sm.get("metrics", []):
                if metric.get("name") != "claude_code.token.usage":
                    continue
                summ = metric.get("sum", {})
                for dp in summ.get("dataPoints", []):
                    val = dp.get("asInt", dp.get("asDouble", 0))
                    try:
                        total_tokens += int(float(val))
                    except (TypeError, ValueError):
                        pass
    return {"token_usage_total": total_tokens}
