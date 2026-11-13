# Trading Agent — Scoring Rubric (canonical reference)

This is the single source of truth for how the trading agent turns raw data
into scores. All five phase skills (`trading-agent-gather`,
`trading-agent-technical`, `trading-agent-fundamental`,
`trading-agent-sentiment`, `trading-agent-rank`) point here instead of
restating the rubric, so there's one place to tune weights/thresholds.

`scripts/scoring.mjs` implements this rubric in code — always run scores
through that script rather than computing them by hand, so every run applies
identical arithmetic.

## Why these three dimensions

Technical, fundamental, and sentiment were chosen because they map cleanly
onto what the app's own free-tier data sources can actually support (see
CLAUDE.md's "two data sources, deliberately layered" section) — this rubric
does not assume data the app doesn't have (e.g. no live P/E from the
internal API, no volume history, no true 200-day SMA). Where a classic
indicator needs data the free tier doesn't expose, this doc says so and
names the substitute, rather than silently faking precision.

## Data limitations that shape the formulas below

- `getHistory()` (server/src/yahoo.js) only returns **close price** per
  point — no volume, no intraday high/low. Volume-based signals (OBV,
  volume-confirmed breakouts) are **not used** for this reason.
- The longest daily-granularity range is `6mo` (~126 points). There is no
  true 200-daily-close SMA available. **`sma40w`** (40 weekly closes from
  the `1y` range, ≈200 trading days) is the long-term-trend substitute.
- 52-week range position is computed from **weekly closes**, not true
  intraday highs/lows over a year — an approximation, always labeled as such
  in output.
- Fundamentals from the app's own API are limited to Finnhub's free-tier
  profile (market cap, industry) and earnings actuals/estimates
  (`/api/earnings/:symbol`) — no P/E, no revenue growth, no analyst
  targets. Those require optional WebSearch enrichment (see Phase 3),
  always cited with source + date and capped in scoring weight below raw
  app data, since they're outside the app's own verified pipeline.
- There is no real sentiment API on the free tier (Finnhub's is paid-only —
  see CLAUDE.md "Market Sentiment is derived market breadth, not a real
  sentiment score"). This rubric follows the same principle: sentiment here
  is a keyword-lexicon heuristic over real headlines plus the app's own
  market-breadth calculation, not a claimed "true" sentiment score.

## Phase 2 — Technical Score (0–100)

Computed by `scripts/indicators.mjs` (raw math) then scored by
`scripts/scoring.mjs`. Baseline 50, additive signal points, clamped to
[0, 100].

| Signal | Condition | Points |
|---|---|---|
| Price vs SMA20 | above / below | +8 / −8 |
| Price vs SMA50 | above / below | +7 / −7 |
| Price vs SMA40w (long-term proxy) | above / below | +10 / −10 |
| SMA20 vs SMA50 (cross state) | bullish / bearish | +10 / −10 |
| RSI(14) | >70 overbought | −8 |
| | 55–70 bullish momentum | +10 |
| | 45–55 neutral | 0 |
| | 30–45 bearish momentum | −10 |
| | <30 oversold (contrarian bounce) | +8 |
| 1-month ROC | >+8% / +3–8% / −3–+3% / −3–−8% / <−8% | +8 / +5 / 0 / −5 / −8 |
| 3-month ROC | >+15% / +5–15% / −5–+5% / −5–−15% / <−15% | +7 / +4 / 0 / −4 / −7 |
| 52w range position | >0.8 / 0.5–0.8 / 0.2–0.5 / <0.2 | +6 / +3 / −3 / −6 |

Annualized volatility is **not** scored directly — it feeds confidence only
(see below), since high volatility isn't inherently bullish or bearish.

## Phase 3 — Fundamental Score (0–100)

Baseline 50, additive, clamped to [0, 100]. Six signals, weighted so the one
signal drawn from this app's own verified data (earnings surprise) carries
the most weight and the five WebSearch-sourced signals each carry less —
methodology below was reworked after comparing against a professional
multi-factor stock report (Simply Wall St's MSFT page), which independently
checks valuation from three different angles (DCF, PEG, analyst targets)
plus financial health and insider activity rather than collapsing
"fundamentals" into one vague call.

| Signal | Condition | Points |
|---|---|---|
| Earnings surprise trend (last 4 quarters, `/api/earnings/:symbol`) | avg surprise >+5%, ≥3/4 beats | +20 |
| | avg surprise 0–5%, ≥2/4 beats | +10 |
| | mixed / ~0 | 0 |
| | avg surprise negative, ≥2/4 misses | −10 |
| | avg surprise <−5%, ≥3/4 misses | −20 |
| Growth-adjusted valuation — PEG (WebSearch: P/E + consensus forward growth %, computed by `scoring.mjs`, not eyeballed) | PEG < 1.0 | +15 |
| | PEG 1.0–1.5 | +7 |
| | PEG 1.5–2.5 | −7 |
| | PEG > 2.5 | −15 |
| | P/E or growth rate unavailable | 0 |
| DCF fair value vs price (WebSearch: an intrinsic/DCF-based fair value figure, e.g. from a source that publishes one — independent of sell-side price targets) | price ≥15% below fair value | +12 |
| | price 0–15% below fair value | +6 |
| | price 0–15% above fair value | −6 |
| | price ≥15% above fair value | −12 |
| | unavailable | 0 |
| Analyst consensus rating (WebSearch, optional) | Buy/Strong Buy | +12 |
| | Hold | 0 |
| | Sell/Underweight | −12 |
| | unavailable | 0 |
| Financial health — debt/equity ratio (WebSearch, optional) | D/E < 30% | +10 |
| | D/E 30–100% | 0 |
| | D/E > 100% | −10 |
| | unavailable | 0 |
| Insider activity, trailing ~3–6 months (WebSearch, optional) | net buying | +8 |
| | net selling, characterized as routine (10b5-1 plan, scheduled diversification language) | −4 |
| | net selling, notable (large/concentrated, not clearly routine) | −8 |
| | mixed/unclear/unavailable | 0 |

**Why DCF and analyst-target and PEG all separately** — they're
genuinely different methodologies for the same underlying question ("is
this cheap or expensive"), and they can diverge a lot: for MSFT on
2026-07-18, a DCF-based fair value put it only ~6% undervalued while
sell-side analyst targets implied ~40–50% undervalued. Sell-side targets
run structurally more bullish than DCF; scoring both instead of picking
one avoids anchoring the whole fundamental read on the more optimistic
source.

**Insider activity is intentionally the smallest-weighted WebSearch
signal** (±8, vs ±12–15 for the others) because routine executive selling
(scheduled diversification, tax planning) is common and not inherently
bearish — treat it as a mild tilt, not a verdict, and always say in the
rationale whether the selling looked routine or notable.

Upcoming earnings within 7 days (`/api/earnings/calendar`) is **not**
scored — it's an event-risk flag that lowers confidence (see below).

If WebSearch enrichment is skipped, fundamental score is earnings-surprise
only (50 ± 20) and confidence is capped at Medium — say so explicitly in
output.

## Phase 4 — Sentiment Score (0–100)

Baseline 50, additive, clamped to [0, 100].

| Signal | Condition | Points |
|---|---|---|
| News tone (keyword lexicon over latest ~20 headlines) | strongly positive | +20 |
| | mildly positive | +10 |
| | neutral/mixed | 0 |
| | mildly negative | −10 |
| | strongly negative | −20 |
| News volume trend (last 7d article count vs prior 7d, from the merged ~40-article set) | rising | +8 |
| | flat | 0 |
| | falling | −4 |
| | sample spans <10 days (the 40-article cap fills on busy news days) | 0, not scored |
| Regional market breadth (same calc as `HomePage.jsx marketBreadth()` over `/api/movers?region=X`) | Bullish (≥55% up) | +7 |
| | Neutral | 0 |
| | Bearish (≤45% up) | −7 |
| External sentiment (WebSearch, optional, must be dated+sourced) | positive / neutral / negative | +10 / 0 / −10 |

**Tone lexicon** (case-insensitive substring match on headline+summary):
- Positive: beat, beats, surge, surges, record, raises guidance, raised
  guidance, upgrade, upgraded, upgrading, outperform, rally, rallies, soar,
  soars, breakthrough, strong demand, all-time high, bullish
- Negative: miss, misses, downgrade, downgraded, downgrading, cuts
  guidance, lowered guidance, lawsuit, probe, investigation, slump,
  plunge, plunges, recall, layoffs, warns, warning, guidance cut,
  sell-off, selloff, bearish

Word-form variants (`upgrading`/`downgrading` alongside `upgrade(d)`/
`downgrade(d)`) were added after a live run found headlines like "Daily:
Downgrading US information technology" scoring as neutral because
`"downgrade"` isn't a substring of `"downgrading"` — plain substring
matching doesn't generalize across verb forms, so common ones are listed
explicitly rather than attempting stemming.

Net tone = positive hits − negative hits across the headline set;
strongly positive/negative = |net| ≥ 4, mildly = |net| 1–3, neutral = 0.

## Composite Score and Signal

```
Composite = 0.45 * TechnicalScore + 0.30 * FundamentalScore + 0.25 * SentimentScore
```

Default weights (technical weighted highest — "higher near-term gain" is
primarily a momentum/trend question; fundamentals and sentiment temper it).
Weights are overridable per run if the user asks for a different emphasis —
always state the weights used in output.

| Composite | Signal |
|---|---|
| ≥ 70 | **Buy** |
| 55–69 | **Buy (moderate)** |
| 45–54 | **Hold** |
| 30–44 | **Reduce** |
| < 30 | **Sell** |

## Confidence (High / Medium / Low)

Start at High, then downgrade one level per condition met (floor Low):

- Any phase score is missing/partial (fetch failure, insufficient data
  points) → downgrade.
- Fundamental or sentiment WebSearch enrichment was skipped → cap at Medium.
- Technical, fundamental, and sentiment scores disagree in direction (one
  ≥65 while another ≤35) → downgrade ("conflicting signals").
- Earnings date falls within the next 7 days → downgrade ("elevated event
  risk").
- Annualized volatility is materially above the SPY benchmark computed the
  same way (>1.5x) → downgrade ("elevated volatility").

## Standing caveat (include in every ranked output)

This is a heuristic research/screening aid built entirely on free-tier data
plus optional web-sourced enrichment. It is not investment advice, not a
guarantee, and does not execute or size trades — scores reflect a
point-in-time snapshot and can be wrong or stale.