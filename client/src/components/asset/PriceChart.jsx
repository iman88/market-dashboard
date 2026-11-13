import { useEffect, useState } from "react";
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, Tooltip, CartesianGrid } from "recharts";
import { getHistory } from "../../api";
import { useLocalStorageState } from "../../hooks/useLocalStorageState";
import { fmt, fmtPrice } from "../../format";

const RANGES = [
  { key: "1d", label: "1D" },
  { key: "5d", label: "1W" },
  { key: "1mo", label: "1M" },
  { key: "6mo", label: "6M" },
  { key: "1y", label: "1Y" },
  { key: "5y", label: "5Y" },
];

function formatTick(ms, range) {
  const d = new Date(ms);
  if (range === "1d" || range === "5d") {
    return d.toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" });
  }
  return d.toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

export default function PriceChart({ symbol, currency = "" }) {
  const [range, setRange] = useLocalStorageState("chart.range", "1mo");
  const [points, setPoints] = useState([]);
  const [status, setStatus] = useState("loading");

  useEffect(() => {
    let cancelled = false;
    setStatus("loading");
    getHistory(symbol, range)
      .then((data) => {
        if (cancelled) return;
        setPoints(data.points);
        setStatus(data.points.length ? "ok" : "empty");
      })
      .catch(() => {
        if (!cancelled) setStatus("error");
      });
    return () => {
      cancelled = true;
    };
  }, [symbol, range]);

  const first = points[0]?.close;
  const last = points[points.length - 1]?.close;
  const hasRangeChange = first != null && last != null;
  const rangeChange = hasRangeChange ? last - first : null;
  const rangeChangePercent = hasRangeChange && first !== 0 ? (rangeChange / first) * 100 : null;
  const positive = rangeChange == null || rangeChange >= 0;

  return (
    <div className="price-chart">
      <div className="chart-toolbar">
        <div className="range-buttons">
          {RANGES.map((r) => (
            <button
              key={r.key}
              className={r.key === range ? "active" : ""}
              onClick={() => setRange(r.key)}
            >
              {r.label}
            </button>
          ))}
        </div>
        {status === "ok" && hasRangeChange ? (
          <div className={`range-change ${positive ? "up" : "down"}`}>
            {last != null ? `${fmtPrice(last, currency)} · ` : ""}
            {rangeChange >= 0 ? "+" : ""}
            {fmtPrice(rangeChange, currency)} ({rangeChangePercent >= 0 ? "+" : ""}
            {fmt(rangeChangePercent)}%)
            <span className="range-change-label"> {RANGES.find((r) => r.key === range)?.label}</span>
          </div>
        ) : null}
      </div>
      {status === "loading" && <p className="empty">Loading chart…</p>}
      {status === "error" && <p className="empty">Couldn't load chart data</p>}
      {status === "empty" && <p className="empty">No chart data for this range</p>}
      {status === "ok" && (
        <ResponsiveContainer width="100%" height={320}>
          <LineChart data={points}>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
            <XAxis
              dataKey="time"
              tickFormatter={(v) => formatTick(v, range)}
              stroke="var(--muted)"
              minTickGap={40}
            />
            <YAxis domain={["auto", "auto"]} stroke="var(--muted)" width={70} />
            <Tooltip
              labelFormatter={(v) => new Date(v).toLocaleString()}
              formatter={(v) => [fmtPrice(v, currency), "Close"]}
              contentStyle={{ background: "var(--panel)", border: "1px solid var(--border)" }}
            />
            <Line
              type="monotone"
              dataKey="close"
              dot={false}
              stroke={positive ? "var(--up)" : "var(--down)"}
              strokeWidth={2}
            />
          </LineChart>
        </ResponsiveContainer>
      )}
    </div>
  );
}
