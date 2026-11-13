import { Router } from "express";
import { getQuote } from "../yahoo.js";
import { getProfile } from "../finnhub.js";
import { INDEXES, getIndex } from "../indexes.js";
import { cached } from "../cache.js";
import { priceWeights, marketCapWeights } from "../calc.js";

const router = Router();
const QUOTE_CACHE_TTL_MS = 30_000;

// Dow Jones is genuinely price-weighted, so price-based weight is exact.
// S&P 500 and DAX are market-cap-weighted; we approximate with Finnhub's
// company profile (market cap) where available, falling back to price-based
// weighting when it isn't (Finnhub's free tier blocks profile lookups for
// EU-listed tickers, so DAX always falls back).
async function attachWeights(key, quotes) {
  if (key === "dji") return priceWeights(quotes).map((q) => ({ ...q, weightBasis: "price" }));

  const capResults = await Promise.allSettled(quotes.map((q) => getProfile(q.symbol)));
  const caps = capResults.map((r) =>
    r.status === "fulfilled" && r.value?.marketCapitalization ? r.value.marketCapitalization : null
  );
  const haveCaps = caps.some((c) => c != null);

  if (!haveCaps) {
    return priceWeights(quotes).map((q) => ({
      ...q,
      weightBasis: "price (approx, market cap unavailable)",
    }));
  }

  return marketCapWeights(quotes, caps).map((q) => ({ ...q, weightBasis: "marketCap" }));
}

router.get("/", async (req, res) => {
  const region = req.query.region?.toLowerCase();
  const entries = Object.entries(INDEXES).filter(([, idx]) => !region || idx.region === region);

  if (req.query.quotes !== "true") {
    return res.json(
      entries.map(([key, idx]) => ({ key, symbol: idx.symbol, name: idx.name, region: idx.region }))
    );
  }

  try {
    const quotes = await Promise.all(
      entries.map(async ([key, idx]) => {
        const quote = await cached(`index-quote:${key}`, QUOTE_CACHE_TTL_MS, () => getQuote(idx.symbol));
        return { key, symbol: idx.symbol, name: idx.name, region: idx.region, quote };
      })
    );
    res.json(quotes);
  } catch (err) {
    res.status(502).json({ error: err.message });
  }
});

router.get("/:key", async (req, res) => {
  const idx = getIndex(req.params.key);
  if (!idx) return res.status(404).json({ error: `Unknown index "${req.params.key}"` });

  try {
    const quote = await cached(`index-quote:${req.params.key}`, QUOTE_CACHE_TTL_MS, () =>
      getQuote(idx.symbol)
    );
    res.json({
      key: req.params.key,
      symbol: idx.symbol,
      name: idx.name,
      region: idx.region,
      description: idx.description || null,
      componentsNote: idx.componentsNote || null,
      componentCount: idx.components.length,
      quote,
    });
  } catch (err) {
    res.status(502).json({ error: err.message });
  }
});

router.get("/:key/components", async (req, res) => {
  const idx = getIndex(req.params.key);
  if (!idx) return res.status(404).json({ error: `Unknown index "${req.params.key}"` });

  try {
    const components = await cached(`index-components:${req.params.key}`, QUOTE_CACHE_TTL_MS, async () => {
      const results = await Promise.allSettled(idx.components.map(getQuote));
      const quotes = results
        .filter((r) => r.status === "fulfilled" && r.value && r.value.changePercent != null)
        .map((r) => r.value);
      return attachWeights(req.params.key, quotes);
    });
    res.json(components);
  } catch (err) {
    res.status(502).json({ error: err.message });
  }
});

export default router;
