import { Link, Navigate, useParams } from "react-router-dom";
import PriceChart from "../components/asset/PriceChart";
import NewsFeed from "../components/news/NewsFeed";
import SourceFilter from "../components/news/SourceFilter";
import StaleIndicator from "../components/shared/StaleIndicator";
import AssetActions from "../components/asset/AssetActions";
import EarningsHistory from "../components/asset/EarningsHistory";
import { usePolling } from "../hooks/usePolling";
import { useIndexSymbolMap } from "../hooks/useIndexSymbolMap";
import { useSourceFilter } from "../hooks/useSourceFilter";
import { getSymbolInfo, getSymbolNews, getSymbolEarnings } from "../api";
import { fmt, fmtPrice, currencySymbol } from "../format";

const INFO_REFRESH_MS = 30_000;
const NEWS_REFRESH_MS = 60_000;
const EARNINGS_REFRESH_MS = 5 * 60_000;

export default function AssetPage() {
  const { symbol } = useParams();
  const indexSymbolMap = useIndexSymbolMap();

  // "^"-prefixed symbols with a curated index page belong on /index/:key
  // (it has a components table this page doesn't) — land here from search,
  // a watchlist chip, etc. and get bounced there automatically.
  const indexKey = indexSymbolMap[symbol];

  const { data: info, error, lastUpdated } = usePolling(() => getSymbolInfo(symbol), INFO_REFRESH_MS, [
    symbol,
  ]);
  const { data: news, loading: newsLoading } = usePolling(() => getSymbolNews(symbol), NEWS_REFRESH_MS, [
    symbol,
  ]);
  const { sources: newsSources, setSources: setNewsSources, filtered: filteredNews } = useSourceFilter(news);
  const { data: earningsHistory } = usePolling(
    () => getSymbolEarnings(symbol).catch(() => []),
    EARNINGS_REFRESH_MS,
    [symbol]
  );

  if (indexKey) {
    return <Navigate to={`/index/${indexKey}`} replace />;
  }

  const q = info?.quote;
  const p = info?.profile;

  return (
    <div className="asset-page">
      <Link to="/" className="back-link">
        ← Back to dashboard
      </Link>

      <div className="asset-header">
        <div className="asset-header-main">
          {p?.logo ? <img src={p.logo} alt="" className="asset-logo" /> : null}
          <div>
            <h1>
              {p?.name || symbol} <span className="asset-symbol">{symbol}</span>
            </h1>
            {q ? (
              <p className="asset-price">
                {fmtPrice(q.price, q.currency)}{" "}
                <span className={q.change >= 0 ? "up" : "down"}>
                  {q.change >= 0 ? "+" : ""}
                  {fmtPrice(q.change, q.currency)} ({q.changePercent >= 0 ? "+" : ""}
                  {fmt(q.changePercent)}%)
                </span>
              </p>
            ) : null}
          </div>
        </div>
        <StaleIndicator lastUpdated={lastUpdated} />
      </div>

      <AssetActions symbol={symbol} />

      {error ? <p className="error">{error}</p> : null}

      <div className="asset-grid">
        <div className="panel chart-panel">
          <PriceChart symbol={symbol} currency={p?.currency} />
        </div>

        <div className="panel info-panel">
          <h2>Info</h2>
          {p?.description ? <p className="description">{p.description}</p> : null}
          {p ? (
            <ul className="info-list">
              <li>
                <span>Exchange</span>
                <span>{p.exchange || "—"}</span>
              </li>
              <li>
                <span>Industry</span>
                <span>{p.industry || "—"}</span>
              </li>
              <li>
                <span>Market Cap</span>
                <span>{p.marketCap ? `${currencySymbol(p.currency)}${fmt(p.marketCap, 0)}M` : "—"}</span>
              </li>
              <li>
                <span>IPO</span>
                <span>{p.ipo || "—"}</span>
              </li>
              {p.weburl ? (
                <li>
                  <span>Website</span>
                  <a href={p.weburl} target="_blank" rel="noreferrer">
                    {p.weburl}
                  </a>
                </li>
              ) : null}
            </ul>
          ) : (
            <p className="empty">No company profile available (common for indexes).</p>
          )}
          {q ? (
            <ul className="info-list">
              <li>
                <span>Prev Close</span>
                <span>{fmtPrice(q.prevClose, q.currency)}</span>
              </li>
              <li>
                <span>Day High</span>
                <span>{fmtPrice(q.high, q.currency)}</span>
              </li>
              <li>
                <span>Day Low</span>
                <span>{fmtPrice(q.low, q.currency)}</span>
              </li>
            </ul>
          ) : null}
          <EarningsHistory history={earningsHistory} />
        </div>

        <div className="panel news-panel">
          <div className="news-panel-header">
            <h2>News</h2>
            <SourceFilter articles={news} selected={newsSources} onChange={setNewsSources} />
          </div>
          <NewsFeed articles={filteredNews} loading={newsLoading} />
        </div>
      </div>
    </div>
  );
}
