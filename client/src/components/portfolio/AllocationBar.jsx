const SERIES_COLORS = [
  "var(--series-1)",
  "var(--series-2)",
  "var(--series-3)",
  "var(--series-4)",
  "var(--series-5)",
  "var(--series-6)",
  "var(--series-7)",
  "var(--series-8)",
];
const MAX_SLOTS = 7;

function fmtPercent(n) {
  return n.toLocaleString(undefined, { maximumFractionDigits: 1, minimumFractionDigits: 1 });
}

export default function AllocationBar({ positions }) {
  // Allocation weights are computed in the portfolio's base currency
  // (marketValueBase) rather than each position's native marketValue —
  // positions can span multiple currencies (e.g. a EUR-denominated ETF next
  // to a USD stock), and comparing raw native-currency values would produce
  // meaningless proportions.
  const valued = positions.filter((p) => p.marketValueBase != null && p.marketValueBase > 0);
  const total = valued.reduce((sum, p) => sum + p.marketValueBase, 0);
  if (total <= 0) return null;

  const sorted = [...valued].sort((a, b) => b.marketValueBase - a.marketValueBase);
  const head = sorted.slice(0, MAX_SLOTS);
  const tail = sorted.slice(MAX_SLOTS);

  const segments = head.map((p) => ({ label: p.symbol, name: p.name, value: p.marketValueBase }));
  if (tail.length > 0) {
    segments.push({ label: "Other", name: null, value: tail.reduce((sum, p) => sum + p.marketValueBase, 0) });
  }

  return (
    <div className="allocation">
      <h3>Allocation</h3>
      <div className="allocation-bar">
        {segments.map((s, i) => (
          <div
            key={s.label}
            className="allocation-segment"
            style={{ flexBasis: `${(s.value / total) * 100}%`, background: SERIES_COLORS[i] }}
            title={`${s.label}${s.name ? ` — ${s.name}` : ""}: ${fmtPercent((s.value / total) * 100)}%`}
          />
        ))}
      </div>
      <ul className="allocation-legend">
        {segments.map((s, i) => (
          <li key={s.label}>
            <span className="legend-left">
              <span className="legend-dot" style={{ background: SERIES_COLORS[i] }} />
              <span className="legend-label">{s.label}</span>
              {s.name ? <span className="legend-name">{s.name}</span> : null}
            </span>
            <span className="legend-value">{fmtPercent((s.value / total) * 100)}%</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
