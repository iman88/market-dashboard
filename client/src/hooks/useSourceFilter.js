import { useMemo, useState } from "react";

// Selection intentionally persists across region/symbol changes rather than
// resetting — most publishers (CNBC, MarketWatch, etc.) show up everywhere,
// and a selection that happens not to match the new dataset just yields an
// empty (correctly filtered) list rather than silently dropping the filter.
export function useSourceFilter(articles) {
  const [sources, setSources] = useState([]);

  const filtered = useMemo(
    () => (sources.length === 0 ? articles : (articles || []).filter((a) => sources.includes(a.source))),
    [articles, sources]
  );

  return { sources, setSources, filtered };
}
