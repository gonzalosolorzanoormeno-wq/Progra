import { Op } from 'sequelize';
import sequelize from '../../configs/database.js';
import {
  Advisor,
  AdvisorLine,
  AdvisoryRequest,
  Project,
  ProjectMember,
  Student,
  User,
} from '../models/index.js';

const advisorIncludes = [
  {
    model: User,
    as: 'user',
    attributes: ['id', 'nombres', 'apellidos', 'correo', 'telefono', 'estado'],
  },
  { model: AdvisorLine, as: 'lines' },
  {
    model: Project,
    as: 'projects',
    required: false,
    where: { estado: { [Op.in]: ['propuesta', 'en_desarrollo'] } },
    attributes: ['id', 'codigo', 'titulo', 'estado'],
  },
];

export async function findAllAdvisors() {
  return Advisor.findAll({ include: advisorIncludes });
}

export async function findAdvisorById(userId) {
  return Advisor.findByPk(userId, { include: advisorIncludes });
}

export async function updateAdvisorProfile(userId, data) {
  await sequelize.transaction(async (transaction) => {
    const advisor = await Advisor.findByPk(userId, {
      transaction,
      lock: transaction.LOCK.UPDATE,
    });
    const occupied = await Project.count({
      where: { advisor_id: userId, estado: { [Op.in]: ['propuesta', 'en_desarrollo'] } },
      transaction,
    });
    if (data.cupo_maximo < occupied) {
      throw {
        status: 409,
        message: 'El cupo no puede ser menor a las asesorías vigentes.',
      };
    }
    await advisor.update(
      {
        experiencia: data.experiencia,
        cupo_maximo: data.cupo_maximo,
        grado_academico: data.grado_academico,
        departamento: data.departamento,
      },
      { transaction }
    );
    await AdvisorLine.destroy({ where: { advisor_id: userId }, transaction });
    await AdvisorLine.bulkCreate(
      data.lineas.map((linea_investigacion) => ({
        advisor_id: userId,
        linea_investigacion,
      })),
      { transaction }
    );
  });
  return findAdvisorById(userId);
}

export async function findRequestById(id) {
  return AdvisoryRequest.findByPk(id, {
    include: [
      {
        model: Project,
        as: 'project',
        include: [
          {
            model: ProjectMember,
            as: 'members',
            include: [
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
          },
        ],
      },
      {
        model: Advisor,
        as: 'advisor',
        include: [
          {
            model: User,
            as: 'user',
            attributes: ['id', 'nombres', 'apellidos', 'correo'],
          },
        ],
      },
    ],
  });
}

export async function listRequestsByAdvisor(advisorId, estado) {
  const where = { advisor_id: advisorId };
  if (estado) where.estado = estado;

  return AdvisoryRequest.findAll({
    where,
    include: [
      {
        model: Project,
        as: 'project',
        include: [
          {
            model: ProjectMember,
            as: 'members',
            include: [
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
          },
        ],
      },
    ],
    order: [['created_at', 'DESC']],
  });
}

export async function listRequestsByStudent(studentId) {
  const memberships = await ProjectMember.findAll({ where: { student_id: studentId } });
  const projectIds = memberships.map((m) => m.project_id);
  if (projectIds.length === 0) return [];

  return AdvisoryRequest.findAll({
    where: { project_id: { [Op.in]: projectIds } },
    include: [
      {
        model: Project,
        as: 'project',
        include: [
          {
            model: ProjectMember,
            as: 'members',
            include: [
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
          },
        ],
      },
      {
        model: Advisor,
        as: 'advisor',
        include: [
          {
            model: User,
            as: 'user',
            attributes: ['id', 'nombres', 'apellidos', 'correo'],
          },
        ],
      },
    ],
    order: [['created_at', 'DESC']],
  });
}

async function lockAdvisor(advisorId, transaction) {
  const advisor = await Advisor.findByPk(advisorId, {
    transaction,
    lock: transaction.LOCK.UPDATE,
  });
  const user = advisor && (await User.findByPk(advisorId, { transaction }));
  if (!advisor || user?.estado !== 'activo') {
    throw { status: 404, message: 'Asesor no disponible.' };
  }
  return advisor;
}

async function checkAdvisorLineAndCapacity(advisor, project, transaction) {
  const line = await AdvisorLine.findOne({
    where: {
      advisor_id: advisor.user_id,
      linea_investigacion: project.linea_investigacion,
    },
    transaction,
  });
  if (!line)
    throw {
      status: 409,
      message: 'El asesor no atiende la línea de investigación del trabajo.',
    };
  const occupied = await Project.count({
    where: {
      advisor_id: advisor.user_id,
      estado: { [Op.in]: ['propuesta', 'en_desarrollo'] },
    },
    transaction,
  });
  if (occupied >= advisor.cupo_maximo) {
    throw { status: 409, message: 'El asesor no tiene cupo disponible.' };
  }
}

async function lockOpenProject(projectId, transaction) {
  const project = await Project.findByPk(projectId, {
    transaction,
    lock: transaction.LOCK.UPDATE,
  });
  if (!project) throw { status: 404, message: 'Trabajo no encontrado.' };
  if (!['propuesta', 'en_desarrollo'].includes(project.estado)) {
    throw { status: 409, message: 'El trabajo está cerrado.' };
  }
  return project;
}

async function requireResponsible(projectId, user, transaction) {
  const member = await ProjectMember.findOne({
    where: { project_id: projectId, student_id: user.id, es_responsable: true },
    transaction,
  });
  if (user.rol !== 'estudiante' || !member)
    throw { status: 403, message: 'Solo el responsable puede gestionar la solicitud.' };
}

export async function sendRequestTransaction(data, user) {
  const requestId = await sequelize.transaction(async (transaction) => {
    const advisor = await lockAdvisor(data.advisor_id, transaction);
    const project = await lockOpenProject(data.project_id, transaction);
    await requireResponsible(project.id, user, transaction);
    if (project.advisor_id) throw { status: 409, message: 'El trabajo ya tiene asesor.' };
    const pending = await AdvisoryRequest.findOne({
      where: { project_id: project.id, estado: 'pendiente' },
      transaction,
    });
    if (pending)
      throw {
        status: 409,
        message: 'Ya existe una solicitud pendiente para este trabajo.',
      };
    await checkAdvisorLineAndCapacity(advisor, project, transaction);
    const request = await AdvisoryRequest.create(
      { ...data, estado: 'pendiente' },
      { transaction }
    );
    return request.id;
  });
  return findRequestById(requestId);
}

export async function respondTransaction(requestId, advisorId, action, reason) {
  await sequelize.transaction(async (transaction) => {
    const advisor = await lockAdvisor(advisorId, transaction);
    const request = await AdvisoryRequest.findByPk(requestId, { transaction });
    if (!request) throw { status: 404, message: 'Solicitud no encontrada.' };
    if (Number(request.advisor_id) !== Number(advisorId))
      throw { status: 403, message: 'La solicitud corresponde a otro asesor.' };
    const project = await lockOpenProject(request.project_id, transaction);
    await request.reload({ transaction, lock: transaction.LOCK.UPDATE });
    if (request.estado !== 'pendiente')
      throw { status: 409, message: 'La solicitud ya fue resuelta.' };
    if (action === 'aceptar') {
      if (project.advisor_id)
        throw { status: 409, message: 'El trabajo ya tiene asesor.' };
      await checkAdvisorLineAndCapacity(advisor, project, transaction);
      await project.update(
        { advisor_id: advisorId, estado: 'en_desarrollo' },
        { transaction }
      );
    }
    await request.update(
      {
        estado: action === 'aceptar' ? 'aceptada' : 'rechazada',
        motivo_resolucion: reason || null,
        resolved_at: new Date(),
      },
      { transaction }
    );
  });
  return findRequestById(requestId);
}

export async function finishTransaction(requestId, reason, user) {
  await sequelize.transaction(async (transaction) => {
    await lockAdvisor(user.id, transaction);
    const request = await AdvisoryRequest.findByPk(requestId, { transaction });
    if (!request) throw { status: 404, message: 'Asesoría no encontrada.' };
    const project = await lockOpenProject(request.project_id, transaction);
    await request.reload({ transaction, lock: transaction.LOCK.UPDATE });
    if (
      user.rol !== 'asesor' ||
      Number(request.advisor_id) !== Number(user.id) ||
      Number(project.advisor_id) !== Number(user.id)
    ) {
      throw {
        status: 403,
        message: 'Solo el asesor asignado puede terminar esta asesoría.',
      };
    }
    if (request.estado !== 'aceptada')
      throw { status: 409, message: 'La asesoría ya no está activa.' };
    await request.update(
      { estado: 'terminada', motivo_resolucion: reason, resolved_at: new Date() },
      { transaction }
    );
    await project.update(
      { advisor_id: null, estado: 'propuesta', motivo_estado: reason },
      { transaction }
    );
  });
  return findRequestById(requestId);
}

export async function withdrawTransaction(requestId, user) {
  await sequelize.transaction(async (transaction) => {
    const request = await AdvisoryRequest.findByPk(requestId, { transaction });
    if (!request) throw { status: 404, message: 'Solicitud no encontrada.' };
    await lockOpenProject(request.project_id, transaction);
    await requireResponsible(request.project_id, user, transaction);
    await request.reload({ transaction, lock: transaction.LOCK.UPDATE });
    if (request.estado !== 'pendiente')
      throw { status: 409, message: 'Solo puedes retirar una solicitud pendiente.' };
    await request.update(
      { estado: 'retirada', resolved_at: new Date() },
      { transaction }
    );
  });
  return findRequestById(requestId);
}
