// Geographic regions get a dedicated benchmark-index ticker (MarketTicker
// mode="indexes") and full /index/:key pages. FX/Rates/Futures/Crypto are
// asset classes rather than regions — there's no "index of currency pairs"
// — so their ticker shows the category's own watchlist symbols directly
// (MarketTicker mode="watchlist"). Both reuse the same generic
// watchlist/movers/news backend.

export const GEO_REGIONS = [
  { key: "us", label: "US" },
  { key: "eu", label: "Europe" },
  { key: "asia", label: "Asia" },
];

export const MARKET_CATEGORIES = [
  { key: "fx", label: "FX" },
  { key: "rates", label: "Rates" },
  { key: "futures", label: "Futures" },
  { key: "crypto", label: "Crypto" },
  { key: "etf", label: "ETFs" },
];

export const REGIONS = [...GEO_REGIONS, ...MARKET_CATEGORIES];

export const REGION_LABELS = Object.fromEntries(REGIONS.map((r) => [r.key, r.label]));
