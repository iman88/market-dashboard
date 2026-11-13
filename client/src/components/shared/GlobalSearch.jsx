import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { searchSymbols } from "../../api";
import { useIndexSymbolMap, assetLink } from "../../hooks/useIndexSymbolMap";

const TYPE_LABEL = { EQUITY: "Stock", INDEX: "Index", ETF: "ETF" };

export default function GlobalSearch() {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState([]);
  const [open, setOpen] = useState(false);
  const [highlighted, setHighlighted] = useState(-1);
  const containerRef = useRef(null);
  const navigate = useNavigate();
  const indexSymbolMap = useIndexSymbolMap();

  useEffect(() => {
    const q = query.trim();
    if (q.length < 2) {
      setResults([]);
      return;
    }
    let cancelled = false;
    const timer = setTimeout(() => {
      searchSymbols(q)
        .then((data) => {
          if (cancelled) return;
          setResults(data);
          setOpen(true);
          setHighlighted(-1);
        })
        .catch(() => {
          if (!cancelled) setResults([]);
        });
    }, 250);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [query]);

  useEffect(() => {
    function handleClickOutside(e) {
      if (containerRef.current && !containerRef.current.contains(e.target)) setOpen(false);
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  function go(symbol) {
    setQuery("");
    setResults([]);
    setOpen(false);
    navigate(assetLink(symbol, indexSymbolMap));
  }

  function handleKeyDown(e) {
    if (!open || results.length === 0) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setHighlighted((i) => Math.min(i + 1, results.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setHighlighted((i) => Math.max(i - 1, 0));
    } else if (e.key === "Enter" && highlighted >= 0) {
      e.preventDefault();
      go(results[highlighted].symbol);
    } else if (e.key === "Escape") {
      setOpen(false);
    }
  }

  return (
    <div className="global-search" ref={containerRef}>
      <svg className="global-search-icon" width="15" height="15" viewBox="0 0 16 16" fill="none" aria-hidden="true">
        <circle cx="7" cy="7" r="5.5" stroke="currentColor" strokeWidth="1.5" />
        <path d="M11.5 11.5L14.5 14.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      </svg>
      <input
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        onFocus={() => results.length > 0 && setOpen(true)}
        onKeyDown={handleKeyDown}
        placeholder="Search stock or index…"
        aria-label="Search stock or index"
        autoComplete="off"
      />
      {open && results.length > 0 ? (
        <ul className="search-dropdown">
          {results.map((r, i) => (
            <li key={r.symbol}>
              <button
                type="button"
                className={i === highlighted ? "highlighted" : ""}
                onClick={() => go(r.symbol)}
                onMouseEnter={() => setHighlighted(i)}
              >
                <span className="result-main">
                  <span className="result-name">{r.name}</span>
                  <span className="result-symbol">{r.symbol}</span>
                </span>
                <span className="result-meta">
                  {r.exchange ? <span>{r.exchange}</span> : null}
                  <span className={`type-badge type-${r.type?.toLowerCase()}`}>
                    {TYPE_LABEL[r.type] || r.type}
                  </span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
