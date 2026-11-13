export default function ConfidenceBadge({ confidence }) {
  if (!confidence) return null;
  return <span className={`confidence-badge confidence-${confidence.toLowerCase()}`}>{confidence}</span>;
}
