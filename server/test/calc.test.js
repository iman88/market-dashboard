import { test } from "node:test";
import assert from "node:assert/strict";
import { priceWeights, marketCapWeights, positionMetrics, alertTriggered, computePositions } from "../src/calc.js";

test("priceWeights distributes 100% proportional to price", () => {
  const result = priceWeights([
    { symbol: "A", price: 50 },
    { symbol: "B", price: 150 },
  ]);
  assert.equal(result[0].weight, 25);
  assert.equal(result[1].weight, 75);
});

test("priceWeights handles zero total without dividing by zero", () => {
  const result = priceWeights([{ symbol: "A", price: 0 }]);
  assert.equal(result[0].weight, null);
});

test("marketCapWeights distributes proportional to cap and preserves null for missing caps", () => {
  const result = marketCapWeights(
    [
      { symbol: "A", price: 10 },
      { symbol: "B", price: 20 },
      { symbol: "C", price: 30 },
    ],
    [300, 700, null]
  );
  assert.equal(result[0].weight, 30);
  assert.equal(result[1].weight, 70);
  assert.equal(result[2].weight, null);
});

test("positionMetrics computes gain when price rose", () => {
  const m = positionMetrics({ shares: 10, costBasis: 100 }, 120);
  assert.equal(m.costTotal, 1000);
  assert.equal(m.marketValue, 1200);
  assert.equal(m.gainLoss, 200);
  assert.equal(m.gainLossPercent, 20);
});

test("positionMetrics computes loss when price fell", () => {
  const m = positionMetrics({ shares: 5, costBasis: 100 }, 80);
  assert.equal(m.marketValue, 400);
  assert.equal(m.gainLoss, -100);
  assert.equal(m.gainLossPercent, -20);
});

test("positionMetrics returns nulls when current price is unavailable", () => {
  const m = positionMetrics({ shares: 5, costBasis: 100 }, null);
  assert.equal(m.marketValue, null);
  assert.equal(m.gainLoss, null);
  assert.equal(m.gainLossPercent, null);
  assert.equal(m.costTotal, 500);
});

test("alertTriggered fires 'above' when price crosses at or over target", () => {
  assert.equal(alertTriggered("above", 100, 100), true);
  assert.equal(alertTriggered("above", 100, 99.99), false);
});

test("alertTriggered fires 'below' when price crosses at or under target", () => {
  assert.equal(alertTriggered("below", 50, 50), true);
  assert.equal(alertTriggered("below", 50, 50.01), false);
});

test("alertTriggered is false when price is unknown", () => {
  assert.equal(alertTriggered("above", 100, null), false);
});

test("computePositions averages cost basis across multiple buys", () => {
  const [pos] = computePositions([
    { symbol: "AAPL", type: "buy", shares: 10, price: 100, date: "2026-01-01" },
    { symbol: "AAPL", type: "buy", shares: 10, price: 120, date: "2026-02-01" },
  ]);
  assert.equal(pos.shares, 20);
  assert.equal(pos.costBasis, 110);
  assert.equal(pos.realizedGainLoss, 0);
});

test("computePositions realizes gain/loss on sell without changing avg cost of the remainder", () => {
  const [pos] = computePositions([
    { symbol: "AAPL", type: "buy", shares: 10, price: 100, date: "2026-01-01" },
    { symbol: "AAPL", type: "sell", shares: 4, price: 150, date: "2026-02-01" },
  ]);
  assert.equal(pos.shares, 6);
  assert.equal(pos.costBasis, 100);
  assert.equal(pos.realizedGainLoss, 200); // 4 * (150 - 100)
});

test("computePositions caps a sell at currently-held shares rather than going negative", () => {
  const [pos] = computePositions([
    { symbol: "AAPL", type: "buy", shares: 5, price: 100, date: "2026-01-01" },
    { symbol: "AAPL", type: "sell", shares: 20, price: 150, date: "2026-02-01" },
  ]);
  assert.equal(pos.shares, 0);
  assert.equal(pos.realizedGainLoss, 250); // capped at 5 * (150 - 100)
});

test("computePositions keeps a fully-closed symbol at shares: 0 with its realized gain/loss intact", () => {
  const [pos] = computePositions([
    { symbol: "AAPL", type: "buy", shares: 10, price: 100, date: "2026-01-01" },
    { symbol: "AAPL", type: "sell", shares: 10, price: 130, date: "2026-02-01" },
  ]);
  assert.equal(pos.shares, 0);
  assert.equal(pos.realizedGainLoss, 300);
});

test("computePositions processes transactions in date order regardless of input order", () => {
  const [pos] = computePositions([
    { symbol: "AAPL", type: "sell", shares: 5, price: 150, date: "2026-02-01" },
    { symbol: "AAPL", type: "buy", shares: 10, price: 100, date: "2026-01-01" },
  ]);
  assert.equal(pos.shares, 5);
  assert.equal(pos.realizedGainLoss, 250);
});
