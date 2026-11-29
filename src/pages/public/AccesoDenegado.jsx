export default function AccesoDenegado() {
  return (
    <div className="tfc-card access-card">
      <div className="access-icon">⊘</div>
      <h1>Acceso denegado</h1>
      <p>La sección que intentas abrir no corresponde al rol de tu cuenta.</p>
      <div className="hero-actions">
        <a className="tfc-btn primary" href="/login">
          Volver a mi inicio
        </a>
        <a className="tfc-btn outline" href="/">
          Volver a la página pública
        </a>
      </div>
    </div>
  );
}
