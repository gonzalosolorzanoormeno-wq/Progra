import * as reviewsRepo from '../repositories/reviews_repositories.js';
import { getProjectWithAccess } from './project_access.js';

async function findAccessibleSubmission(submissionId, user, options = {}) {
  const submission = await reviewsRepo.findSubmissionWithContext(submissionId);
  if (!submission) {
    throw { status: 404, message: 'Avance no encontrado.' };
  }
  await getProjectWithAccess(submission.deliverable.project_id, user, options);
  return submission;
}

export async function listPendingForAdvisor(user) {
  if (user.rol !== 'asesor') {
    throw { status: 403, message: 'Solo los asesores pueden consultar esta bandeja.' };
  }

  const pending = await reviewsRepo.listPendingForAdvisor(user.id);
  const projectIds = [...new Set(pending.map((item) => item.deliverable.project_id))];
  await Promise.all(projectIds.map((id) => getProjectWithAccess(id, user)));
  return pending;
}

export async function getSubmissionDetail(submissionId, user) {
  return findAccessibleSubmission(submissionId, user);
}

export async function listComments(submissionId, user) {
  await findAccessibleSubmission(submissionId, user);
  return reviewsRepo.listCommentsBySubmission(submissionId);
}

export async function addComment(submissionId, { contenido }, user) {
  const submission = await findAccessibleSubmission(submissionId, user, { write: true });
  if (!['estudiante', 'asesor'].includes(user.rol)) {
    throw { status: 403, message: 'Solo el equipo y su asesor pueden comentar.' };
  }
  if (typeof contenido !== 'string' || contenido.trim().length < 3) {
    throw { status: 400, message: 'El comentario debe tener al menos 3 caracteres.' };
  }

  return reviewsRepo.createCommentTransaction(
    submission.deliverable.project_id,
    submission.id,
    contenido.trim(),
    user
  );
}

export async function reviewSubmission(submissionId, { desenlace, comentario }, user) {
  const submission = await findAccessibleSubmission(submissionId, user, {
    write: true,
    advisorOnly: true,
  });
  if (!['aprobado', 'observado'].includes(desenlace)) {
    throw { status: 400, message: 'Selecciona aprobado u observado.' };
  }
  if (typeof comentario !== 'string' || comentario.trim().length < 10) {
    throw {
      status: 400,
      message: 'Escribe una retroalimentación de al menos 10 caracteres.',
    };
  }

  return reviewsRepo.reviewSubmissionTransaction(
    submission.deliverable.project_id,
    submission.id,
    { desenlace, comentario: comentario.trim() },
    user
  );
}
