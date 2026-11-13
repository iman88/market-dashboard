const BASE = "/api";

async function request(path, options) {
  const res = await fetch(BASE + path, options);
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.error || `Request failed: ${res.status}`);
  }
  return res.json();
}

export const getMovers = (region) => request(`/movers?region=${region}`);
export const getNews = (region) => request(`/news?region=${region}`);
export const getWatchlist = (region) => request(`/watchlist?region=${region}`);

export const addSymbol = (region, symbol) =>
  request(`/watchlist`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ region, symbol }),
  });

export const removeSymbol = (region, symbol) =>
  request(`/watchlist/${region}/${encodeURIComponent(symbol)}`, { method: "DELETE" });

export const getHistory = (symbol, range) =>
  request(`/history?symbol=${encodeURIComponent(symbol)}&range=${range}`);

export const getSymbolInfo = (symbol) => request(`/symbol/${encodeURIComponent(symbol)}`);
export const getSymbolNews = (symbol) => request(`/symbol/${encodeURIComponent(symbol)}/news`);

export const searchSymbols = (query) => request(`/search?q=${encodeURIComponent(query)}`);

export const getIndexes = () => request(`/indexes`);
export const getIndexInfo = (key) => request(`/indexes/${key}`);
export const getIndexComponents = (key) => request(`/indexes/${key}/components`);
export const getIndexesWithQuotes = (region) => request(`/indexes?region=${region}&quotes=true`);

export const getPositions = () => request(`/positions`);

export const getTransactions = () => request(`/positions/transactions`);

export const addTransaction = (symbol, type, shares, price, date) =>
  request(`/positions/transactions`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ symbol, type, shares, price, date }),
  });

export const updateTransaction = (id, type, shares, price, date) =>
  request(`/positions/transactions/${encodeURIComponent(id)}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ type, shares, price, date }),
  });

export const removeTransaction = (id) =>
  request(`/positions/transactions/${encodeURIComponent(id)}`, { method: "DELETE" });

// Closes out a symbol entirely (deletes every transaction for it) — used by
// the portfolio table's per-row remove button.
export const removePositionSymbol = (symbol) =>
  request(`/positions/${encodeURIComponent(symbol)}`, { method: "DELETE" });

export const getAlerts = () => request(`/alerts`);

export const addAlert = (symbol, condition, target) =>
  request(`/alerts`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ symbol, condition, target }),
  });

export const removeAlert = (id) => request(`/alerts/${encodeURIComponent(id)}`, { method: "DELETE" });

export const getFavorites = () => request(`/favorites`);

export const addFavorite = (symbol) =>
  request(`/favorites`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ symbol }),
  });

export const removeFavorite = (symbol) =>
  request(`/favorites/${encodeURIComponent(symbol)}`, { method: "DELETE" });

export const getEarningsCalendar = (symbols = [], days = 30) =>
  request(`/earnings/calendar?days=${days}${symbols.length ? `&symbols=${symbols.join(",")}` : ""}`);

export const getSymbolEarnings = (symbol) => request(`/earnings/${encodeURIComponent(symbol)}`);

export const getReports = () => request(`/reports`);
export const getReport = (id) => request(`/reports/${encodeURIComponent(id)}`);
