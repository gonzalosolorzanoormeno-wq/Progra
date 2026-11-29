export default function PublicInfoHero({ eyebrow, title, description, children, aside }) {
  return (
    <div className="info-hero">
      <div className="info-hero-copy">
        <div className="info-kicker">{eyebrow}</div>
        <h1>{title}</h1>
        <p>{description}</p>
        {children && <div className="info-hero-actions">{children}</div>}
      </div>
      {aside && <aside className="info-hero-aside">{aside}</aside>}
    </div>
  );
}
