import * as usersService from '../services/users_services.js';

function handleError(res, error) {
  const duplicate = error.name === 'SequelizeUniqueConstraintError';
  const status = duplicate ? 409 : error.status || 500;
  res.status(status).json({
    error: duplicate
      ? 'El correo o código de alumno ya está registrado.'
      : error.message || 'Error interno.',
    errors: error.errors && !Array.isArray(error.errors) ? error.errors : undefined,
  });
}

async function saveSession(req, user, remember = false) {
  await new Promise((resolve, reject) => {
    req.session.regenerate((error) => (error ? reject(error) : resolve()));
  });
  req.session.user = { id: user.id, correo: user.correo, rol: user.rol };
  req.session.cookie.maxAge = remember ? 7 * 24 * 60 * 60 * 1000 : null;
  await new Promise((resolve, reject) => {
    req.session.save((error) => (error ? reject(error) : resolve()));
  });
}

export function getAuthConfig(req, res) {
  res.json(usersService.getAuthConfig());
}

export async function login(req, res) {
  try {
    const result = await usersService.login(req.body);
    await saveSession(req, result.user, req.body.remember === true);
    res.json(result);
  } catch (error) {
    handleError(res, error);
  }
}

export async function logout(req, res) {
  req.session.destroy((error) => {
    if (error) return handleError(res, error);
    res.clearCookie('connect.sid');
    res.json({ message: 'Sesión cerrada.' });
  });
}

async function register(req, res, service) {
  try {
    const result = await service(req.body);
    await saveSession(req, result.user);
    res.status(201).json(result);
  } catch (error) {
    handleError(res, error);
  }
}

export function registerStudent(req, res) {
  return register(req, res, usersService.registerStudent);
}

export function registerAdvisor(req, res) {
  return register(req, res, usersService.registerAdvisor);
}

export function registerCoordinator(req, res) {
  return register(req, res, usersService.registerCoordinator);
}

export async function getMe(req, res) {
  try {
    res.json(await usersService.getMe(req.user.id));
  } catch (error) {
    handleError(res, error);
  }
}

export async function updateProfile(req, res) {
  try {
    res.json(await usersService.updateProfile(req.user.id, req.body));
  } catch (error) {
    handleError(res, error);
  }
}

export async function changePassword(req, res) {
  try {
    const result = await usersService.changePassword(
      req.user.id,
      req.user.correo,
      req.body
    );
    res.json(result);
  } catch (error) {
    handleError(res, error);
  }
}

export async function requestPasswordRecovery(req, res) {
  try {
    res.json(await usersService.requestPasswordRecovery(req.body));
  } catch (error) {
    handleError(res, error);
  }
}

export async function resetPassword(req, res) {
  try {
    const result = await usersService.resetPassword(req.body);
    req.session.destroy(() => {});
    res.clearCookie('connect.sid');
    res.json(result);
  } catch (error) {
    handleError(res, error);
  }
}

export async function createCoordinatorInvitation(req, res) {
  try {
    res
      .status(201)
      .json(await usersService.createCoordinatorInvitation(req.user, req.body));
  } catch (error) {
    handleError(res, error);
  }
}
