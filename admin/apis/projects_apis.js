import * as service from '../services/projects_services.js';

function handleError(res, error) {
  const duplicate = error.name === 'SequelizeUniqueConstraintError';
  res.status(duplicate ? 409 : error.status || 500).json({
    error: duplicate
      ? 'La operación ya existe o entra en conflicto con otro registro.'
      : error.message || 'Error interno.',
    errors: error.errors && !Array.isArray(error.errors) ? error.errors : undefined,
  });
}

export async function listMyProjects(req, res) {
  try {
    const result = await service.listMyProjects(req.user.id, req.query.estado, req.user);
    res.status(200).json(result);
  } catch (error) {
    handleError(res, error);
  }
}

export async function getProjectById(req, res) {
  try {
    const result = await service.getProjectById(req.params.id, req.user);
    res.status(200).json(result);
  } catch (error) {
    handleError(res, error);
  }
}

export async function createProject(req, res) {
  try {
    const result = await service.createProject(req.user.id, req.body, req.user);
    res.status(201).json(result);
  } catch (error) {
    handleError(res, error);
  }
}

export async function updateProject(req, res) {
  try {
    const result = await service.updateProject(req.params.id, req.body, req.user);
    res.status(200).json(result);
  } catch (error) {
    handleError(res, error);
  }
}

export async function changeStatus(req, res) {
  try {
    const result = await service.changeStatus(req.params.id, req.body, req.user);
    res.status(200).json(result);
  } catch (error) {
    handleError(res, error);
  }
}

export async function addMember(req, res) {
  try {
    const result = await service.addMember(req.params.id, req.body, req.user);
    res.status(201).json(result);
  } catch (error) {
    handleError(res, error);
  }
}

export async function removeMember(req, res) {
  try {
    const result = await service.removeMember(
      req.params.id,
      req.params.studentId,
      req.user
    );
    res.status(200).json(result);
  } catch (error) {
    handleError(res, error);
  }
}

export async function setResponsible(req, res) {
  try {
    const result = await service.setResponsible(
      req.params.id,
      req.params.studentId,
      req.user
    );
    res.status(200).json(result);
  } catch (error) {
    handleError(res, error);
  }
}

export async function searchStudents(req, res) {
  try {
    const result = await service.searchStudents(req.query.q, req.user);
    res.status(200).json(result);
  } catch (error) {
    handleError(res, error);
  }
}
