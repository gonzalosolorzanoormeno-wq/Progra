import bcrypt from 'bcryptjs';
import * as usersRepo from '../repositories/users_repositories.js';
import {
  requireValidFields,
  validPassword,
  validateAccount,
  validateRegistration,
} from './users_validation.js';
import { createActionTokenValue, hashActionToken, publicUser } from './users_tokens.js';

function createSession(user) {
  return { user: publicUser(user) };
}

function ensureActiveUser(user) {
  if (!user) {
    throw { status: 404, message: 'Usuario no encontrado.' };
  }
  if (user.estado !== 'activo') {
    throw { status: 403, message: 'La cuenta está bloqueada o no está activa.' };
  }
}

async function ensureAvailableEmail(correo) {
  if (await usersRepo.findUserByEmail(correo)) {
    throw {
      status: 409,
      message: 'Ese correo ya está registrado.',
      errors: { email: 'Ese correo ya está registrado.' },
    };
  }
}

export function getAuthConfig() {
  return {
    demoMode: process.env.DEMO_MODE === 'true' && process.env.NODE_ENV !== 'production',
  };
}

export async function login({ correo, password } = {}) {
  if (
    typeof correo !== 'string' ||
    typeof password !== 'string' ||
    !correo.trim() ||
    !password
  ) {
    throw { status: 400, message: 'Correo y contraseña obligatorios.' };
  }

  const user = await usersRepo.findUserByEmail(correo.trim().toLowerCase());
  if (!user || !(await bcrypt.compare(password, user.password_hash))) {
    throw { status: 401, message: 'Credenciales incorrectas.' };
  }
  ensureActiveUser(user);
  return createSession(user);
}

export async function registerStudent(data = {}) {
  const { account, errors } = validateRegistration(
    data,
    'estudiante',
    usersRepo.getAccountCatalogs()
  );
  requireValidFields(errors);
  await ensureAvailableEmail(account.correo);

  const passwordHash = await bcrypt.hash(data.password, 10);
  const user = await usersRepo.createStudentUser({
    ...account,
    password_hash: passwordHash,
  });
  return createSession(user, passwordHash);
}

export async function registerAdvisor(data = {}) {
  const { account, errors } = validateRegistration(
    data,
    'asesor',
    usersRepo.getAccountCatalogs()
  );
  requireValidFields(errors);
  await ensureAvailableEmail(account.correo);

  const passwordHash = await bcrypt.hash(data.password, 10);
  const user = await usersRepo.createAdvisorUser({
    ...account,
    password_hash: passwordHash,
  });
  return createSession(user, passwordHash);
}

export async function registerCoordinator(data = {}) {
  const { account, errors } = validateRegistration(
    data,
    'coordinador',
    usersRepo.getAccountCatalogs()
  );
  if (
    typeof data.token !== 'string' ||
    data.token.trim().length < 8 ||
    data.token.length > 200
  ) {
    errors.code = 'Ingresa el código de invitación recibido.';
  }
  requireValidFields(errors);
  await ensureAvailableEmail(account.correo);

  const passwordHash = await bcrypt.hash(data.password, 10);
  const user = await usersRepo.createCoordinatorWithInvitation(
    hashActionToken(data.token.trim()),
    {
      ...account,
      password_hash: passwordHash,
    }
  );
  return createSession(user, passwordHash);
}

export async function getMe(userId) {
  const user = await usersRepo.findUserById(userId);
  ensureActiveUser(user);
  return publicUser(user);
}

export async function updateProfile(userId, data = {}) {
  const existing = await usersRepo.findUserById(userId);
  ensureActiveUser(existing);
  const current = publicUser(existing);
  const values = {
    ...current,
    ...(current.student || {}),
    ...(current.advisor || {}),
    ...data,
  };
  const { account, errors } = validateAccount(
    values,
    current.rol,
    usersRepo.getAccountCatalogs()
  );
  requireValidFields(errors);

  const updated = await usersRepo.updateAccount(userId, current.rol, account);
  return publicUser(updated);
}

export async function changePassword(
  userId,
  correo,
  { currentPassword, newPassword } = {}
) {
  if (!validPassword(newPassword)) {
    throw {
      status: 400,
      message: 'Usa de 8 a 72 caracteres, una mayúscula y un número.',
      errors: { next: 'La nueva contraseña requiere una mayúscula y un número.' },
    };
  }

  const user = await usersRepo.findUserByEmail(correo);
  ensureActiveUser(user);
  if (
    Number(user.id) !== Number(userId) ||
    !(await bcrypt.compare(currentPassword || '', user.password_hash))
  ) {
    throw {
      status: 401,
      message: 'La contraseña actual es incorrecta.',
      errors: { current: 'La contraseña actual es incorrecta.' },
    };
  }

  const passwordHash = await bcrypt.hash(newPassword, 10);
  await usersRepo.updatePassword(userId, passwordHash);
  const session = createSession(user, passwordHash);
  return { message: 'Contraseña actualizada correctamente.', ...session };
}

export async function requestPasswordRecovery({ correo } = {}) {
  const normalizedEmail = typeof correo === 'string' ? correo.trim().toLowerCase() : '';
  if (
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail) ||
    normalizedEmail.length > 150
  ) {
    throw {
      status: 400,
      message: 'Ingresa un correo válido.',
      errors: { email: 'Ingresa un correo válido.' },
    };
  }

  const result = {
    message:
      'Si existe una cuenta activa con ese correo, se ha registrado la solicitud de recuperación.',
  };
  const user = await usersRepo.findUserByEmail(normalizedEmail);
  if (!user || user.estado !== 'activo') {
    return result;
  }

  const token = createActionTokenValue();
  const expiresAt = new Date(Date.now() + 30 * 60 * 1000);
  await usersRepo.createActionToken({
    token_hash: hashActionToken(token),
    purpose: 'password_reset',
    correo: normalizedEmail,
    user_id: user.id,
    expires_at: expiresAt,
  });

  if (getAuthConfig().demoMode) {
    result.resetUrl = `/recuperar?token=${encodeURIComponent(token)}`;
    result.expiresAt = expiresAt.toISOString();
  }
  return result;
}

export async function resetPassword({ token, newPassword } = {}) {
  const errors = {};
  if (typeof token !== 'string' || token.length < 8 || token.length > 200) {
    errors.token = 'Abre un enlace válido de recuperación.';
  }
  if (!validPassword(newPassword)) {
    errors.password = 'Usa de 8 a 72 caracteres, una mayúscula y un número.';
  }
  requireValidFields(errors);

  const passwordHash = await bcrypt.hash(newPassword, 10);
  await usersRepo.resetPasswordWithToken(hashActionToken(token), passwordHash);
  return { message: 'Contraseña actualizada. Inicia sesión con tu nueva contraseña.' };
}

export async function createCoordinatorInvitation(requester, { correo } = {}) {
  if (requester?.rol !== 'coordinador') {
    throw { status: 403, message: 'Solo coordinación puede crear invitaciones.' };
  }
  const normalizedEmail = typeof correo === 'string' ? correo.trim().toLowerCase() : '';
  if (!/^[^\s@]+@ulima\.edu\.pe$/.test(normalizedEmail) || normalizedEmail.length > 150) {
    throw {
      status: 400,
      message: 'Usa un correo válido @ulima.edu.pe.',
      errors: { email: 'Usa un correo válido @ulima.edu.pe.' },
    };
  }
  await ensureAvailableEmail(normalizedEmail);

  const token = createActionTokenValue();
  const expiresAt = new Date(Date.now() + 48 * 60 * 60 * 1000);
  await usersRepo.createActionToken({
    token_hash: hashActionToken(token),
    purpose: 'coordinator_invitation',
    correo: normalizedEmail,
    created_by: requester.id,
    expires_at: expiresAt,
  });

  return {
    message: 'Invitación creada. Comparte el enlace con la persona invitada.',
    invitationUrl: `/registro-coordinador?token=${encodeURIComponent(token)}&correo=${encodeURIComponent(normalizedEmail)}`,
    expiresAt: expiresAt.toISOString(),
  };
}
