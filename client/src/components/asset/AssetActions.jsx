import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { getFavorites, addFavorite, removeFavorite, addTransaction } from "../../api";

export default function AssetActions({ symbol }) {
  const [inWatchlist, setInWatchlist] = useState(null); // null = unknown yet
  const [watchlistBusy, setWatchlistBusy] = useState(false);
  const [watchlistError, setWatchlistError] = useState(false);
  const [showPositionForm, setShowPositionForm] = useState(false);
  const [shares, setShares] = useState("");
  const [costBasis, setCostBasis] = useState("");
  const [positionStatus, setPositionStatus] = useState("idle");
  const [positionError, setPositionError] = useState("");

  useEffect(() => {
    let cancelled = false;
    setInWatchlist(null);
    getFavorites()
      .then((favorites) => {
        if (!cancelled) setInWatchlist(favorites.some((f) => f.symbol === symbol));
      })
      .catch(() => {
        if (!cancelled) setInWatchlist(false);
      });
    return () => {
      cancelled = true;
    };
  }, [symbol]);

  async function toggleWatchlist() {
    setWatchlistBusy(true);
    setWatchlistError(false);
    try {
      if (inWatchlist) {
        await removeFavorite(symbol);
        setInWatchlist(false);
      } else {
        await addFavorite(symbol);
        setInWatchlist(true);
      }
    } catch {
      setWatchlistError(true);
    } finally {
      setWatchlistBusy(false);
    }
  }

  async function handleAddPosition(e) {
    e.preventDefault();
    setPositionStatus("saving");
    setPositionError("");
    try {
      await addTransaction(symbol, "buy", Number(shares), Number(costBasis));
      setPositionStatus("done");
      setShares("");
      setCostBasis("");
    } catch (err) {
      setPositionStatus("idle");
      setPositionError(err.message);
    }
  }

  return (
    <div className="asset-actions">
      <button
        className="action-button"
        onClick={toggleWatchlist}
        disabled={watchlistBusy || inWatchlist == null}
      >
        {inWatchlist ? "★ Remove from watchlist" : "☆ Add to watchlist"}
      </button>
      {watchlistError ? <span className="error">Couldn't update watchlist</span> : null}

      {!showPositionForm ? (
        <button className="action-button" onClick={() => setShowPositionForm(true)}>
          + Track position
        </button>
      ) : positionStatus === "done" ? (
        <span className="action-confirm">
          ✓ Position added — <Link to="/portfolio">view portfolio</Link>
        </span>
      ) : (
        <form className="inline-form action-form" onSubmit={handleAddPosition}>
          <input
            type="number"
            step="any"
            min="0"
            placeholder="Shares"
            aria-label="Shares"
            value={shares}
            onChange={(e) => setShares(e.target.value)}
            required
          />
          <input
            type="number"
            step="any"
            min="0"
            placeholder="Price / share"
            aria-label="Price per share"
            value={costBasis}
            onChange={(e) => setCostBasis(e.target.value)}
            required
          />
          <button type="submit" disabled={positionStatus === "saving"}>
            Save
          </button>
        </form>
      )}
      {positionError ? <span className="error">{positionError}</span> : null}
    </div>
  );
}
