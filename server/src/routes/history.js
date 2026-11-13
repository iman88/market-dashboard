import { Router } from "express";
import { getHistory, VALID_RANGES } from "../yahoo.js";
import { cached } from "../cache.js";

const router = Router();
const HISTORY_CACHE_TTL_MS = 60_000;

router.get("/", async (req, res) => {
  const { symbol, range = "1mo" } = req.query;
  if (!symbol) return res.status(400).json({ error: "symbol is required" });
  if (!VALID_RANGES.includes(range)) {
    return res.status(400).json({ error: `range must be one of: ${VALID_RANGES.join(", ")}` });
  }

  try {
    const points = await cached(`history:${symbol}:${range}`, HISTORY_CACHE_TTL_MS, () =>
      getHistory(symbol, range)
    );
    res.json({ symbol, range, points });
  } catch (err) {
    res.status(502).json({ error: err.message });
  }
});

export default router;
