import { Router } from "express";
import { getQuote } from "../yahoo.js";
import { getFxRate } from "../fx.js";

// Portfolio totals are aggregated into this currency, regardless of what
// currency each individual position natively trades in.
const PORTFOLIO_BASE_CURRENCY = "EUR";
import {
  listTransactions,
  getPositions,
  addTransaction,
  updateTransaction,
  removeTransaction,
  removeSymbol,
} from "../transactions-store.js";
import { positionMetrics } from "../calc.js";

const router = Router();

router.get("/", async (req, res) => {
  const allPositions = getPositions();
  const positions = allPositions.filter((p) => p.shares > 0);
  const closedRealizedGainLoss = allPositions
    .filter((p) => p.shares === 0)
    .reduce((sum, p) => sum + p.realizedGainLoss, 0);

  try {
    const results = await Promise.allSettled(positions.map((p) => getQuote(p.symbol)));
    const enriched = await Promise.all(
      positions.map(async (p, i) => {
        const quote = results[i].status === "fulfilled" ? results[i].value : null;
        const metrics = positionMetrics(p, quote?.price ?? null);
        const currency = quote?.currency || null;
        const fxRate = await getFxRate(currency, PORTFOLIO_BASE_CURRENCY);

        return {
          ...p,
          currentPrice: quote?.price ?? null,
          name: quote?.name ?? null,
          changePercent: quote?.changePercent ?? null,
          currency,
          fxRate,
          ...metrics,
          costTotalBase: fxRate != null ? metrics.costTotal * fxRate : null,
          marketValueBase: fxRate != null && metrics.marketValue != null ? metrics.marketValue * fxRate : null,
          gainLossBase:
            fxRate != null && metrics.gainLoss != null ? metrics.gainLoss * fxRate : null,
          realizedGainLossBase: fxRate != null ? p.realizedGainLoss * fxRate : null,
        };
      })
    );

    const totals = enriched.reduce(
      (acc, p) => ({
        totalCost: acc.totalCost + (p.costTotalBase ?? 0),
        totalValue: acc.totalValue + (p.marketValueBase ?? 0),
        realizedGainLoss: acc.realizedGainLoss + (p.realizedGainLossBase ?? 0),
        hasUnconvertible: acc.hasUnconvertible || p.fxRate == null,
      }),
      { totalCost: 0, totalValue: 0, realizedGainLoss: closedRealizedGainLoss, hasUnconvertible: false }
    );
    const totalGainLoss = totals.totalValue - totals.totalCost;
    const totalGainLossPercent = totals.totalCost ? (totalGainLoss / totals.totalCost) * 100 : null;

    res.json({
      positions: enriched,
      summary: {
        currency: PORTFOLIO_BASE_CURRENCY,
        totalCost: totals.totalCost,
        totalValue: totals.totalValue,
        totalGainLoss,
        totalGainLossPercent,
        realizedGainLoss: totals.realizedGainLoss,
        hasUnconvertible: totals.hasUnconvertible,
      },
    });
  } catch (err) {
    res.status(502).json({ error: err.message });
  }
});

router.get("/transactions", async (req, res) => {
  const transactions = listTransactions();

  // One quote lookup per unique symbol rather than per transaction — a
  // heavily-traded symbol shouldn't multiply the request count.
  const uniqueSymbols = [...new Set(transactions.map((t) => t.symbol))];
  const results = await Promise.allSettled(uniqueSymbols.map(getQuote));
  const infoBySymbol = new Map(
    uniqueSymbols.map((s, i) => [
      s,
      results[i].status === "fulfilled"
        ? { name: results[i].value?.name ?? null, currency: results[i].value?.currency ?? null }
        : { name: null, currency: null },
    ])
  );

  res.json(transactions.map((t) => ({ ...t, ...infoBySymbol.get(t.symbol) })));
});

router.post("/transactions", (req, res) => {
  const { symbol, type, shares, price, date } = req.body || {};
  try {
    const tx = addTransaction({ symbol, type, shares: Number(shares), price: Number(price), date });
    res.status(201).json(tx);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

router.put("/transactions/:id", (req, res) => {
  const { type, shares, price, date } = req.body || {};
  try {
    const tx = updateTransaction(req.params.id, { type, shares: Number(shares), price: Number(price), date });
    res.json(tx);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

router.delete("/transactions/:id", (req, res) => {
  try {
    const transactions = removeTransaction(req.params.id);
    res.json({ transactions });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

router.delete("/:symbol", (req, res) => {
  const transactions = removeSymbol(req.params.symbol);
  res.json({ transactions });
});

export default router;
