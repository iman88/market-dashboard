// Free, keyless RSS fallback/supplement for news.js. These are undocumented
// endpoints publishers serve for their own site widgets rather than a
// published API, so treat failures as routine (Promise.allSettled) rather
// than errors — a dead feed should never break the news response. Every URL
// here was smoke-tested for a 200 + parseable <item>/<entry> list before
// being added.
import { XMLParser } from "fast-xml-parser";

const UA = { "User-Agent": "Mozilla/5.0 (compatible; market-dashboard/1.0)" };

// htmlEntities:true is required for numeric character references
// (e.g. "&#x2019;" for a curly apostrophe) to decode — fast-xml-parser
// leaves them as literal text otherwise, which showed up as raw
// "&#x2019;"-style codes in headlines from feeds that don't wrap titles
// in CDATA (Seeking Alpha's smart quotes were the one that surfaced this).
const parser = new XMLParser({ ignoreAttributes: false, htmlEntities: true });

const GENERAL_FEEDS = [
  { url: "https://www.cnbc.com/id/100003114/device/rss/rss.html", source: "CNBC" },
  { url: "http://feeds.marketwatch.com/marketwatch/topstories/", source: "MarketWatch" },
  { url: "https://www.investing.com/rss/news.rss", source: "Investing.com" },
  { url: "https://www.nasdaq.com/feed/rssoutbound?category=Stocks", source: "Nasdaq" },
  { url: "https://seekingalpha.com/market_currents.xml", source: "Seeking Alpha" },
];

const CRYPTO_FEEDS = [
  { url: "https://www.coindesk.com/arc/outboundfeeds/rss/", source: "CoinDesk" },
  { url: "https://cointelegraph.com/rss", source: "Cointelegraph" },
  { url: "https://decrypt.co/feed", source: "Decrypt" },
];

// EU/Asia previously fell back to the same US-centric GENERAL_FEEDS as "us"
// (CNBC/MarketWatch/Investing.com/Nasdaq/Seeking Alpha) with no region-native
// outlet at all — the trading-agent skill's sentiment phase surfaced this
// directly: EU/Asia symbol news came back thin and skewed toward generic
// US market coverage. These are region-native outlets layered on top,
// mirroring how fx/futures/etf/crypto already get category-specific adds.
const EU_FEEDS = [
  { url: "https://www.theguardian.com/business/rss", source: "The Guardian" },
  { url: "http://feeds.bbci.co.uk/news/business/rss.xml", source: "BBC Business" },
  { url: "https://www.ft.com/rss/companies", source: "Financial Times" },
];

const ASIA_FEEDS = [
  { url: "https://www.scmp.com/rss/91/feed", source: "South China Morning Post" },
  { url: "https://www.channelnewsasia.com/api/v1/rss-outbound-feed?_format=xml&category=6511", source: "Channel News Asia" },
];

// Category-specific outlets layered on top of the general pool — each one
// covers its category far better than the generic wire feeds do.
const FEEDS = {
  us: GENERAL_FEEDS,
  eu: [...GENERAL_FEEDS, ...EU_FEEDS],
  asia: [...GENERAL_FEEDS, ...ASIA_FEEDS],
  fx: [...GENERAL_FEEDS, { url: "https://www.fxstreet.com/rss/news", source: "FXStreet" }],
  rates: [...GENERAL_FEEDS, { url: "https://www.fxstreet.com/rss/news", source: "FXStreet" }],
  futures: [...GENERAL_FEEDS, { url: "https://oilprice.com/rss/main", source: "OilPrice" }],
  etf: [...GENERAL_FEEDS, { url: "https://www.etftrends.com/feed/", source: "ETF Trends" }],
  crypto: [...GENERAL_FEEDS, ...CRYPTO_FEEDS],
};

async function fetchFeed({ url, source }) {
  const res = await fetch(url, { headers: UA });
  if (!res.ok) throw new Error(`RSS fetch failed (${source}): ${res.status}`);

  const xml = await res.text();
  const json = parser.parse(xml);
  const items = json?.rss?.channel?.item || json?.feed?.entry || [];
  const list = Array.isArray(items) ? items : [items];

  return list.map((item) => {
    const link = typeof item.link === "string" ? item.link : item.link?.["@_href"] || item.link?.[0]?.["@_href"];
    const pubDate = item.pubDate || item.published || item.updated;
    return {
      id: link,
      headline: item.title,
      summary: "",
      source,
      url: link,
      image: null,
      related: null,
      datetime: pubDate ? new Date(pubDate).getTime() : null,
    };
  }).filter((a) => a.headline && a.url);
}

export async function getRssNews(region, limit = 20) {
  const feeds = FEEDS[region] || GENERAL_FEEDS;
  const results = await Promise.allSettled(feeds.map(fetchFeed));

  const seen = new Set();
  const articles = [];
  for (const r of results) {
    if (r.status !== "fulfilled") continue;
    for (const article of r.value) {
      if (seen.has(article.url)) continue;
      seen.add(article.url);
      articles.push(article);
    }
  }

  return articles.sort((a, b) => (b.datetime || 0) - (a.datetime || 0)).slice(0, limit);
}

// Per-symbol supplement (used by the asset page): Google News' keyless RSS
// search, scoped to a query the same way Yahoo's search-news is.
export async function getGoogleNews(query, limit = 15, relatedSymbol = query) {
  const url = new URL("https://news.google.com/rss/search");
  url.searchParams.set("q", query);
  url.searchParams.set("hl", "en-US");
  url.searchParams.set("gl", "US");
  url.searchParams.set("ceid", "US:en");

  const res = await fetch(url, { headers: UA });
  if (!res.ok) throw new Error(`Google News fetch failed: ${res.status}`);

  const xml = await res.text();
  const json = parser.parse(xml);
  const items = json?.rss?.channel?.item || [];
  const list = Array.isArray(items) ? items : [items];

  return list.map((item) => ({
    id: item.link,
    headline: typeof item.title === "string" ? item.title.replace(/ - [^-]+$/, "") : item.title,
    summary: "",
    source: typeof item.source === "object" ? item.source["#text"] || "Google News" : "Google News",
    url: item.link,
    image: null,
    related: relatedSymbol,
    datetime: item.pubDate ? new Date(item.pubDate).getTime() : null,
  })).filter((a) => a.headline && a.url).slice(0, limit);
}
