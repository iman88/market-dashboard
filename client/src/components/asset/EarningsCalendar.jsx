import { Link } from "react-router-dom";
import { useIndexSymbolMap, assetLink } from "../../hooks/useIndexSymbolMap";
import { fmtPrice } from "../../format";

const HOUR_LABELS = { bmo: "Before open", amc: "After close" };

function fmtDate(iso) {
  if (!iso) return "—";
  return new Date(iso).toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

const COLUMNS = 4;
const SKELETON_ROWS = 3;

export default function EarningsCalendar({ events, loading = false }) {
  const indexSymbolMap = useIndexSymbolMap();

  if (!loading && events.length === 0) {
    return <p className="empty">No upcoming earnings for your portfolio or watchlist symbols.</p>;
  }

  return (
    <div className="table-scroll">
      <table className="earnings-table">
        <thead>
          <tr>
            <th>Date</th>
            <th>Symbol</th>
            <th className="name-header">Name</th>
            <th>When</th>
            <th>EPS Est.</th>
          </tr>
        </thead>
        <tbody>
          {loading
            ? Array.from({ length: SKELETON_ROWS }).map((_, i) => (
                <tr key={i} className="skeleton-row">
                  <td colSpan={COLUMNS + 1}>
                    <span className="skeleton-bar" />
                  </td>
                </tr>
              ))
            : events.map((e, i) => (
                <tr key={`${e.symbol}-${e.date}-${i}`}>
                  <td>{fmtDate(e.date)}</td>
                  <td>
                    <Link to={assetLink(e.symbol, indexSymbolMap)}>{e.symbol}</Link>
                  </td>
                  <td className="name-cell">{e.name || "—"}</td>
                  <td className="muted-cell">{HOUR_LABELS[e.hour] || "—"}</td>
                  <td>{e.epsEstimate != null ? fmtPrice(e.epsEstimate, "USD") : "—"}</td>
                </tr>
              ))}
        </tbody>
      </table>
    </div>
  );
}
