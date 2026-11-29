import * as service from '../services/advisors_services.js';

function handleError(res, error) {
  const duplicate = error.name === 'SequelizeUniqueConstraintError';
  res.status(duplicate ? 409 : error.status || 500).json({
    error: duplicate
      ? 'La operación ya existe o entra en conflicto con otro registro.'
      : error.message || 'Error interno.',
    errors: error.errors && !Array.isArray(error.errors) ? error.errors : undefined,
  });
}

export async function listAdvisors(req, res) {
  try {
    const result = await service.listAdvisors(req.query);
    res.status(200).json(result);
  } catch (error) {
    handleError(res, error);
  }
}

export async function getAdvisorById(req, res) {
  try {
    const result = await service.getAdvisorById(req.params.id);
    res.status(200).json(result);
  } catch (error) {
    handleError(res, error);
  }
}

export async function updateMyProfile(req, res) {
  try {
    const result = await service.updateMyProfile(req.user.id, req.body);
    res.status(200).json(result);
  } catch (error) {
    handleError(res, error);
  }
}

export async function sendRequest(req, res) {
  try {
    const result = await service.sendRequest(req.user.id, req.body, req.user);
    res.status(201).json(result);
  } catch (error) {
    handleError(res, error);
  }
}

export async function listRequests(req, res) {
  try {
    const result = await service.listRequests(req.user, req.query.estado);
    res.status(200).json(result);
  } catch (error) {
    handleError(res, error);
  }
}

export async function respondRequest(req, res) {
  try {
    const result = await service.respondRequest(req.user.id, req.params.id, req.body);
    res.status(200).json(result);
  } catch (error) {
    handleError(res, error);
  }
}

export async function withdrawRequest(req, res) {
  try {
    const result = await service.withdrawRequest(req.user.id, req.params.id, req.user);
    res.status(200).json(result);
  } catch (error) {
    handleError(res, error);
  }
}

export async function finishAdvisorship(req, res) {
  try {
    const result = await service.finishAdvisorship(req.params.id, req.body, req.user);
    res.status(200).json(result);
  } catch (error) {
    handleError(res, error);
  }
}
