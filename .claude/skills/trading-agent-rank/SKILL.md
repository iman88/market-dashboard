---
name: trading-agent-rank
description: Phase 5 of the trading agent pipeline (see trading-agent). Combines a symbol's technical/fundamental/sentiment scores (Phases 2-4) into a composite score, Buy/Hold/Sell signal, and confidence via scripts/scoring.mjs, runs a self-review checklist, then ranks multiple symbols into a table. Use as the final step of any trading-agent run, single-symbol or batch.
---

# Phase 5 — Scoring, Signal, and Ranking

Combines the three phase scores into one composite per symbol, then (for
batch runs) ranks every analyzed symbol. Read
`../trading-agent/references/metrics.md` for the composite formula, signal
thresholds, and confidence rules — this skill covers assembly, self-review,
and output format.

## Step 1 — Assemble the full scoring input per symbol

Combine everything gathered/scored in Phases 1-4 into one call (don't call
`scoring.mjs` three times per symbol — call it once with all three
sections, so `composite`/`signal`/`confidence` come out already correct):

```bash
node ../trading-agent/scripts/scoring.mjs <<'EOF'
{
  "technical": { ...from Phase 2... },
  "fundamental": { ...from Phase 3... },
  "sentiment": { ...from Phase 4... }
}
EOF
```

## Step 2 — Self-review (do this before presenting output, not after)

Run this checklist per symbol; fix or flag anything it catches — this is
what "review phase" means here, a deliberate check pass, not just trusting
the first number the script produces:

- **Freshness**: was the bundle in `<scratchpad>/trading-agent/<SYMBOL>.json`
  fetched in this session? If it's from an earlier run/older wall-clock time,
  re-fetch rather than ranking on stale quotes.
- **Completeness**: does `confidenceNotes` flag missing data? If a whole
  phase is missing (e.g. fundamental score is exactly the 50 baseline with
  an empty breakdown), say so explicitly next to that symbol's row rather
  than letting a silent "50" look like a real neutral read.
- **Sanity bounds**: do the raw numbers make sense (price > 0, RSI in
  [0,100], scores in [0,100])? If `scoring.mjs` or `indicators.mjs` errored,
  don't fabricate a plausible-looking substitute — mark the symbol as
  failed and exclude it from ranking, listing it separately as "could not
  be scored."
- **Contradictions**: does the written rationale actually match the
  direction of the score (e.g. don't say "strong uptrend" next to a
  technical score of 35)? Re-read your own breakdown against your prose
  summary.
- **Outliers**: is any single symbol's composite far outside the rest of
  the batch (e.g. one score of 95 among a cluster of 40-60s)? Spot-check
  its inputs before trusting it — a single missing SMA denominator or a
  headline-count edge case can produce an unrepresentative extreme.

## Step 3 — Output format

**Single symbol** (deep-dive / test run, including any saved report file):
the recommendation goes in the *first* table, not below it — whoever
reads this wants the answer before the methodology. Lead with a table
that puts Recommendation/Composite/Confidence as its first rows, then run
metadata (date, price, region, weights, benchmark) below that in the same
table:

```
| | |
|---|---|
| **Recommendation** | **<Signal>** |
| **Composite Score** | <n> / 100 |
| **Confidence** | <High/Medium/Low> |
| Run date | ... |
| Price at analysis | ... |
| Region | ... |
| Weights used | ... |
| Benchmark | ... |
```

Follow that with the full breakdown — each phase's score with its
signal-by-signal points, the composite calculation shown (not just the
final number), and a short plain-language rationale tying the three
dimensions together (e.g. "technical momentum is strong but fundamentals
are only neutral and an earnings report in 3 days raises event risk,
hence Buy (moderate) rather than Buy"). This ordering (recommendation
first, methodology after) applies to every single-symbol output from now
on, in chat and in saved report files alike — don't bury the signal below
setup/metadata.

**Batch / multi-symbol** (region or `--all` runs): a table sorted
descending by composite:

| Rank | Symbol | Name | Composite | Technical | Fundamental | Sentiment | Signal | Confidence | Rationale |
|---|---|---|---|---|---|---|---|---|---|

Follow the table with:
- **Top candidates** — the highest-composite names called out as "highest
  projected near-term gain candidates by this rubric," each with a
  one-line why.
- **Failed/incomplete** — symbols excluded from ranking due to fetch or
  scoring failures (from Step 2), listed separately so they aren't just
  silently missing.
- **Standing caveat** — always include the caveat text from
  `metrics.md` ("heuristic research/screening aid... not investment
  advice... not a guarantee... does not execute or size trades").

Always state the weights used (default `0.45/0.30/0.25` unless the user
asked for different emphasis) so the ranking is reproducible.

## Step 4 — Save the report (default, not optional)

For every single-symbol run (deep-dive or small-batch, not a full region/
`--all` screen), write the same content presented in chat to
`reports/<SYMBOL>-<date>.md` (date = the run date, `YYYY-MM-DD`) — this is
the default action for this pipeline, not something to ask permission for
or skip unless the user says not to save one. Reuse the structure already
established by earlier reports in that directory (e.g. `reports/MSFT-*.md`):
a title, the Recommendation/Composite/Confidence table first, then a
`## Phase 2/3/4 — ... Score` section per dimension with its breakdown
table and a prose "Read:" paragraph, `## Composite Calculation` showing
the arithmetic, `## Confidence` explaining each downgrade applied,
`## Bottom line`, and `## Caveat` (the standing caveat text) — closing
with the `*Generated by the trading-agent skill pipeline...*` footer
line. Batch/region runs are not saved this way by default (their output
is the ranked table itself) unless the user asks for one.