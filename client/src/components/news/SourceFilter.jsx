import { useEffect, useMemo, useRef, useState } from "react";

export default function SourceFilter({ articles, selected, onChange }) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const containerRef = useRef(null);

  const sources = useMemo(() => {
    const set = new Set((articles || []).map((a) => a.source).filter(Boolean));
    return [...set].sort((a, b) => a.localeCompare(b));
  }, [articles]);

  const visibleSources = useMemo(() => {
    const q = query.trim().toLowerCase();
    return q ? sources.filter((s) => s.toLowerCase().includes(q)) : sources;
  }, [sources, query]);

  useEffect(() => {
    function handleClickOutside(e) {
      if (containerRef.current && !containerRef.current.contains(e.target)) setOpen(false);
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  function toggle(source) {
    const next = new Set(selected);
    if (next.has(source)) next.delete(source);
    else next.add(source);
    onChange([...next]);
  }

  const label =
    selected.length === 0
      ? "All sources"
      : selected.length === 1
      ? selected[0]
      : `${selected.length} sources`;

  return (
    <div className="source-filter" ref={containerRef}>
      <button
        type="button"
        className={`source-filter-trigger${selected.length > 0 ? " active" : ""}`}
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="listbox"
        aria-expanded={open}
      >
        <svg width="13" height="13" viewBox="0 0 16 16" fill="none" aria-hidden="true">
          <path d="M2 4h12M4.5 8h7M7 12h2" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
        <span>{label}</span>
        <svg className="source-filter-caret" width="10" height="10" viewBox="0 0 16 16" fill="none" aria-hidden="true">
          <path d="M4 6l4 4 4-4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>

      {open ? (
        <div className="source-filter-panel">
          {sources.length > 6 ? (
            <input
              className="source-filter-search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter sources…"
              autoFocus
            />
          ) : null}
          <ul className="source-filter-list" role="listbox">
            {visibleSources.length === 0 ? <li className="source-filter-empty">No sources found</li> : null}
            {visibleSources.map((s) => (
              <li key={s}>
                <label>
                  <input type="checkbox" checked={selected.includes(s)} onChange={() => toggle(s)} />
                  <span>{s}</span>
                </label>
              </li>
            ))}
          </ul>
          {selected.length > 0 ? (
            <button type="button" className="source-filter-clear" onClick={() => onChange([])}>
              Clear filter
            </button>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
