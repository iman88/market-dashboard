import { Link, useParams } from "react-router-dom";
import Markdown from "react-markdown";
import remarkGfm from "remark-gfm";
import SignalBadge from "../components/reports/SignalBadge";
import ConfidenceBadge from "../components/reports/ConfidenceBadge";
import StaleIndicator from "../components/shared/StaleIndicator";
import { usePolling } from "../hooks/usePolling";
import { getReport } from "../api";

// Reports are static files written by the trading-agent skill, not live
// market data — a long interval just picks up an occasional re-run rather
// than acting as a real-time feed.
const REFRESH_MS = 300_000;

export default function ReportDetailPage() {
  const { id } = useParams();
  const {
    data: report,
    loading,
    error,
    lastUpdated,
  } = usePolling(() => getReport(id), REFRESH_MS, [id]);

  return (
    <div className="report-detail-page">
      <div className="page-header">
        <Link to="/reports" className="back-link">
          ← Back to Reports
        </Link>
        <StaleIndicator lastUpdated={lastUpdated} />
      </div>
      {error ? <p className="error">{error}</p> : null}
      {loading ? (
        <div className="panel">
          <span className="skeleton-bar" />
        </div>
      ) : report ? (
        <div className="panel">
          <div className="report-meta">
            <SignalBadge signal={report.recommendation} />
            <ConfidenceBadge confidence={report.confidence} />
            {report.composite ? <span>Composite {report.composite}</span> : null}
          </div>
          <div className="markdown-body">
            <Markdown remarkPlugins={[remarkGfm]}>{report.content}</Markdown>
          </div>
        </div>
      ) : null}
    </div>
  );
}
