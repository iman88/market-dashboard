#!/usr/bin/env node
// Computes technical indicators from a price series. Reads JSON from stdin:
//   { "price": number, "daily": [close...oldest->newest, ~6mo], "weekly": [close...oldest->newest, ~1y] }
// Prints the indicator set as JSON to stdout.
//
// Data-source note: server/src/yahoo.js getHistory() only exposes close
// price per point (no volume/high/low), and the longest daily-granularity
// range the API offers is 6mo (see RANGE_CONFIG in yahoo.js) — there is no
// true 200-daily-close SMA available. sma40w (40 weekly closes ~ 200
// trading days) is used as the long-term-trend proxy instead, and 52-week
// range position is computed from weekly closes only (not true intraday
// highs/lows), which is why it's an approximation, not exact.

function sma(arr, n) {
  if (arr.length < n) return null;
  const slice = arr.slice(-n);
  return slice.reduce((a, b) => a + b, 0) / n;
}

function rsi14(closes, period = 14) {
  if (closes.length < period + 1) return null;
  let gains = 0;
  let losses = 0;
  for (let i = 1; i <= period; i++) {
    const diff = closes[i] - closes[i - 1];
    if (diff >= 0) gains += diff;
    else losses -= diff;
  }
  let avgGain = gains / period;
  let avgLoss = losses / period;
  // Wilder's smoothing for the remaining points, not a plain rolling mean.
  for (let i = period + 1; i < closes.length; i++) {
    const diff = closes[i] - closes[i - 1];
    const gain = diff > 0 ? diff : 0;
    const loss = diff < 0 ? -diff : 0;
    avgGain = (avgGain * (period - 1) + gain) / period;
    avgLoss = (avgLoss * (period - 1) + loss) / period;
  }
  if (avgLoss === 0) return 100;
  const rs = avgGain / avgLoss;
  return 100 - 100 / (1 + rs);
}

function roc(closes, periodsAgo) {
  const n = closes.length;
  if (n <= periodsAgo) return null;
  const past = closes[n - 1 - periodsAgo];
  const now = closes[n - 1];
  if (!past) return null;
  return ((now - past) / past) * 100;
}

function annualizedVolatilityPct(closes) {
  if (closes.length < 3) return null;
  const logReturns = [];
  for (let i = 1; i < closes.length; i++) {
    if (closes[i - 1] > 0 && closes[i] > 0) logReturns.push(Math.log(closes[i] / closes[i - 1]));
  }
  if (logReturns.length < 2) return null;
  const mean = logReturns.reduce((a, b) => a + b, 0) / logReturns.length;
  const variance = logReturns.reduce((a, b) => a + (b - mean) ** 2, 0) / (logReturns.length - 1);
  const dailyStdev = Math.sqrt(variance);
  return dailyStdev * Math.sqrt(252) * 100;
}

function range52wPosition(weeklyCloses, price) {
  if (weeklyCloses.length < 5 || price == null) return null;
  const min = Math.min(...weeklyCloses);
  const max = Math.max(...weeklyCloses);
  if (max === min) return null;
  return (price - min) / (max - min);
}

async function main() {
  const raw = await new Promise((resolve, reject) => {
    let data = "";
    process.stdin.on("data", (c) => (data += c));
    process.stdin.on("end", () => resolve(data));
    process.stdin.on("error", reject);
  });

  const { price, daily = [], weekly = [] } = JSON.parse(raw);

  const sma20 = sma(daily, 20);
  const sma50 = sma(daily, 50);
  const sma40w = sma(weekly, 40);

  const out = {
    price,
    sma20,
    sma50,
    sma40w,
    priceVsSma20Pct: sma20 ? ((price - sma20) / sma20) * 100 : null,
    priceVsSma50Pct: sma50 ? ((price - sma50) / sma50) * 100 : null,
    priceVsSma40wPct: sma40w ? ((price - sma40w) / sma40w) * 100 : null,
    smaCrossState: sma20 && sma50 ? (sma20 > sma50 ? "bullish" : sma20 < sma50 ? "bearish" : "flat") : null,
    rsi14: rsi14(daily),
    roc1m: roc(daily, 21),
    roc3m: roc(daily, 63),
    roc6m: daily.length > 1 ? ((daily[daily.length - 1] - daily[0]) / daily[0]) * 100 : null,
    range52wPosition: range52wPosition(weekly, price),
    volatilityAnnualizedPct: annualizedVolatilityPct(daily),
    dataPoints: { daily: daily.length, weekly: weekly.length },
  };

  process.stdout.write(JSON.stringify(out, null, 2) + "\n");
}

main().catch((err) => {
  process.stderr.write(String(err?.stack || err) + "\n");
  process.exit(1);
});