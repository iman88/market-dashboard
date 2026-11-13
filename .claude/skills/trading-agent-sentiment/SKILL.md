---
name: trading-agent-sentiment
description: Phase 4 of the trading agent pipeline (see trading-agent). Turns a symbol's news headlines and regional market breadth (from trading-agent-gather) plus optional WebSearch context into a 0-100 sentiment score via scripts/scoring.mjs. Use when asked for a sentiment/news read on a stock, or as part of a full trading-agent run.
---

# Phase 4 — Sentiment Analysis

Scores news tone (keyword lexicon), news volume trend, and regional market
breadth from the app's own data, then optionally enriches with current web
sentiment. Read `../trading-agent/references/metrics.md` for the exact
point rubric and the full tone-word lists.

## Framing, up front

There is no real sentiment API on the free tier — this mirrors the app's
own principle (see CLAUDE.md, "Market Sentiment is derived market breadth,
not a real sentiment score"): don't claim more precision than a keyword
lexicon over real headlines actually has. Present this as a heuristic
signal, not a measured fact.

## Steps

1. Load `<scratchpad>/trading-agent/<SYMBOL>.json` from Phase 1. Take
   `news` (up to 40 articles) and `regionBreadth`.

2. **Relevance filter, before scoring anything.** The merged news endpoint
   substitutes generic trending news when a symbol has thin coverage —
   expected and documented for smaller/international tickers (CLAUDE.md,
   `routes/news.js` — "Yahoo silently substitutes generic trending news
   rather than returning empty"). Read every headline and drop any that
   aren't actually about the company (wrong company entirely, unrelated
   world/market news that only got pulled in by a generic search-term
   match). This matters beyond just noise: an unrelated headline can
   contain a lexicon word by coincidence (e.g. a "Target recalls..."
   consumer-product story hitting the negative word "recall" while
   scoring an unrelated industrial company) and silently bias the tone
   score. Score only the filtered, on-topic set — and report the drop
   count (e.g. "9 of 25 merged articles were unrelated and excluded").
   If fewer than ~5 relevant headlines remain after filtering, say so
   explicitly — the tone/volume read is noisy with a thin sample.

3. **News tone** — scan each article's `headline` + `summary` for the
   positive/negative word lists in `metrics.md` (case-insensitive substring
   match). Net = positive hits − negative hits across the set. Do this
   scan yourself while reading the headlines (you're already looking at
   them) rather than re-deriving the lexicon — `scoring.mjs` also runs the
   same lexicon internally when given raw `headlines`, so you can pass the
   headline array directly and let the script do the counting (preferred —
   keeps scoring consistent) instead of pre-counting by hand.

4. **News volume trend** — `scoring.mjs` derives this from `headlines[].datetime`
   automatically (last 7 days vs prior 7 days article count) — no separate
   step needed if you pass the filtered headline array with datetimes intact.

5. **Regional breadth** — take `regionBreadth.upSharePct` from the bundle
   and bucket it yourself: `≥55` → `"bullish"`, `≤45` → `"bearish"`,
   otherwise `"neutral"` (identical thresholds to `HomePage.jsx
   marketBreadth()`).

6. **Web enrichment**: WebSearch for very recent commentary not yet
   reflected in the 14-day news window the internal APIs cover (e.g.
   "`<company>` stock news this week", analyst/social commentary tone).
   Nominally optional (`webSearchEnrichmentUsed` can be `false`), but
   **treat it as required whenever the relevant, filtered headline count
   from step 2 is under ~8** — that's the situation where the internal
   feed alone isn't enough to trust, not just where it's nice to have
   more color. This came up concretely: EU/Asia symbols (TUI, Alstom) and
   even a heavily-covered US mega-cap (NVDA, whose merged feed was mostly
   unrelated general-market noise) all needed the web step to get a real
   read. Rules:
   - Only use results with a clear, recent date — undated or old
     commentary isn't "current sentiment."
   - Classify as `"positive"`, `"neutral"`, or `"negative"` based on the
     overall tone of what you find, not a single article's headline.
   - Cite source + date in the rationale.
   - If nothing clearly recent turns up, omit the field — don't force a
     read.
   - For EU/Asia symbols specifically, note that `server/src/rss.js` now
     layers region-native outlets (Guardian, BBC Business, FT for EU;
     SCMP, Channel News Asia for Asia) on top of the US-centric general
     pool — these often lose the recency race against high-frequency wire
     services in the merged `/api/symbol/:symbol/news` response, so don't
     assume their absence there means no regional coverage exists; a
     direct WebSearch is still worth doing for symbols from those regions.

7. Score:
   ```bash
   node ../trading-agent/scripts/scoring.mjs <<'EOF'
   {
     "sentiment": {
       "headlines": [ {"headline": "...", "summary": "...", "datetime": 1234567890000}, ... ],
       "regionBreadth": "bullish" | "bearish" | "neutral",
       "externalSentiment": "positive" | "neutral" | "negative" | null,
       "webSearchEnrichmentUsed": true | false
     }
   }
   EOF
   ```

8. Report `sentimentScore` and `sentimentBreakdown`, including the
   relevance-filter drop count from step 2.

Next: `trading-agent-rank` to combine technical + fundamental + sentiment
into the composite score, signal, and confidence.