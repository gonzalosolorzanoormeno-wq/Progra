import sequelize from '../../configs/database.js';
import {
  SubmissionComment,
  DeliverableSubmission,
  Deliverable,
  Project,
  Student,
  User,
} from '../models/index.js';
import { lockProject } from './deliverables_repositories.js';

const authorInclude = {
  model: User,
  as: 'author',
  attributes: ['id', 'nombres', 'apellidos', 'rol'],
};

export async function findSubmissionWithContext(submissionId) {
  return DeliverableSubmission.findByPk(submissionId, {
    include: [
      {
        model: Deliverable,
        as: 'deliverable',
        include: [{ model: Project, as: 'project' }],
      },
      {
        model: Student,
        as: 'student',
        include: [
          {
            model: User,
            as: 'user',
            attributes: ['id', 'nombres', 'apellidos', 'correo'],
          },
        ],
      },
      {
        model: SubmissionComment,
        as: 'comments',
        include: [authorInclude],
      },
    ],
  });
}

export async function listCommentsBySubmission(submissionId) {
  return SubmissionComment.findAll({
    where: { submission_id: submissionId },
    include: [authorInclude],
    order: [
      ['created_at', 'ASC'],
      ['id', 'ASC'],
    ],
  });
}

export async function createCommentTransaction(projectId, submissionId, contenido, user) {
  const commentId = await sequelize.transaction(async (transaction) => {
    await lockProject(projectId, user, transaction, user.rol === 'asesor');
    const created = await SubmissionComment.create(
      {
        submission_id: submissionId,
        author_id: user.id,
        tipo: user.rol === 'estudiante' ? 'respuesta' : 'comentario',
        contenido,
      },
      { transaction }
    );
    return created.id;
  });

  return SubmissionComment.findByPk(commentId, { include: [authorInclude] });
}

export async function reviewSubmissionTransaction(projectId, submissionId, data, user) {
  await sequelize.transaction(async (transaction) => {
    await lockProject(projectId, user, transaction, true);
    const submission = await DeliverableSubmission.findByPk(submissionId, {
      transaction,
    });
    if (!submission) {
      throw { status: 404, message: 'Avance no encontrado.' };
    }

    const deliverable = await Deliverable.findByPk(submission.deliverable_id, {
      transaction,
      lock: transaction.LOCK.UPDATE,
    });
    if (!deliverable || Number(deliverable.project_id) !== Number(projectId)) {
      throw { status: 404, message: 'Entregable no encontrado.' };
    }

    const latest = await DeliverableSubmission.findOne({
      where: { deliverable_id: deliverable.id },
      order: [['version', 'DESC']],
      transaction,
    });
    if (Number(latest.id) !== Number(submission.id)) {
      throw {
        status: 409,
        message: 'Solo puedes revisar la última versión del entregable.',
      };
    }
    if (submission.desenlace !== 'en_revision') {
      throw { status: 409, message: 'Este avance ya fue revisado.' };
    }

    await submission.update({ desenlace: data.desenlace }, { transaction });
    await deliverable.update({ estado: data.desenlace }, { transaction });
    await SubmissionComment.create(
      {
        submission_id: submission.id,
        author_id: user.id,
        tipo: data.desenlace === 'aprobado' ? 'aprobacion' : 'observacion',
        contenido: data.comentario,
      },
      { transaction }
    );
  });

  return findSubmissionWithContext(submissionId);
}

export async function listPendingForAdvisor(advisorId) {
  return DeliverableSubmission.findAll({
    where: { desenlace: 'en_revision' },
    include: [
      {
        model: Deliverable,
        as: 'deliverable',
        required: true,
        include: [
          {
            model: Project,
            as: 'project',
            required: true,
            where: { advisor_id: advisorId, estado: 'en_desarrollo' },
          },
        ],
      },
      {
        model: Student,
        as: 'student',
        include: [
          {
            model: User,
            as: 'user',
            attributes: ['id', 'nombres', 'apellidos', 'correo'],
          },
        ],
      },
    ],
    order: [
      ['created_at', 'ASC'],
      ['id', 'ASC'],
    ],
  });
}
