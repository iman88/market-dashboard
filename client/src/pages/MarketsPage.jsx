import { useCallback, useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import MarketTicker from "../components/markets/MarketTicker";
import MoversTable from "../components/markets/MoversTable";
import NewsFeed from "../components/news/NewsFeed";
import SourceFilter from "../components/news/SourceFilter";
import WatchlistManager from "../components/markets/WatchlistManager";
import { usePolling } from "../hooks/usePolling";
import { useLocalStorageState } from "../hooks/useLocalStorageState";
import { useSourceFilter } from "../hooks/useSourceFilter";
import { getMovers, getNews, getWatchlist, addSymbol, removeSymbol } from "../api";
import { GEO_REGIONS, MARKET_CATEGORIES } from "../regions";

const ALL_MARKETS = [...GEO_REGIONS, ...MARKET_CATEGORIES];
const TICKER_MODE = Object.fromEntries([
  ...GEO_REGIONS.map((r) => [r.key, "indexes"]),
  ...MARKET_CATEGORIES.map((r) => [r.key, "watchlist"]),
]);

const TABS = [
  { key: "list", label: "Tracked List" },
  { key: "gainers", label: "Movers" },
  { key: "losers", label: "Losers" },
  { key: "active", label: "Active" },
  { key: "news", label: "News" },
];

const MOVERS_REFRESH_MS = 30_000;
const NEWS_REFRESH_MS = 60_000;

export default function MarketsPage() {
  const { key } = useParams();
  const navigate = useNavigate();
  const current = ALL_MARKETS.find((m) => m.key === key) || ALL_MARKETS[0];
  const [tab, setTab] = useLocalStorageState("markets.tab", "list");
  const [tracked, setTracked] = useState([]);

  const {
    data: movers,
    loading: moversLoading,
    reload: reloadMovers,
  } = usePolling(() => getMovers(current.key), MOVERS_REFRESH_MS, [current.key]);

  const { data: news, loading: newsLoading } = usePolling(
    () => getNews(current.key),
    NEWS_REFRESH_MS,
    [current.key]
  );
  const { sources: newsSources, setSources: setNewsSources, filtered: filteredNews } = useSourceFilter(news);

  const loadTracked = useCallback(async () => {
    try {
      const data = await getWatchlist(current.key);
      setTracked(data.symbols);
    } catch {
      // ignore; the chip list just won't update this cycle
    }
  }, [current.key]);

  useEffect(() => {
    loadTracked();
  }, [loadTracked]);

  async function handleAdd(symbol) {
    await addSymbol(current.key, symbol);
    await Promise.all([loadTracked(), reloadMovers()]);
  }

  async function handleRemove(symbol) {
    await removeSymbol(current.key, symbol);
    await Promise.all([loadTracked(), reloadMovers()]);
  }

  const moversSafe = movers || { gainers: [], losers: [], mostActive: [], all: [] };
  const trackedRows = [...moversSafe.all].sort((a, b) => {
    const aIndex = a.symbol.startsWith("^");
    const bIndex = b.symbol.startsWith("^");
    if (aIndex !== bIndex) return aIndex ? -1 : 1;
    return (a.name || a.symbol).localeCompare(b.name || b.symbol);
  });

  const marketSelect = (
    <select
      className="market-select"
      value={current.key}
      onChange={(e) => navigate(`/markets/${e.target.value}`)}
      aria-label="Select market"
    >
      <optgroup label="Regions">
        {GEO_REGIONS.map((r) => (
          <option key={r.key} value={r.key}>
            {r.label}
          </option>
        ))}
      </optgroup>
      <optgroup label="Asset classes">
        {MARKET_CATEGORIES.map((r) => (
          <option key={r.key} value={r.key}>
            {r.label}
          </option>
        ))}
      </optgroup>
    </select>
  );

  return (
    <div className="markets-page">
      <h1>Markets</h1>

      <MarketTicker region={current.key} mode={TICKER_MODE[current.key]} labelNode={marketSelect} />

      <nav className="tab-bar">
        {TABS.map((t) => (
          <button key={t.key} className={t.key === tab ? "active" : ""} onClick={() => setTab(t.key)}>
            {t.label}
          </button>
        ))}
      </nav>

      {tab === "list" && (
        <>
          <MoversTable title="Tracked List" rows={trackedRows} showName loading={moversLoading} />
          <div className="panel">
            <WatchlistManager
              region={current.key}
              symbols={tracked}
              onAdd={handleAdd}
              onRemove={handleRemove}
            />
          </div>
        </>
      )}

      {tab === "gainers" && (
        <MoversTable title="Top Gainers" rows={moversSafe.gainers} showName loading={moversLoading} />
      )}

      {tab === "losers" && (
        <MoversTable title="Top Losers" rows={moversSafe.losers} showName loading={moversLoading} />
      )}

      {tab === "active" && (
        <MoversTable title="Most Active" rows={moversSafe.mostActive} showName loading={moversLoading} />
      )}

      {tab === "news" && (
        <div className="panel">
          <div className="news-panel-header">
            <h2>News</h2>
            <SourceFilter articles={news} selected={newsSources} onChange={setNewsSources} />
          </div>
          <NewsFeed articles={filteredNews} loading={newsLoading} />
        </div>
      )}
    </div>
  );
}
