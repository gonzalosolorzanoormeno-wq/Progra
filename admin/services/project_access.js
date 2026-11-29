import * as projectsRepository from '../repositories/projects_repositories.js';

function accessError(status, message) {
  const error = new Error(message);
  error.status = status;
  return error;
}

export async function getProjectWithAccess(projectId, user, options = {}) {
  const { write = false, responsible = false, advisorOnly = false } = options;
  const id = Number(projectId);

  if (!Number.isInteger(id) || id < 1) {
    throw accessError(400, 'Identificador de trabajo inválido.');
  }

  if (!user) {
    throw accessError(401, 'Debes iniciar sesión.');
  }

  const project = await projectsRepository.findById(id);

  if (!project) {
    throw accessError(404, 'Trabajo no encontrado.');
  }

  const isAssignedAdvisor =
    user.rol === 'asesor' && Number(project.advisor_id) === Number(user.id);
  const membership = (project.members || []).find((member) => {
    return Number(member.student_id) === Number(user.id);
  });
  const isStudentMember = user.rol === 'estudiante' && Boolean(membership);
  const isCoordinator = user.rol === 'coordinador';

  if (!isAssignedAdvisor && !isStudentMember && !isCoordinator) {
    throw accessError(403, 'No tienes acceso a este trabajo.');
  }

  if (advisorOnly && !isAssignedAdvisor) {
    throw accessError(403, 'Solo el asesor asignado puede realizar esta operación.');
  }

  if (responsible && (!isStudentMember || !membership.es_responsable)) {
    throw accessError(
      403,
      'Solo el responsable del equipo puede realizar esta operación.'
    );
  }

  if (write && isCoordinator) {
    throw accessError(
      403,
      'Esta operación corresponde al estudiante o al asesor del trabajo.'
    );
  }

  if (write && ['concluido', 'desistido'].includes(project.estado)) {
    throw accessError(409, 'El trabajo está cerrado y solo se puede consultar.');
  }

  return project;
}
