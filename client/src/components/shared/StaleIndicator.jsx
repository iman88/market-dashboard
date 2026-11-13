import { useEffect, useState } from "react";

function relativeTime(ms) {
  const secs = Math.floor((Date.now() - ms) / 1000);
  if (secs < 5) return "just now";
  if (secs < 60) return `${secs}s ago`;
  const mins = Math.floor(secs / 60);
  return `${mins}m ago`;
}

// staleAfterMs: how long after lastUpdated before we flag the data as stale
export default function StaleIndicator({ lastUpdated, staleAfterMs = 90_000 }) {
  const [, tick] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => tick((n) => n + 1), 5000);
    return () => clearInterval(timer);
  }, []);

  if (!lastUpdated) return null;

  const stale = Date.now() - lastUpdated > staleAfterMs;

  return (
    <span className={`stale-indicator ${stale ? "stale" : ""}`}>
      {stale ? "⚠ " : ""}Updated {relativeTime(lastUpdated)}
    </span>
  );
}
