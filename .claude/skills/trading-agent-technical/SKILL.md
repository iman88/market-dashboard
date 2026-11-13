---
name: trading-agent-technical
description: Phase 2 of the trading agent pipeline (see trading-agent). Turns a symbol's price-history bundle (from trading-agent-gather) into a 0-100 technical score using trend/momentum/RSI/volatility indicators computed by scripts/indicators.mjs and scored by scripts/scoring.mjs. Use when asked for a technical read/score on a stock, or as part of a full trading-agent run.
---

# Phase 2 — Technical Analysis

Computes trend, momentum, RSI, 52-week positioning, and volatility from the
`daily`/`weekly` close-price arrays gathered in Phase 1, then scores them
against the rubric in `../trading-agent/references/metrics.md`. Read that
file for *why* each threshold is what it is — this skill just runs it.

## Data limitation, up front

The app's history API only exposes close price (no volume/high/low) and
tops out at `6mo` daily granularity — there is no true 200-day SMA or
volume-based signal available. `sma40w` (40 weekly closes ≈ 200 trading
days) substitutes for SMA200, and 52-week range uses weekly closes, not
intraday highs/lows. Always say so in output rather than presenting these
as textbook-exact indicators.

## Steps

1. Load the symbol's bundle from `<scratchpad>/trading-agent/<SYMBOL>.json`
   (produced by `trading-agent-gather`). If it doesn't exist, run that phase
   first.

2. Compute indicators via the script — don't hand-compute SMA/RSI/volatility,
   the script implements Wilder's RSI and annualized volatility precisely:
   ```bash
   node ../trading-agent/scripts/indicators.mjs <<'EOF'
   {"price": <quote.price>, "daily": [<history.daily>], "weekly": [<history.weekly>]}
   EOF
   ```
   Run it once more for the benchmark (`SPY`) bundle if not already done
   this run, to get `benchmark.volatilityAnnualizedPct`.

3. Feed the indicator output into the scorer:
   ```bash
   node ../trading-agent/scripts/scoring.mjs <<'EOF'
   {
     "technical": {
       "priceVsSma20Pct": ...,
       "priceVsSma50Pct": ...,
       "priceVsSma40wPct": ...,
       "smaCrossState": "...",
       "rsi14": ...,
       "roc1m": ...,
       "roc3m": ...,
       "range52wPosition": ...,
       "volatilityAnnualizedPct": ...,
       "benchmarkVolatilityAnnualizedPct": ...
     }
   }
   EOF
   ```
   (Fundamental/sentiment fields can be omitted here if you're only after
   the technical score in isolation — `scoring.mjs` treats missing sections
   as empty. For a full pipeline run, Phase 5 assembles the complete input
   with all three sections together instead of calling the scorer three
   times.)

4. Report `technicalScore` and `technicalBreakdown` (each signal's point
   contribution) — the breakdown is what makes the score legible instead of
   a black-box number; always show it, not just the final score.

## Interpreting the output for a single-symbol deep dive

When this phase is run standalone (not as part of a full ranked batch),
narrate the picture in plain language after the numbers: is the stock in a
confirmed uptrend (price above both SMA20/50/40w, bullish cross), is
momentum accelerating or fading (compare 1m vs 3m ROC), is RSI flagging
overbought/oversold, and where does price sit in its 52-week range. Note
volatility relative to the SPY benchmark as context for how much weight to
put on the momentum signals (high-volatility names whipsaw these indicators
faster).

Next: `trading-agent-fundamental` and `trading-agent-sentiment` for the
other two phases, then `trading-agent-rank` to combine all three.