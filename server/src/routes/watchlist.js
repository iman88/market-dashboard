import { Router } from "express";
import { getWatchlist, getRegions, addSymbol, removeSymbol } from "../store.js";

const router = Router();

router.get("/", (req, res) => {
  const region = (req.query.region || "").toLowerCase();
  if (region) {
    const list = getWatchlist(region);
    if (!list) return res.status(400).json({ error: `Unsupported region "${region}"` });
    return res.json({ region, symbols: list });
  }
  const all = Object.fromEntries(getRegions().map((r) => [r, getWatchlist(r)]));
  res.json(all);
});

router.post("/", (req, res) => {
  const { region, symbol } = req.body || {};
  if (!region || !symbol) {
    return res.status(400).json({ error: "region and symbol are required" });
  }
  try {
    const list = addSymbol(region.toLowerCase(), symbol);
    res.status(201).json({ region: region.toLowerCase(), symbols: list });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

router.delete("/:region/:symbol", (req, res) => {
  const { region, symbol } = req.params;
  try {
    const list = removeSymbol(region.toLowerCase(), decodeURIComponent(symbol));
    res.json({ region: region.toLowerCase(), symbols: list });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

export default router;
