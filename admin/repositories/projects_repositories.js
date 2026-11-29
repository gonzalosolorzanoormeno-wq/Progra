import { Op } from 'sequelize';
import sequelize from '../../configs/database.js';
import { Project, ProjectMember, Student, Advisor, User } from '../models/index.js';

const projectIncludes = [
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
];

export async function findById(id) {
  return Project.findByPk(id, { include: projectIncludes });
}

export async function findByStudent(studentId, estado) {
  const memberships = await ProjectMember.findAll({
    where: { student_id: studentId },
  });
  const where = {
    id: { [Op.in]: memberships.map((member) => member.project_id) },
  };

  if (estado) {
    where.estado = estado;
  }

  return Project.findAll({
    where,
    include: projectIncludes,
    order: [['created_at', 'DESC']],
  });
}

export async function findByAdvisor(advisorId, estado) {
  const where = { advisor_id: advisorId };

  if (estado) {
    where.estado = estado;
  }

  return Project.findAll({
    where,
    include: projectIncludes,
    order: [['created_at', 'DESC']],
  });
}

export async function findAllProjects(estado) {
  return Project.findAll({
    where: estado ? { estado } : {},
    include: projectIncludes,
    order: [['created_at', 'DESC']],
  });
}

export async function findActiveProjectForStudent(studentId, transaction) {
  const membership = await ProjectMember.findOne({
    where: { student_id: studentId },
    include: [
      {
        model: Project,
        as: 'project',
        where: { estado: { [Op.in]: ['propuesta', 'en_desarrollo'] } },
      },
    ],
    transaction,
  });

  return membership ? membership.project : null;
}

export async function findStudentById(studentId) {
  return Student.findByPk(studentId, {
    include: [{ model: User, as: 'user', attributes: ['id', 'estado'] }],
  });
}

export async function findStudentByCode(codigoAlumno) {
  return Student.findOne({
    where: { codigo_alumno: codigoAlumno },
    include: [{ model: User, as: 'user', attributes: ['id', 'estado'] }],
  });
}

async function lockResponsibleProject(projectId, user, transaction) {
  const project = await Project.findByPk(projectId, {
    transaction,
    lock: transaction.LOCK.UPDATE,
  });

  if (!project) {
    throw { status: 404, message: 'Trabajo no encontrado.' };
  }

  if (!['propuesta', 'en_desarrollo'].includes(project.estado)) {
    throw { status: 409, message: 'El trabajo finalizado está en modo de lectura.' };
  }

  const responsible = await ProjectMember.findOne({
    where: {
      project_id: projectId,
      student_id: user.id,
      es_responsable: true,
    },
    transaction,
  });

  if (user.rol !== 'estudiante' || !responsible) {
    throw { status: 403, message: 'Solo el responsable puede modificar este trabajo.' };
  }

  return project;
}

export async function createWithResponsible(projectData, studentId) {
  return sequelize.transaction(async (transaction) => {
    // Serializa creación e incorporación del mismo estudiante.
    await Student.findByPk(studentId, {
      transaction,
      lock: transaction.LOCK.UPDATE,
    });

    const active = await findActiveProjectForStudent(studentId, transaction);

    if (active) {
      throw { status: 409, message: 'Ya participas en un trabajo vigente.' };
    }

    const project = await Project.create(projectData, { transaction });

    await ProjectMember.create(
      {
        project_id: project.id,
        student_id: studentId,
        es_responsable: true,
      },
      { transaction }
    );

    return project.id;
  });
}

export async function updateProject(id, data, user) {
  await sequelize.transaction(async (transaction) => {
    const project = await lockResponsibleProject(id, user, transaction);
    await project.update(data, { transaction });
  });

  return findById(id);
}

export async function transitionProject(id, estado, motivo, user) {
  await sequelize.transaction(async (transaction) => {
    const project = await lockResponsibleProject(id, user, transaction);
    const transitions = {
      propuesta: ['en_desarrollo', 'desistido'],
      en_desarrollo: ['concluido', 'desistido'],
    };

    if (!(transitions[project.estado] || []).includes(estado)) {
      throw {
        status: 409,
        message: 'La transición ya no es válida para el estado actual.',
      };
    }

    if (estado === 'en_desarrollo' && !project.advisor_id) {
      throw {
        status: 409,
        message: 'El trabajo debe tener asesor para iniciar su desarrollo.',
      };
    }

    await project.update({ estado, motivo_estado: motivo }, { transaction });
  });

  return findById(id);
}

export async function addMember(projectId, studentId, user) {
  await sequelize.transaction(async (transaction) => {
    await lockResponsibleProject(projectId, user, transaction);

    const student = await Student.findByPk(studentId, {
      transaction,
      lock: transaction.LOCK.UPDATE,
    });

    if (!student) {
      throw { status: 404, message: 'Estudiante no encontrado.' };
    }

    const active = await findActiveProjectForStudent(studentId, transaction);

    if (active) {
      throw { status: 409, message: 'El estudiante ya participa en un trabajo vigente.' };
    }

    const memberCount = await ProjectMember.count({
      where: { project_id: projectId },
      transaction,
    });

    if (memberCount >= 3) {
      throw { status: 409, message: 'El equipo ya tiene el máximo de tres integrantes.' };
    }

    await ProjectMember.create(
      {
        project_id: projectId,
        student_id: studentId,
        es_responsable: false,
      },
      { transaction }
    );
  });

  return findById(projectId);
}

export async function removeMember(projectId, studentId, user) {
  await sequelize.transaction(async (transaction) => {
    await lockResponsibleProject(projectId, user, transaction);

    const member = await ProjectMember.findOne({
      where: { project_id: projectId, student_id: studentId },
      transaction,
    });

    if (!member) {
      throw { status: 404, message: 'El estudiante no pertenece a este equipo.' };
    }

    if (member.es_responsable) {
      throw {
        status: 409,
        message: 'Transfiere la responsabilidad antes de retirar al responsable.',
      };
    }

    await member.destroy({ transaction });
  });

  return findById(projectId);
}

export async function setResponsible(projectId, studentId, user) {
  await sequelize.transaction(async (transaction) => {
    await lockResponsibleProject(projectId, user, transaction);

    const member = await ProjectMember.findOne({
      where: { project_id: projectId, student_id: studentId },
      transaction,
    });

    if (!member) {
      throw { status: 404, message: 'El estudiante no pertenece a este equipo.' };
    }

    await ProjectMember.update(
      { es_responsable: false },
      {
        where: { project_id: projectId },
        transaction,
      }
    );
    await member.update({ es_responsable: true }, { transaction });
  });

  return findById(projectId);
}

export async function searchAvailableStudents(query) {
  const search = '%' + query.trim() + '%';

  return Student.findAll({
    where: {
      [Op.or]: [
        { codigo_alumno: { [Op.iLike]: search } },
        { '$user.nombres$': { [Op.iLike]: search } },
        { '$user.apellidos$': { [Op.iLike]: search } },
        { '$user.correo$': { [Op.iLike]: search } },
      ],
    },
    include: [
      {
        model: User,
        as: 'user',
        attributes: ['id', 'nombres', 'apellidos', 'correo'],
        where: { estado: 'activo' },
      },
    ],
    order: [['codigo_alumno', 'ASC']],
    limit: 15,
  });
}
