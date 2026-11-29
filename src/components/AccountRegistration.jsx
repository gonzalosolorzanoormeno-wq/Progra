import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import FieldError from './FieldError';

export default function AccountRegistration({ role }) {
  const { careers, departments, academicDegrees, registerStudent, registerAdvisor } =
    useAuth();
  const student = role === 'student';
  const [form, setForm] = useState({
    names: '',
    last_names: '',
    email: '',
    code: '',
    password: '',
    confirm: '',
    career_id: '',
    cycle: '',
    academic_degree: '',
    department_id: '',
  });
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [created, setCreated] = useState(false);

  function change(event) {
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }));
  }

  async function submit(event) {
    event.preventDefault();
    setSubmitError('');
    setSubmitting(true);
    const result = student ? await registerStudent(form) : await registerAdvisor(form);
    setSubmitting(false);
    setErrors(result.errors || {});
    if (!result.ok && result.message) {
      setSubmitError(result.message);
      return;
    }
    if (result.ok) setCreated(true);
  }

  function input(name, label, type = 'text') {
    return (
      <label>
        {label}
        <input
          name={name}
          type={type}
          value={form[name]}
          onChange={change}
          aria-invalid={Boolean(errors[name])}
        />
        <FieldError error={errors[name]} />
      </label>
    );
  }

  function select(name, label, items) {
    return (
      <label>
        {label}
        <select
          name={name}
          value={form[name]}
          onChange={change}
          aria-invalid={Boolean(errors[name])}
        >
          <option value="">Selecciona una opción</option>
          {items.map((item) => (
            <option key={item.id ?? item} value={item.id ?? item}>
              {item.name ?? item}
            </option>
          ))}
        </select>
        <FieldError error={errors[name]} />
      </label>
    );
  }

  if (created)
    return (
      <div className="tfc-card result-card">
        <div className="result-icon">✓</div>
        <h1>Cuenta creada</h1>
        <p>Tu cuenta de {student ? 'estudiante' : 'asesor'} está lista.</p>
        <a className="tfc-btn primary" href="/login">
          Iniciar sesión
        </a>
      </div>
    );

  return (
    <section className="form-page public-form-page">
      <div className="page-title">
        <div>
          <div className="tfc-eyebrow">Cuenta y acceso</div>
          <h1>Crear cuenta de {student ? 'estudiante' : 'asesor'}</h1>
          <p>Completa tus datos y usa tu correo institucional.</p>
        </div>
      </div>
      <div className="form-with-help">
        <form className="tfc-card large-form" onSubmit={submit} noValidate>
          {submitError && <div className="tfc-alert danger">{submitError}</div>}
          <h3>Datos personales</h3>
          <div className="form-grid two">
            {input('names', 'Nombres')}
            {input('last_names', 'Apellidos')}
          </div>
          <div className="form-grid two">
            {input('email', 'Correo institucional', 'email')}
            {student && input('code', 'Código de alumno')}
          </div>
          <h3>Contraseña</h3>
          <div className="form-grid two">
            {input('password', 'Contraseña', 'password')}
            {input('confirm', 'Confirmar contraseña', 'password')}
          </div>
          <h3>{student ? 'Datos académicos' : 'Datos docentes'}</h3>
          <div className="form-grid two">
            {student ? (
              <>
                {select('career_id', 'Carrera', careers)}
                {select(
                  'cycle',
                  'Ciclo',
                  Array.from({ length: 10 }, (_, index) => ({
                    id: index + 1,
                    name: index + 1,
                  }))
                )}
              </>
            ) : (
              <>
                {select('academic_degree', 'Grado académico', academicDegrees)}
                {select('department_id', 'Departamento', departments)}
              </>
            )}
          </div>
          <div className="form-actions">
            <a className="tfc-btn ghost" href="/login">
              Cancelar
            </a>
            <button className="tfc-btn primary" type="submit" disabled={submitting}>
              {submitting ? 'Creando cuenta...' : 'Crear cuenta'}
            </button>
          </div>
        </form>
        <aside className="help-stack">
          <div className="tfc-card help-card">
            <b>Correo institucional</b>
            <p>{student ? '@aloe.ulima.edu.pe' : '@ulima.edu.pe'}</p>
            <p>La contraseña debe tener al menos ocho caracteres.</p>
          </div>
          <div className="tfc-card help-card">
            <b>Después del registro</b>
            <p>
              {student
                ? 'Podrás registrar tu trabajo y conformar el equipo.'
                : 'Completa tu experiencia y líneas de investigación en Mi ficha.'}
            </p>
          </div>
        </aside>
      </div>
    </section>
  );
}
