import { Link } from "react-router-dom";
import MarketTicker from "../components/markets/MarketTicker";
import NewsFeed from "../components/news/NewsFeed";
import SourceFilter from "../components/news/SourceFilter";
import MoversTable from "../components/markets/MoversTable";
import EarningsCalendar from "../components/asset/EarningsCalendar";
import Tooltip from "../components/shared/Tooltip";
import { usePolling } from "../hooks/usePolling";
import { useSourceFilter } from "../hooks/useSourceFilter";
import { getPositions, getFavorites, getNews, getEarningsCalendar, getMovers } from "../api";
import { fmt, fmtPrice } from "../format";

const REFRESH_MS = 30_000;
const NEWS_REFRESH_MS = 60_000;
const EARNINGS_REFRESH_MS = 5 * 60_000;
const WATCHLIST_PREVIEW_LIMIT = 6;

const SENTIMENT_TOOLTIP =
  "Based on market breadth: the share of symbols in each region's tracked list trading up vs. down today. " +
  "≥55% up = Bullish, ≤45% up = Bearish, otherwise Neutral. Not a news/social sentiment score.";

function marketBreadth(market) {
  const quotes = (market?.all || []).filter((q) => q.changePercent != null);
  const upCount = quotes.filter((q) => q.changePercent > 0).length;
  const downCount = quotes.filter((q) => q.changePercent < 0).length;
  const upPercent = quotes.length ? (upCount / quotes.length) * 100 : null;
  const label = upPercent == null ? null : upPercent >= 55 ? "Bullish" : upPercent <= 45 ? "Bearish" : "Neutral";
  return { upCount, downCount, label };
}

function SentimentCol({ to, label, sentiment, loading }) {
  const value = (
    <span className="sentiment-value">
      {loading ? (
        <span className="skeleton-bar" style={{ width: 40 }} />
      ) : sentiment.label ? (
        <>
          <span className="up">{sentiment.upCount}↑</span> <span className="down">{sentiment.downCount}↓</span>
        </>
      ) : (
        "—"
      )}
    </span>
  );

  return (
    <Link to={to} className="sentiment-col">
      <span className="sentiment-region">{label}</span>
      {sentiment.label ? (
        <Tooltip text={`${sentiment.label}: ${sentiment.upCount} up / ${sentiment.downCount} down`}>
          {value}
        </Tooltip>
      ) : (
        value
      )}
    </Link>
  );
}

export default function HomePage() {
  const { data: portfolio, loading: portfolioLoading } = usePolling(getPositions, REFRESH_MS, []);
  const { data: favorites, loading: favoritesLoading } = usePolling(getFavorites, REFRESH_MS, []);
  const { data: news, loading: newsLoading } = usePolling(() => getNews("us"), NEWS_REFRESH_MS, []);
  const { sources: newsSources, setSources: setNewsSources, filtered: filteredNews } = useSourceFilter(news);

  // Market breadth (up vs. down symbols in each region's tracked list) as a
  // cheap stand-in for "sentiment" — no separate sentiment API/key required
  // since it's derived from the same quotes already fetched for
  // movers/tickers. Kept per-region rather than blended into one number
  // since US/Europe/Asia trade on different hours and a single combined
  // reading would just reflect whichever market happens to be open.
  const { data: usMarket, loading: usSentimentLoading } = usePolling(() => getMovers("us"), REFRESH_MS, []);
  const { data: euMarket, loading: euSentimentLoading } = usePolling(() => getMovers("eu"), REFRESH_MS, []);
  const { data: asiaMarket, loading: asiaSentimentLoading } = usePolling(() => getMovers("asia"), REFRESH_MS, []);

  const summary = portfolio?.summary;
  const hasPositions = (portfolio?.positions || []).length > 0;
  const watchlistPreview = [...(favorites || [])]
    .sort((a, b) => (a.name || a.symbol).localeCompare(b.name || b.symbol))
    .slice(0, WATCHLIST_PREVIEW_LIMIT);

  const usSentiment = marketBreadth(usMarket);
  const euSentiment = marketBreadth(euMarket);
  const asiaSentiment = marketBreadth(asiaMarket);

  // Union of Portfolio holdings + personal Watchlist — earnings only make
  // sense scoped to symbols the user actually cares about (Finnhub's full
  // calendar is market-wide and US-only).
  const earningsSymbols = [
    ...new Set([...(portfolio?.positions || []).map((p) => p.symbol), ...(favorites || []).map((f) => f.symbol)]),
  ];
  const earningsKey = earningsSymbols.join(",");
  const { data: earnings, loading: earningsLoading } = usePolling(
    () => (earningsSymbols.length > 0 ? getEarningsCalendar(earningsSymbols, 30) : Promise.resolve([])),
    EARNINGS_REFRESH_MS,
    [earningsKey]
  );

  return (
    <div className="home-page">
      <div className="stat-tiles">
        <Link to="/portfolio" className="stat-tile">
          <span className="stat-label">Portfolio Value</span>
          <span className="stat-value">
            {portfolioLoading ? (
              <span className="skeleton-bar" style={{ width: 90 }} />
            ) : (
              fmtPrice(summary?.totalValue, summary?.currency)
            )}
          </span>
        </Link>
        <Link to="/portfolio" className="stat-tile">
          <span className="stat-label">Gain / Loss</span>
          <span className={`stat-value ${summary?.totalGainLoss >= 0 ? "up" : "down"}`}>
            {portfolioLoading ? (
              <span className="skeleton-bar" style={{ width: 90 }} />
            ) : hasPositions ? (
              <>
                {summary.totalGainLoss >= 0 ? "+" : ""}
                {fmtPrice(summary.totalGainLoss, summary.currency)}
                {summary.totalGainLossPercent != null
                  ? ` (${summary.totalGainLossPercent >= 0 ? "+" : ""}${fmt(summary.totalGainLossPercent)}%)`
                  : ""}
              </>
            ) : (
              "—"
            )}
          </span>
        </Link>
        <Link to="/watchlist" className="stat-tile">
          <span className="stat-label">Watchlist</span>
          <span className="stat-value">
            {favoritesLoading ? (
              <span className="skeleton-bar" style={{ width: 40 }} />
            ) : (
              `${(favorites || []).length} symbol${(favorites || []).length === 1 ? "" : "s"}`
            )}
          </span>
        </Link>
        <div className="stat-tile">
          <Tooltip text={SENTIMENT_TOOLTIP}>
            <span className="stat-label">Market Sentiment ⓘ</span>
          </Tooltip>
          <div className="sentiment-columns">
            <SentimentCol to="/markets/us" label="US" sentiment={usSentiment} loading={usSentimentLoading} />
            <SentimentCol to="/markets/eu" label="EU" sentiment={euSentiment} loading={euSentimentLoading} />
            <SentimentCol
              to="/markets/asia"
              label="Asia"
              sentiment={asiaSentiment}
              loading={asiaSentimentLoading}
            />
          </div>
        </div>
      </div>

      <div className="home-tickers">
        <MarketTicker region="us" label="US" mode="indexes" />
        <MarketTicker region="eu" label="Europe" mode="indexes" />
        <MarketTicker region="asia" label="Asia" mode="indexes" />
      </div>

      <div className="home-grid">
        <div className="panel">
          <div className="panel-header-row">
            <h3>Watchlist</h3>
            <Link to="/watchlist">View all →</Link>
          </div>
          {!favoritesLoading && watchlistPreview.length === 0 ? (
            <p className="empty">No symbols yet — add some from the Watchlist page.</p>
          ) : (
            <MoversTable rows={watchlistPreview} showName loading={favoritesLoading} />
          )}
        </div>

        <div className="panel">
          <div className="panel-header-row">
            <h3>News</h3>
            <div className="panel-header-actions">
              <SourceFilter articles={news} selected={newsSources} onChange={setNewsSources} />
              <Link to="/news">View all →</Link>
            </div>
          </div>
          <NewsFeed articles={(filteredNews || []).slice(0, 6)} loading={newsLoading} />
        </div>
      </div>

      <div className="panel">
        <div className="panel-header-row">
          <h3>Upcoming Earnings</h3>
          <span className="muted-cell">Next 30 days · US-listed only</span>
        </div>
        <EarningsCalendar events={earnings || []} loading={earningsLoading} />
      </div>

      {!hasPositions && !portfolioLoading ? (
        <div className="panel home-cta">
          <h3>Track your first position</h3>
          <p>Add a holding to see gain/loss, allocation, and portfolio value here.</p>
          <Link to="/portfolio" className="action-button">
            Go to Portfolio →
          </Link>
        </div>
      ) : null}
    </div>
  );
}
