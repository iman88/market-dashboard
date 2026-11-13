#!/usr/bin/env node
// Applies the rubric in ../references/metrics.md to raw signals and prints
// the full score breakdown as JSON. Keeping this in code (not left to
// per-run LLM arithmetic) guarantees every symbol is scored with identical
// rules. Read metrics.md alongside this file — it documents *why* each
// threshold is what it is; this file only implements it.
//
// Input: JSON on stdin, shape documented in trading-agent-rank/SKILL.md.
// Output: JSON on stdout with per-phase scores, breakdowns, composite,
// signal, and confidence.

const DEFAULT_WEIGHTS = { technical: 0.45, fundamental: 0.30, sentiment: 0.25 };

const POSITIVE_WORDS = [
  "beat", "beats", "surge", "surges", "record", "raises guidance", "raised guidance",
  "upgrade", "upgraded", "upgrading", "outperform", "rally", "rallies", "soar", "soars",
  "breakthrough", "strong demand", "all-time high", "bullish",
];
const NEGATIVE_WORDS = [
  "miss", "misses", "downgrade", "downgraded", "downgrading", "cuts guidance", "lowered guidance",
  "lawsuit", "probe", "investigation", "slump", "plunge", "plunges", "recall",
  "layoffs", "warns", "warning", "guidance cut", "sell-off", "selloff", "bearish",
];

function clamp(n, lo, hi) {
  return Math.max(lo, Math.min(hi, n));
}

function bucketByThresholds(value, bands) {
  // bands: sorted descending by min, each { min, points } — first match wins.
  for (const b of bands) {
    if (value >= b.min) return b.points;
  }
  return bands[bands.length - 1].points;
}

function scoreTechnical(t) {
  const breakdown = [];
  let points = 0;

  const add = (signal, pts, note) => {
    points += pts;
    breakdown.push({ signal, points: pts, note });
  };

  if (t.priceVsSma20Pct != null) {
    const pts = t.priceVsSma20Pct >= 0 ? 8 : -8;
    add("price vs SMA20", pts, `${t.priceVsSma20Pct.toFixed(2)}%`);
  }
  if (t.priceVsSma50Pct != null) {
    const pts = t.priceVsSma50Pct >= 0 ? 7 : -7;
    add("price vs SMA50", pts, `${t.priceVsSma50Pct.toFixed(2)}%`);
  }
  if (t.priceVsSma40wPct != null) {
    const pts = t.priceVsSma40wPct >= 0 ? 10 : -10;
    add("price vs SMA40w (long-term proxy)", pts, `${t.priceVsSma40wPct.toFixed(2)}%`);
  }
  if (t.smaCrossState) {
    const pts = t.smaCrossState === "bullish" ? 10 : t.smaCrossState === "bearish" ? -10 : 0;
    add("SMA20/SMA50 cross state", pts, t.smaCrossState);
  }
  if (t.rsi14 != null) {
    let pts;
    if (t.rsi14 > 70) pts = -8;
    else if (t.rsi14 >= 55) pts = 10;
    else if (t.rsi14 >= 45) pts = 0;
    else if (t.rsi14 >= 30) pts = -10;
    else pts = 8;
    add("RSI(14)", pts, t.rsi14.toFixed(1));
  }
  if (t.roc1m != null) {
    const pts = bucketByThresholds(t.roc1m, [
      { min: 8, points: 8 },
      { min: 3, points: 5 },
      { min: -3, points: 0 },
      { min: -8, points: -5 },
      { min: -Infinity, points: -8 },
    ]);
    add("1-month ROC", pts, `${t.roc1m.toFixed(2)}%`);
  }
  if (t.roc3m != null) {
    const pts = bucketByThresholds(t.roc3m, [
      { min: 15, points: 7 },
      { min: 5, points: 4 },
      { min: -5, points: 0 },
      { min: -15, points: -4 },
      { min: -Infinity, points: -7 },
    ]);
    add("3-month ROC", pts, `${t.roc3m.toFixed(2)}%`);
  }
  if (t.range52wPosition != null) {
    const pts = bucketByThresholds(t.range52wPosition, [
      { min: 0.8, points: 6 },
      { min: 0.5, points: 3 },
      { min: 0.2, points: -3 },
      { min: -Infinity, points: -6 },
    ]);
    add("52w range position", pts, t.range52wPosition.toFixed(2));
  }

  return { score: clamp(50 + points, 0, 100), breakdown };
}

function scoreFundamental(f) {
  const breakdown = [];
  let points = 0;
  const add = (signal, pts, note) => {
    points += pts;
    breakdown.push({ signal, points: pts, note });
  };

  const quarters = f.earnings?.quarters || [];
  if (quarters.length > 0) {
    const avgSurprise = quarters.reduce((a, q) => a + (q.surprisePercent || 0), 0) / quarters.length;
    const beats = quarters.filter((q) => q.beat).length;
    let pts;
    if (avgSurprise > 5 && beats >= 3) pts = 20;
    else if (avgSurprise > 0 && avgSurprise <= 5 && beats >= 2) pts = 10;
    else if (avgSurprise < -5 && quarters.length - beats >= 3) pts = -20;
    else if (avgSurprise < 0 && quarters.length - beats >= 2) pts = -10;
    else pts = 0;
    add("earnings surprise trend", pts, `avg ${avgSurprise.toFixed(2)}%, ${beats}/${quarters.length} beats`);
  }

  // PEG-style growth-adjusted valuation, computed here (not left to an LLM
  // to eyeball) so it's reproducible run to run.
  if (f.peRatio != null && f.forwardGrowthPct != null && f.forwardGrowthPct > 0) {
    const peg = f.peRatio / f.forwardGrowthPct;
    let pts;
    if (peg < 1.0) pts = 15;
    else if (peg < 1.5) pts = 7;
    else if (peg < 2.5) pts = -7;
    else pts = -15;
    add("growth-adjusted valuation (PEG, web)", pts, `P/E ${f.peRatio.toFixed(1)} / growth ${f.forwardGrowthPct.toFixed(1)}% = PEG ${peg.toFixed(2)}`);
  }

  // DCF/intrinsic fair value is a methodologically independent valuation
  // lens from sell-side price targets (see metrics.md) — scored separately
  // rather than merged into analyst consensus.
  if (f.dcfFairValue != null && f.price != null && f.dcfFairValue > 0) {
    const pctBelowFairValue = ((f.dcfFairValue - f.price) / f.dcfFairValue) * 100;
    let pts;
    if (pctBelowFairValue >= 15) pts = 12;
    else if (pctBelowFairValue >= 0) pts = 6;
    else if (pctBelowFairValue >= -15) pts = -6;
    else pts = -12;
    add("DCF fair value vs price (web)", pts, `price ${pctBelowFairValue >= 0 ? pctBelowFairValue.toFixed(1) + "% below" : Math.abs(pctBelowFairValue).toFixed(1) + "% above"} DCF fair value $${f.dcfFairValue}`);
  }

  if (f.analystConsensus) {
    const pts = f.analystConsensus === "buy" ? 12 : f.analystConsensus === "sell" ? -12 : 0;
    add("analyst consensus rating (web)", pts, f.analystConsensus);
  }

  if (f.debtToEquityPct != null) {
    let pts;
    if (f.debtToEquityPct < 30) pts = 10;
    else if (f.debtToEquityPct <= 100) pts = 0;
    else pts = -10;
    add("financial health — debt/equity (web)", pts, `${f.debtToEquityPct.toFixed(1)}%`);
  }

  if (f.insiderActivity) {
    const pts =
      f.insiderActivity === "buying" ? 8 : f.insiderActivity === "routine_selling" ? -4 : f.insiderActivity === "notable_selling" ? -8 : 0;
    add("insider activity, trailing ~3-6mo (web)", pts, f.insiderActivity);
  }

  return { score: clamp(50 + points, 0, 100), breakdown };
}

function countLexiconHits(text, words) {
  const lower = text.toLowerCase();
  let hits = 0;
  for (const w of words) {
    if (lower.includes(w)) hits += 1;
  }
  return hits;
}

function scoreSentiment(s) {
  const breakdown = [];
  let points = 0;
  const add = (signal, pts, note) => {
    points += pts;
    breakdown.push({ signal, points: pts, note });
  };

  const headlines = s.headlines || [];
  if (headlines.length > 0) {
    let pos = 0;
    let neg = 0;
    for (const h of headlines) {
      const text = `${h.headline || ""} ${h.summary || ""}`;
      pos += countLexiconHits(text, POSITIVE_WORDS);
      neg += countLexiconHits(text, NEGATIVE_WORDS);
    }
    const net = pos - neg;
    let pts;
    if (net >= 4) pts = 20;
    else if (net >= 1) pts = 10;
    else if (net === 0) pts = 0;
    else if (net >= -3) pts = -10;
    else pts = -20;
    add("news tone (lexicon)", pts, `net ${net} (pos ${pos}, neg ${neg}) over ${headlines.length} headlines`);

    const times = headlines.map((h) => h.datetime).filter((t) => typeof t === "number");
    if (times.length >= 4) {
      const now = Math.max(...times);
      const min = Math.min(...times);
      const day = 24 * 60 * 60 * 1000;
      const spanDays = (now - min) / day;
      // The merged news endpoint caps at 40 articles (see server/routes/symbol.js),
      // not a fixed time window — a busy news day can fill all 40 slots within
      // 24h, which would make "0 prior 7d" fire as a false "rising" signal on
      // every run. Only score the trend when the sample actually spans enough
      // time for a recent-vs-prior comparison to mean anything.
      if (spanDays < 10) {
        add("news volume trend", 0, `insufficient time span (${spanDays.toFixed(1)}d covered by ${headlines.length} articles) — not scored`);
      } else {
        const recent = times.filter((t) => t > now - 7 * day).length;
        const prior = times.filter((t) => t <= now - 7 * day && t > now - 14 * day).length;
        let volPts;
        let volNote;
        if (recent > prior) {
          volPts = 8;
          volNote = `${recent} vs ${prior} prior 7d`;
        } else if (recent === prior) {
          volPts = 0;
          volNote = `${recent} vs ${prior} prior 7d`;
        } else {
          volPts = -4;
          volNote = `${recent} vs ${prior} prior 7d`;
        }
        add("news volume trend", volPts, volNote);
      }
    }
  }

  if (s.regionBreadth) {
    const pts = s.regionBreadth === "bullish" ? 7 : s.regionBreadth === "bearish" ? -7 : 0;
    add("regional market breadth", pts, s.regionBreadth);
  }

  if (s.externalSentiment) {
    const pts = s.externalSentiment === "positive" ? 10 : s.externalSentiment === "negative" ? -10 : 0;
    add("external sentiment (web)", pts, s.externalSentiment);
  }

  return { score: clamp(50 + points, 0, 100), breakdown };
}

function toSignal(composite) {
  if (composite >= 70) return "Buy";
  if (composite >= 55) return "Buy (moderate)";
  if (composite >= 45) return "Hold";
  if (composite >= 30) return "Reduce";
  return "Sell";
}

function toConfidence(input, technical, fundamental, sentiment) {
  let level = 3; // 3=High, 2=Medium, 1=Low
  const notes = [];

  const missing = [];
  if (!input.technical || Object.values(input.technical).every((v) => v == null)) missing.push("technical");
  if (!input.fundamental?.earnings?.quarters?.length) missing.push("fundamental earnings");
  if (!input.sentiment?.headlines?.length) missing.push("sentiment headlines");
  if (missing.length > 0) {
    level -= 1;
    notes.push(`missing/partial data: ${missing.join(", ")}`);
  }

  if (input.fundamental && input.fundamental.webSearchEnrichmentUsed === false) {
    level = Math.min(level, 2);
    notes.push("fundamental web enrichment skipped (capped at Medium)");
  }
  if (input.sentiment && input.sentiment.webSearchEnrichmentUsed === false) {
    level = Math.min(level, 2);
    notes.push("sentiment web enrichment skipped (capped at Medium)");
  }

  const scores = [technical.score, fundamental.score, sentiment.score];
  const hasHigh = scores.some((s) => s >= 65);
  const hasLow = scores.some((s) => s <= 35);
  if (hasHigh && hasLow) {
    level -= 1;
    notes.push("conflicting signals across dimensions");
  }

  if (input.fundamental?.daysToNextEarnings != null && input.fundamental.daysToNextEarnings <= 7) {
    level -= 1;
    notes.push(`earnings in ${input.fundamental.daysToNextEarnings}d (elevated event risk)`);
  }

  const vol = input.technical?.volatilityAnnualizedPct;
  const bench = input.technical?.benchmarkVolatilityAnnualizedPct;
  if (vol != null && bench != null && vol > bench * 1.5) {
    level -= 1;
    notes.push(`volatility ${vol.toFixed(1)}% > 1.5x benchmark ${bench.toFixed(1)}%`);
  }

  level = clamp(level, 1, 3);
  const label = level === 3 ? "High" : level === 2 ? "Medium" : "Low";
  return { label, notes };
}

async function main() {
  const raw = await new Promise((resolve, reject) => {
    let data = "";
    process.stdin.on("data", (c) => (data += c));
    process.stdin.on("end", () => resolve(data));
    process.stdin.on("error", reject);
  });

  const input = JSON.parse(raw);
  const weights = { ...DEFAULT_WEIGHTS, ...(input.weights || {}) };

  const technical = scoreTechnical(input.technical || {});
  const fundamental = scoreFundamental(input.fundamental || {});
  const sentiment = scoreSentiment(input.sentiment || {});

  const composite =
    weights.technical * technical.score + weights.fundamental * fundamental.score + weights.sentiment * sentiment.score;

  const confidence = toConfidence(input, technical, fundamental, sentiment);

  process.stdout.write(
    JSON.stringify(
      {
        technicalScore: Math.round(technical.score * 10) / 10,
        technicalBreakdown: technical.breakdown,
        fundamentalScore: Math.round(fundamental.score * 10) / 10,
        fundamentalBreakdown: fundamental.breakdown,
        sentimentScore: Math.round(sentiment.score * 10) / 10,
        sentimentBreakdown: sentiment.breakdown,
        composite: Math.round(composite * 10) / 10,
        weights,
        signal: toSignal(composite),
        confidence: confidence.label,
        confidenceNotes: confidence.notes,
      },
      null,
      2
    ) + "\n"
  );
}

main().catch((err) => {
  process.stderr.write(String(err?.stack || err) + "\n");
  process.exit(1);
});