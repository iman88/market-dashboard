import { useState } from "react";
import { Link } from "react-router-dom";
import SymbolPicker from "../shared/SymbolPicker";
import { REGION_LABELS } from "../../regions";
import { useIndexSymbolMap, assetLink } from "../../hooks/useIndexSymbolMap";
import { useConfirm } from "../shared/ConfirmProvider";

export default function WatchlistManager({ region, symbols, onAdd, onRemove }) {
  const [input, setInput] = useState("");
  const [error, setError] = useState("");
  const indexSymbolMap = useIndexSymbolMap();
  const confirm = useConfirm();

  async function handleSubmit(e) {
    e.preventDefault();
    if (!input.trim()) return;
    try {
      setError("");
      await onAdd(input.trim());
      setInput("");
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="watchlist-manager">
      <h3>Tracked List ({REGION_LABELS[region] || region.toUpperCase()})</h3>
      <form className="inline-form" onSubmit={handleSubmit}>
        <SymbolPicker value={input} onChange={setInput} />
        <button type="submit">Add</button>
      </form>
      {error ? <p className="error">{error}</p> : null}
      <div className="chips">
        {symbols.map((s) => (
          <span key={s} className="chip">
            <Link to={assetLink(s, indexSymbolMap)}>{s}</Link>
            <button
              aria-label={`Remove ${s}`}
              onClick={async () => {
                const ok = await confirm(
                  `Remove ${s} from the ${REGION_LABELS[region] || region.toUpperCase()} tracked list?`,
                  { title: "Remove from tracked list" }
                );
                if (ok) onRemove(s);
              }}
            >
              ×
            </button>
          </span>
        ))}
      </div>
    </div>
  );
}
