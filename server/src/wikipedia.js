// Company/index/ETF descriptions via Wikipedia's public REST APIs. Neither
// Finnhub's free tier nor Yahoo's unauthenticated endpoints expose a
// business description, so this fills that gap (no key required).

const UA = { "User-Agent": "Mozilla/5.0 (compatible; market-dashboard/1.0)" };

// Fund/ticker boilerplate that appears in almost every query and carries no
// discriminating signal ("ETF", "500", "Sector"...) — stripping it means the
// overlap check below only fires on words that actually identify *this*
// fund/company (a brand, a person, a distinctive term).
const GENERIC_WORDS = new Set([
  "etf", "etfs", "fund", "trust", "index", "sector", "select", "series", "shares", "share",
  "inc", "corp", "corporation", "ltd", "plc", "group", "holdings", "holding", "co",
  "company", "class", "government", "usd", "eur", "gbp", "acc", "dis", "ucits",
  "core", "the", "and", "for",
]);

function significantWords(text) {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9&]+/g, " ")
    .split(" ")
    .filter((w) => w.length > 2 && !GENERIC_WORDS.has(w));
}

// Requires the search hit to share at least one distinctive word with the
// query — without this, Wikipedia's search happily returns a page whose
// only connection is a generic word like "sector" or "500" (e.g. a random
// businessman's bio surfacing for "VanEck Semiconductor ETF" because his bio
// mentions semiconductors).
function isRelevantMatch(query, candidateTitle) {
  const queryWords = new Set(significantWords(query));
  if (queryWords.size === 0) return true;
  return significantWords(candidateTitle).some((w) => queryWords.has(w));
}

async function fetchSummary(title) {
  const url = `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(title)}`;
  const res = await fetch(url, { headers: UA });
  if (!res.ok) return null;

  const json = await res.json();
  if (!json.extract || json.type === "disambiguation") return null;

  return { extract: json.extract, url: json.content_urls?.desktop?.page || null };
}

async function searchTitle(query) {
  const url = `https://en.wikipedia.org/w/rest.php/v1/search/page?q=${encodeURIComponent(query)}&limit=1`;
  const res = await fetch(url, { headers: UA });
  if (!res.ok) return null;

  const json = await res.json();
  return json.pages?.[0]?.title || null;
}

export async function getSummary(title) {
  if (!title) return null;

  const direct = await fetchSummary(title);
  if (direct) return direct;

  // Falls back to search for near-misses (e.g. Yahoo's long-form ETF names
  // rarely match a dedicated article title exactly, but the fund family's
  // page — "SPDR", "iShares" — still gives useful context). Rejected when
  // the best hit isn't actually about this symbol.
  const bestTitle = await searchTitle(title);
  if (!bestTitle || bestTitle === title || !isRelevantMatch(title, bestTitle)) return null;
  return fetchSummary(bestTitle);
}
