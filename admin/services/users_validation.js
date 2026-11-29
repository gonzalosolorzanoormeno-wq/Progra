function text(value) {
  return typeof value === 'string' ? value.trim() : '';
}

export function validPassword(password) {
  return (
    typeof password === 'string' &&
    password.length >= 8 &&
    Buffer.byteLength(password, 'utf8') <= 72 &&
    /[A-Z]/.test(password) &&
    /\d/.test(password)
  );
}

export function validateAccount(data, role, catalogs) {
  const errors = {};
  const account = {
    nombres: text(data.nombres),
    apellidos: text(data.apellidos),
    telefono: text(data.telefono) || null,
  };

  if (!account.nombres || account.nombres.length > 100) {
    errors.names = 'Ingresa nombres de hasta 100 caracteres.';
  }
  if (!account.apellidos || account.apellidos.length > 100) {
    errors.last_names = 'Ingresa apellidos de hasta 100 caracteres.';
  }
  if (account.telefono && account.telefono.length > 30) {
    errors.telefono = 'El teléfono admite hasta 30 caracteres.';
  }

  if (role === 'estudiante') {
    account.carrera = text(data.carrera);
    account.ciclo = String(data.ciclo ?? '').trim();
    if (!catalogs.careers.some((item) => item.name === account.carrera)) {
      errors.career_id = 'Selecciona una carrera válida.';
    }
    const cycle = Number(account.ciclo);
    if (!Number.isInteger(cycle) || cycle < 1 || cycle > 10) {
      errors.cycle = 'Selecciona un ciclo del 1 al 10.';
    }
  }

  if (role === 'asesor') {
    account.grado_academico = text(data.grado_academico);
    account.departamento = text(data.departamento);
    if (!catalogs.academic_degrees.includes(account.grado_academico)) {
      errors.academic_degree = 'Selecciona un grado académico válido.';
    }
    if (!catalogs.departments.some((item) => item.name === account.departamento)) {
      errors.department_id = 'Selecciona un departamento válido.';
    }
  }

  return { account, errors };
}

export function validateRegistration(data, role, catalogs) {
  const { account, errors } = validateAccount(data, role, catalogs);
  account.correo = text(data.correo).toLowerCase();
  const domain = role === 'estudiante' ? 'aloe.ulima.edu.pe' : 'ulima.edu.pe';
  const validEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(account.correo);

  if (
    !validEmail ||
    account.correo.length > 150 ||
    !account.correo.endsWith(`@${domain}`)
  ) {
    errors.email = `Usa un correo válido @${domain}.`;
  }
  if (!validPassword(data.password)) {
    errors.password = 'Usa de 8 a 72 caracteres, una mayúscula y un número.';
  }
  if (role === 'estudiante') {
    account.codigo_alumno = text(data.codigo_alumno);
    if (!account.codigo_alumno || account.codigo_alumno.length > 20) {
      errors.code = 'Ingresa un código de alumno de hasta 20 caracteres.';
    }
  }

  return { account, errors };
}

export function requireValidFields(errors) {
  if (Object.keys(errors).length) {
    throw { status: 400, message: 'Revisa los campos señalados.', errors };
  }
}
