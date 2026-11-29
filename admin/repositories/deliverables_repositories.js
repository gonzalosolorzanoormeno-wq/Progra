import sequelize from '../../configs/database.js';
import {
  Deliverable,
  DeliverableSubmission,
  Project,
  ProjectMember,
  Student,
  SubmissionComment,
  User,
} from '../models/index.js';

const authorAttributes = ['id', 'nombres', 'apellidos', 'rol'];

const deliverableIncludes = [
  {
    model: DeliverableSubmission,
    as: 'submissions',
    include: [
      {
        model: Student,
        as: 'student',
        include: [{ model: User, as: 'user', attributes: authorAttributes }],
      },
      {
        model: SubmissionComment,
        as: 'comments',
        include: [{ model: User, as: 'author', attributes: authorAttributes }],
      },
    ],
  },
];

export async function findByProject(projectId) {
  return Deliverable.findAll({
    where: { project_id: projectId },
    include: deliverableIncludes,
    order: [
      ['fecha_limite', 'ASC'],
      ['orden', 'ASC'],
    ],
  });
}

export async function findById(id) {
  return Deliverable.findByPk(id, { include: deliverableIncludes });
}

// Todas las escrituras comparten el bloqueo del proyecto para no exceder los
// pesos del plan ni repetir versiones ante solicitudes simultáneas.
export async function lockProject(projectId, user, transaction, advisorOnly = false) {
  const project = await Project.findByPk(projectId, {
    transaction,
    lock: transaction.LOCK.UPDATE,
  });

  if (!project) {
    throw { status: 404, message: 'Trabajo no encontrado.' };
  }
  if (project.estado !== 'en_desarrollo') {
    throw { status: 409, message: 'El trabajo debe estar en desarrollo.' };
  }

  if (advisorOnly) {
    if (user.rol !== 'asesor' || Number(project.advisor_id) !== Number(user.id)) {
      throw { status: 403, message: 'Solo el asesor asignado puede modificar el plan.' };
    }
  } else {
    const member =
      user.rol === 'estudiante' &&
      (await ProjectMember.findOne({
        where: { project_id: project.id, student_id: user.id },
        transaction,
      }));
    if (!member) {
      throw { status: 403, message: 'Solo los integrantes pueden presentar avances.' };
    }
  }

  return project;
}

export async function createPlanTransaction(projectId, items, user) {
  await sequelize.transaction(async (transaction) => {
    await lockProject(projectId, user, transaction, true);
    const existing = await Deliverable.count({
      where: { project_id: projectId },
      transaction,
    });
    if (existing) {
      throw { status: 409, message: 'Este trabajo ya tiene un plan de entregables.' };
    }

    await Deliverable.bulkCreate(
      items.map((item) => ({
        ...item,
        project_id: Number(projectId),
        estado: 'pendiente',
      })),
      { transaction }
    );
  });

  return findByProject(projectId);
}

export async function saveDeliverableTransaction(projectId, id, data, user) {
  const savedId = await sequelize.transaction(async (transaction) => {
    await lockProject(projectId, user, transaction, true);
    const existing = await Deliverable.findAll({
      where: { project_id: projectId },
      transaction,
    });
    const current = id && existing.find((item) => Number(item.id) === Number(id));
    if (id && !current) {
      throw { status: 404, message: 'Entregable no encontrado.' };
    }
    if (current?.estado === 'aprobado') {
      throw { status: 409, message: 'No se puede editar un entregable aprobado.' };
    }

    const otherWeight = existing
      .filter((item) => Number(item.id) !== Number(id))
      .reduce((sum, item) => sum + Number(item.peso), 0);
    if (otherWeight + data.peso > 100) {
      throw { status: 400, message: 'La suma de pesos no puede superar el 100%.' };
    }

    if (current) {
      await current.update(data, { transaction });
      return current.id;
    }

    const created = await Deliverable.create(
      {
        ...data,
        project_id: Number(projectId),
        orden: existing.reduce((max, item) => Math.max(max, item.orden), 0) + 1,
        estado: 'pendiente',
      },
      { transaction }
    );
    return created.id;
  });

  return findById(savedId);
}

export async function deleteDeliverableTransaction(projectId, id, user) {
  await sequelize.transaction(async (transaction) => {
    await lockProject(projectId, user, transaction, true);
    const deliverable = await Deliverable.findByPk(id, { transaction });
    const submissions = await DeliverableSubmission.count({
      where: { deliverable_id: id },
      transaction,
    });
    if (!deliverable || Number(deliverable.project_id) !== Number(projectId)) {
      throw { status: 404, message: 'Entregable no encontrado.' };
    }
    if (deliverable.estado === 'aprobado' || submissions > 0) {
      throw {
        status: 409,
        message: 'No se puede eliminar un entregable aprobado o con avances.',
      };
    }
    await deliverable.destroy({ transaction });
  });
}

export async function createSubmissionTransaction(projectId, deliverableId, data, user) {
  const submissionId = await sequelize.transaction(async (transaction) => {
    await lockProject(projectId, user, transaction);
    const deliverable = await Deliverable.findByPk(deliverableId, {
      transaction,
      lock: transaction.LOCK.UPDATE,
    });
    if (!deliverable || Number(deliverable.project_id) !== Number(projectId)) {
      throw { status: 404, message: 'Entregable no encontrado.' };
    }

    const items = await Deliverable.findAll({
      where: { project_id: projectId },
      transaction,
    });
    const total = items.reduce((sum, item) => sum + Number(item.peso), 0);
    if (total !== 100) {
      throw {
        status: 409,
        message: 'El asesor debe completar los pesos del plan hasta 100%.',
      };
    }

    const lastSubmission = await DeliverableSubmission.findOne({
      where: { deliverable_id: deliverableId },
      order: [['version', 'DESC']],
      transaction,
    });
    if (deliverable.estado === 'aprobado' || lastSubmission?.desenlace === 'aprobado') {
      throw { status: 409, message: 'Este entregable ya fue aprobado.' };
    }
    if (lastSubmission?.desenlace === 'en_revision') {
      throw {
        status: 409,
        message: 'Espera la revisión de la última versión antes de enviar otra.',
      };
    }

    const late = data.fecha_entrega > deliverable.fecha_limite;
    const submission = await DeliverableSubmission.create(
      {
        deliverable_id: deliverable.id,
        submitted_by: user.id,
        version: (lastSubmission?.version || 0) + 1,
        enlace_documento: data.enlace_documento,
        descripcion: data.descripcion,
        entregado_con_retraso: late,
        desenlace: 'en_revision',
      },
      { transaction }
    );

    await deliverable.update(
      {
        estado: late ? 'entregado_con_retraso' : 'entregado',
      },
      { transaction }
    );
    return submission.id;
  });

  return DeliverableSubmission.findByPk(submissionId, {
    include: deliverableIncludes[0].include,
  });
}
