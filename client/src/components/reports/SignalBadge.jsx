const SIGNAL_CLASS = {
  Buy: "signal-buy",
  "Buy (moderate)": "signal-buy-moderate",
  Hold: "signal-hold",
  Reduce: "signal-reduce",
  Sell: "signal-sell",
};

export default function SignalBadge({ signal }) {
  if (!signal) return null;
  return <span className={`signal-badge ${SIGNAL_CLASS[signal] || "signal-hold"}`}>{signal}</span>;
}
