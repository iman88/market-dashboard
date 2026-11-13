// Pure math helpers, kept free of I/O so they're straightforward to unit test.

export function priceWeights(quotes) {
  const total = quotes.reduce((sum, q) => sum + q.price, 0);
  return quotes.map((q) => ({
    ...q,
    weight: total ? (q.price / total) * 100 : null,
  }));
}

export function marketCapWeights(quotes, caps) {
  const total = caps.reduce((sum, c) => sum + (c || 0), 0);
  return quotes.map((q, i) => ({
    ...q,
    weight: total && caps[i] != null ? (caps[i] / total) * 100 : null,
  }));
}

export function positionMetrics({ shares, costBasis }, currentPrice) {
  const costTotal = shares * costBasis;
  const marketValue = currentPrice != null ? shares * currentPrice : null;
  const gainLoss = marketValue != null ? marketValue - costTotal : null;
  const gainLossPercent = marketValue != null && costTotal ? (gainLoss / costTotal) * 100 : null;
  return { costTotal, marketValue, gainLoss, gainLossPercent };
}

// Reduces a buy/sell transaction ledger into one row per symbol using the
// running-average-cost method (average cost basis is recomputed on every
// buy; a sell realizes gain/loss against the current average and leaves the
// average unchanged for the remaining shares — no FIFO lot-matching). Rows
// for symbols that have been fully sold are still returned (shares: 0) so
// their realized gain/loss isn't lost from portfolio-wide totals.
export function computePositions(transactions) {
  const bySymbol = new Map();
  const sorted = [...transactions].sort((a, b) => new Date(a.date) - new Date(b.date));

  for (const tx of sorted) {
    if (!bySymbol.has(tx.symbol)) {
      bySymbol.set(tx.symbol, { symbol: tx.symbol, shares: 0, costBasis: 0, realizedGainLoss: 0 });
    }
    const pos = bySymbol.get(tx.symbol);

    if (tx.type === "buy") {
      const newShares = pos.shares + tx.shares;
      const newCostTotal = pos.shares * pos.costBasis + tx.shares * tx.price;
      pos.shares = newShares;
      pos.costBasis = newShares > 0 ? newCostTotal / newShares : 0;
    } else if (tx.type === "sell") {
      const sellShares = Math.min(tx.shares, pos.shares);
      pos.realizedGainLoss += sellShares * (tx.price - pos.costBasis);
      pos.shares -= sellShares;
      if (pos.shares <= 0) {
        pos.shares = 0;
        pos.costBasis = 0;
      }
    }
  }

  return [...bySymbol.values()];
}

export function alertTriggered(condition, target, currentPrice) {
  if (currentPrice == null) return false;
  return condition === "above" ? currentPrice >= target : currentPrice <= target;
}
