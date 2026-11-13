---
name: trading-agent
description: Runs the full trading-agent assessment pipeline over stocks/ETFs from this app's Tracked Lists (server/src/watchlists.js DEFAULT_WATCHLISTS) — data gathering, technical/fundamental/sentiment scoring, and ranking — to surface the highest-projected-gain candidates in the current market context. Invoke as "/trading-agent <SYMBOL>", "/trading-agent <region-or-category>" (us/eu/asia/fx/rates/futures/crypto/etf), or "/trading-agent --all". Use whenever asked to analyze, screen, score, or rank stocks/ETFs, or to run "the trading agent".
---

# Trading Agent

A five-phase assessment pipeline: **gather → technical → fundamental →
sentiment → rank**. Each phase is its own skill (`trading-agent-gather`,
`trading-agent-technical`, `trading-agent-fundamental`,
`trading-agent-sentiment`, `trading-agent-rank`); this file is the
orchestrator that resolves scope and sequences them. The full scoring
rubric — weights, thresholds, lexicon, confidence rules — lives in
**`references/metrics.md`**, the single source of truth every phase points
to; read it once per run, not once per symbol.

This produces a **research/screening ranking, not trade execution** — no
orders are placed, no position sizing is computed. Output is a composite
score, a Buy/Buy(moderate)/Hold/Reduce/Sell signal, and a confidence level
per symbol, always with the standing caveat from `metrics.md`.

## Step 0 — Resolve scope from the invocation argument

- **A ticker** (e.g. `MSFT`, `SAP.DE`, `BTC-USD`): single-symbol deep dive.
- **A region/category key** (`us`, `eu`, `asia`, `fx`, `rates`, `futures`,
  `crypto`, `etf`): batch run over `GET /api/watchlist?region=<key>`'s
  symbol list.
- **`--all`**: every region/category in `DEFAULT_WATCHLISTS` (~250+ symbols
  across all buckets, including FX pairs, futures, and indexes, which don't
  meaningfully have "fundamentals" — for those, fundamental score falls back
  to the neutral baseline and say so; technical + sentiment still apply).
  This is expensive (many API calls + a two-pass batch process below) —
  confirm scope with the user first (which regions/categories, or truly
  everything) rather than assuming.
- **A few explicit tickers** (e.g. `MSFT AAPL NVDA`): treat as a small
  batch — full deep dive on each, then rank them together.
- **No argument**: ask what to analyze (a symbol, a region, or all).

Prerequisite for all modes: the server must be running
(`http://localhost:4000`) — see CLAUDE.md dev commands. Verify once at the
start, not per symbol.

## Single-symbol / small-batch mode (≤ ~5 symbols)

Full depth, narrated. For each symbol, invoke the phase skills in order —
each is a real `Skill` tool call so its full methodology and caveats load:

1. `trading-agent-gather` — build the data bundle.
2. `trading-agent-technical` — technical score.
3. `trading-agent-fundamental` — fundamental score (with web enrichment).
4. `trading-agent-sentiment` — sentiment score (with web enrichment).
5. `trading-agent-rank` — composite, signal, confidence, self-review; if
   multiple symbols, also rank them against each other.

## Batch mode (region, category, or `--all`)

Running full web-enrichment deep dives on every symbol in a large list
isn't practical (dozens to hundreds of WebSearch calls). Use **two passes**:

**Pass A — screen everyone, internal data only.**
For every symbol in scope: `trading-agent-gather` (Phase 1, internal API
only, as written), then compute technical + fundamental (earnings-surprise
only, `webSearchEnrichmentUsed: false`) + sentiment (internal news + region
breadth only, `webSearchEnrichmentUsed: false`) scores by calling
`scripts/indicators.mjs` and `scripts/scoring.mjs` directly per the
formulas in `references/metrics.md` — you don't need to re-invoke the
Phase 2-4 skill files for every symbol at this scale, the rubric is fully
specified in `metrics.md` and the scripts enforce it identically either way.
Fetch the `SPY` benchmark history once and reuse it across every symbol.
Produce a composite + provisional signal for all of them; confidence is
capped at Medium for everyone in this pass (web enrichment skipped, per
`metrics.md`).

**Pass B — deep-dive the leaders.**
Take the top N by Pass-A composite (default N=10, ask the user if they
want a different cut) and re-run Phase 3 + Phase 4's web-enrichment steps
for just that subset (invoking `trading-agent-fundamental` /
`trading-agent-sentiment` properly, or applying their WebSearch rules
inline), then re-score and re-confidence those N. Also always include any
symbol currently in the user's Portfolio or personal Watchlist if one is
in scope, even outside the top N — ask if unsure whether to include those.

**Final output** (via `trading-agent-rank`'s Step 3 batch format): one
table, Pass-B rows first (fully enriched, labeled), then the rest of
Pass A below a divider — don't blend them into one sort without marking
which pass produced each row, since Pass-A confidence is structurally
capped and that matters for how much weight to put on a given rank.

## Testing / validating the pipeline

Before trusting this on a full list, validate end-to-end on a single
well-known, data-rich symbol (MSFT is a good choice — US-listed, liquid,
covered by every data source this pipeline uses) in single-symbol mode,
and sanity-check every intermediate output (bundle contents, indicator
values, score breakdowns) against what you'd expect a competent analyst to
say about that stock right now, before running it at scale.