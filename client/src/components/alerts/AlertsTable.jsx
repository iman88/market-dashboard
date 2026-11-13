import { Link } from "react-router-dom";
import { useIndexSymbolMap, assetLink } from "../../hooks/useIndexSymbolMap";
import { useConfirm } from "../shared/ConfirmProvider";
import { fmtPrice } from "../../format";

const COLUMNS = 6;
const SKELETON_ROWS = 3;

export default function AlertsTable({ alerts, onRemove, loading = false }) {
  const indexSymbolMap = useIndexSymbolMap();
  const confirm = useConfirm();

  if (!loading && alerts.length === 0) {
    return <p className="empty">No alerts yet — add one below to get notified on a price target.</p>;
  }

  return (
    <div className="table-scroll">
      <table className="alerts-table">
        <thead>
          <tr>
            <th>Symbol</th>
            <th>Condition</th>
            <th>Target</th>
            <th>Current Price</th>
            <th>Status</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          {loading
            ? Array.from({ length: SKELETON_ROWS }).map((_, i) => (
                <tr key={i} className="skeleton-row">
                  <td colSpan={COLUMNS}>
                    <span className="skeleton-bar" />
                  </td>
                </tr>
              ))
            : alerts.map((a) => (
                <tr key={a.id} className={a.triggered ? "alert-triggered" : ""}>
                  <td>
                    <Link to={assetLink(a.symbol, indexSymbolMap)}>{a.symbol}</Link>
                  </td>
                  <td>{a.condition === "above" ? "Price ≥" : "Price ≤"}</td>
                  <td>{fmtPrice(a.target, a.currency)}</td>
                  <td>{fmtPrice(a.currentPrice, a.currency)}</td>
                  <td>
                    <span className={`status-badge ${a.triggered ? "triggered" : "active"}`}>
                      {a.triggered ? "Triggered" : "Active"}
                    </span>
                  </td>
                  <td>
                    <button
                      aria-label={`Remove alert for ${a.symbol}`}
                      className="row-remove"
                      onClick={async () => {
                        const ok = await confirm(
                          `Delete the ${a.condition === "above" ? "≥" : "≤"} ${fmtPrice(a.target, a.currency)} alert for ${a.symbol}?`,
                          { title: "Delete alert", confirmLabel: "Delete" }
                        );
                        if (ok) onRemove(a.id);
                      }}
                    >
                      ×
                    </button>
                  </td>
                </tr>
              ))}
        </tbody>
      </table>
    </div>
  );
}
