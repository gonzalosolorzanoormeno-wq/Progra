import * as deliverablesRepo from '../repositories/deliverables_repositories.js';
import { getProjectWithAccess } from './project_access.js';

function validateDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }
  const date = new Date(value + 'T00:00:00Z');
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

function validateDeliverable(data, current = null) {
  const nombre = String(data.nombre ?? current?.nombre ?? '').trim();
  const descripcion = String(data.descripcion ?? current?.descripcion ?? '').trim();
  const fechaLimite = data.fecha_limite ?? current?.fecha_limite;
  const peso = Number(data.peso ?? current?.peso);
  const obligatorio = data.es_obligatorio ?? current?.es_obligatorio ?? true;

  if (nombre.length < 3 || nombre.length > 150) {
    throw { status: 400, message: 'El nombre debe tener entre 3 y 150 caracteres.' };
  }
  if (!validateDate(fechaLimite)) {
    throw { status: 400, message: 'Ingresa una fecha límite válida.' };
  }
  if (!Number.isInteger(peso) || peso < 1 || peso > 100) {
    throw { status: 400, message: 'El peso debe ser un entero entre 1 y 100.' };
  }
  if (typeof obligatorio !== 'boolean') {
    throw { status: 400, message: 'Indica si el entregable es obligatorio.' };
  }

  return {
    nombre,
    descripcion,
    fecha_limite: fechaLimite,
    peso,
    es_obligatorio: obligatorio,
  };
}

async function findAccessibleDeliverable(id, user, options = {}) {
  const deliverable = await deliverablesRepo.findById(id);
  if (!deliverable) {
    throw { status: 404, message: 'Entregable no encontrado.' };
  }
  await getProjectWithAccess(deliverable.project_id, user, options);
  return deliverable;
}

export async function listByProject(projectId, user) {
  await getProjectWithAccess(projectId, user);
  return deliverablesRepo.findByProject(projectId);
}

export async function getById(id, user) {
  return findAccessibleDeliverable(id, user);
}

export async function createPlanFromTemplate(projectId, { items }, user) {
  await getProjectWithAccess(projectId, user, { write: true, advisorOnly: true });
  if (!Array.isArray(items) || !items.length || items.length > 100) {
    throw {
      status: 400,
      message: 'La plantilla debe contener entre 1 y 100 entregables.',
    };
  }

  const validated = items.map((item, index) => ({
    ...validateDeliverable(item),
    orden: index + 1,
  }));
  if (validated.reduce((sum, item) => sum + item.peso, 0) !== 100) {
    throw {
      status: 400,
      message: 'Los pesos de la plantilla deben sumar exactamente 100%.',
    };
  }

  return deliverablesRepo.createPlanTransaction(projectId, validated, user);
}

export async function createDeliverable(projectId, data, user) {
  await getProjectWithAccess(projectId, user, { write: true, advisorOnly: true });
  return deliverablesRepo.saveDeliverableTransaction(
    projectId,
    null,
    validateDeliverable(data),
    user
  );
}

export async function updateDeliverable(id, data, user) {
  const current = await findAccessibleDeliverable(id, user, {
    write: true,
    advisorOnly: true,
  });
  return deliverablesRepo.saveDeliverableTransaction(
    current.project_id,
    current.id,
    validateDeliverable(data, current),
    user
  );
}

export async function deleteDeliverable(id, user) {
  const current = await findAccessibleDeliverable(id, user, {
    write: true,
    advisorOnly: true,
  });
  await deliverablesRepo.deleteDeliverableTransaction(
    current.project_id,
    current.id,
    user
  );
  return { message: 'Entregable eliminado correctamente.' };
}

export async function submitAdvance(
  deliverableId,
  { enlace_documento, descripcion },
  user
) {
  const deliverable = await findAccessibleDeliverable(deliverableId, user, {
    write: true,
  });
  if (user.rol !== 'estudiante') {
    throw { status: 403, message: 'Solo los integrantes pueden presentar avances.' };
  }

  let documentUrl;
  try {
    documentUrl = new URL(String(enlace_documento || '').trim());
  } catch {
    throw { status: 400, message: 'Ingresa un enlace válido al documento.' };
  }
  if (!['http:', 'https:'].includes(documentUrl.protocol)) {
    throw { status: 400, message: 'El enlace debe usar http:// o https://.' };
  }
  if (typeof descripcion !== 'string' || descripcion.trim().length < 20) {
    throw { status: 400, message: 'Describe el avance con al menos 20 caracteres.' };
  }

  const dateParts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Lima',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date());
  const dateValue = (type) => dateParts.find((part) => part.type === type).value;
  const fechaEntrega = [dateValue('year'), dateValue('month'), dateValue('day')].join(
    '-'
  );

  return deliverablesRepo.createSubmissionTransaction(
    deliverable.project_id,
    deliverable.id,
    {
      enlace_documento: documentUrl.href,
      descripcion: descripcion.trim(),
      fecha_entrega: fechaEntrega,
    },
    user
  );
}
