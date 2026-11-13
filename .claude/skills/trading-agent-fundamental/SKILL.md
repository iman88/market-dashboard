---
name: trading-agent-fundamental
description: Phase 3 of the trading agent pipeline (see trading-agent). Turns a symbol's earnings history (from trading-agent-gather) plus optional WebSearch enrichment (growth-adjusted PEG valuation, DCF fair value, analyst consensus, financial health, insider activity) into a 0-100 fundamental score via scripts/scoring.mjs. Use when asked for a fundamentals read on a stock, or as part of a full trading-agent run.
---

# Phase 3 — Fundamental Analysis

Scores earnings-surprise trend from the app's own data, then optionally
enriches with five WebSearch-sourced signals: growth-adjusted (PEG)
valuation, DCF fair value, analyst consensus, financial health, and insider
activity. Read `../trading-agent/references/metrics.md` for the exact
point rubric and the reasoning behind scoring valuation three independent
ways — this skill covers how to gather the inputs it needs.

## Data limitation, up front

The app's own API has no P/E, revenue growth, balance-sheet, or analyst
data — Finnhub's free tier only exposes profile (market cap, industry) and
earnings actuals/estimates, and only for US-listed symbols. For EU/Asia
tickers, expect the earnings-surprise signal to be unavailable and say so;
don't substitute a guess. Everything else in this phase comes from
WebSearch.

## Steps

1. Load `<scratchpad>/trading-agent/<SYMBOL>.json` from Phase 1. Take
   `earnings.history`, most recent 4 reported quarters. Build:
   ```json
   { "quarters": [{ "surprisePercent": 4.2, "beat": true }, ...] }
   ```
   `beat` = actual EPS > estimate. If `earnings.history` is empty (non-US
   symbol, or no data), pass `"earnings": null` and note the gap — don't
   score this signal.

2. Check `earnings.nextEarningsDate` from the bundle. If it's missing
   (the app's own calendar endpoint frequently comes back empty), search
   for it (e.g. "`<company>` next earnings date") rather than leaving event
   risk unassessed — it directly feeds Phase 5's confidence rubric. If
   within 7 days of today, note it explicitly.

3. **Optional web enrichment** (do this — the rubric caps confidence at
   Medium if skipped). Gather all five signals below in as few searches as
   practical (a stock-report aggregator page — e.g. stockanalysis.com,
   marketscreener.com, a broker research page — often has several of these
   on one page). Rules that apply to all five:
   - Prefer sources that state a number/rating with a clear as-of date
     (recent, ideally within the last 1-2 months) over vague commentary.
   - Always cite the source (publication + date) in the rationale text so
     the caller can judge how current it is — this is external data outside
     the app's own verified pipeline, treated the same way `wikipedia.js`
     treats fallback matches: usable, but flagged as such.
   - If a given number/rating is ambiguous, conflicting across sources, or
     undated, omit that field rather than guessing — `scoring.mjs` treats
     missing as neutral (0 points for that signal), which is honest.

   **a. Growth-adjusted valuation (PEG)** — find the current/trailing P/E
   ratio and the consensus forward annual earnings (or EPS) growth rate
   (e.g. "`<company>` forward P/E", "`<company>` earnings growth forecast
   analyst"). Pass both raw numbers (`peRatio`, `forwardGrowthPct`) —
   `scoring.mjs` computes the PEG ratio itself; don't pre-classify it
   yourself, the point is that this signal is arithmetic, not judgment.

   **b. DCF fair value** — search for a source that publishes an
   intrinsic/discounted-cash-flow fair value estimate (e.g. "`<company>`
   DCF fair value", "`<company>` intrinsic value"). This is a
   methodologically different lens from analyst price targets (which run
   more bullish on average) — pass the raw number (`dcfFairValue`); the
   script computes the % above/below price itself.

   **c. Analyst consensus rating** — search for the majority/consensus
   rating (e.g. "`<company>` analyst rating consensus"), not a single
   analyst's outlier call. Classify as `"buy"`, `"hold"`, or `"sell"`.

   **d. Financial health** — search for the debt-to-equity ratio (e.g.
   "`<company>` debt to equity ratio"). Pass the raw percentage
   (`debtToEquityPct`); the script buckets it (< 30% healthy, 30-100%
   moderate, > 100% high-leverage).

   **e. Insider activity** — search for recent insider buying/selling
   (e.g. "`<company>` insider trading last 3 months", "`<company>` insider
   selling"). Classify as `"buying"` (net insider purchases),
   `"routine_selling"` (net selling, but language indicates scheduled
   10b5-1 plans / diversification / tax planning — the common,
   lower-signal case), `"notable_selling"` (large or concentrated selling
   without a clear routine explanation), or omit if mixed/unclear. This is
   the noisiest of the five signals — say in the rationale which case you
   found and why, don't just report the label.

4. Score:
   ```bash
   node ../trading-agent/scripts/scoring.mjs <<'EOF'
   {
     "fundamental": {
       "earnings": { "quarters": [...] },
       "peRatio": <number or omit>,
       "forwardGrowthPct": <number or omit>,
       "dcfFairValue": <number or omit>,
       "price": <current quote price, needed alongside dcfFairValue>,
       "analystConsensus": "buy" | "hold" | "sell" | null,
       "debtToEquityPct": <number or omit>,
       "insiderActivity": "buying" | "routine_selling" | "notable_selling" | null,
       "webSearchEnrichmentUsed": true | false,
       "daysToNextEarnings": <n or null>
     }
   }
   EOF
   ```

5. Report `fundamentalScore` and `fundamentalBreakdown`, plus a one-line
   note on data completeness (e.g. "earnings-surprise only, no EU
   fundamentals available" or "includes web-sourced PEG/DCF/analyst/
   financial-health/insider context as of <date>"). If the PEG and DCF
   signals disagree with the analyst-consensus signal (one says cheap,
   another says expensive), say so explicitly rather than letting the
   breakdown table speak for itself — that divergence is itself
   informative (see `metrics.md`'s note on why all three are scored
   separately).

Next: `trading-agent-sentiment`, then `trading-agent-rank` to combine all
three phases.
