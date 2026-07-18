"""
Central configuration & scientific constants for CarbonOS.

Sources / methodology:
  - Energy-per-token factors are per-1000-tokens estimates derived from
    published LLM inference energy studies (see docs/methodology.md).
  - PUE (Power Usage Effectiveness) = data-centre overhead multiplier.
  - Carbon intensity = grams of CO2 emitted per kWh of grid electricity.
"""

# --- Physical / infrastructure constants -----------------------------------

# Power Usage Effectiveness: how much extra energy the data centre burns
# (cooling, networking, etc.) on top of the raw compute. 1.2 == 20% overhead,
# which is a commonly cited hyperscaler average.
PUE = 1.2

# Grid carbon intensity in grams of CO2-equivalent per kWh.
# 400 gCO2e/kWh is a representative EU grid average. Swap per region for a
# more precise report.
CARBON_INTENSITY_G_PER_KWH = 400

# --- Model energy factors --------------------------------------------------
# kWh consumed per 1,000 tokens processed, per model.
# If a model in the CSV isn't listed here, fall back to DEFAULT_FACTOR.
MODEL_FACTORS = {
    "gpt-4o": 0.0005,
    "gpt-4o-mini": 0.00015,
    "claude-3-5-sonnet": 0.0004,
    "claude-3-haiku": 0.00012,
    "llama-3-8b": 0.00008,
    "gemini-1-5-pro": 0.00045,
}
DEFAULT_FACTOR = 0.0003  # used for unknown models

# Which company provides each model
MODEL_PROVIDER = {
    "gpt-4o": "OpenAI",
    "gpt-4o-mini": "OpenAI",
    "claude-3-5-sonnet": "Anthropic",
    "claude-3-haiku": "Anthropic",
    "llama-3-8b": "Meta",
    "gemini-1-5-pro": "Google",
}

# Provider transparency score (0-100): how much verifiable energy/carbon data
# the provider publishes. Hardcoded for the demo but based on a real narrative
# (open-weight + published efficiency data ranks highest). 
PROVIDER_TRANSPARENCY = {
    "Meta": 85,       # open weights -> independently measurable
    "Anthropic": 70,  # publishes some sustainability commitments
    "Google": 65,     # publishes data-centre PUE, less per-model detail
    "OpenAI": 45,     # limited public energy disclosure
}
