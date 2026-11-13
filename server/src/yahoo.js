// Quotes, candles, and news via Yahoo Finance's public endpoints.
// Used for both US and EU symbols: Finnhub's free tier only grants access to
// US-exchange data, so EU quotes/profile/news would otherwise return 403s.

const RANGE_CONFIG = {
  "1d": { range: "1d", interval: "5m" },
  "5d": { range: "5d", interval: "15m" },
  "1mo": { range: "1mo", interval: "1d" },
  "6mo": { range: "6mo", interval: "1d" },
  "1y": { range: "1y", interval: "1wk" },
  "5y": { range: "5y", interval: "1mo" },
};

export const VALID_RANGES = Object.keys(RANGE_CONFIG);

const UA = { "User-Agent": "Mozilla/5.0 (compatible; market-dashboard/1.0)" };

// Yahoo's shortName often carries padding + a trailing single-letter type
// code (e.g. "SAP SE                        I", "DAX                P") —
// collapse whitespace and strip that artifact so it's usable as a search term.
function cleanName(raw) {
  if (!raw) return null;
  const collapsed = raw.replace(/\s+/g, " ").trim();
  return collapsed.replace(/\s[A-Z]$/, "") || null;
}

// Futures/rates display names from Yahoo bake in the contract month/year
// ("E-Mini S&P 500 Sep 26") or get truncated ("CBOE Interest Rate 10 Year T
// No"), which is both ugly and goes stale every quarter as contracts roll —
// these are stable, symbol-keyed replacements instead.
const FRIENDLY_NAMES = {
  "ES=F": "S&P 500 Futures",
  "NQ=F": "Nasdaq 100 Futures",
  "YM=F": "Dow Futures",
  "CL=F": "Crude Oil",
  "GC=F": "Gold",
  "SI=F": "Silver",
  "ZN=F": "10-Year T-Note Futures",
  "NG=F": "Natural Gas",
  "HG=F": "Copper",
  "ZC=F": "Corn",
  "6E=F": "Euro FX Futures",
  "^TNX": "10-Year Treasury Yield",
  "^TYX": "30-Year Treasury Yield",
  "^FVX": "5-Year Treasury Yield",
  "^IRX": "13-Week Treasury Yield",

  // Yahoo's ETF names are either overly verbose ("State Street Materials
  // Select Sector SPDR ETF") or silently truncated around 31 characters
  // ("iShares Core U.S. Aggregate Bon") — these are hand-shortened instead.
  SPY: "S&P 500 SPDR",
  QQQ: "Nasdaq 100 Invesco",
  VOO: "Vanguard S&P 500",
  VTI: "Vanguard Total Market",
  DIA: "Dow Jones SPDR",
  IWM: "Russell 2000 iShares",
  IVV: "S&P 500 iShares Core",
  XLK: "Technology Sector SPDR",
  XLF: "Financial Sector SPDR",
  XLE: "Energy Sector SPDR",
  XLV: "Health Care Sector SPDR",
  XLY: "Consumer Discretionary SPDR",
  XLI: "Industrial Sector SPDR",
  XLB: "Materials Sector SPDR",
  XLU: "Utilities Sector SPDR",
  XLC: "Communication Services SPDR",
  SMH: "Semiconductor VanEck",
  EEM: "Emerging Markets iShares",
  VEA: "Developed Markets Vanguard",
  EFA: "EAFE iShares",
  IEMG: "Emerging Markets Core iShares",
  VWO: "Emerging Markets Vanguard",
  FXI: "China Large-Cap iShares",
  GLD: "Gold SPDR",
  SLV: "Silver iShares",
  USO: "Crude Oil Fund",
  DBC: "Commodity Index Invesco",
  AGG: "US Aggregate Bond iShares",
  TLT: "20+ Year Treasury iShares",
  HYG: "High Yield Corp Bond iShares",
  LQD: "Investment Grade Corp Bond iShares",
  SHY: "1-3 Year Treasury iShares",
  MUB: "Municipal Bond iShares",
  ARKK: "ARK Innovation",
  ARKG: "ARK Genomic Revolution",
  ICLN: "Clean Energy iShares",
  SCHD: "US Dividend Equity Schwab",
  VYM: "High Dividend Yield Vanguard",
  "4GLD.DE": "Xetra-Gold",
  "QDVE.DE": "S&P 500 IT Sector iShares (EUR)",
  "VUSA.DE": "S&P 500 UCITS Vanguard",
  "EUNL.DE": "Core MSCI World iShares",
  "EXS1.DE": "Core DAX iShares",
};

function displayName(symbol, rawName) {
  if (FRIENDLY_NAMES[symbol]) return FRIENDLY_NAMES[symbol];
  // Crypto names come back as "Bitcoin USD", "Ethereum USD", etc. — the
  // currency suffix is redundant next to the price, so drop it.
  if (/-USD$/.test(symbol)) return rawName.replace(/\s+USD$/, "");
  return rawName;
}

async function fetchChart(symbol, range, interval) {
  const url = new URL(
    `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(symbol)}`
  );
  url.searchParams.set("range", range);
  url.searchParams.set("interval", interval);

  const res = await fetch(url, { headers: UA });
  if (!res.ok) throw new Error(`Yahoo chart fetch failed: ${res.status}`);

  const json = await res.json();
  const result = json?.chart?.result?.[0];
  if (!result) {
    throw new Error(json?.chart?.error?.description || "No data returned");
  }
  return result;
}

export async function getHistory(symbol, rangeKey) {
  const config = RANGE_CONFIG[rangeKey];
  if (!config) throw new Error(`Unsupported range: ${rangeKey}`);

  const result = await fetchChart(symbol, config.range, config.interval);
  const timestamps = result.timestamp || [];
  const closes = result.indicators?.quote?.[0]?.close || [];

  const points = [];
  for (let i = 0; i < timestamps.length; i++) {
    if (closes[i] == null) continue;
    points.push({ time: timestamps[i] * 1000, close: closes[i] });
  }
  return points;
}

export async function getQuote(symbol) {
  const result = await fetchChart(symbol, "5d", "15m");
  const meta = result.meta;
  if (!meta || meta.regularMarketPrice == null) return null;

  const price = meta.regularMarketPrice;
  const prevClose = meta.previousClose ?? meta.chartPreviousClose;
  const change = prevClose != null ? price - prevClose : null;
  const changePercent = prevClose ? (change / prevClose) * 100 : null;

  return {
    symbol,
    price,
    change,
    changePercent,
    high: meta.regularMarketDayHigh ?? null,
    low: meta.regularMarketDayLow ?? null,
    prevClose: prevClose ?? null,
    volume: meta.regularMarketVolume ?? null,
    name: displayName(symbol, meta.longName || meta.shortName || symbol),
    // Full legal names (e.g. "LVMH Moët Hennessy - Louis Vuitton, Société
    // Européenne") search very poorly against Yahoo's own news index; a
    // cleaned short form ("LVMH") matches far better, so it's kept separate
    // from the display name.
    searchName: cleanName(meta.shortName) || cleanName(meta.longName) || symbol,
    exchange: meta.fullExchangeName || meta.exchangeName || null,
    currency: meta.currency || null,
  };
}

const SEARCHABLE_TYPES = new Set(["EQUITY", "INDEX", "ETF"]);

export async function searchSymbols(query, limit = 10) {
  const url = new URL("https://query1.finance.yahoo.com/v1/finance/search");
  url.searchParams.set("q", query);
  url.searchParams.set("quotesCount", String(limit));
  url.searchParams.set("newsCount", "0");

  const res = await fetch(url, { headers: UA });
  if (!res.ok) throw new Error(`Yahoo search fetch failed: ${res.status}`);

  const json = await res.json();
  const quotes = json?.quotes || [];
  return quotes
    .filter((q) => q.symbol && SEARCHABLE_TYPES.has(q.quoteType))
    .map((q) => ({
      symbol: q.symbol,
      name: q.longname || q.shortname || q.symbol,
      exchange: q.exchDisp || q.exchange || null,
      type: q.quoteType,
    }));
}

// `query` is what's searched (a company name matches far better than an
// exchange-suffixed ticker like "SAP.DE"); `relatedSymbol` tags the result
// set and defaults to the query itself when not given separately.
export async function getSearchNews(query, limit = 15, relatedSymbol = query) {
  const url = new URL("https://query1.finance.yahoo.com/v1/finance/search");
  url.searchParams.set("q", query);
  url.searchParams.set("newsCount", String(limit));
  url.searchParams.set("quotesCount", "0");

  const res = await fetch(url, { headers: UA });
  if (!res.ok) throw new Error(`Yahoo search fetch failed: ${res.status}`);

  const json = await res.json();
  const news = json?.news || [];
  return news.map((n) => ({
    id: n.uuid,
    headline: n.title,
    summary: "",
    source: n.publisher,
    url: n.link,
    image: n.thumbnail?.resolutions?.[0]?.url || null,
    related: relatedSymbol,
    datetime: n.providerPublishTime ? n.providerPublishTime * 1000 : null,
  }));
}
