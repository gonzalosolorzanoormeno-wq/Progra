import { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import FieldError from '../../components/FieldError';
import { validEmail } from '../../helpers/validation';

export default function Recuperar() {
  const { requestPasswordRecovery, resetPassword } = useAuth();
  const token = new URLSearchParams(window.location.search).get('token') || '';
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [errors, setErrors] = useState({});
  const [result, setResult] = useState(null);
  const [complete, setComplete] = useState(false);
  const [busy, setBusy] = useState(false);

  async function send(event) {
    event.preventDefault();
    if (!validEmail(email)) {
      setErrors({ email: 'Ingresa un correo válido.' });
      return;
    }
    setBusy(true);
    const response = await requestPasswordRecovery(email);
    setBusy(false);
    setErrors(response.ok ? {} : { email: response.message });
    if (response.ok) setResult(response);
  }

  async function save(event) {
    event.preventDefault();
    if (password !== confirm) {
      setErrors({ confirm: 'Las contraseñas no coinciden.' });
      return;
    }
    setBusy(true);
    const response = await resetPassword(token, password);
    setBusy(false);
    setErrors(response.ok ? {} : { password: response.message });
    if (response.ok) setComplete(true);
  }

  return (
    <section className="auth-page recover">
      <div className="auth-intro">
        <div className="tfc-eyebrow">Cuenta y acceso</div>
        <h1>Recuperar contraseña</h1>
        <p>Solicita un enlace de recuperación para tu cuenta institucional.</p>
      </div>
      <div className="auth-card">
        {complete ? (
          <>
            <h2>Contraseña actualizada</h2>
            <a className="tfc-btn primary" href="/login">
              Iniciar sesión
            </a>
          </>
        ) : token ? (
          <form onSubmit={save}>
            <h2>Crea tu nueva contraseña</h2>
            <label>
              Nueva contraseña
              <input
                type="password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                required
                minLength={8}
              />
              <FieldError error={errors.password} />
            </label>
            <p>Usa al menos ocho caracteres, una mayúscula y un número.</p>
            <label>
              Confirmar contraseña
              <input
                type="password"
                value={confirm}
                onChange={(event) => setConfirm(event.target.value)}
                required
              />
              <FieldError error={errors.confirm} />
            </label>
            <button className="tfc-btn primary" disabled={busy}>
              Guardar contraseña
            </button>
          </form>
        ) : result ? (
          <>
            <h2>Solicitud registrada</h2>
            <p>{result.message}</p>
            {result.resetUrl && (
              <>
                <p>Enlace de prueba de la demostración:</p>
                <a className="tfc-btn primary" href={result.resetUrl}>
                  Abrir enlace de recuperación
                </a>
              </>
            )}
          </>
        ) : (
          <form onSubmit={send}>
            <h2>Ingresa tu correo</h2>
            <label>
              Correo institucional
              <input
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                required
              />
              <FieldError error={errors.email} />
            </label>
            <button className="tfc-btn primary" disabled={busy}>
              Solicitar enlace
            </button>
          </form>
        )}
      </div>
    </section>
  );
}
