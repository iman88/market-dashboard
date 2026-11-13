import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import PriceChart from "../components/asset/PriceChart";
import MoversTable from "../components/markets/MoversTable";
import NewsFeed from "../components/news/NewsFeed";
import SourceFilter from "../components/news/SourceFilter";
import StaleIndicator from "../components/shared/StaleIndicator";
import { usePolling } from "../hooks/usePolling";
import { useSourceFilter } from "../hooks/useSourceFilter";
import { getIndexInfo, getIndexComponents, getSymbolNews } from "../api";
import { fmt, fmtPrice } from "../format";

const COMPONENTS_REFRESH_MS = 30_000;
const NEWS_REFRESH_MS = 60_000;

export default function IndexDetailPage() {
  const { key } = useParams();
  const [sortField, setSortField] = useState("weight");
  const [sortDesc, setSortDesc] = useState(true);

  const {
    data: info,
    error: infoError,
  } = usePolling(() => getIndexInfo(key), COMPONENTS_REFRESH_MS, [key]);

  const {
    data: components,
    loading: componentsLoading,
    lastUpdated: componentsUpdated,
  } = usePolling(() => getIndexComponents(key), COMPONENTS_REFRESH_MS, [key]);

  const { data: news, loading: newsLoading } = usePolling(
    () => (info?.symbol ? getSymbolNews(info.symbol) : Promise.resolve([])),
    NEWS_REFRESH_MS,
    [info?.symbol]
  );
  const { sources: newsSources, setSources: setNewsSources, filtered: filteredNews } = useSourceFilter(news);

  const q = info?.quote;
  const componentsSafe = components || [];
  const sortedComponents = [...componentsSafe].sort((a, b) => {
    const diff = (a[sortField] ?? -Infinity) - (b[sortField] ?? -Infinity);
    return sortDesc ? -diff : diff;
  });

  function toggleSort(field) {
    if (field === sortField) {
      setSortDesc((v) => !v);
    } else {
      setSortField(field);
      setSortDesc(true);
    }
  }

  return (
    <div className="asset-page">
      <Link to="/" className="back-link">
        ← Back to dashboard
      </Link>

      <div className="asset-header">
        <div>
          <h1>
            {info?.name || key.toUpperCase()} <span className="asset-symbol">{info?.symbol}</span>
            {info?.region ? <span className="region-tag">{info.region.toUpperCase()}</span> : null}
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
        <StaleIndicator lastUpdated={componentsUpdated} />
      </div>

      {infoError ? <p className="error">{infoError}</p> : null}

      <div className="asset-grid">
        <div className="panel chart-panel">
          <PriceChart symbol={info?.symbol || ""} currency={q?.currency} />
        </div>

        <div className="panel info-panel">
          <h2>About</h2>
          {info?.description ? <p className="description">{info.description}</p> : null}
          <ul className="info-list">
            <li>
              <span>Components tracked</span>
              <span>{info?.componentCount ?? "—"}</span>
            </li>
            <li>
              <span>Prev Close</span>
              <span>{fmtPrice(q?.prevClose, q?.currency)}</span>
            </li>
            <li>
              <span>Day High</span>
              <span>{fmtPrice(q?.high, q?.currency)}</span>
            </li>
            <li>
              <span>Day Low</span>
              <span>{fmtPrice(q?.low, q?.currency)}</span>
            </li>
          </ul>
          {info?.componentsNote ? <p className="empty">{info.componentsNote}</p> : null}
        </div>
      </div>

      <div className="components-header">
        <h2>Components</h2>
        <div className="sort-toggle-group">
          <button
            className={`sort-toggle ${sortField === "weight" ? "active" : ""}`}
            onClick={() => toggleSort("weight")}
          >
            Weight % {sortField === "weight" ? (sortDesc ? "↓" : "↑") : ""}
          </button>
          <button
            className={`sort-toggle ${sortField === "changePercent" ? "active" : ""}`}
            onClick={() => toggleSort("changePercent")}
          >
            % Change {sortField === "changePercent" ? (sortDesc ? "↓" : "↑") : ""}
          </button>
        </div>
      </div>
      {componentsSafe[0]?.weightBasis?.startsWith("price (approx") ? (
        <p className="empty">Weight approximated from price (market cap unavailable for this index).</p>
      ) : null}
      <MoversTable rows={sortedComponents} showName showWeight loading={componentsLoading} />

      <div className="panel news-panel">
        <div className="news-panel-header">
          <h2>News</h2>
          <SourceFilter articles={news} selected={newsSources} onChange={setNewsSources} />
        </div>
        <NewsFeed articles={filteredNews} loading={newsLoading} />
      </div>
    </div>
  );
}
