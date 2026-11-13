import { Link } from "react-router-dom";
import { useIndexSymbolMap, assetLink } from "../../hooks/useIndexSymbolMap";
import { useConfirm } from "../shared/ConfirmProvider";
import { fmt, fmtPrice } from "../../format";

function changeClass(n) {
  if (n == null) return "";
  return n >= 0 ? "up" : "down";
}

const COLUMNS = 11;
const SKELETON_ROWS = 3;

export default function PortfolioTable({ positions, onRemove, loading = false }) {
  const indexSymbolMap = useIndexSymbolMap();
  const confirm = useConfirm();

  if (!loading && positions.length === 0) {
    return <p className="empty">No positions yet — record a buy below to start tracking your portfolio.</p>;
  }

  return (
    <div className="table-scroll">
      <table className="portfolio-table">
        <thead>
          <tr>
            <th>Symbol</th>
            <th className="name-header">Name</th>
            <th>Ccy</th>
            <th>Shares</th>
            <th>Avg Cost</th>
            <th>Price</th>
            <th>Today</th>
            <th>Market Value</th>
            <th>Gain/Loss</th>
            <th>Gain/Loss %</th>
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
            : positions.map((p) => (
                <tr key={p.symbol}>
                  <td>
                    <Link to={assetLink(p.symbol, indexSymbolMap)}>{p.symbol}</Link>
                  </td>
                  <td className="name-cell">{p.name || "—"}</td>
                  <td className="muted-cell">{p.currency || "—"}</td>
                  <td>{fmt(p.shares, 4)}</td>
                  <td>{fmtPrice(p.costBasis, p.currency)}</td>
                  <td>{fmtPrice(p.currentPrice, p.currency)}</td>
                  <td className={changeClass(p.changePercent)}>
                    {p.changePercent != null
                      ? `${p.changePercent >= 0 ? "+" : ""}${fmt(p.changePercent)}%`
                      : "—"}
                  </td>
                  <td>{fmtPrice(p.marketValue, p.currency)}</td>
                  <td className={changeClass(p.gainLoss)}>
                    {p.gainLoss != null ? (p.gainLoss >= 0 ? "+" : "") + fmtPrice(p.gainLoss, p.currency) : "—"}
                  </td>
                  <td className={changeClass(p.gainLossPercent)}>
                    {p.gainLossPercent != null
                      ? `${p.gainLossPercent >= 0 ? "+" : ""}${fmt(p.gainLossPercent)}%`
                      : "—"}
                  </td>
                  <td>
                    <button
                      aria-label={`Close ${p.symbol} position`}
                      className="row-remove"
                      onClick={async () => {
                        const ok = await confirm(
                          `Close ${p.symbol} position? This deletes all its transaction history.`,
                          { title: "Close position", confirmLabel: "Close position" }
                        );
                        if (ok) onRemove(p.symbol);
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
