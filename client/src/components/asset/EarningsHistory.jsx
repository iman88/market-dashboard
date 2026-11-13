import { fmt, fmtPrice } from "../../format";

const LIMIT = 4;

export default function EarningsHistory({ history }) {
  const recent = (history || []).slice(0, LIMIT);
  if (recent.length === 0) return null;

  return (
    <div className="earnings-history">
      <h3>Earnings History</h3>
      <ul className="info-list">
        {recent.map((e) => (
          <li key={`${e.period}-${e.quarter}`}>
            <span>
              Q{e.quarter} {e.year}
            </span>
            <span className={e.surprise >= 0 ? "up" : "down"}>
              Est. {fmtPrice(e.estimate, "USD")} / Act. {fmtPrice(e.actual, "USD")}
              {e.surprisePercent != null
                ? ` (${e.surprisePercent >= 0 ? "+" : ""}${fmt(e.surprisePercent, 1)}%)`
                : ""}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
