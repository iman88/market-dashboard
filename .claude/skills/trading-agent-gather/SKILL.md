---
name: trading-agent-gather
description: Phase 1 of the trading agent pipeline (see trading-agent). Collects all raw data for one symbol from this repo's own API — quote/profile, price history, earnings, news, region breadth — into a single JSON bundle that Phases 2-4 (trading-agent-technical/fundamental/sentiment) consume. Use when asked to gather/collect data for a symbol as part of a trading-agent run, or standalone to inspect what data is available for a ticker.
---

# Phase 1 — Data Gathering

Collects everything the later phases need for **one symbol**, from this
app's own running API only (no WebSearch here — external enrichment is
deferred to Phase 3/Phase 4, where it's interpreted directly into a signal
rather than dumped as raw context). Output is one JSON bundle per symbol.

## Precondition

The server must be running on `http://localhost:4000` (see CLAUDE.md — `cd
server && npm run dev`). Check first:

```bash
curl -s http://localhost:4000/api/symbol/AAPL | head -c 200
```

If that fails, start the server before continuing — don't fall back to
stale/cached data or skip the check.

## Steps

1. **Resolve region.** Check which bucket of `server/src/watchlists.js`
   `DEFAULT_WATCHLISTS` the symbol belongs to (`us`/`eu`/`asia` or an
   asset-class category). This drives the market-breadth benchmark in Phase
   4. If the symbol isn't in any default list, ask the user which region to
   use for breadth, or default to `us` for US-listed-looking tickers and
   say you defaulted.

2. **Quote + profile:**
   ```bash
   curl -s "http://localhost:4000/api/symbol/<SYMBOL>"
   ```
   Gives `quote.{price,change,changePercent,high,low,prevClose,currency}` and
   `profile.{name,exchange,industry,marketCap,description}`.

3. **Price history**, two ranges (both needed by `indicators.mjs`):
   ```bash
   curl -s "http://localhost:4000/api/history?symbol=<SYMBOL>&range=6mo"
   curl -s "http://localhost:4000/api/history?symbol=<SYMBOL>&range=1y"
   ```
   Each returns `{ points: [{ time, close }, ...] }` oldest→newest already.
   Extract just the `close` values in order — that's the `daily`/`weekly`
   array `indicators.mjs` expects.

4. **Benchmark history for volatility comparison** — fetch the same two
   ranges for `SPY` **once per run** (not per symbol) and reuse across every
   symbol analyzed in that run; feed its `volatilityAnnualizedPct` from
   `indicators.mjs` into each symbol's `technical.benchmarkVolatilityAnnualizedPct`.

5. **Earnings:**
   ```bash
   curl -s "http://localhost:4000/api/earnings/<SYMBOL>"
   curl -s "http://localhost:4000/api/earnings/calendar?symbols=<SYMBOL>&days=30"
   ```
   The first gives historical actual-vs-estimate EPS (build the "last 4
   quarters" surprise list Phase 3 needs: `surprisePercent`, `beat`). The
   second gives the next earnings date if any is scheduled within 30 days
   (US-listed only — Finnhub free tier — expect empty for non-US symbols,
   that's not a fetch failure).

6. **Symbol news:**
   ```bash
   curl -s "http://localhost:4000/api/symbol/<SYMBOL>/news"
   ```
   Up to 40 merged/deduped articles (Finnhub + Yahoo + Google News), each
   with `headline`, `summary`, `source`, `datetime` (ms). This is the input
   to Phase 4's tone lexicon and volume-trend signals.

7. **Region breadth:**
   ```bash
   curl -s "http://localhost:4000/api/movers?region=<region>"
   ```
   Use `.all` (every tracked symbol in that region, not just top movers).
   Compute % with `changePercent > 0` — Phase 4 buckets this into
   Bullish/Neutral/Bearish exactly like `HomePage.jsx marketBreadth()`.

## Output

Write one bundle per symbol so Phases 2-4 don't re-fetch:

```
<scratchpad>/trading-agent/<SYMBOL>.json
```

```json
{
  "symbol": "MSFT",
  "region": "us",
  "fetchedAt": "2026-07-18T12:00:00Z",
  "quote": { ... },
  "profile": { ... },
  "history": { "daily": [close, ...], "weekly": [close, ...] },
  "benchmark": { "daily": [close, ...], "weekly": [close, ...] },
  "earnings": { "history": [...], "nextEarningsDate": "2026-07-24" or null },
  "news": [ {headline, summary, source, datetime, url}, ... ],
  "regionBreadth": { "upCount": n, "total": n, "upSharePct": n }
}
```

If any fetch fails (network error, empty response), record `null` for that
field rather than aborting the whole bundle — downstream phases already
know how to treat missing pieces as reduced-confidence input (see
`trading-agent/references/metrics.md`), and a partial bundle is more useful
than none.

Next: hand the bundle to `trading-agent-technical`, `trading-agent-fundamental`,
and `trading-agent-sentiment` (they can run in any order — none depend on
each other, only on this bundle).