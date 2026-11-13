import { Link } from "react-router-dom";
import { useIndexSymbolMap, assetLink } from "../../hooks/useIndexSymbolMap";
import { useConfirm } from "../shared/ConfirmProvider";
import { fmt, fmtPrice } from "../../format";

function changeClass(n) {
  if (n == null) return "";
  return n >= 0 ? "up" : "down";
}

const SKELETON_ROWS = 6;

export default function MoversTable({
  title,
  rows,
  showName = false,
  showWeight = false,
  loading = false,
  onRemove,
}) {
  const colSpan = 4 + (showName ? 1 : 0) + (showWeight ? 1 : 0) + (onRemove ? 1 : 0);
  const indexSymbolMap = useIndexSymbolMap();
  const confirm = useConfirm();

  return (
    <div className="movers-table">
      {title ? <h3>{title}</h3> : null}
      {!loading && rows.length === 0 ? (
        <p className="empty">No data</p>
      ) : (
        <table>
          <thead>
            <tr>
              <th>Symbol</th>
              {showName ? <th>Name</th> : null}
              {showWeight ? <th>Weight %</th> : null}
              <th>Price</th>
              <th>Chg</th>
              <th>Chg %</th>
              {onRemove ? <th></th> : null}
            </tr>
          </thead>
          <tbody>
            {loading
              ? Array.from({ length: SKELETON_ROWS }).map((_, i) => (
                  <tr key={i} className="skeleton-row">
                    <td colSpan={colSpan}>
                      <span className="skeleton-bar" />
                    </td>
                  </tr>
                ))
              : rows.map((r) => (
                  <tr key={r.symbol}>
                    <td>
                      <Link to={assetLink(r.symbol, indexSymbolMap)}>{r.symbol}</Link>
                    </td>
                    {showName ? <td className="name-cell">{r.name || "—"}</td> : null}
                    {showWeight ? <td>{r.weight != null ? `${fmt(r.weight)}%` : "—"}</td> : null}
                    <td>{fmtPrice(r.price, r.currency)}</td>
                    <td className={changeClass(r.change)}>{fmtPrice(r.change, r.currency)}</td>
                    <td className={changeClass(r.changePercent)}>
                      {r.changePercent != null
                        ? `${r.changePercent >= 0 ? "+" : ""}${fmt(r.changePercent)}%`
                        : "—"}
                    </td>
                    {onRemove ? (
                      <td>
                        <button
                          aria-label={`Remove ${r.symbol}`}
                          className="row-remove"
                          onClick={async () => {
                            const ok = await confirm(`Remove ${r.symbol} from your watchlist?`, {
                              title: "Remove from watchlist",
                            });
                            if (ok) onRemove(r.symbol);
                          }}
                        >
                          ×
                        </button>
                      </td>
                    ) : null}
                  </tr>
                ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
