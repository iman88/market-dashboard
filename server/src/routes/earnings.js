import { Router } from "express";
import { getEarningsCalendar, getEarningsHistory } from "../finnhub.js";
import { getQuote } from "../yahoo.js";
import { cached } from "../cache.js";

const router = Router();
// Earnings dates/estimates don't move intraday; actuals are static once
// reported — both can be cached far longer than quotes/movers.
const CALENDAR_TTL_MS = 6 * 60 * 60 * 1000;
const HISTORY_TTL_MS = 24 * 60 * 60 * 1000;

// Finnhub's free tier covers this (unlike EU/Asia quotes/profiles) —
// US-listed symbols only, so holdings on other exchanges just won't appear.
router.get("/calendar", async (req, res) => {
  const days = Math.min(Math.max(Number(req.query.days) || 14, 1), 90);
  const symbolsParam = (req.query.symbols || "").trim();
  const symbolFilter = symbolsParam
    ? new Set(symbolsParam.split(",").map((s) => s.trim().toUpperCase()).filter(Boolean))
    : null;

  const today = new Date();
  const to = new Date(today.getTime() + days * 24 * 60 * 60 * 1000);
  const fmt = (d) => d.toISOString().slice(0, 10);

  try {
    const data = await cached(`earnings-calendar:${fmt(today)}:${days}`, CALENDAR_TTL_MS, () =>
      getEarningsCalendar(fmt(today), fmt(to))
    );
    let events = data.earningsCalendar || [];
    if (symbolFilter) events = events.filter((e) => symbolFilter.has(e.symbol));
    events.sort((a, b) => a.date.localeCompare(b.date));

    // Finnhub's calendar doesn't include a display name; only worth the extra
    // quote lookups when the caller already narrowed the list (e.g. to their
    // own portfolio/watchlist) rather than the full unfiltered market feed.
    if (symbolFilter && events.length > 0) {
      const results = await Promise.allSettled(events.map((e) => getQuote(e.symbol)));
      events = events.map((e, i) => ({
        ...e,
        name: results[i].status === "fulfilled" ? results[i].value?.name ?? null : null,
      }));
    }

    res.json(events);
  } catch (err) {
    res.status(502).json({ error: err.message });
  }
});

router.get("/:symbol", async (req, res) => {
  const { symbol } = req.params;
  try {
    const data = await cached(`earnings-history:${symbol}`, HISTORY_TTL_MS, () => getEarningsHistory(symbol));
    res.json(data);
  } catch (err) {
    res.status(502).json({ error: err.message });
  }
});

export default router;
