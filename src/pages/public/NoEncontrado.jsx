export default function NoEncontrado() {
  return (
    <div className="tfc-card access-card">
      <div className="access-icon pale">404</div>
      <h1>No encontramos esta página</h1>
      <p>El enlace puede haber cambiado o la dirección no es válida.</p>
      <a className="tfc-btn primary" href="/">
        Ir al inicio
      </a>
    </div>
  );
}
