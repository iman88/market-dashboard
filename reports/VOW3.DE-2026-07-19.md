# Trading Agent Evaluation Report — Volkswagen AG (VOW3.DE)

| | |
|---|---|
| **Recommendation** | **Sell** |
| **Composite Score** | 20.9 / 100 |
| **Confidence** | Low |
| Run date | 2026-07-19 |
| Price at analysis | €73.12 (EUR, −0.46% on the day) |
| Region | EU (Xetra) |
| Pipeline | `/trading-agent` (`.claude/skills/trading-agent/`), Phases 1–5 |
| Weights used | Technical 0.45 / Fundamental 0.30 / Sentiment 0.25 (defaults, see `references/metrics.md`) |
| Data sources | This app's own API (`/api/symbol`, `/api/history`, `/api/movers`, `/api/symbol/:symbol/news`) + web search / user-supplied CNBC data for valuation ratios, analyst consensus, financial health, and current sentiment |

---

## Phase 2 — Technical Score: 0 / 100 (clamped — every signal is bearish)

| Signal | Value | Points |
|---|---|---|
| Price vs SMA20 | −0.81% | −8 |
| Price vs SMA50 | −11.39% | −7 |
| Price vs SMA40w (long-term trend proxy) | −20.73% | −10 |
| SMA20/SMA50 cross state | bearish | −10 |
| RSI(14) | 39.6 (bearish momentum zone) | −10 |
| 1-month ROC | −13.06% | −8 |
| 3-month ROC | −19.19% | −7 |
| 52-week range position | 0.06 (essentially at the 52-week low) | −6 |
| **Total** | baseline 50 − 66, clamped | **0** |

**Read:** every single technical signal is negative — a confirmed downtrend on every timeframe, sitting near its 52-week low (itself set only 3 weeks before this run, per the user-supplied CNBC data — 2026-07-01). Consistent with the CNBC returns table: −29.4% YTD, −21.1% over 3 months. Annualized volatility (31.8%) is roughly 2.3x the SPY benchmark (14.1%).

*Data-source note: the app's history API tops out at 6-month daily granularity with close-only prices (no volume/intraday highs), so SMA40w substitutes for a true SMA200 and the 52-week range uses weekly closes — both are documented approximations, not textbook-exact indicators (see `references/metrics.md`).*

## Phase 3 — Fundamental Score: 52 / 100 (thin — most signals unavailable)

| Signal | Value | Points |
|---|---|---|
| Earnings surprise trend | unavailable — Finnhub free tier doesn't cover non-US symbols | not scored |
| Growth-adjusted valuation — PEG (web) | omitted — forward growth rate genuinely unclear (CNBC data shows Fwd P/E as "–"); not guessed | not scored |
| DCF fair value vs price (web) | omitted — sources conflicted wildly: one gave a plausible €101.42 (GF Value, ~37% above price), others gave implausible €383–437 figures (likely a calculator display artifact, not real per-share valuations) — too inconsistent to trust a single number | not scored |
| Analyst consensus rating (web) | Buy-leaning (7 buy / 4 hold / 0 sell, aggregated consensus), avg target €110.82 (+19.5%) — though the user's CNBC snippets show more mixed individual calls (Bernstein Hold 2026-07-03, UBS Hold 2026-06-29, Jefferies Buy 2026-06-29) | +12 |
| Financial health — debt/equity (web) | 147.9% (user-supplied CNBC data, MRQ) | −10 |
| Insider activity, trailing ~3-6mo (web) | not searched — VW is majority-controlled by Porsche SE / the Porsche-Piëch family, making conventional open-market insider signals less informative than for a widely-held company | not scored |
| **Total** | baseline 50 + 2 | **52** |

**Read:** notably thin — 4 of 6 fundamental signals were unavailable or too unreliable to score, leaving this dimension resting almost entirely on a Buy-leaning analyst consensus against a debt-ratio penalty. The 147.9% debt/equity is elevated but partly structural: Volkswagen Financial Services (the leasing/financing arm) carries balance-sheet debt the way a captive auto lender does, similar to the caveat noted for Ford's Ford Credit. Treat this 52 as low-information rather than a genuine neutral read — most of the usual valuation cross-checks simply weren't trustworthy enough to include.

Next earnings report: **July 24, 2026 (5 days out)** — landing squarely inside the current workforce-restructuring crisis.

## Phase 4 — Sentiment Score: 21 / 100

| Signal | Value | Points |
|---|---|---|
| News tone (lexicon over 17 relevant headlines) | net −4 (0 positive, 4 negative) — as negative as this signal gets | −20 |
| News volume trend | rising (11 articles in the last 7 days vs 4 the week before) | +8 |
| Regional market breadth (EU) | bearish — only 18/41 (43.9%) EU tracked symbols up | −7 |
| External sentiment (web) | negative | −10 |
| **Total** | baseline 50 − 29 | **21** |

**Read:** 17 of the merged articles were genuinely about VW (dropped dealership-rebrand press releases, a Volvo CEO story, and other name-collision noise). The news itself is a structural crisis story, not noise: CEO warnings of 50,000+ additional job cuts on top of an already-announced 15% workforce reduction and four German plant closures, a board impasse over halving the model lineup, reports of up to 100,000 total job cuts, and the stock hitting a 15-year low. The rising news-volume signal (+8) reflects that this story is accelerating, not improving.

## Composite Calculation

```
0.45 ×  0 (Technical)   =  0.0
0.30 × 52 (Fundamental) = 15.6
0.25 × 21 (Sentiment)   =  5.25
                          ------
                Composite = 20.85 → 20.9
```

| Composite | Signal |
|---|---|
| ≥ 70 | Buy |
| 55–69 | Buy (moderate) |
| 45–54 | Hold |
| 30–44 | Reduce |
| **< 30** | **Sell** ← 20.9 falls here |

## Confidence: Low

Confidence starts at High and is downgraded per condition met:

- **Missing data** — fundamental earnings-surprise signal unavailable (Finnhub free tier, non-US symbol), and 3 of 5 other fundamental signals also unscored (PEG, DCF, insider activity).
- **Elevated event risk** — earnings report in 5 days (2026-07-24), landing inside the current crisis.
- **Elevated volatility** — VW's annualized volatility (31.8%) is more than 1.5x the SPY benchmark's (14.1%).

## Bottom line

This is not a mixed or ambiguous picture — it's a company genuinely in crisis. Every technical signal is bearish, sentiment is as negative as the lexicon can register, and the underlying news (mass layoffs, plant closures, a board fight over cutting the model lineup in half) is a structural story rather than transient noise. The one thing keeping the composite off the absolute floor is a Buy-leaning analyst consensus and a cheap headline P/E (5.94x per the user's CNBC data) — the classic "value trap or real turnaround" tension that a scoring rubric alone can't resolve. With earnings landing 5 days out squarely inside this storm, this reads as **Sell / stay out until the restructuring picture clarifies**, not a value opportunity to buy into yet.

## Caveat

This is a heuristic research/screening tool built on free-tier market data plus optional web-sourced enrichment (`.claude/skills/trading-agent/`). It is **not investment advice**, **not a guarantee**, and does **not** execute or size trades. Scores reflect a point-in-time snapshot from 2026-07-19 and can be wrong or stale by the time this is read.

---
*Generated by the `trading-agent` skill pipeline — methodology and full scoring rubric: `.claude/skills/trading-agent/references/metrics.md`.*
