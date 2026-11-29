import { useState } from 'react';
import { apiFetch } from '../../services/api';

export default function CoordinatorHome() {
  const [email, setEmail] = useState('');
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function invite(event) {
    event.preventDefault();
    setError('');
    setResult(null);
    setBusy(true);
    try {
      setResult(
        await apiFetch('/api/auth/invitations', {
          method: 'POST',
          body: JSON.stringify({ correo: email.trim().toLowerCase() }),
        })
      );
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="app-page">
      <div className="page-title">
        <h1>Cuenta de coordinador</h1>
        <a className="tfc-btn primary" href="/coordinator/cuenta">
          Mi cuenta
        </a>
      </div>
      <div className="tfc-card panel">
        <h2>Invitar a un coordinador</h2>
        <p>La invitación corresponde al correo indicado y solo puede usarse una vez.</p>
        <form onSubmit={invite}>
          <label>
            Correo institucional
            <input
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
            />
          </label>
          {error && (
            <div className="tfc-alert danger" role="alert">
              {error}
            </div>
          )}
          <button className="tfc-btn primary" disabled={busy}>
            Crear invitación
          </button>
        </form>
        {result && (
          <div role="status">
            <p>{result.message}</p>
            <a href={result.invitationUrl}>
              {new URL(result.invitationUrl, window.location.origin).href}
            </a>
            <p>Vence: {new Date(result.expiresAt).toLocaleString('es-PE')}</p>
          </div>
        )}
      </div>
      <div className="tfc-card panel">
        <h2>Alcance del equipo</h2>
        <p>
          El equipo desarrolla HU-1 a HU-5. El tablero de HU-7 queda fuera de este
          alcance.
        </p>
      </div>
    </section>
  );
}
