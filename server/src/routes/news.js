import { Router } from "express";
import { getMarketNews } from "../finnhub.js";
import { getSearchNews, getQuote } from "../yahoo.js";
import { getRssNews } from "../rss.js";
import { getWatchlist, getRegions } from "../store.js";
import { cached } from "../cache.js";

const router = Router();
const NEWS_CACHE_TTL_MS = 60_000;

export function normalize(article) {
  return {
    id: article.id,
    headline: article.headline,
    summary: article.summary,
    source: article.source,
    url: article.url,
    image: article.image,
    related: article.related,
    datetime: article.datetime ? article.datetime * 1000 : null,
  };
}

// Aggregates news from Yahoo's search-news endpoint across the region's
// watchlist. Used as the primary source for EU/Asia/Middle East/Africa
// (Finnhub's free tier only covers US company-news) and as a fallback for US
// when Finnhub's "general" category comes back empty (it currently does —
// likely gated to a paid plan, same as candles/EU quotes were).
async function buildAggregateNews(region) {
  // Indexes tend to have real coverage in Yahoo's free search corpus (major
  // benchmarks are widely covered); individual smaller/international tickers
  // often don't, and Yahoo silently substitutes generic trending news rather
  // than returning empty for those — a free-tier content gap with no
  // reliable client-side fix. Indexes are searched first/weighted toward the
  // front since they're the more trustworthy source for these regions.
  const watchlist = getWatchlist(region);
  const indexes = watchlist.filter((s) => s.startsWith("^"));
  const tickers = watchlist.filter((s) => !s.startsWith("^")).slice(0, 15);
  const symbols = [...indexes, ...tickers];

  const quoteResults = await Promise.allSettled(symbols.map(getQuote));
  const results = await Promise.allSettled([
    ...symbols.map((symbol, i) => {
      const searchName = quoteResults[i].status === "fulfilled" ? quoteResults[i].value?.searchName : null;
      return getSearchNews(searchName || symbol, 15, symbol);
    }),
    getRssNews(region, 20),
  ]);

  const seen = new Set();
  const articles = [];
  for (const r of results) {
    if (r.status !== "fulfilled") continue;
    for (const article of r.value) {
      if (seen.has(article.id)) continue;
      seen.add(article.id);
      articles.push(article); // already normalized by getSearchNews/getRssNews
    }
  }

  return articles.sort((a, b) => (b.datetime || 0) - (a.datetime || 0)).slice(0, 40);
}

async function buildUsNews() {
  try {
    const articles = await getMarketNews("general");
    if (articles.length > 0) {
      const rss = await getRssNews("us", 20).catch(() => []);
      const seen = new Set();
      const merged = [];
      for (const article of [...articles.map(normalize), ...rss]) {
        if (seen.has(article.id)) continue;
        seen.add(article.id);
        merged.push(article);
      }
      return merged.sort((a, b) => (b.datetime || 0) - (a.datetime || 0)).slice(0, 40);
    }
  } catch {
    // fall through to Yahoo aggregation
  }
  return buildAggregateNews("us");
}

function fetchRegionNews(region) {
  return cached(`news:${region}`, NEWS_CACHE_TTL_MS, () =>
    region === "us" ? buildUsNews() : buildAggregateNews(region)
  );
}

// "all" fans out to every region's own (independently cached) news and
// merges the results — reuses whatever's already warm rather than doing its
// own separate fetching, so the marginal cost is just the regions nobody's
// requested yet this cache cycle.
async function buildAllNews() {
  const results = await Promise.allSettled(getRegions().map(fetchRegionNews));

  const seen = new Set();
  const articles = [];
  for (const r of results) {
    if (r.status !== "fulfilled") continue;
    for (const article of r.value) {
      if (seen.has(article.id)) continue;
      seen.add(article.id);
      articles.push(article);
    }
  }

  return articles.sort((a, b) => (b.datetime || 0) - (a.datetime || 0)).slice(0, 60);
}

router.get("/", async (req, res) => {
  const region = (req.query.region || "all").toLowerCase();
  if (region !== "all" && !getRegions().includes(region)) {
    return res.status(400).json({ error: `Unsupported region "${region}"` });
  }

  try {
    const data =
      region === "all" ? await cached("news:all", NEWS_CACHE_TTL_MS, buildAllNews) : await fetchRegionNews(region);
    res.json(data);
  } catch (err) {
    res.status(502).json({ error: err.message });
  }
});

export default router;
