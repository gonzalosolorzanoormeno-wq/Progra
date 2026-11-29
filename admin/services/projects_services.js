import { randomUUID } from 'node:crypto';
import { getAccountCatalogs } from '../repositories/users_repositories.js';
import * as projectsRepo from '../repositories/projects_repositories.js';
import { getProjectWithAccess } from './project_access.js';

const STATES = ['propuesta', 'en_desarrollo', 'concluido', 'desistido'];

function requireStudent(user) {
  if (!user || user.rol !== 'estudiante') {
    throw { status: 403, message: 'Esta acción corresponde a un estudiante.' };
  }
}

function validateProject(data) {
  const errors = {};
  if (
    !getAccountCatalogs().research_lines.some(
      (line) => line.name === data.linea_investigacion
    )
  ) {
    errors.research_line_id = 'Selecciona una línea de investigación válida.';
  }
  const textFields = {
    titulo: ['title', 'El título debe tener entre 20 y 200 caracteres.', 20, 200],
    linea_investigacion: [
      'research_line_id',
      'Selecciona una línea de investigación.',
      1,
      120,
    ],
    resumen: ['summary', 'Completa el resumen del trabajo.', 1, 10000],
    objetivos: ['objectives', 'Completa los objetivos del trabajo.', 1, 10000],
  };

  for (const [field, [formField, message, minimum, maximum]] of Object.entries(
    textFields
  )) {
    const value = data[field];

    if (
      typeof value !== 'string' ||
      value.trim().length < minimum ||
      value.trim().length > maximum
    ) {
      errors[formField] = message;
    }
  }

  const words = Array.isArray(data.palabras_clave)
    ? data.palabras_clave
    : typeof data.palabras_clave === 'string'
      ? data.palabras_clave.split(',')
      : [];

  if (!words.length || words.some((word) => typeof word !== 'string' || !word.trim())) {
    errors.keywords = 'Ingresa al menos una palabra clave.';
  }

  if (Object.keys(errors).length) {
    throw { status: 400, message: 'Revisa los campos del trabajo.', errors };
  }

  return {
    titulo: data.titulo.trim(),
    linea_investigacion: data.linea_investigacion.trim(),
    resumen: data.resumen.trim(),
    objetivos: data.objetivos.trim(),
    palabras_clave: [...new Set(words.map((word) => word.trim()))].join(','),
  };
}

export async function listMyProjects(userId, estado, user) {
  if (estado && !STATES.includes(estado)) {
    throw { status: 400, message: 'Estado de trabajo inválido.' };
  }

  if (user?.rol === 'asesor') {
    return projectsRepo.findByAdvisor(user.id, estado);
  }

  if (user?.rol === 'coordinador') {
    return projectsRepo.findAllProjects(estado);
  }

  requireStudent(user);
  return projectsRepo.findByStudent(userId, estado);
}

export async function getProjectById(id, user) {
  return getProjectWithAccess(id, user);
}

export async function createProject(studentId, data, user) {
  requireStudent(user);
  const payload = validateProject(data);
  const student = await projectsRepo.findStudentById(studentId);

  if (!student || student.user?.estado !== 'activo') {
    throw { status: 404, message: 'Perfil de estudiante activo no encontrado.' };
  }

  const projectId = await projectsRepo.createWithResponsible(
    {
      ...payload,
      codigo: 'TFC-2026-2-' + randomUUID().slice(0, 12),
      carrera: student.carrera,
      estado: 'propuesta',
    },
    studentId
  );

  return projectsRepo.findById(projectId);
}

export async function updateProject(projectId, data, user) {
  requireStudent(user);
  const project = await getProjectWithAccess(projectId, user, {
    write: true,
    responsible: true,
  });

  const payload = validateProject({
    titulo: data.titulo ?? project.titulo,
    linea_investigacion: data.linea_investigacion ?? project.linea_investigacion,
    resumen: data.resumen ?? project.resumen,
    objetivos: data.objetivos ?? project.objetivos,
    palabras_clave: data.palabras_clave ?? project.palabras_clave,
  });

  if (project.advisor_id && payload.linea_investigacion !== project.linea_investigacion) {
    throw {
      status: 409,
      message: 'Termina la asesoría antes de cambiar la línea de investigación.',
    };
  }

  return projectsRepo.updateProject(projectId, payload, user);
}

export async function changeStatus(projectId, { estado, motivo }, user) {
  requireStudent(user);
  await getProjectWithAccess(projectId, user, { write: true, responsible: true });

  if (!STATES.includes(estado)) {
    throw { status: 400, message: 'Estado de trabajo inválido.' };
  }

  if (typeof motivo !== 'string' || motivo.trim().length < 10) {
    throw { status: 400, message: 'Registra un motivo de al menos diez caracteres.' };
  }

  return projectsRepo.transitionProject(projectId, estado, motivo.trim(), user);
}

export async function addMember(projectId, data, user) {
  requireStudent(user);
  await getProjectWithAccess(projectId, user, { write: true, responsible: true });

  const input = typeof data === 'object' && data !== null ? data : { student_id: data };
  const student = input.codigo_alumno
    ? await projectsRepo.findStudentByCode(String(input.codigo_alumno).trim())
    : await projectsRepo.findStudentById(input.student_id);

  if (!student || student.user?.estado !== 'activo') {
    throw { status: 404, message: 'No existe un estudiante activo con esos datos.' };
  }

  return projectsRepo.addMember(projectId, student.user_id, user);
}

export async function removeMember(projectId, studentId, user) {
  requireStudent(user);
  await getProjectWithAccess(projectId, user, { write: true, responsible: true });
  return projectsRepo.removeMember(projectId, studentId, user);
}

export async function setResponsible(projectId, studentId, user) {
  requireStudent(user);
  await getProjectWithAccess(projectId, user, { write: true, responsible: true });
  return projectsRepo.setResponsible(projectId, studentId, user);
}

export async function searchStudents(query, user) {
  requireStudent(user);
  const normalizedQuery = typeof query === 'string' ? query.trim() : '';

  if (normalizedQuery.length < 2) {
    return [];
  }

  return projectsRepo.searchAvailableStudents(normalizedQuery.slice(0, 100));
}
