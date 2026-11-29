import * as advisorsRepo from '../repositories/advisors_repositories.js';
import { getAccountCatalogs } from '../repositories/users_repositories.js';

function formatAdvisor(advisor) {
  const plain = advisor.toJSON();
  const cupos_ocupados = (plain.projects || []).length;
  const cupos_disponibles = Math.max(0, plain.cupo_maximo - cupos_ocupados);
  return {
    ...plain,
    lineas: (plain.lines || []).map((l) => l.linea_investigacion),
    cupos_ocupados,
    cupos_disponibles,
  };
}

export async function listAdvisors({ q, linea, disponible } = {}) {
  const all = await advisorsRepo.findAllAdvisors();
  let formatted = all
    .filter((a) => a.user && a.user.estado === 'activo')
    .map(formatAdvisor);

  if (q && q.trim()) {
    const term = q.trim().toLowerCase();
    formatted = formatted.filter(
      (a) =>
        `${a.user.nombres} ${a.user.apellidos}`.toLowerCase().includes(term) ||
        a.departamento.toLowerCase().includes(term) ||
        a.lineas.some((l) => l.toLowerCase().includes(term))
    );
  }

  if (linea && linea.trim()) {
    const lTerm = linea.trim().toLowerCase();
    formatted = formatted.filter((a) => a.lineas.some((l) => l.toLowerCase() === lTerm));
  }

  if (disponible === 'true') {
    formatted = formatted.filter((a) => a.cupos_disponibles > 0);
  }

  return formatted;
}

export async function getAdvisorById(advisorId) {
  const advisor = await advisorsRepo.findAdvisorById(advisorId);
  if (!advisor) throw { status: 404, message: 'Asesor no encontrado.' };
  return formatAdvisor(advisor);
}

export async function updateMyProfile(advisorId, data) {
  const current = await getAdvisorById(advisorId);
  const catalogs = getAccountCatalogs();
  const capacity = Number(data.cupo_maximo ?? current.cupo_maximo);
  const lines = data.lineas ?? current.lineas;
  const degree = data.grado_academico ?? current.grado_academico;
  const department = data.departamento ?? current.departamento;
  if (!Number.isInteger(capacity) || capacity < 0 || capacity < current.cupos_ocupados) {
    throw {
      status: 400,
      message: 'El cupo debe ser entero y cubrir las asesorías vigentes.',
    };
  }
  if (
    !Array.isArray(lines) ||
    lines.length < 1 ||
    lines.length > 3 ||
    lines.some((line) => !catalogs.research_lines.some((item) => item.name === line))
  ) {
    throw {
      status: 400,
      message: 'Selecciona entre una y tres líneas de investigación válidas.',
    };
  }
  if (
    !catalogs.academic_degrees.includes(degree) ||
    !catalogs.departments.some((item) => item.name === department)
  ) {
    throw { status: 400, message: 'Grado académico o departamento inválido.' };
  }
  const experience = String(data.experiencia ?? current.experiencia ?? '').trim();
  if (!experience) throw { status: 400, message: 'Describe tu experiencia.' };
  const updated = await advisorsRepo.updateAdvisorProfile(advisorId, {
    experiencia: experience,
    cupo_maximo: capacity,
    grado_academico: degree,
    departamento: department,
    lineas: [...new Set(lines)],
  });
  return formatAdvisor(updated);
}

export async function sendRequest(studentId, data, user) {
  if (
    !Number.isInteger(Number(data.project_id)) ||
    !Number.isInteger(Number(data.advisor_id))
  ) {
    throw { status: 400, message: 'Indica un trabajo y asesor válidos.' };
  }
  if (
    typeof data.mensaje_sustento !== 'string' ||
    data.mensaje_sustento.trim().length < 15
  ) {
    throw { status: 400, message: 'El sustento debe tener al menos 15 caracteres.' };
  }
  return advisorsRepo.sendRequestTransaction(
    {
      project_id: Number(data.project_id),
      advisor_id: Number(data.advisor_id),
      mensaje_sustento: data.mensaje_sustento.trim(),
    },
    user
  );
}

export async function listRequests(user, estado) {
  if (user.rol === 'asesor') return advisorsRepo.listRequestsByAdvisor(user.id, estado);
  if (user.rol === 'estudiante') return advisorsRepo.listRequestsByStudent(user.id);
  return [];
}

export async function respondRequest(advisorId, requestId, { accion, motivo }) {
  if (!['aceptar', 'rechazar'].includes(accion))
    throw { status: 400, message: 'Acción inválida.' };
  if (
    accion === 'rechazar' &&
    (typeof motivo !== 'string' || motivo.trim().length < 10)
  ) {
    throw {
      status: 400,
      message: 'Indica un motivo de rechazo de al menos diez caracteres.',
    };
  }
  return advisorsRepo.respondTransaction(requestId, advisorId, accion, motivo?.trim());
}

export async function withdrawRequest(studentId, requestId, user) {
  return advisorsRepo.withdrawTransaction(requestId, user);
}

export async function finishAdvisorship(requestId, { motivo }, user) {
  if (typeof motivo !== 'string' || motivo.trim().length < 10) {
    throw { status: 400, message: 'Registra un motivo de al menos diez caracteres.' };
  }
  return advisorsRepo.finishTransaction(requestId, motivo.trim(), user);
}
