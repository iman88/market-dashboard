import RegionToggle from "../components/markets/RegionToggle";
import SourceFilter from "../components/news/SourceFilter";
import NewsFeed from "../components/news/NewsFeed";
import StaleIndicator from "../components/shared/StaleIndicator";
import { usePolling } from "../hooks/usePolling";
import { useLocalStorageState } from "../hooks/useLocalStorageState";
import { useSourceFilter } from "../hooks/useSourceFilter";
import { getNews } from "../api";
import { REGIONS } from "../regions";

const NEWS_REFRESH_MS = 60_000;
const NEWS_REGIONS = [{ key: "all", label: "All" }, ...REGIONS];

export default function NewsPage() {
  const [region, setRegion] = useLocalStorageState("news.region", "all");
  const { data, loading, error, lastUpdated } = usePolling(() => getNews(region), NEWS_REFRESH_MS, [region]);
  const { sources, setSources, filtered } = useSourceFilter(data);

  return (
    <div className="news-page">
      <div className="page-header">
        <h1>News</h1>
        <div className="page-header-controls">
          <SourceFilter articles={data} selected={sources} onChange={setSources} />
          <RegionToggle region={region} onChange={setRegion} options={NEWS_REGIONS} />
          <StaleIndicator lastUpdated={lastUpdated} />
        </div>
      </div>
      {error ? <p className="error">{error}</p> : null}
      <div className="panel">
        <NewsFeed articles={filtered} loading={loading} />
      </div>
    </div>
  );
}
