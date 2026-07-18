"""
Emissions engine

Given one usage record (a single AI request), compute the energy used and the
resulting CO2 emissions. 

    total_tokens = tokens_in + tokens_out
    energy_kwh   = (total_tokens / 1000) * model_factor
    energy_kwh  *= PUE                       # add data-centre overhead
    co2e_grams   = energy_kwh * CARBON_INTENSITY_G_PER_KWH
    co2e_kg      = co2e_grams / 1000
"""

from app.config import (
    PUE,
    CARBON_INTENSITY_G_PER_KWH,
    MODEL_FACTORS,
    DEFAULT_FACTOR,
    MODEL_PROVIDER,
)


def _to_int(value) -> int:
    """Values may arrive as strings (CSV) or ints (OTel)."""
    try:
        return int(float(value))
    except (TypeError, ValueError):
        return 0


def calculate_emissions(row: dict) -> dict:
    """
    Take one normalized usage row and return it enriched with energy +
    emissions fields. Returns a NEW dict (original untouched) with added keys:
        tokens_total, energy_kwh, co2e_kg, provider
    """
    tokens_in = _to_int(row.get("tokens_in"))
    tokens_out = _to_int(row.get("tokens_out"))
    total_tokens = tokens_in + tokens_out

    model = str(row.get("model", "")).strip()
    factor = MODEL_FACTORS.get(model, DEFAULT_FACTOR)

    energy_kwh = (total_tokens / 1000) * factor
    energy_with_pue = energy_kwh * PUE
    co2e_grams = energy_with_pue * CARBON_INTENSITY_G_PER_KWH
    co2e_kg = co2e_grams / 1000

    # Treat placeholder/blank provider values as "not provided" so always
    # fall back to deriving it from the model (CSV rows come in with "n/a").
    given_provider = str(row.get("provider") or "").strip().lower()
    provider = row.get("provider")
    if given_provider in ("", "n/a", "unknown", "none"):
        provider = MODEL_PROVIDER.get(model, "Unknown")

    enriched = {
        **row,
        "tokens_in": tokens_in,
        "tokens_out": tokens_out,
        "tokens_total": total_tokens,
        "energy_kwh": round(energy_with_pue, 6),
        "co2e_kg": round(co2e_kg, 6),
        "provider": provider,
        # CSRD audit trail: store the exact factor used for this row.
        "emission_factor_kwh_per_1k": factor,
    }
    return enriched
