import { useEffect, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import FieldError from '../../components/FieldError';

export default function MiCuenta() {
  const {
    currentUser,
    currentStudent,
    currentAdvisor,
    careers,
    departments,
    academicDegrees,
    updateCurrentAccount,
    changePassword,
  } = useAuth();
  const student = currentUser?.role === 'student';
  const advisor = currentUser?.role === 'advisor';
  const profile = student ? currentStudent : advisor ? currentAdvisor : currentUser;
  const [form, setForm] = useState({});
  const [passwords, setPasswords] = useState({ current: '', next: '', confirm: '' });
  const [errors, setErrors] = useState({});
  const [accountError, setAccountError] = useState('');
  const [passwordErrors, setPasswordErrors] = useState({});
  const [notice, setNotice] = useState('');
  const [savingAccount, setSavingAccount] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);

  useEffect(() => {
    if (profile) {
      setForm({
        names: profile.names || '',
        last_names: profile.last_names || '',
        code: profile.code || '',
        career_id: profile.career_id || '',
        cycle: profile.cycle || '',
        academic_degree: profile.academic_degree || '',
        department_id: profile.department_id || '',
      });
    }
  }, [profile]);

  async function save(event) {
    event.preventDefault();
    setNotice('');
    setAccountError('');
    setSavingAccount(true);
    const result = await updateCurrentAccount(form);
    setSavingAccount(false);
    setErrors(result.errors || {});
    if (!result.ok) {
      if (result.message) setAccountError(result.message);
      return;
    }
    setNotice('Datos de la cuenta actualizados correctamente.');
  }

  async function savePassword(event) {
    event.preventDefault();
    setNotice('');
    const fields = {};
    if (!passwords.current) fields.current = 'Ingresa tu contraseña actual.';
    if (passwords.next.length < 8) fields.next = 'Usa al menos ocho caracteres.';
    if (passwords.next !== passwords.confirm)
      fields.confirm = 'Las nuevas contraseñas no coinciden.';
    setPasswordErrors(fields);
    if (Object.keys(fields).length) return;

    setSavingPassword(true);
    const result = await changePassword(passwords.current, passwords.next);
    setSavingPassword(false);
    if (!result.ok) {
      setPasswordErrors({ current: result.message });
      return;
    }
    setPasswords({ current: '', next: '', confirm: '' });
    setNotice('Contraseña actualizada correctamente.');
  }

  function input(name, label, type = 'text') {
    return (
      <label>
        {label}
        <input
          type={type}
          value={form[name] || ''}
          onChange={(event) => setForm({ ...form, [name]: event.target.value })}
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
          value={form[name] || ''}
          onChange={(event) => setForm({ ...form, [name]: event.target.value })}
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

  return (
    <section className="app-page">
      <div className="page-title">
        <div>
          <h1>Mi cuenta</h1>
          <p>Consulta y actualiza tus datos.</p>
        </div>
      </div>
      {notice && (
        <div className="tfc-alert success" role="status">
          {notice}
        </div>
      )}
      {accountError && <div className="tfc-alert danger">{accountError}</div>}
      <form className="tfc-card panel" onSubmit={save} noValidate>
        <h2>Datos personales</h2>
        <div className="form-grid two">
          {input('names', 'Nombres')}
          {input('last_names', 'Apellidos')}
        </div>
        <label>
          Correo institucional
          <input value={currentUser?.email || ''} disabled />
        </label>
        {student && (
          <>
            <h2>Datos académicos</h2>
            <div className="form-grid three">
              {select('career_id', 'Carrera', careers)}
              {select(
                'cycle',
                'Ciclo',
                Array.from({ length: 10 }, (_, index) => ({
                  id: index + 1,
                  name: index + 1,
                }))
              )}
              <label>
                Código
                <input value={form.code || ''} disabled />
              </label>
            </div>
          </>
        )}
        {advisor && (
          <>
            <h2>Datos docentes</h2>
            <div className="form-grid two">
              {select('academic_degree', 'Grado académico', academicDegrees)}
              {select('department_id', 'Departamento', departments)}
            </div>
          </>
        )}
        <div className="form-actions">
          <button className="tfc-btn primary" disabled={savingAccount}>
            {savingAccount ? 'Guardando...' : 'Guardar cambios'}
          </button>
        </div>
      </form>
      <form className="tfc-card panel" onSubmit={savePassword}>
        <h2>Cambiar contraseña</h2>
        <div className="form-grid three">
          {[
            ['current', 'Contraseña actual'],
            ['next', 'Nueva contraseña'],
            ['confirm', 'Confirmar contraseña'],
          ].map(([key, label]) => (
            <label key={key}>
              {label}
              <input
                type="password"
                value={passwords[key]}
                onChange={(event) =>
                  setPasswords({ ...passwords, [key]: event.target.value })
                }
              />
              <FieldError error={passwordErrors[key]} />
            </label>
          ))}
        </div>
        <div className="form-actions">
          <button className="tfc-btn outline" disabled={savingPassword}>
            {savingPassword ? 'Actualizando...' : 'Cambiar contraseña'}
          </button>
        </div>
      </form>
    </section>
  );
}
