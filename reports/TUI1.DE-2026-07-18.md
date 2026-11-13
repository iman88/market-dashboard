# Trading Agent Evaluation Report — TUI AG (TUI1.DE)

| | |
|---|---|
| **Recommendation** | **Hold** |
| **Composite Score** | 52.3 / 100 |
| **Confidence** | Low |
| Run date | 2026-07-18 |
| Price at analysis | €7.038 (−0.93% on the day) |
| Region | EU (Xetra) |
| Pipeline | `/trading-agent` (`.claude/skills/trading-agent/`), Phases 1–5 |
| Weights used | Technical 0.45 / Fundamental 0.30 / Sentiment 0.25 |
| Benchmark | DAX (^GDAXI) |

---

## Phase 2 — Technical Score: 41 / 100

| Signal | Value | Points |
|---|---|---|
| Price vs SMA20 | −2.16% | −8 |
| Price vs SMA50 | +1.40% | +7 |
| Price vs SMA40w (long-term proxy) | −7.64% | −10 |
| SMA20/SMA50 cross state | bullish | +10 |
| RSI(14) | 46.9 (neutral) | 0 |
| 1-month ROC | −4.35% | −5 |
| 3-month ROC | −3.46% | 0 |
| 52-week range position | 0.23 (near lows) | −3 |
| **Total** | baseline 50 + (−9) | **41** |

**Read:** a choppy, indecisive picture — SMA20 has crossed back above SMA50
(bullish cross) even though price itself just dipped below both short-term
averages, and the stock sits well below its longer-term trend and near the
bottom of its 52-week range. Annualized volatility is very high at 42.6%
vs the DAX benchmark's 19.1% (more than 2x) — this is a genuinely volatile
stock right now, which should temper confidence in any of these signals.

## Phase 3 — Fundamental Score: 62 / 100

| Signal | Value | Points |
|---|---|---|
| Earnings surprise trend | unavailable (Finnhub free tier doesn't cover EU earnings) | not scored |
| Growth-adjusted valuation (PEG, web) | unavailable — see note | not scored |
| DCF fair value vs price (web) | unavailable — see note | not scored |
| Analyst consensus rating (web) | Buy (9-13 analysts, 0 sells across sources) | +12 |
| Financial health — debt/equity (web) | 73.8% (moderate leverage, but down from ~1957% five years ago — active deleveraging) | 0 |
| Insider activity (web) | unavailable — no transaction-level data found | not scored |
| **Total** | baseline 50 + 12 | **62** |

**Data-quality note:** this fundamental score rests on only 2 of 6 possible
signals. Earnings surprise is structurally unavailable for EU tickers on
this app's free-tier data (documented limitation). PEG was omitted because
the forward P/E figures found (5.03x from April, 7x referencing a €9.18
price that doesn't match today's €7.038 quote) were inconsistent and
likely reference different time points — forcing a PEG from conflicting
inputs would be worse than not scoring it. DCF fair value was omitted for
the same reason at a larger scale: estimates ranged from €7.28 (~fairly
valued) to €27.57 (288% undervalued) to a €20.68-34.46 scenario band
across sources — too wide a spread to trust any single figure. Insider
activity data wasn't concretely available. Treat this fundamental score as
directionally useful (analyst sentiment is genuinely positive, leverage is
real but improving) rather than a complete picture.

## Phase 4 — Sentiment Score: 61 / 100

| Signal | Value | Points |
|---|---|---|
| News tone (lexicon over 18 headlines, 0 filtered as irrelevant) | net 0 (1 positive, 1 negative hit) | 0 |
| News volume trend | rising — 4 articles last 7d vs 1 prior 7d | +8 |
| Regional market breadth (EU) | bearish — only 43.9% of tracked EU symbols up today | −7 |
| External sentiment (web) | positive — Barclays reiterated Buy Jul 8, consensus Buy, 0 sell ratings | +10 |
| **Total** | baseline 50 + 11 | **61** |

**Read:** genuinely mixed news, evenly balanced in the lexicon — TUI
reported strong FY2025 results (record EBIT, "exceeds forecast") but also
cut guidance mid-year specifically citing the U.S.-Iran conflict's ~€40M
cost impact on travel bookings, a real and current geopolitical risk
specific to a travel company. All 18 merged headlines were genuinely
TUI-related (no relevance filtering needed here, unlike Alstom below).

## Composite Calculation

```
0.45 × 41 (Technical)   = 18.45
0.30 × 62 (Fundamental) = 18.6
0.25 × 61 (Sentiment)   = 15.25
                          ------
                Composite = 52.3 → Hold
```

## Confidence: Low

- **Missing/partial data** — fundamental score rests on 2 of 6 possible
  signals (earnings, PEG, DCF, and insider activity all unavailable).
- **Elevated volatility** — 42.6% annualized vs the DAX's 19.1% (>2x).

## Bottom line

TUI is a genuinely volatile, geopolitically-exposed travel stock trading
well off its highs, with a positive analyst consensus and improving (if
still elevated) leverage, but a real recent guidance cut tied to the
Iran conflict's impact on bookings. The fundamental picture here is
thinner than MSFT's or Alstom's — EU earnings data isn't available at all
on this app's free tier, and third-party DCF/PEG estimates for TUI were
too inconsistent across sources to use responsibly. **Hold, Low
confidence** reflects both the mixed signals and the genuine data gaps —
this read should be treated as less complete than the MSFT report.

## Caveat

Heuristic research/screening tool built on free-tier market data plus
optional web-sourced enrichment. Not investment advice, not a guarantee,
does not execute or size trades. Point-in-time snapshot from 2026-07-18.

---
*Generated by the `trading-agent` skill pipeline — methodology:
`.claude/skills/trading-agent/references/metrics.md`.*