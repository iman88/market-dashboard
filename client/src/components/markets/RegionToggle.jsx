import { REGIONS } from "../../regions";

export default function RegionToggle({ region, onChange, options = REGIONS }) {
  return (
    <div className="region-toggle">
      {options.map((r) => (
        <button
          key={r.key}
          className={r.key === region ? "active" : ""}
          onClick={() => onChange(r.key)}
        >
          {r.label}
        </button>
      ))}
    </div>
  );
}
