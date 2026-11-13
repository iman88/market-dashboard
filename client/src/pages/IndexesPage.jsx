import { Link } from "react-router-dom";
import { usePolling } from "../hooks/usePolling";
import { getIndexesWithQuotes } from "../api";
import { GEO_REGIONS } from "../regions";
import { fmt, fmtPrice } from "../format";

const REFRESH_MS = 30_000;

function RegionSection({ region, label }) {
  const { data, loading } = usePolling(() => getIndexesWithQuotes(region), REFRESH_MS, [region]);

  return (
    <div className="index-region-section">
      <h2>{label}</h2>
      {loading ? (
        <p className="empty">Loading…</p>
      ) : !data || data.length === 0 ? (
        <p className="empty">No indexes for this region</p>
      ) : (
        <div className="index-cards">
          {data.map((idx) => {
            const pct = idx.quote?.changePercent;
            const positive = pct == null || pct >= 0;
            return (
              <Link key={idx.key} to={`/index/${idx.key}`} className="index-card">
                <h3>{idx.name}</h3>
                <p className="index-card-symbol">{idx.symbol}</p>
                <p className="index-card-price">
                  {fmtPrice(idx.quote?.price, idx.quote?.currency)}{" "}
                  <span className={pct != null ? (positive ? "up" : "down") : ""}>
                    {pct != null ? `${pct >= 0 ? "+" : ""}${fmt(pct)}%` : "—"}
                  </span>
                </p>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default function IndexesPage() {
  return (
    <div className="indexes-page">
      <h1>Indexes</h1>
      {GEO_REGIONS.map((r) => (
        <RegionSection key={r.key} region={r.key} label={r.label} />
      ))}
    </div>
  );
}
