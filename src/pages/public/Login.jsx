import { useEffect, useState } from 'react';
import { apiFetch } from '../../services/api';
import { useTfc } from '../../context/TfcContext';
import FieldError from '../../components/FieldError';
import { validEmail } from '../../helpers/validation';

export default function Login() {
  const { login } = useTfc();
  const [demoMode, setDemoMode] = useState(false);
  useEffect(() => {
    apiFetch('/api/auth/config')
      .then((config) => setDemoMode(config.demoMode))
      .catch(() => {});
  }, []);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [errors, setErrors] = useState({});
  const [remember, setRemember] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  async function submit(event) {
    event.preventDefault();
    setError('');
    const fields = {};
    if (!validEmail(email)) fields.email = 'Ingresa un correo válido.';
    if (!password) fields.password = 'Ingresa tu contraseña.';
    setErrors(fields);
    if (Object.keys(fields).length) return;

    setSubmitting(true);
    const result = await login(email, password, remember);
    setSubmitting(false);

    if (!result.ok) return setError(result.message);
    if (result.role === 'student') window.location.href = '/student/trabajo';
    else if (result.role === 'advisor') window.location.href = '/advisor/asesorados';
    else if (result.role === 'coordinator') window.location.href = '/coordinator';
    else window.location.href = '/acceso-denegado';
  }

  function fillDemo(type) {
    if (type === 'student-project') setEmail('jtapia@aloe.ulima.edu.pe');
    if (type === 'student-progress') setEmail('rquispe@aloe.ulima.edu.pe');
    if (type === 'student-new') setEmail('nuevo.alumno@aloe.ulima.edu.pe');
    if (type === 'advisor') setEmail('mquispe@ulima.edu.pe');
    setPassword('Ulima2026');
  }

  return (
    <section className="auth-page">
      <div className="auth-intro">
        <div className="tfc-eyebrow">Seguimiento de trabajos de fin de carrera</div>
        <h1>
          Ingresa para ver tu trabajo, entregables y la retroalimentación de tu asesor
        </h1>
        <p>
          Usa tu correo institucional. El sistema te redirige automáticamente según tu
          rol.
        </p>
        {demoMode && (
          <div className="demo-accounts">
            <b>Usuarios de demostración</b>
            <button type="button" onClick={() => fillDemo('student-project')}>
              Estudiante · propuesta y asesor
            </button>
            <button type="button" onClick={() => fillDemo('student-progress')}>
              Estudiante · entregables y revisiones
            </button>
            <button type="button" onClick={() => fillDemo('advisor')}>
              Asesor
            </button>
          </div>
        )}
      </div>

      <form className="auth-card" onSubmit={submit}>
        <h2>Iniciar sesión</h2>
        <p className="muted">Ingresa con tu cuenta institucional.</p>
        {error && <div className="tfc-alert danger">{error}</div>}
        <label>
          Correo institucional
          <input
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="usuario@ulima.edu.pe"
          />
          <FieldError error={errors.email} />
        </label>
        <label>
          Contraseña
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••"
          />
          <FieldError error={errors.password} />
        </label>
        <div className="auth-row">
          <label className="check">
            <input
              type="checkbox"
              checked={remember}
              onChange={(event) => setRemember(event.target.checked)}
            />{' '}
            Recordarme
          </label>
          <a href="/recuperar">¿Olvidaste tu contraseña?</a>
        </div>
        <button className="tfc-btn primary block" type="submit" disabled={submitting}>
          {submitting ? 'Ingresando...' : 'Ingresar'}
        </button>
        <div className="auth-links">
          ¿Aún no tienes cuenta? <a href="/registro-estudiante">Estudiante</a> ·{' '}
          <a href="/registro-asesor">Asesor</a>
          <br />
          <a href="/registro-coordinador">Registro de coordinador por invitación</a>
        </div>
      </form>
    </section>
  );
}
