import { useState } from "react";
import { Link } from "react-router-dom";
import { useIndexSymbolMap, assetLink } from "../../hooks/useIndexSymbolMap";
import { useConfirm } from "../shared/ConfirmProvider";
import { fmt, fmtPrice } from "../../format";

function fmtDate(iso) {
  if (!iso) return "—";
  return new Date(iso).toLocaleDateString();
}

function toDateInputValue(iso) {
  if (!iso) return "";
  return new Date(iso).toISOString().slice(0, 10);
}

const COLUMNS = 7;
const SKELETON_ROWS = 3;

export default function TransactionsTable({ transactions, onEdit, onRemove, loading = false }) {
  const indexSymbolMap = useIndexSymbolMap();
  const confirm = useConfirm();
  const [editingId, setEditingId] = useState(null);
  const [draft, setDraft] = useState(null);
  const [editError, setEditError] = useState("");

  if (!loading && transactions.length === 0) {
    return <p className="empty">No transactions yet — record a buy below to start a position.</p>;
  }

  function startEdit(t) {
    setEditingId(t.id);
    setEditError("");
    setDraft({ type: t.type, shares: t.shares, price: t.price, date: toDateInputValue(t.date) });
  }

  function cancelEdit() {
    setEditingId(null);
    setDraft(null);
    setEditError("");
  }

  async function saveEdit(id) {
    try {
      setEditError("");
      await onEdit(id, {
        type: draft.type,
        shares: Number(draft.shares),
        price: Number(draft.price),
        date: draft.date,
      });
      cancelEdit();
    } catch (err) {
      setEditError(err.message);
    }
  }

  return (
    <div className="table-scroll">
      <table className="transactions-table">
        <thead>
          <tr>
            <th>Symbol</th>
            <th className="name-header">Name</th>
            <th>Type</th>
            <th>Shares</th>
            <th>Price</th>
            <th>Date</th>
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
            : transactions.map((t) =>
                editingId === t.id ? (
                  <tr key={t.id} className="editing-row">
                    <td>
                      <Link to={assetLink(t.symbol, indexSymbolMap)}>{t.symbol}</Link>
                    </td>
                    <td className="name-cell">{t.name || "—"}</td>
                    <td>
                      <select
                        aria-label="Transaction type"
                        value={draft.type}
                        onChange={(e) => setDraft({ ...draft, type: e.target.value })}
                      >
                        <option value="buy">Buy</option>
                        <option value="sell">Sell</option>
                      </select>
                    </td>
                    <td>
                      <input
                        type="number"
                        step="any"
                        min="0"
                        aria-label="Shares"
                        value={draft.shares}
                        onChange={(e) => setDraft({ ...draft, shares: e.target.value })}
                      />
                    </td>
                    <td>
                      <input
                        type="number"
                        step="any"
                        min="0"
                        aria-label="Price"
                        value={draft.price}
                        onChange={(e) => setDraft({ ...draft, price: e.target.value })}
                      />
                    </td>
                    <td>
                      <input
                        type="date"
                        aria-label="Date"
                        value={draft.date}
                        onChange={(e) => setDraft({ ...draft, date: e.target.value })}
                      />
                    </td>
                    <td>
                      <span className="row-actions">
                        <button type="button" className="row-save" onClick={() => saveEdit(t.id)}>
                          Save
                        </button>
                        <button type="button" className="row-cancel" onClick={cancelEdit}>
                          Cancel
                        </button>
                      </span>
                    </td>
                  </tr>
                ) : (
                  <tr key={t.id}>
                    <td>
                      <Link to={assetLink(t.symbol, indexSymbolMap)}>{t.symbol}</Link>
                    </td>
                    <td className="name-cell">{t.name || "—"}</td>
                    <td>
                      <span className={`status-badge ${t.type === "buy" ? "active" : "triggered"}`}>
                        {t.type === "buy" ? "Buy" : "Sell"}
                      </span>
                    </td>
                    <td>{fmt(t.shares, 4)}</td>
                    <td>{fmtPrice(t.price, t.currency)}</td>
                    <td>{fmtDate(t.date)}</td>
                    <td>
                      <span className="row-actions">
                        <button
                          type="button"
                          aria-label={`Edit ${t.type} of ${t.symbol}`}
                          className="row-edit"
                          onClick={() => startEdit(t)}
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          aria-label={`Remove ${t.type} of ${t.symbol}`}
                          className="row-remove"
                          onClick={async () => {
                            const ok = await confirm(
                              `Delete this ${t.type} of ${fmt(t.shares, 4)} ${t.symbol}?`,
                              { title: "Delete transaction", confirmLabel: "Delete" }
                            );
                            if (ok) onRemove(t.id);
                          }}
                        >
                          ×
                        </button>
                      </span>
                    </td>
                  </tr>
                )
              )}
        </tbody>
        {editError ? (
          <tfoot>
            <tr>
              <td colSpan={COLUMNS} className="error">
                {editError}
              </td>
            </tr>
          </tfoot>
        ) : null}
      </table>
    </div>
  );
}
