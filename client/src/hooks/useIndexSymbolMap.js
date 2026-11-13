import { useEffect, useState } from "react";
import { getIndexes } from "../api";

// Module-level cache: the index list rarely changes during a session, so
// every consumer shares one fetch instead of re-requesting it.
let cache = null;
let inflight = null;

function load() {
  if (cache) return Promise.resolve(cache);
  if (!inflight) {
    inflight = getIndexes()
      .then((list) => {
        cache = Object.fromEntries(list.map((idx) => [idx.symbol, idx.key]));
        return cache;
      })
      .catch(() => ({}));
  }
  return inflight;
}

// Returns { "^GSPC": "spx", "^DJI": "dji", ... } — empty until loaded.
export function useIndexSymbolMap() {
  const [map, setMap] = useState(cache || {});
  useEffect(() => {
    if (cache) return;
    load().then(setMap);
  }, []);
  return map;
}

// A "^"-prefixed symbol with a curated index page goes there (it has a
// components table); everything else falls back to the generic asset page.
export function assetLink(symbol, symbolMap) {
  const key = symbolMap?.[symbol];
  return key ? `/index/${key}` : `/asset/${encodeURIComponent(symbol)}`;
}
