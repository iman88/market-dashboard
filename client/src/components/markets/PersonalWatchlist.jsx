import { useState } from "react";
import SymbolPicker from "../shared/SymbolPicker";
import MoversTable from "./MoversTable";
import { usePolling } from "../../hooks/usePolling";
import { getFavorites, addFavorite, removeFavorite } from "../../api";

const REFRESH_MS = 30_000;

export default function PersonalWatchlist() {
  const [input, setInput] = useState("");
  const [error, setError] = useState("");

  const { data, loading, reload } = usePolling(getFavorites, REFRESH_MS, []);
  const favorites = [...(data || [])].sort((a, b) => (a.name || a.symbol).localeCompare(b.name || b.symbol));

  async function handleSubmit(e) {
    e.preventDefault();
    if (!input.trim()) return;
    try {
      setError("");
      await addFavorite(input.trim());
      setInput("");
      await reload();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleRemove(symbol) {
    await removeFavorite(symbol);
    await reload();
  }

  return (
    <div className="personal-watchlist">
      <form className="inline-form" onSubmit={handleSubmit}>
        <SymbolPicker value={input} onChange={setInput} placeholder="Add any stock or index…" />
        <button type="submit">Add</button>
      </form>
      {error ? <p className="error">{error}</p> : null}

      {!loading && favorites.length === 0 ? (
        <p className="empty">Your watchlist is empty — add a symbol from any region or asset class above.</p>
      ) : (
        <MoversTable rows={favorites} showName loading={loading} onRemove={handleRemove} />
      )}
    </div>
  );
}
