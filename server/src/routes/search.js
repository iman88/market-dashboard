import { Router } from "express";
import { searchSymbols } from "../yahoo.js";
import { cached } from "../cache.js";

const router = Router();
const SEARCH_CACHE_TTL_MS = 5 * 60_000;

router.get("/", async (req, res) => {
  const q = (req.query.q || "").trim();
  if (!q) return res.json([]);

  try {
    const results = await cached(`search:${q.toLowerCase()}`, SEARCH_CACHE_TTL_MS, () =>
      searchSymbols(q)
    );
    res.json(results);
  } catch (err) {
    res.status(502).json({ error: err.message });
  }
});

export default router;
