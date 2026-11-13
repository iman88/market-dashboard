import { Router } from "express";
import { getQuote } from "../yahoo.js";
import { listFavorites, addFavorite, removeFavorite } from "../favorites-store.js";

const router = Router();

router.get("/", async (req, res) => {
  const symbols = listFavorites();

  try {
    const results = await Promise.allSettled(symbols.map(getQuote));
    const quotes = symbols.map((symbol, i) => {
      const r = results[i];
      const q = r.status === "fulfilled" ? r.value : null;
      return q || { symbol, price: null, change: null, changePercent: null, name: null, currency: null };
    });
    res.json(quotes);
  } catch (err) {
    res.status(502).json({ error: err.message });
  }
});

router.post("/", (req, res) => {
  const { symbol } = req.body || {};
  try {
    const symbols = addFavorite(symbol);
    res.status(201).json({ symbols });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

router.delete("/:symbol", (req, res) => {
  const symbols = removeFavorite(decodeURIComponent(req.params.symbol));
  res.json({ symbols });
});

export default router;
