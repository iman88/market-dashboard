import { Router } from "express";
import { getQuote } from "../yahoo.js";
import { getWatchlist, getRegions } from "../store.js";
import { cached } from "../cache.js";

const router = Router();
const QUOTE_CACHE_TTL_MS = 30_000;

async function buildMovers(region) {
  const symbols = getWatchlist(region);
  if (!symbols) throw new Error(`Unknown region: ${region}`);

  const results = await Promise.allSettled(symbols.map(getQuote));
  const quotes = results
    .filter((r) => r.status === "fulfilled" && r.value && r.value.changePercent != null)
    .map((r) => r.value);

  const gainers = [...quotes].sort((a, b) => b.changePercent - a.changePercent).slice(0, 10);
  const losers = [...quotes].sort((a, b) => a.changePercent - b.changePercent).slice(0, 10);
  const mostActive = [...quotes]
    // indexes report a composite volume (sum of constituents) that isn't
    // comparable to individual stock volume, so they'd always dominate
    .filter((q) => q.volume != null && !q.symbol.startsWith("^"))
    .sort((a, b) => b.volume - a.volume)
    .slice(0, 10);

  // The full watchlist view should list every tracked symbol, even ones
  // whose quote failed to fetch this cycle, so entries don't just vanish.
  const quoteBySymbol = new Map(quotes.map((q) => [q.symbol, q]));
  const all = symbols.map(
    (symbol) =>
      quoteBySymbol.get(symbol) || {
        symbol,
        price: null,
        change: null,
        changePercent: null,
        name: null,
        currency: null,
      }
  );

  return { gainers, losers, mostActive, all, updatedAt: new Date().toISOString() };
}

router.get("/", async (req, res) => {
  const region = (req.query.region || "us").toLowerCase();
  if (!getRegions().includes(region)) {
    return res.status(400).json({ error: `Unsupported region "${region}"` });
  }

  try {
    const data = await cached(`movers:${region}`, QUOTE_CACHE_TTL_MS, () => buildMovers(region));
    res.json(data);
  } catch (err) {
    res.status(502).json({ error: err.message });
  }
});

export default router;
