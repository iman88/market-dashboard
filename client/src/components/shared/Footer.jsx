import { Link } from "react-router-dom";
import { REGIONS } from "../../regions";

const NEWS_SOURCE_COUNT = 19;
const NEWS_SOURCE_HIGHLIGHTS = ["CNBC", "MarketWatch", "Financial Times", "BBC", "The Guardian", "Seeking Alpha", "CoinDesk"];

function joinWithSeparators(nodes) {
  return nodes.map((node, i) => (
    <span key={i}>
      {node}
      {i < nodes.length - 1 ? ", " : ""}
    </span>
  ));
}

export default function Footer() {
  const marketLinks = joinWithSeparators(
    REGIONS.map((r) => (
      <Link key={r.key} to={`/markets/${r.key}`}>
        {r.label}
      </Link>
    ))
  );
  return (
    <footer className="app-footer">
      <p>{REGIONS.length} markets &amp; asset classes — {marketLinks}.</p>
      <p>
        {NEWS_SOURCE_COUNT} trusted news sources — including {NEWS_SOURCE_HIGHLIGHTS.join(", ")}, and more — filterable
        right on the <Link to="/news">News page</Link>.
      </p>
      <p className="app-footer-disclaimer">Data may be delayed. For informational purposes only — not investment advice.</p>
      <p className="app-footer-copyright">Open source under the Apache License 2.0.</p>
    </footer>
  );
}
