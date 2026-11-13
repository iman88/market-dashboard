const BASE_URL = "https://finnhub.io/api/v1";

function apiKey() {
  const key = process.env.FINNHUB_API_KEY;
  if (!key || key === "your_finnhub_api_key_here") {
    throw new Error(
      "FINNHUB_API_KEY is not set. Copy server/.env.example to server/.env and add your key."
    );
  }
  return key;
}

async function finnhubGet(path, params = {}) {
  const url = new URL(BASE_URL + path);
  for (const [k, v] of Object.entries(params)) url.searchParams.set(k, v);
  url.searchParams.set("token", apiKey());

  const res = await fetch(url);
  if (!res.ok) {
    const body = await res.text().catch(() => "");
    throw new Error(`Finnhub ${path} failed: ${res.status} ${body}`);
  }
  return res.json();
}

export function getQuote(symbol) {
  return finnhubGet("/quote", { symbol });
}

export function getMarketNews(category = "general") {
  return finnhubGet("/news", { category });
}

export function getCompanyNews(symbol, from, to) {
  return finnhubGet("/company-news", { symbol, from, to });
}

export function getProfile(symbol) {
  return finnhubGet("/stock/profile2", { symbol });
}

// US-listed only (same free-tier scope as news/profiles) — no EU/Asia
// equivalent available, so callers should expect gaps for those holdings.
export function getEarningsCalendar(from, to) {
  return finnhubGet("/calendar/earnings", { from, to });
}

export function getEarningsHistory(symbol) {
  return finnhubGet("/stock/earnings", { symbol });
}
