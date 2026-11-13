function timeAgo(ms) {
  if (!ms) return "";
  const diff = Date.now() - ms;
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  return `${Math.floor(hours / 24)}d ago`;
}

const SKELETON_ITEMS = 5;

export default function NewsFeed({ articles, loading = false }) {
  if (loading) {
    return (
      <ul className="news-feed">
        {Array.from({ length: SKELETON_ITEMS }).map((_, i) => (
          <li key={i} className="skeleton-row">
            <div className="skeleton-news-item">
              <span className="skeleton-bar" style={{ width: "80%" }} />
              <span className="skeleton-bar" style={{ width: "40%", marginTop: 6 }} />
            </div>
          </li>
        ))}
      </ul>
    );
  }

  if (!articles || articles.length === 0) {
    return <p className="empty">No news yet</p>;
  }

  return (
    <ul className="news-feed">
      {articles.map((a) => (
        <li key={a.id}>
          <a href={a.url} target="_blank" rel="noreferrer">
            <p className="headline">{a.headline}</p>
            <p className="meta">
              {a.source} · {timeAgo(a.datetime)}
            </p>
          </a>
        </li>
      ))}
    </ul>
  );
}
