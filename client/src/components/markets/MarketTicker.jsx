import { Link } from "react-router-dom";
import { usePolling } from "../../hooks/usePolling";
import { getIndexesWithQuotes, getMovers } from "../../api";

const REFRESH_MS = 30_000;
const WATCHLIST_ITEM_LIMIT = 6;

function fmt(n) {
  if (n == null || Number.isNaN(n)) return "—";
  return n.toLocaleString(undefined, { maximumFractionDigits: 2, minimumFractionDigits: 2 });
}

// mode="indexes": benchmark indices for a geographic region, linking to
// their dedicated /index/:key pages.
// mode="watchlist": the category's own top symbols (used for asset classes
// like FX/Rates/Futures/Crypto that have no "index" concept), linking to
// the generic /asset/:symbol page.
// labelNode: optional interactive element (e.g. a <select>) rendered in
// place of the plain-text label — always shown, even while loading/empty,
// so a dropdown there stays usable regardless of data state.
export default function MarketTicker({ region, label, mode = "indexes", labelNode }) {
  const fetcher =
    mode === "indexes"
      ? () => getIndexesWithQuotes(region)
      : () => getMovers(region).then((m) => m.all.slice(0, WATCHLIST_ITEM_LIMIT));
  const { data, loading } = usePolling(fetcher, REFRESH_MS, [region, mode]);

  const items = !data
    ? []
    : mode === "indexes"
      ? data.map((idx) => ({ key: idx.key, to: `/index/${idx.key}`, name: idx.name, pct: idx.quote?.changePercent }))
      : data.map((q) => ({ key: q.symbol, to: `/asset/${encodeURIComponent(q.symbol)}`, name: q.name || q.symbol, pct: q.changePercent }));

  return (
    <div className="market-ticker">
      {labelNode || <span className="market-ticker-label">{label}</span>}
      {loading ? (
        <span className="skeleton-bar" style={{ width: 240, display: "inline-block" }} />
      ) : items.length === 0 ? (
        <span className="market-ticker-empty">No data</span>
      ) : (
        <div className="market-ticker-items">
          {items.map((item) => {
            const positive = item.pct == null || item.pct >= 0;
            return (
              <Link key={item.key} to={item.to} className="market-ticker-item">
                <span className="market-ticker-name">{item.name}</span>
                <span className={item.pct != null ? (positive ? "up" : "down") : ""}>
                  {item.pct != null ? `${item.pct >= 0 ? "+" : ""}${fmt(item.pct)}%` : "—"}
                </span>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
