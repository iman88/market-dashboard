import { useEffect, useRef, useState } from "react";
import { searchSymbols } from "../../api";

const TYPE_LABEL = { EQUITY: "Stock", INDEX: "Index", ETF: "ETF" };

export default function SymbolPicker({ value, onChange, placeholder = "Search company, stock, or index…" }) {
  const [results, setResults] = useState([]);
  const [open, setOpen] = useState(false);
  const containerRef = useRef(null);

  useEffect(() => {
    const query = value.trim();
    if (query.length < 2) {
      setResults([]);
      return;
    }
    let cancelled = false;
    const timer = setTimeout(() => {
      searchSymbols(query)
        .then((data) => {
          if (!cancelled) {
            setResults(data);
            setOpen(true);
          }
        })
        .catch(() => {
          if (!cancelled) setResults([]);
        });
    }, 300);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [value]);

  useEffect(() => {
    function handleClickOutside(e) {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  function pick(symbol) {
    onChange(symbol);
    setResults([]);
    setOpen(false);
  }

  return (
    <div className="symbol-search" ref={containerRef}>
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onFocus={() => results.length > 0 && setOpen(true)}
        placeholder={placeholder}
        aria-label={placeholder}
        autoComplete="off"
      />
      {open && results.length > 0 ? (
        <ul className="search-dropdown">
          {results.map((r) => (
            <li key={r.symbol}>
              <button type="button" onClick={() => pick(r.symbol)}>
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
