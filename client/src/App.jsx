import { useEffect } from "react";
import { Routes, Route, Navigate, Link, NavLink, useLocation } from "react-router-dom";
import HomePage from "./pages/HomePage";
import MarketsPage from "./pages/MarketsPage";
import WatchlistPage from "./pages/WatchlistPage";
import IndexesPage from "./pages/IndexesPage";
import ETFsPage from "./pages/ETFsPage";
import AssetPage from "./pages/AssetPage";
import IndexDetailPage from "./pages/IndexDetailPage";
import PortfolioPage from "./pages/PortfolioPage";
import AlertsPage from "./pages/AlertsPage";
import NewsPage from "./pages/NewsPage";
import ReportsPage from "./pages/ReportsPage";
import ReportDetailPage from "./pages/ReportDetailPage";
import GlobalSearch from "./components/shared/GlobalSearch";
import Footer from "./components/shared/Footer";
import { ConfirmProvider } from "./components/shared/ConfirmProvider";
import "./App.css";

const PRIMARY_LINKS = [
  { to: "/", label: "Home", end: true },
  { to: "/watchlist", label: "Watchlist" },
  { to: "/portfolio", label: "Portfolio" },
  { to: "/markets", label: "Markets" },
  { to: "/news", label: "News" },
  { to: "/indexes", label: "Indexes" },
  { to: "/etfs", label: "ETFs" },
  { to: "/alerts", label: "Alerts" },
  { to: "/reports", label: "Reports" },
];

// Client-side navigation preserves scroll position by default, which reads
// wrong when landing on a new page (e.g. clicking a symbol link deep down a
// long movers table) — reset to top on every route change.
function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

export default function App() {
  return (
    <ConfirmProvider>
      <ScrollToTop />
      <div className="app">
        <header className="app-header">
          <Link to="/" className="brand">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path
                d="M3 17L9 11L13 15L21 6"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path d="M15 6H21V12" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            <span>Trading</span>
          </Link>
          <nav className="primary-nav">
            {PRIMARY_LINKS.map((link) => (
              <NavLink key={link.to} to={link.to} end={link.end}>
                {link.label}
              </NavLink>
            ))}
          </nav>
          <GlobalSearch />
        </header>
        <main>
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/markets" element={<Navigate to="/markets/us" replace />} />
            <Route path="/markets/:key" element={<MarketsPage />} />
            <Route path="/tracked-list" element={<Navigate to="/markets/us" replace />} />
            <Route path="/watchlist" element={<WatchlistPage />} />
            <Route path="/indexes" element={<IndexesPage />} />
            <Route path="/etfs" element={<ETFsPage />} />
            <Route path="/news" element={<NewsPage />} />
            <Route path="/asset/:symbol" element={<AssetPage />} />
            <Route path="/index/:key" element={<IndexDetailPage />} />
            <Route path="/portfolio" element={<PortfolioPage />} />
            <Route path="/alerts" element={<AlertsPage />} />
            <Route path="/reports" element={<ReportsPage />} />
            <Route path="/reports/:id" element={<ReportDetailPage />} />
          </Routes>
        </main>
        <Footer />
      </div>
    </ConfirmProvider>
  );
}
