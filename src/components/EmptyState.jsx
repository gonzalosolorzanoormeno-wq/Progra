export default function EmptyState({ icon = '✓', title, text, action }) {
  return (
    <div className="tfc-card tfc-empty">
      <div className="tfc-empty-icon">{icon}</div>
      <h2>{title}</h2>
      <p>{text}</p>
      {action}
    </div>
  );
}
