import { readFileSync } from 'node:fs';
import sequelize from '../../configs/database.js';
import { User, Student, Advisor, AdvisorLine } from '../models/index.js';
import UserActionToken from '../models/user_action_token.js';

const accountCatalogs = JSON.parse(
  readFileSync(new URL('../../src/data/data.json', import.meta.url), 'utf8')
);

function profileIncludes() {
  return [
    { model: Student, as: 'student' },
    { model: Advisor, as: 'advisor', include: [{ model: AdvisorLine, as: 'lines' }] },
  ];
}

export function getAccountCatalogs() {
  return accountCatalogs;
}

export function findUserByEmail(correo) {
  return User.findOne({ where: { correo }, include: profileIncludes() });
}

export function findUserById(id, { transaction } = {}) {
  return User.findByPk(id, {
    attributes: { exclude: ['password_hash'] },
    include: profileIncludes(),
    transaction,
  });
}

export function findAuthenticationUser(id) {
  return User.findByPk(id);
}

export function createStudentUser(data) {
  return sequelize.transaction(async (transaction) => {
    const user = await User.create(
      {
        nombres: data.nombres,
        apellidos: data.apellidos,
        correo: data.correo,
        password_hash: data.password_hash,
        rol: 'estudiante',
        estado: 'activo',
      },
      { transaction }
    );

    await Student.create(
      {
        user_id: user.id,
        codigo_alumno: data.codigo_alumno,
        carrera: data.carrera,
        ciclo: data.ciclo,
      },
      { transaction }
    );

    // La lectura usa la misma transacción para ver las filas recién creadas.
    return findUserById(user.id, { transaction });
  });
}

export function createAdvisorUser(data) {
  return sequelize.transaction(async (transaction) => {
    const user = await User.create(
      {
        nombres: data.nombres,
        apellidos: data.apellidos,
        correo: data.correo,
        password_hash: data.password_hash,
        rol: 'asesor',
        estado: 'activo',
      },
      { transaction }
    );

    await Advisor.create(
      {
        user_id: user.id,
        grado_academico: data.grado_academico,
        departamento: data.departamento,
        cupo_maximo: 5,
      },
      { transaction }
    );

    return findUserById(user.id, { transaction });
  });
}

export function updateAccount(id, role, data) {
  return sequelize.transaction(async (transaction) => {
    await User.update(
      {
        nombres: data.nombres,
        apellidos: data.apellidos,
        telefono: data.telefono,
      },
      { where: { id }, transaction }
    );

    if (role === 'estudiante') {
      await Student.update(
        { carrera: data.carrera, ciclo: data.ciclo },
        {
          where: { user_id: id },
          transaction,
        }
      );
    }
    if (role === 'asesor') {
      await Advisor.update(
        {
          grado_academico: data.grado_academico,
          departamento: data.departamento,
        },
        { where: { user_id: id }, transaction }
      );
    }

    return findUserById(id, { transaction });
  });
}

export function updatePassword(id, passwordHash) {
  return sequelize.transaction(async (transaction) => {
    await User.update({ password_hash: passwordHash }, { where: { id }, transaction });
    await UserActionToken.update(
      { used_at: new Date() },
      {
        where: { user_id: id, purpose: 'password_reset', used_at: null },
        transaction,
      }
    );
  });
}

export function createActionToken(data) {
  return sequelize.transaction(async (transaction) => {
    await UserActionToken.update(
      { used_at: new Date() },
      {
        where: { correo: data.correo, purpose: data.purpose, used_at: null },
        transaction,
      }
    );
    return UserActionToken.create(data, { transaction });
  });
}

async function lockUnusedToken(tokenHash, purpose, transaction) {
  const token = await UserActionToken.findOne({
    where: { token_hash: tokenHash, purpose },
    transaction,
    lock: transaction.LOCK.UPDATE,
  });

  if (!token || token.used_at || new Date(token.expires_at) <= new Date()) {
    throw { status: 400, message: 'El enlace no es válido, venció o ya fue utilizado.' };
  }
  return token;
}

export function resetPasswordWithToken(tokenHash, passwordHash) {
  return sequelize.transaction(async (transaction) => {
    const token = await lockUnusedToken(tokenHash, 'password_reset', transaction);
    const user = await User.findByPk(token.user_id, {
      transaction,
      lock: transaction.LOCK.UPDATE,
    });
    if (!user || user.estado !== 'activo') {
      throw { status: 400, message: 'La cuenta no está disponible para recuperación.' };
    }

    await user.update({ password_hash: passwordHash }, { transaction });
    await UserActionToken.update(
      { used_at: new Date() },
      {
        where: { user_id: user.id, purpose: 'password_reset', used_at: null },
        transaction,
      }
    );
  });
}

export function createCoordinatorWithInvitation(tokenHash, data) {
  return sequelize.transaction(async (transaction) => {
    const token = await lockUnusedToken(tokenHash, 'coordinator_invitation', transaction);
    if (token.correo !== data.correo) {
      throw {
        status: 400,
        message: 'La invitación corresponde a otro correo.',
        errors: { email: 'Usa el correo asociado a la invitación.' },
      };
    }

    const user = await User.create(
      {
        nombres: data.nombres,
        apellidos: data.apellidos,
        correo: data.correo,
        password_hash: data.password_hash,
        rol: 'coordinador',
        estado: 'activo',
      },
      { transaction }
    );

    await token.update({ used_at: new Date(), user_id: user.id }, { transaction });
    return findUserById(user.id, { transaction });
  });
}
