import { useCallback, useEffect, useRef, useState } from "react";

// Fetches on mount (and whenever deps change), then re-fetches on an
// interval. Tracks first-load state separately from refreshes so callers can
// show a skeleton only once, plus a lastUpdated timestamp for staleness UI.
export function usePolling(fetcher, intervalMs, deps = []) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [lastUpdated, setLastUpdated] = useState(null);
  const fetcherRef = useRef(fetcher);
  fetcherRef.current = fetcher;

  const load = useCallback(async () => {
    try {
      const result = await fetcherRef.current();
      setData(result);
      setError("");
      setLastUpdated(Date.now());
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    setLoading(true);
    setData(null);
    load();
    const timer = setInterval(load, intervalMs);
    return () => clearInterval(timer);
    // oxlint-disable-next-line react-hooks/exhaustive-deps -- `deps` is an intentional passthrough, mirroring useEffect's own contract
  }, deps);

  return { data, loading, error, lastUpdated, reload: load };
}
