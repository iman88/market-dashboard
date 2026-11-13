import { Link } from "react-router-dom";
import { usePolling } from "../hooks/usePolling";
import { useIndexSymbolMap, assetLink } from "../hooks/useIndexSymbolMap";
import { getMovers } from "../api";
import { fmt, fmtPrice } from "../format";

const REFRESH_MS = 30_000;

const CATEGORIES = [
  { label: "Broad Market", symbols: ["SPY", "QQQ", "VOO", "VTI", "DIA", "IWM", "IVV"] },
  { label: "Sector", symbols: ["XLK", "XLF", "XLE", "XLV", "XLY", "XLI", "XLB", "XLU", "XLC", "SMH"] },
  { label: "International", symbols: ["EEM", "VEA", "EFA", "IEMG", "VWO", "FXI"] },
  { label: "Commodity", symbols: ["GLD", "SLV", "USO", "DBC"] },
  { label: "Fixed Income", symbols: ["AGG", "TLT", "HYG", "LQD", "SHY", "MUB"] },
  { label: "Thematic", symbols: ["ARKK", "ARKG", "ICLN"] },
  { label: "Dividend / Income", symbols: ["SCHD", "VYM"] },
  { label: "European UCITS", symbols: ["4GLD.DE", "QDVE.DE", "VUSA.DE", "EUNL.DE", "EXS1.DE"] },
];

export default function ETFsPage() {
  const { data, loading } = usePolling(() => getMovers("etf"), REFRESH_MS, []);
  const indexSymbolMap = useIndexSymbolMap();
  const bySymbol = Object.fromEntries((data?.all || []).map((q) => [q.symbol, q]));

  return (
    <div className="indexes-page">
      <h1>ETFs</h1>
      {CATEGORIES.map((cat) => (
        <div key={cat.label} className="index-region-section">
          <h2>{cat.label}</h2>
          {loading ? (
            <p className="empty">Loading…</p>
          ) : (
            <div className="index-cards">
              {cat.symbols.map((symbol) => {
                const q = bySymbol[symbol];
                const pct = q?.changePercent;
                const positive = pct == null || pct >= 0;
                return (
                  <Link key={symbol} to={assetLink(symbol, indexSymbolMap)} className="index-card">
                    <h3>{q?.name || symbol}</h3>
                    <p className="index-card-symbol">{symbol}</p>
                    <p className="index-card-price">
                      {fmtPrice(q?.price, q?.currency)}{" "}
                      <span className={pct != null ? (positive ? "up" : "down") : ""}>
                        {pct != null ? `${pct >= 0 ? "+" : ""}${fmt(pct)}%` : "—"}
                      </span>
                    </p>
                  </Link>
                );
              })}
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
