import { Router } from "express";
import { getProfile, getCompanyNews } from "../finnhub.js";
import { getQuote as getYahooQuote, getSearchNews } from "../yahoo.js";
import { getGoogleNews } from "../rss.js";
import { getSummary } from "../wikipedia.js";
import { cached } from "../cache.js";
import { normalize } from "./news.js";

const router = Router();
const INFO_CACHE_TTL_MS = 60_000;
const SYMBOL_NEWS_CACHE_TTL_MS = 60_000;
const DESCRIPTION_CACHE_TTL_MS = 24 * 60 * 60 * 1000;

router.get("/:symbol", async (req, res) => {
  const { symbol } = req.params;

  try {
    const data = await cached(`symbol-info:${symbol}`, INFO_CACHE_TTL_MS, async () => {
      const [yahoo, finnhubProfile] = await Promise.allSettled([
        getYahooQuote(symbol),
        getProfile(symbol),
      ]);

      const y = yahoo.status === "fulfilled" ? yahoo.value : null;
      const fp = finnhubProfile.status === "fulfilled" ? finnhubProfile.value : null;
      const hasFinnhubProfile = fp && Object.keys(fp).length > 0;
      const name = (hasFinnhubProfile && fp.name) || y?.name || null;

      // Descriptions rarely change, so they're cached far longer than the
      // quote/profile data and keyed by name rather than symbol/TTL cycle.
      const description = name
        ? await cached(`description:${name}`, DESCRIPTION_CACHE_TTL_MS, () =>
            getSummary(name).catch(() => null)
          )
        : null;

      return {
        symbol,
        quote: y
          ? {
              price: y.price,
              change: y.change,
              changePercent: y.changePercent,
              high: y.high,
              low: y.low,
              prevClose: y.prevClose,
              currency: y.currency,
            }
          : null,
        profile: y
          ? {
              name,
              exchange: (hasFinnhubProfile && fp.exchange) || y.exchange,
              industry: hasFinnhubProfile ? fp.finnhubIndustry : null,
              logo: hasFinnhubProfile ? fp.logo : null,
              marketCap: hasFinnhubProfile ? fp.marketCapitalization : null,
              currency: (hasFinnhubProfile && fp.currency) || y.currency,
              weburl: hasFinnhubProfile ? fp.weburl : null,
              ipo: hasFinnhubProfile ? fp.ipo : null,
              description: description?.extract || null,
              descriptionUrl: description?.url || null,
            }
          : null,
      };
    });
    res.json(data);
  } catch (err) {
    res.status(502).json({ error: err.message });
  }
});

router.get("/:symbol/news", async (req, res) => {
  const { symbol } = req.params;

  try {
    const data = await cached(`symbol-news:${symbol}`, SYMBOL_NEWS_CACHE_TTL_MS, async () => {
      const to = new Date();
      const from = new Date(to.getTime() - 14 * 24 * 60 * 60 * 1000);
      const fmt = (d) => d.toISOString().slice(0, 10);

      // Finnhub company-news only covers US-listed tickers on the free tier;
      // Yahoo's search matches poorly against exchange-suffixed tickers
      // (e.g. "SAP.DE" surfaces unrelated market news), so the resolved
      // company name (e.g. "SAP SE") is used to search Yahoo and Google News
      // instead — both queried in parallel and merged for source variety
      // (letting the frontend's source filter actually mean something).
      const quote = await getYahooQuote(symbol).catch(() => null);
      const searchTerm = quote?.searchName || symbol;

      const [finnhub, yahoo, google] = await Promise.allSettled([
        getCompanyNews(symbol, fmt(from), fmt(to)).then((list) => list.map(normalize)),
        getSearchNews(searchTerm, 15, symbol),
        getGoogleNews(searchTerm, 15, symbol),
      ]);

      const seen = new Set();
      const articles = [];
      for (const r of [finnhub, yahoo, google]) {
        if (r.status !== "fulfilled") continue;
        for (const article of r.value) {
          if (!article.id || seen.has(article.id)) continue;
          seen.add(article.id);
          articles.push(article);
        }
      }

      return articles.sort((a, b) => (b.datetime || 0) - (a.datetime || 0)).slice(0, 40);
    });
    res.json(data);
  } catch (err) {
    res.status(502).json({ error: err.message });
  }
});

export default router;
