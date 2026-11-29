import { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import FieldError from '../../components/FieldError';

export default function RegistroCoordinador() {
  const { registerCoordinator } = useAuth();
  const params = new URLSearchParams(window.location.search);
  const [form, setForm] = useState({
    code: params.get('token') || '',
    names: '',
    last_names: '',
    email: params.get('correo') || '',
    password: '',
    confirm: '',
  });
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [created, setCreated] = useState(false);

  async function submit(event) {
    event.preventDefault();
    if (form.password !== form.confirm) {
      setErrors({ confirm: 'Las contraseñas no coinciden.' });
      return;
    }
    setBusy(true);
    const result = await registerCoordinator(form);
    setBusy(false);
    setErrors(result.errors || {});
    setMessage(result.ok ? '' : result.message);
    if (result.ok) setCreated(true);
  }

  if (created)
    return (
      <div className="tfc-card result-card">
        <h1>Cuenta registrada</h1>
        <p>Tu invitación quedó utilizada.</p>
        <a className="tfc-btn primary" href="/coordinator">
          Ir a mi cuenta
        </a>
      </div>
    );

  const fields = [
    ['code', 'Código de invitación', 'text'],
    ['names', 'Nombres', 'text'],
    ['last_names', 'Apellidos', 'text'],
    ['email', 'Correo institucional', 'email'],
    ['password', 'Contraseña', 'password'],
    ['confirm', 'Confirmar contraseña', 'password'],
  ];
  return (
    <section className="form-page public-form-page">
      <div className="page-title">
        <h1>Cuenta de coordinador</h1>
      </div>
      <form className="tfc-card large-form narrow" onSubmit={submit}>
        <p>Usa la invitación asociada a tu correo institucional.</p>
        {message && (
          <div className="tfc-alert danger" role="alert">
            {message}
          </div>
        )}
        {fields.map(([name, label, type]) => (
          <label key={name}>
            {label}
            <input
              type={type}
              value={form[name]}
              onChange={(event) => setForm({ ...form, [name]: event.target.value })}
              required
            />
            <FieldError error={errors[name]} />
          </label>
        ))}
        <button className="tfc-btn primary" disabled={busy}>
          Crear cuenta
        </button>
      </form>
    </section>
  );
}
