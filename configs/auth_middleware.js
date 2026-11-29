import { findAuthenticationUser } from '../admin/repositories/users_repositories.js';

// La sesión se guarda en el servidor, igual que en la plantilla del profesor.
export async function requireAuth(req, res, next) {
  if (!req.session?.user?.id) {
    return res.status(401).json({ error: 'Debes iniciar sesión.' });
  }

  try {
    const user = await findAuthenticationUser(req.session.user.id);

    if (!user || user.estado !== 'activo') {
      req.session.destroy(() => {});
      return res
        .status(403)
        .json({ error: 'La cuenta está bloqueada o no está activa.' });
    }

    req.user = { id: user.id, correo: user.correo, rol: user.rol };
    next();
  } catch (error) {
    next(error);
  }
}

export function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.rol)) {
      return res.status(403).json({ error: 'No tienes permisos para esta acción.' });
    }
    next();
  };
}
