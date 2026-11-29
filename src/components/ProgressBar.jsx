export default function ProgressBar({ value = 0, label = true }) {
  const safe = Math.max(0, Math.min(Number(value) || 0, 100));
  return (
    <div className="tfc-progress-wrap">
      <div className="tfc-progress">
        <div style={{ width: `${safe}%` }} />
      </div>
      {label && <strong>{safe}%</strong>}
    </div>
  );
}
