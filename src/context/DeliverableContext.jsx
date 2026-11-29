import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { useAuth } from './AuthContext';
import { useData } from './DataContext';
import { useProjects } from './ProjectContext';
import { localDate, validateDeliverable, validationFailure } from '../helpers/validation';
import { apiFetch } from '../services/api';

const DeliverableContext = createContext();

const DELIVERABLE_STATUS_FROM_API = {
  pendiente: 'Pendiente',
  entregado: 'Entregado',
  entregado_con_retraso: 'Entregado con retraso',
  observado: 'Observado',
  aprobado: 'Aprobado',
};

function formatDateOnly(val) {
  if (!val) return '';
  const str = String(val);
  if (/^\d{4}-\d{2}-\d{2}/.test(str)) return str.slice(0, 10);
  const d = new Date(str);
  return Number.isNaN(d.getTime()) ? str : localDate(d);
}

function normalizeDeliverable(item, planId) {
  return {
    id: item.id,
    delivery_plan_id: item.delivery_plan_id ?? planId,
    name: item.nombre || '',
    description: item.descripcion || item.description || '',
    due_date: formatDateOnly(item.fecha_limite || item.due_date),
    weight: Number(item.peso ?? 0),
    required: item.es_obligatorio !== undefined ? Boolean(item.es_obligatorio) : true,
    position: Number(item.orden ?? item.position ?? 1),
    status: DELIVERABLE_STATUS_FROM_API[item.estado] || item.estado || 'Pendiente',
    _raw: item,
  };
}

function normalizeSubmission(sub, deliverableId) {
  return {
    id: sub.id,
    deliverable_id: sub.deliverable_id ?? deliverableId,
    student_id: sub.submitted_by ?? null,
    student: {
      names: sub.student?.user?.nombres || '',
      last_names: sub.student?.user?.apellidos || '',
    },
    version_number: Number(sub.version ?? 1),
    document_url: sub.enlace_documento || '',
    description: sub.descripcion || '',
    submitted_at: sub.created_at || sub.submitted_at || new Date().toISOString(),
    estado_revision: sub.desenlace || 'en_revision',
    observacion: sub.observacion || '',
    _raw: sub,
  };
}

export function DeliverableProvider({ children }) {
  const { deliveryPlanTemplates } = useData();
  const { currentStudent, currentAdvisor, currentUser } = useAuth();
  const { finalProjects, projectMembers } = useProjects();

  const [deliverableError, setDeliverableError] = useState('');
  const [deliveryPlans, setDeliveryPlans] = useState([]);
  const [deliverables, setDeliverables] = useState([]);
  const [advances, setAdvances] = useState([]);
  const [loadingDeliverables, setLoadingDeliverables] = useState(false);

  const syncProjectDeliverables = useCallback(
    async (projectId) => {
      if (!projectId || !currentUser) return;
      try {
        setDeliverableError('');
        const data = await apiFetch(`/api/projects/${projectId}/deliverables`);
        const planId = data?.id ?? Number(projectId);
        const rawItems = Array.isArray(data?.entregables)
          ? data.entregables
          : Array.isArray(data?.deliverables)
            ? data.deliverables
            : Array.isArray(data)
              ? data
              : [];

        const normalizedDelivs = rawItems.map((d, idx) => ({
          ...normalizeDeliverable(d, planId),
          position: d.orden ?? d.position ?? idx + 1,
        }));

        const planObj = {
          id: planId,
          final_project_id: Number(projectId),
          advisor_id:
            finalProjects.find((project) => project.id === Number(projectId))
              ?.advisor_id ?? null,
          template_id: data?.template_id ?? null,
          created_at: data?.created_at || new Date().toISOString(),
        };

        setDeliveryPlans((prev) => [
          ...prev.filter((p) => Number(p.final_project_id) !== Number(projectId)),
          ...(rawItems.length ? [planObj] : []),
        ]);

        const delivIds = new Set(normalizedDelivs.map((d) => Number(d.id)));
        setDeliverables((prev) => [
          ...prev.filter(
            (d) =>
              Number(d.delivery_plan_id) !== Number(planId) && !delivIds.has(Number(d.id))
          ),
          ...normalizedDelivs,
        ]);

        const flatSubs = rawItems.flatMap((item) => {
          return (item.submissions || []).map((submission) =>
            normalizeSubmission(submission, item.id)
          );
        });
        setAdvances((prev) => [
          ...prev.filter((a) => !delivIds.has(Number(a.deliverable_id))),
          ...flatSubs,
        ]);
      } catch (error) {
        setDeliverableError(error.message);
        throw error;
      }
    },
    [currentUser?.id, finalProjects]
  );

  const refreshAllDeliverables = useCallback(async () => {
    if (!currentUser) {
      setDeliveryPlans([]);
      setDeliverables([]);
      setAdvances([]);
      return;
    }
    if (!finalProjects.length) return;

    setLoadingDeliverables(true);
    try {
      await Promise.all(finalProjects.map((p) => syncProjectDeliverables(p.id)));
    } catch (error) {
      setDeliverableError(error.message);
    } finally {
      setLoadingDeliverables(false);
    }
  }, [currentUser, finalProjects, syncProjectDeliverables]);

  useEffect(() => {
    refreshAllDeliverables();
  }, [refreshAllDeliverables]);

  function canDefinePlan(projectId) {
    const project = finalProjects.find((item) => item.id === Number(projectId));
    if (!currentAdvisor || !project) return false;
    return (
      project.status === 'En desarrollo' &&
      Number(project.advisor_id) === Number(currentAdvisor.id)
    );
  }

  function canSubmitToProject(projectId) {
    return Boolean(
      currentStudent &&
        finalProjects.some(
          (item) => item.id === Number(projectId) && item.status === 'En desarrollo'
        ) &&
        projectMembers.some(
          (item) =>
            item.final_project_id === Number(projectId) &&
            item.student_id === currentStudent.id
        )
    );
  }

  function getPlanByProject(projectId) {
    return (
      deliveryPlans.find((item) => Number(item.final_project_id) === Number(projectId)) ||
      null
    );
  }

  function getDeliverablesByProject(projectId) {
    const plan = getPlanByProject(projectId);
    if (!plan) return [];
    return deliverables
      .filter((item) => Number(item.delivery_plan_id) === Number(plan.id))
      .sort((a, b) => a.due_date.localeCompare(b.due_date) || a.position - b.position);
  }

  async function createPlanFromTemplate(projectId, advisorId, templateId = 1) {
    if (!canDefinePlan(projectId) || Number(currentAdvisor?.id) !== Number(advisorId)) {
      return {
        ok: false,
        message: 'Solo el asesor activo puede definir el plan de este trabajo.',
      };
    }

    const template = deliveryPlanTemplates.find((item) => item.id === Number(templateId));
    if (!template) {
      return {
        ok: false,
        type: 'template-not-found',
        message: 'Plantilla no encontrada.',
      };
    }

    const startDate = new Date();
    startDate.setDate(startDate.getDate() + 14);

    const items = template.items.map((item, index) => {
      const dueDate = new Date(startDate);
      dueDate.setDate(dueDate.getDate() + index * 18);
      return {
        nombre: item.name,
        es_obligatorio: item.required ?? true,
        descripcion: item.description || '',
        fecha_limite: localDate(dueDate),
        peso: Number(item.weight),
        orden: index + 1,
      };
    });

    try {
      const res = await apiFetch(`/api/projects/${projectId}/deliverables/plan`, {
        method: 'POST',
        body: JSON.stringify({
          project_id: Number(projectId),
          items,
        }),
      });
      await syncProjectDeliverables(projectId);
      return { ok: true, planId: res?.id ?? Number(projectId) };
    } catch (err) {
      return {
        ok: false,
        message: err.message || 'No se pudo crear el plan desde la plantilla.',
      };
    }
  }

  async function saveDeliverable(projectId, values, deliverableId = null) {
    if (!canDefinePlan(projectId)) {
      return { ok: false, message: 'Solo el asesor activo puede modificar este plan.' };
    }

    const errors = validateDeliverable(values);
    if (Object.keys(errors).length) return validationFailure(errors);

    const weight = Number(values.weight);
    if (!values.name?.trim() || !values.due_date || weight <= 0) {
      return { ok: false, message: 'Completa nombre, fecha y peso.' };
    }

    const projectDeliverables = getDeliverablesByProject(projectId);
    const otherWeight = projectDeliverables
      .filter((item) => Number(item.id) !== Number(deliverableId))
      .reduce((sum, item) => sum + Number(item.weight), 0);

    if (otherWeight + weight > 100) {
      return {
        ok: false,
        type: 'weight-over',
        total: otherWeight + weight,
      };
    }

    const payload = {
      project_id: Number(projectId),
      nombre: values.name.trim(),
      es_obligatorio: values.required ?? true,
      descripcion: values.description?.trim() || '',
      fecha_limite: values.due_date,
      peso: weight,
    };

    try {
      if (deliverableId) {
        await apiFetch(`/api/deliverables/${deliverableId}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
      } else {
        await apiFetch(`/api/projects/${projectId}/deliverables`, {
          method: 'POST',
          body: JSON.stringify({
            ...payload,
            orden: projectDeliverables.length + 1,
          }),
        });
      }
      await syncProjectDeliverables(projectId);
      return { ok: true };
    } catch (err) {
      return { ok: false, message: err.message || 'No se pudo guardar el entregable.' };
    }
  }

  async function deleteDeliverable(deliverableId) {
    const deliverable = deliverables.find(
      (item) => Number(item.id) === Number(deliverableId)
    );
    const plan = deliveryPlans.find(
      (item) => Number(item.id) === Number(deliverable?.delivery_plan_id)
    );

    if (!plan || !canDefinePlan(plan.final_project_id)) {
      return { ok: false, message: 'No puedes modificar este plan.' };
    }

    try {
      await apiFetch(`/api/deliverables/${deliverableId}`, {
        method: 'DELETE',
      });
      await syncProjectDeliverables(plan.final_project_id);
      return { ok: true };
    } catch (err) {
      const msg = err.message || 'No se pudo eliminar el entregable.';
      if (
        msg.toLowerCase().includes('avance') ||
        msg.toLowerCase().includes('envío') ||
        msg.toLowerCase().includes('envio')
      ) {
        return { ok: false, type: 'has-advances', message: msg };
      }
      if (msg.toLowerCase().includes('aprobado')) {
        return { ok: false, type: 'approved', message: msg };
      }
      return { ok: false, message: msg };
    }
  }

  function getAdvancesByDeliverable(deliverableId) {
    return advances
      .filter((item) => Number(item.deliverable_id) === Number(deliverableId))
      .sort((a, b) => b.version_number - a.version_number);
  }

  async function submitAdvance(deliverableId, documentUrl, description) {
    const deliverable = deliverables.find(
      (item) => Number(item.id) === Number(deliverableId)
    );
    if (!deliverable) {
      return { ok: false, message: 'Entregable no encontrado.' };
    }

    const plan = deliveryPlans.find(
      (item) => Number(item.id) === Number(deliverable.delivery_plan_id)
    );
    if (!plan || !canSubmitToProject(plan.final_project_id)) {
      return {
        ok: false,
        message:
          'Solo los integrantes pueden presentar avances de un trabajo en desarrollo.',
      };
    }

    const total = getDeliverablesByProject(plan.final_project_id).reduce(
      (sum, item) => sum + Number(item.weight),
      0
    );
    if (Math.abs(total - 100) > 0.000001) {
      return {
        ok: false,
        message:
          'El asesor debe completar los pesos del plan hasta 100% antes de recibir avances.',
      };
    }

    const errors = {};
    try {
      const url = new URL(documentUrl.trim());
      if (!['http:', 'https:'].includes(url.protocol)) {
        errors.document_url = 'Usa un enlace http:// o https:// válido.';
      }
    } catch {
      errors.document_url = 'Ingresa un enlace válido al documento.';
    }
    if (description.trim().length < 20) {
      errors.description = 'Describe el avance con al menos 20 caracteres.';
    }
    if (Object.keys(errors).length) return validationFailure(errors);

    try {
      const created = await apiFetch(`/api/deliverables/${deliverableId}/submissions`, {
        method: 'POST',
        body: JSON.stringify({
          deliverable_id: Number(deliverableId),
          enlace_documento: documentUrl.trim(),
          descripcion: description.trim(),
        }),
      });
      await syncProjectDeliverables(plan.final_project_id);
      const late = localDate() > deliverable.due_date;
      return {
        ok: true,
        late,
        advance: normalizeSubmission(created, deliverable.id),
      };
    } catch (err) {
      return { ok: false, message: err.message || 'No se pudo enviar el avance.' };
    }
  }

  function getProjectProgress(projectId) {
    const projectDeliverables = getDeliverablesByProject(projectId);
    if (!projectDeliverables.length) return 0;
    return projectDeliverables
      .filter((item) => item.status === 'Aprobado')
      .reduce((sum, item) => sum + Number(item.weight), 0);
  }

  const value = {
    deliveryPlanTemplates,
    deliveryPlans,
    deliverables,
    advances,
    loadingDeliverables,
    deliverableError,
    refreshAllDeliverables,
    syncProjectDeliverables,
    getPlanByProject,
    getDeliverablesByProject,
    createPlanFromTemplate,
    saveDeliverable,
    deleteDeliverable,
    getAdvancesByDeliverable,
    submitAdvance,
    getProjectProgress,
    canDefinePlan,
    canSubmitToProject,
  };

  return (
    <DeliverableContext.Provider value={value}>{children}</DeliverableContext.Provider>
  );
}

export function useDeliverables() {
  return useContext(DeliverableContext);
}
