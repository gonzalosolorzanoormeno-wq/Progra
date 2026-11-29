export function validEmail(value) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(value || '').trim());
}

export function validateAccount(values, role, catalogs = {}) {
  const errors = {};
  if (!values.names?.trim()) errors.names = 'Ingresa tus nombres.';
  if (!values.last_names?.trim()) errors.last_names = 'Ingresa tus apellidos.';
  if (role === 'student') {
    if (
      !Number.isInteger(Number(values.cycle)) ||
      Number(values.cycle) < 1 ||
      Number(values.cycle) > 10
    )
      errors.cycle = 'Selecciona un ciclo del 1 al 10.';
    if (!catalogs.careers?.some((item) => item.id === Number(values.career_id)))
      errors.career_id = 'Selecciona una carrera válida.';
  }
  if (role === 'advisor') {
    if (!catalogs.departments?.some((item) => item.id === Number(values.department_id)))
      errors.department_id = 'Selecciona un departamento válido.';
    if (!catalogs.academicDegrees?.includes(values.academic_degree))
      errors.academic_degree = 'Selecciona un grado académico válido.';
  }
  return errors;
}

export function validateRegistration(values, role, catalogs, users) {
  const errors = validateAccount(values, role, catalogs);
  const email = values.email?.trim().toLowerCase() || '';
  const domain = role === 'student' ? '@aloe.ulima.edu.pe' : '@ulima.edu.pe';
  if (!validEmail(email) || !email.endsWith(domain))
    errors.email = `Usa un correo válido ${domain}.`;
  if (users.some((item) => item.email.toLowerCase() === email))
    errors.email = 'Ya existe una cuenta con este correo.';
  if (String(values.password || '').length < 8)
    errors.password = 'Usa al menos 8 caracteres.';
  if (values.confirm !== undefined && values.password !== values.confirm)
    errors.confirm = 'Las contraseñas no coinciden.';
  if (role === 'student' && !values.code?.trim())
    errors.code = 'Ingresa tu código de alumno.';
  return errors;
}

export function validateProject(values, researchLines) {
  const errors = {};
  for (const [field, label] of [
    ['title', 'el título'],
    ['summary', 'el resumen'],
    ['objectives', 'los objetivos'],
  ]) {
    if (!values[field]?.trim()) errors[field] = `Completa ${label}.`;
  }
  if (!researchLines.some((item) => item.id === Number(values.research_line_id)))
    errors.research_line_id = 'Selecciona una línea de investigación válida.';
  return errors;
}

export function validDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value || '')) return false;
  const date = new Date(`${value}T12:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

export function validateDeliverable(values) {
  const errors = {};
  if (!values.name?.trim()) errors.name = 'Ingresa el nombre del entregable.';
  if (!validDate(values.due_date)) errors.due_date = 'Selecciona una fecha válida.';
  const weight = Number(values.weight);
  if (!Number.isFinite(weight) || weight <= 0 || weight > 100)
    errors.weight = 'El peso debe ser mayor que 0 y como máximo 100.';
  return errors;
}

export function validationFailure(errors) {
  return {
    ok: false,
    type: 'validation',
    errors,
    message: 'Revisa los campos señalados.',
  };
}

export function localDate(value = new Date()) {
  return `${value.getFullYear()}-${String(value.getMonth() + 1).padStart(2, '0')}-${String(value.getDate()).padStart(2, '0')}`;
}

export function daysUntil(date, now = new Date()) {
  const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  const [year, month, day] = date.split('-').map(Number);
  return Math.round((Date.UTC(year, month - 1, day) - today) / 86400000);
}
