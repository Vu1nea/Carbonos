"""
Gemini-powered insights chatbot.

Given the current emissions dashboard summary plus a user question, ask Gemini
for concrete, actionable ways to REDUCE AI carbon usage (e.g. "route these
summarization calls to a smaller model", "your Backend team's refactoring
scenario is 40% of emissions — cache results").

Design choices:
  - Calls the Gemini REST API via stdlib urllib (no extra dependency, works on
    Python 3.14). Set GEMINI_API_KEY in the environment to enable.
"""

from __future__ import annotations
import json
import os
import urllib.request
import urllib.error

GEMINI_MODEL = os.getenv("GEMINI_MODEL", "gemini-flash-latest")
GEMINI_URL = (
    "https://generativelanguage.googleapis.com/v1beta/models/"
    "{model}:generateContent?key={key}"
)

SYSTEM_PREAMBLE = (
    "You are CarbonOS Advisor, an assistant that helps engineering teams "
    "reduce the carbon emissions of their AI usage. Be specific and concise. "
    "Prefer concrete actions (switch model X->Y, cache, batch, shorten "
    "prompts) tied to the data you are given. Answer in 3-5 short bullets."
)


def _rule_based_insight(dashboard: dict, question: str) -> str:
    """Deterministic fallback so the chatbot always returns something useful."""
    tips: list[str] = []

    by_model = dashboard.get("emissionsByModel", [])
    if by_model:
        worst = by_model[0]
        tips.append(
            f"Your highest-emitting model is **{worst['name']}** "
            f"({worst['kg']} kg CO₂e). Route non-critical calls to a smaller "
            f"model (e.g. a *-mini / haiku tier) to cut this sharply."
        )

    by_uc = dashboard.get("emissionsByUseCase", [])
    if by_uc:
        top = by_uc[0]
        tips.append(
            f"The **{top['name']}** use case is {top['pct']}% of emissions. "
            f"Cache repeated results and shorten prompts for this scenario."
        )

    score = dashboard.get("greenAiScore")
    if score is not None:
        tips.append(
            f"Green AI Score is {score}/100 — driven by model choice. "
            f"Shifting volume to greener models raises this directly."
        )

    over = [t for t in dashboard.get("teamBudgets", []) if t.get("overBudget")]
    if over:
        names = ", ".join(t["team"] for t in over)
        tips.append(f"Teams over budget: **{names}**. Prioritize them for review.")

    if not tips:
        tips.append("Upload usage data to get tailored reduction insights.")

    return "Here are ways to reduce your AI emissions:\n\n- " + "\n- ".join(tips)


def _call_gemini(prompt: str, api_key: str) -> str:
    url = GEMINI_URL.format(model=GEMINI_MODEL, key=api_key)
    body = json.dumps({
        "contents": [{"parts": [{"text": prompt}]}],
    }).encode("utf-8")

    req = urllib.request.Request(
        url, data=body, headers={"Content-Type": "application/json"}, method="POST"
    )
    with urllib.request.urlopen(req, timeout=20) as resp:
        payload = json.loads(resp.read().decode("utf-8"))

    # Navigate Gemini's response shape defensively.
    candidates = payload.get("candidates", [])
    if not candidates:
        raise ValueError("No candidates in Gemini response")
    parts = candidates[0].get("content", {}).get("parts", [])
    return "".join(p.get("text", "") for p in parts).strip()


def get_insight(dashboard: dict, question: str) -> dict:
    """
    Return {"reply": str, "source": "gemini"|"fallback"}.
    Never raises — falls back to rule-based advice on any error.
    """
    api_key = os.getenv("GEMINI_API_KEY")
    if not api_key:
        return {"reply": _rule_based_insight(dashboard, question), "source": "fallback"}

    # Give Gemini a compact snapshot of the data to ground its answer.
    snapshot = {
        "totalKg": dashboard.get("totalKg"),
        "greenAiScore": dashboard.get("greenAiScore"),
        "emissionsByModel": dashboard.get("emissionsByModel", [])[:5],
        "emissionsByUseCase": dashboard.get("emissionsByUseCase", [])[:5],
        "teamBudgets": dashboard.get("teamBudgets", []),
    }
    prompt = (
        f"{SYSTEM_PREAMBLE}\n\nCurrent emissions data (JSON):\n"
        f"{json.dumps(snapshot)}\n\nUser question: {question}"
    )

    try:
        reply = _call_gemini(prompt, api_key)
        if not reply:
            raise ValueError("Empty Gemini reply")
        return {"reply": reply, "source": "gemini"}
    except (urllib.error.URLError, ValueError, KeyError, TimeoutError):
        return {"reply": _rule_based_insight(dashboard, question), "source": "fallback"}