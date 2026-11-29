import * as service from '../services/deliverables_services.js';

function handleError(res, error) {
  res.status(error.status || 500).json({
    error: error.message || 'Error interno del servidor.',
  });
}

export async function listByProject(req, res) {
  try {
    const data = await service.listByProject(req.params.projectId, req.user);
    res.status(200).json(data);
  } catch (error) {
    handleError(res, error);
  }
}

export async function getById(req, res) {
  try {
    const data = await service.getById(req.params.id, req.user);
    res.status(200).json(data);
  } catch (error) {
    handleError(res, error);
  }
}

export async function createPlanFromTemplate(req, res) {
  try {
    const data = await service.createPlanFromTemplate(
      req.params.projectId,
      req.body,
      req.user
    );
    res.status(201).json(data);
  } catch (error) {
    handleError(res, error);
  }
}

export async function createDeliverable(req, res) {
  try {
    const data = await service.createDeliverable(
      req.params.projectId,
      req.body,
      req.user
    );
    res.status(201).json(data);
  } catch (error) {
    handleError(res, error);
  }
}

export async function updateDeliverable(req, res) {
  try {
    const data = await service.updateDeliverable(req.params.id, req.body, req.user);
    res.status(200).json(data);
  } catch (error) {
    handleError(res, error);
  }
}

export async function deleteDeliverable(req, res) {
  try {
    const data = await service.deleteDeliverable(req.params.id, req.user);
    res.status(200).json(data);
  } catch (error) {
    handleError(res, error);
  }
}

export async function submitAdvance(req, res) {
  try {
    const data = await service.submitAdvance(req.params.id, req.body, req.user);
    res.status(201).json(data);
  } catch (error) {
    handleError(res, error);
  }
}
