import * as service from '../services/reviews_services.js';

function handleError(res, error) {
  const duplicate = error.name === 'SequelizeUniqueConstraintError';
  res.status(duplicate ? 409 : error.status || 500).json({
    error: duplicate
      ? 'La operación ya existe o entra en conflicto con otro registro.'
      : error.message || 'Error interno.',
    errors: error.errors && !Array.isArray(error.errors) ? error.errors : undefined,
  });
}

export async function listPendingForAdvisor(req, res) {
  try {
    const result = await service.listPendingForAdvisor(req.user);
    res.status(200).json(result);
  } catch (error) {
    handleError(res, error);
  }
}

export async function getSubmissionDetail(req, res) {
  try {
    const result = await service.getSubmissionDetail(req.params.id, req.user);
    res.status(200).json(result);
  } catch (error) {
    handleError(res, error);
  }
}

export async function listComments(req, res) {
  try {
    const result = await service.listComments(req.params.id, req.user);
    res.status(200).json(result);
  } catch (error) {
    handleError(res, error);
  }
}

export async function addComment(req, res) {
  try {
    const result = await service.addComment(req.params.id, req.body, req.user);
    res.status(201).json(result);
  } catch (error) {
    handleError(res, error);
  }
}

export async function reviewSubmission(req, res) {
  try {
    const result = await service.reviewSubmission(req.params.id, req.body, req.user);
    res.status(200).json(result);
  } catch (error) {
    handleError(res, error);
  }
}
