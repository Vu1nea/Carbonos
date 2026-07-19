Dev:
Model tier — bigger/more capable models cost more per token than smaller ones. A lot of real savings come from routing simple tasks to a cheap model and only escalating to a frontier model when needed.
Context length — every token you send as context (chat history, retrieved documents, system prompts) gets billed as input, so long-running conversations or big RAG contexts add up fast.
Number of calls — agentic workflows that loop, call tools, or retry multiply the number of API calls, which multiplies cost in ways that aren't obvious from a single "per request" price.
Caching — prompt/context caching can cut costs significantly when you're reusing the same large context repeatedly.
Batch vs real-time — batch processing (non-urgent, async) is often discounted compared to real-time calls.
Emissions by Developer (Bar Chart)
X-axis: Developer names
Y-axis: kg CO₂e (this month)
Sort: Highest to lowest
Color: Red → Green gradient (red = high emitter)
Why: Instantly identifies who's driving emissions.
Emissions by Use Case (Pie or Donut Chart)
Segments: code_gen, docs, analysis, chat, etc.
Show % and kg CO₂e
Why: Shows where optimization efforts should focus.
Emissions Trend (Line Chart)
X-axis: Days (last 30 days)
Y-axis: kg CO₂e
Overlay: Budget line (monthly budget / 30)
Why: Shows trajectory—are they improving or getting worse?
Team Budget Status (Table or Cards)
Columns:
Team name
Budget (kg)
Used (kg)
% of budget
Status (green/yellow/red badge)
Days remaining
Why: Governance view for managers.
Green AI Score (Gauge or Big Number)
0–100 scale
Formula (simplified):
Python
score = 100 - (actual_emissions / baseline_emissions * 50)
# Baseline: if everyone used GPT-4o for everything
Why: Single metric executives love.
