# Trading Agent Evaluation Report — Alstom SA (ALO.PA)

| | |
|---|---|
| **Recommendation** | **Reduce** |
| **Composite Score** | 43.1 / 100 |
| **Confidence** | Low |
| Run date | 2026-07-18 |
| Price at analysis | €15.705 (−1.29% on the day) |
| Region | EU (Euronext Paris) |
| Pipeline | `/trading-agent` (`.claude/skills/trading-agent/`), Phases 1–5 |
| Weights used | Technical 0.45 / Fundamental 0.30 / Sentiment 0.25 |
| Benchmark | CAC 40 (^FCHI) |

---

## Phase 2 — Technical Score: 16 / 100

| Signal | Value | Points |
|---|---|---|
| Price vs SMA20 | +0.43% | +8 |
| Price vs SMA50 | −3.84% | −7 |
| Price vs SMA40w (long-term proxy) | −27.39% | −10 |
| SMA20/SMA50 cross state | bearish | −10 |
| RSI(14) | 46.6 (neutral) | 0 |
| 1-month ROC | −3.06% | −5 |
| 3-month ROC | −8.08% | −4 |
| 52-week range position | 0.02 (essentially at 52w lows) | −6 |
| **Total** | baseline 50 + (−34) | **16** |

**Read:** this is a severely beaten-down technical picture — price is
27% below its long-term trend proxy, sitting at essentially the very
bottom of its 52-week range (0.02), in a confirmed bearish moving-average
cross, with negative momentum over both 1 and 3 months. Annualized
volatility is extreme at 57.4% vs the CAC 40's 16.3% — more than 3.5x the
benchmark. This is one of the weakest technical reads this pipeline has
produced so far.

## Phase 3 — Fundamental Score: 77 / 100

| Signal | Value | Points |
|---|---|---|
| Earnings surprise trend | unavailable (Finnhub free tier doesn't cover EU earnings) | not scored |
| Growth-adjusted valuation (PEG, web) | P/E 14.0 ÷ forecast growth 24.2% = PEG 0.58 | +15 |
| DCF fair value vs price (web) | unavailable — see note | not scored |
| Analyst consensus rating (web) | Buy (6 buy / 6 hold / 2 sell across 14 analysts — labeled Buy but genuinely mixed) | +12 |
| Financial health — debt/equity (web) | ~31% (right at the healthy/moderate boundary; one source reports 29.9%, another 33.3%) | 0 |
| Insider activity (web) | unavailable — no transaction-level data found | not scored |
| **Total** | baseline 50 + 27 | **77** |

**Read:** the standout number here is the **PEG ratio of 0.58** — Alstom
trades at only 14x forward earnings against a consensus 24.2%/yr earnings
growth forecast (26.6%/yr EPS growth), which is a genuinely attractive
growth-adjusted valuation, not a vague "cheap" call. DCF fair value was
omitted: sources ranged from a self-flagged-unreliable −€2.96 (the
publishing source itself rates this calculation "demonstration purposes
only" due to low predictability) to €52.70 to €24.40 to €19.94 — too wide
and too unreliable to use responsibly. Analyst consensus is labeled "Buy"
by its source but the underlying split (6/6/2) is meaningfully more mixed
than TUI's or MSFT's near-unanimous reads, worth noting rather than
flattening into a single word. Debt/equity sits right at this rubric's
30% healthy/moderate boundary.

## Phase 4 — Sentiment Score: 51 / 100

| Signal | Value | Points |
|---|---|---|
| News tone (lexicon over 15 headlines, **10 of 25 merged articles dropped as irrelevant**) | net 0 (0 positive, 0 negative hits) | 0 |
| News volume trend | rising — 3 articles last 7d vs 2 prior 7d | +8 |
| Regional market breadth (EU) | bearish — only 43.9% of tracked EU symbols up today | −7 |
| External sentiment (web) | neutral — big contract win offset by recent price weakness and a mixed analyst split | 0 |
| **Total** | baseline 50 + 1 | **51** |

**Data-quality note:** the raw merged news feed returned 25 articles, but
10 were completely unrelated to Alstom (US retail recalls, Middle East
conflict, sports news — Yahoo's free-tier fallback substituting generic
trending news, a documented behavior for thinner-coverage tickers). These
were filtered out before scoring per the sentiment skill's relevance
check (added after this exact failure mode showed up during this
session). The remaining 15 on-topic headlines were largely neutral
corporate/contract-announcement news (AMECA €800M order, NJ Transit
delivery, ScotRail £330M extension, AGM) with no strong tone either way.

**Event risk:** Alstom reports Q1 FY2026/27 sales and orders on **July
22, 2026 — 4 days from this analysis** — close enough to materially move
the stock before this read is acted on.

## Composite Calculation

```
0.45 × 16 (Technical)   = 7.2
0.30 × 77 (Fundamental) = 23.1
0.25 × 51 (Sentiment)   = 12.75
                          ------
                Composite = 43.05 → 43.1 → Reduce
```

## Confidence: Low

- **Missing/partial data** — earnings surprise unavailable (EU ticker);
  DCF and insider activity signals unavailable.
- **Conflicting signals across dimensions** — Technical (16) and
  Fundamental (77) disagree sharply (one ≥65, one ≤35).
- **Earnings in 4 days** — Q1 FY26/27 results July 22, elevated event
  risk right before any decision made on this read would play out.
- **Elevated volatility** — 57.4% annualized vs the CAC 40's 16.3%
  (>3.5x).

## Bottom line

Alstom presents the sharpest technical-vs-fundamental split of the three
names analyzed so far: a genuinely compelling growth-adjusted valuation
(PEG 0.58 — cheap relative to a real 24%/yr growth forecast) sits
underneath a stock in a severe, multi-month technical downtrend near
52-week lows, with extreme volatility and a results release in 4 days
that could move it sharply either way before the fundamental thesis has
a chance to play out. **Reduce, Low confidence** is not a bearish
fundamental call — it reflects that the technical damage and imminent
earnings event risk currently outweigh a legitimately attractive
valuation in this composite's weighting. This is exactly the kind of
setup where a purely fundamental or purely technical read would mislead;
say both, not just the blended number.

## Caveat

Heuristic research/screening tool built on free-tier market data plus
optional web-sourced enrichment. Not investment advice, not a guarantee,
does not execute or size trades. Point-in-time snapshot from 2026-07-18.

---
*Generated by the `trading-agent` skill pipeline — methodology:
`.claude/skills/trading-agent/references/metrics.md`.*