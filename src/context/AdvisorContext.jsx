import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { useAuth } from './AuthContext';
import { useData } from './DataContext';
import { useProjects } from './ProjectContext';
import { apiFetch } from '../services/api';

const AdvisorContext = createContext();

const REQUEST_STATUS_FROM_API = {
  pendiente: 'Pendiente',
  aceptada: 'Aceptada',
  rechazada: 'Rechazada',
  retirada: 'Retirada',
  terminada: 'Terminada',
};

function splitFullName(fullName = '') {
  const parts = String(fullName).trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return { names: '', last_names: '' };
  if (parts.length === 1) return { names: parts[0], last_names: '' };
  const half = Math.ceil(parts.length / 2);
  return {
    names: parts.slice(0, half).join(' '),
    last_names: parts.slice(half).join(' '),
  };
}

function normalizeAdvisor(apiAdvisor, { researchLines = [], departments = [] }) {
  if (!apiAdvisor) return null;
  const user = apiAdvisor.user || {};
  const lines = Array.isArray(apiAdvisor.lineas)
    ? apiAdvisor.lineas
    : (apiAdvisor.lines || []).map((l) => l.linea_investigacion || l);

  const research_line_ids = lines
    .map(
      (lineName) =>
        researchLines.find((r) => r.name.toLowerCase() === String(lineName).toLowerCase())
          ?.id
    )
    .filter(Boolean);

  const matchedDept = departments.find(
    (d) => d.name.toLowerCase() === String(apiAdvisor.departamento || '').toLowerCase()
  );

  const { names, last_names } = user.nombres
    ? { names: user.nombres, last_names: user.apellidos || '' }
    : splitFullName(apiAdvisor.nombre || '');

  return {
    id: apiAdvisor.user_id ?? apiAdvisor.id,
    names,
    last_names,
    email: user.correo || apiAdvisor.correo || '',
    academic_degree: apiAdvisor.grado_academico || 'Magíster',
    department_id: matchedDept ? matchedDept.id : apiAdvisor.departamento,
    department: apiAdvisor.departamento || '',
    experience: apiAdvisor.experiencia || '',
    max_capacity: Number(apiAdvisor.cupo_maximo ?? 5),
    cupos_ocupados: Number(apiAdvisor.cupos_ocupados ?? 0),
    cupos_disponibles:
      apiAdvisor.cupos_disponibles !== undefined
        ? Number(apiAdvisor.cupos_disponibles)
        : undefined,
    research_line_ids,
    lines,
    active_projects: Array.isArray(apiAdvisor.projects) ? apiAdvisor.projects : [],
    metrics: {
      total_advised: Array.isArray(apiAdvisor.projects) ? apiAdvisor.projects.length : 0,
      completed: 0,
      review_time: '-',
      jury_count: 0,
    },
  };
}

function normalizeRequest(apiReq) {
  if (!apiReq) return null;
  return {
    id: apiReq.id,
    final_project_id: apiReq.project_id,
    advisor_id: apiReq.advisor_id,
    requested_by_student_id:
      apiReq.project?.members?.find((member) => member.es_responsable)?.student_id ||
      null,
    message: apiReq.mensaje_sustento || '',
    status: REQUEST_STATUS_FROM_API[apiReq.estado] || apiReq.estado,
    response_reason: apiReq.motivo_resolucion || '',
    requested_at: apiReq.created_at || new Date().toISOString(),
    answered_at: apiReq.resolved_at || null,
    project: apiReq.project || null,
    advisor: apiReq.advisor || null,
  };
}

export function AdvisorProvider({ children }) {
  const { researchLines } = useData();
  const {
    refreshCurrentUser,
    currentStudent,
    currentAdvisor,
    currentUser,
    getDepartmentName,
    departments,
    academicDegrees,
  } = useAuth();
  const { finalProjects, getCurrentProject, getResearchLineName, refreshProjects } =
    useProjects();

  const [advisorError, setAdvisorError] = useState('');
  const [advisors, setAdvisors] = useState([]);
  const [advisorRequests, setAdvisorRequests] = useState([]);
  const [loadingAdvisors, setLoadingAdvisors] = useState(false);

  const refreshAdvisors = useCallback(async () => {
    setLoadingAdvisors(true);
    try {
      setAdvisorError('');
      const list = await apiFetch('/api/advisors');
      const arr = Array.isArray(list) ? list : [];
      setAdvisors(
        arr.map((item) => normalizeAdvisor(item, { researchLines, departments }))
      );
    } catch (error) {
      setAdvisorError(error.message);
    } finally {
      setLoadingAdvisors(false);
    }
  }, [researchLines, departments]);

  const refreshRequests = useCallback(async () => {
    if (!currentUser) {
      setAdvisorRequests([]);
      return;
    }
    try {
      setAdvisorError('');
      const list = await apiFetch('/api/advisory-requests');
      const arr = Array.isArray(list) ? list : [];
      setAdvisorRequests(arr.map(normalizeRequest));
    } catch (error) {
      setAdvisorError(error.message);
    }
  }, [currentUser]);

  useEffect(() => {
    refreshAdvisors();
  }, [refreshAdvisors]);

  useEffect(() => {
    refreshRequests();
  }, [refreshRequests]);

  const advisorships = advisorRequests
    .filter((request) => ['Aceptada', 'Terminada'].includes(request.status))
    .map((request) => {
      const project = finalProjects.find((item) => item.id === request.final_project_id);
      const active =
        request.status === 'Aceptada' &&
        project?.advisor_id === request.advisor_id &&
        project?.status === 'En desarrollo';
      return {
        id: request.id,
        final_project_id: request.final_project_id,
        advisor_id: request.advisor_id,
        advisor_request_id: request.id,
        start_date: request.answered_at || request.requested_at,
        end_date: active ? null : request.answered_at,
        end_reason: active ? '' : request.response_reason,
        project: request.project,
      };
    });

  function getActiveAdvisorshipByProject(projectId) {
    return (
      advisorships.find(
        (item) => item.final_project_id === Number(projectId) && item.end_date === null
      ) || null
    );
  }

  function getAdvisorActiveCount(advisorId) {
    return (
      advisors.find((item) => Number(item.id) === Number(advisorId))?.cupos_ocupados || 0
    );
  }

  function getAvailableCapacity(advisorId) {
    const advisor = advisors.find((item) => Number(item.id) === Number(advisorId));
    return advisor ? Math.max(advisor.max_capacity - advisor.cupos_ocupados, 0) : 0;
  }

  async function updateAdvisor(advisorId, values) {
    if (!currentAdvisor || Number(currentAdvisor.id) !== Number(advisorId)) {
      return { ok: false, message: 'Solo puedes editar tu ficha.' };
    }

    const errors = {};
    if (!departments.some((item) => item.id === Number(values.department_id))) {
      errors.department_id = 'Selecciona un departamento válido.';
    }
    if (!academicDegrees.includes(values.academic_degree)) {
      errors.academic_degree = 'Selecciona un grado académico válido.';
    }
    if (!values.experience?.trim()) {
      errors.experience = 'Describe tu experiencia.';
    }
    if (
      !String(values.max_capacity ?? '').trim() ||
      !Number.isInteger(Number(values.max_capacity)) ||
      Number(values.max_capacity) < getAdvisorActiveCount(advisorId)
    ) {
      errors.max_capacity = 'Ingresa un cupo entero que cubra tus asesorías activas.';
    }
    if (
      !Array.isArray(values.research_line_ids) ||
      !values.research_line_ids.length ||
      values.research_line_ids.length > 3 ||
      values.research_line_ids.some(
        (id) => !researchLines.some((item) => item.id === Number(id))
      )
    ) {
      errors.research_line_ids = 'Selecciona entre una y tres líneas válidas.';
    }

    if (Object.keys(errors).length) {
      return { ok: false, errors, message: 'Revisa los campos señalados.' };
    }

    const lineas = values.research_line_ids
      .map((id) => getResearchLineName(id))
      .filter(Boolean);

    try {
      await apiFetch('/api/advisors/me', {
        method: 'PUT',
        body: JSON.stringify({
          grado_academico: values.academic_degree,
          departamento: getDepartmentName(values.department_id),
          experiencia: values.experience.trim(),
          cupo_maximo: Number(values.max_capacity),
          lineas,
        }),
      });
      await Promise.all([refreshAdvisors(), refreshCurrentUser()]);
      return { ok: true };
    } catch (err) {
      return { ok: false, message: err.message || 'No se pudo actualizar la ficha.' };
    }
  }

  async function createAdvisorRequest(finalProjectId, advisorId, message) {
    if (!currentStudent) {
      return {
        ok: false,
        type: 'forbidden',
        message: 'Debes iniciar sesión como estudiante.',
      };
    }

    const trimmed = (message || '').trim();
    if (!trimmed || trimmed.length < 15) {
      return {
        ok: false,
        type: 'message-short',
        message: 'Escribe un sustento de al menos 15 caracteres.',
      };
    }

    try {
      const created = await apiFetch('/api/advisory-requests', {
        method: 'POST',
        body: JSON.stringify({
          project_id: Number(finalProjectId),
          advisor_id: Number(advisorId),
          mensaje_sustento: trimmed,
        }),
      });
      await Promise.all([refreshRequests(), refreshAdvisors()]);
      return { ok: true, request: normalizeRequest(created) };
    } catch (err) {
      const msg = err.message || 'No se pudo enviar la solicitud.';
      if (msg.toLowerCase().includes('pendiente')) {
        return { ok: false, type: 'active-request', message: msg };
      }
      if (msg.toLowerCase().includes('cupo')) {
        return { ok: false, type: 'no-capacity', message: msg };
      }
      return { ok: false, message: msg };
    }
  }

  async function acceptAdvisorRequest(requestId) {
    try {
      await apiFetch(`/api/advisory-requests/${requestId}/respond`, {
        method: 'PATCH',
        body: JSON.stringify({ accion: 'aceptar' }),
      });
      await Promise.all([refreshRequests(), refreshAdvisors(), refreshProjects()]);
      return { ok: true };
    } catch (err) {
      const msg = err.message || 'No se pudo aceptar la solicitud.';
      if (msg.toLowerCase().includes('cupo')) {
        return { ok: false, type: 'no-capacity', message: msg };
      }
      return { ok: false, message: msg };
    }
  }

  async function rejectAdvisorRequest(requestId, reason) {
    if (!reason?.trim() || reason.trim().length < 10) {
      return { ok: false, message: 'El motivo debe tener al menos 10 caracteres.' };
    }

    try {
      await apiFetch(`/api/advisory-requests/${requestId}/respond`, {
        method: 'PATCH',
        body: JSON.stringify({ accion: 'rechazar', motivo: reason.trim() }),
      });
      await refreshRequests();
      return { ok: true };
    } catch (err) {
      return { ok: false, message: err.message || 'No se pudo rechazar la solicitud.' };
    }
  }

  async function finishAdvisorship(advisorshipId, reason) {
    if (!reason?.trim() || reason.trim().length < 10) {
      return { ok: false, message: 'El motivo debe tener al menos diez caracteres.' };
    }
    try {
      await apiFetch(`/api/advisory-requests/${advisorshipId}/finish`, {
        method: 'PATCH',
        body: JSON.stringify({ motivo: reason.trim() }),
      });
      await Promise.all([refreshRequests(), refreshAdvisors(), refreshProjects()]);
      return { ok: true };
    } catch (error) {
      return { ok: false, message: error.message };
    }
  }

  const value = {
    researchLines,
    advisors,
    currentAdvisor,
    advisorRequests,
    advisorships,
    loadingAdvisors,
    advisorError,
    refreshAdvisors,
    refreshRequests,
    getCurrentProject,
    getResearchLineName,
    getDepartmentName,
    getActiveAdvisorshipByProject,
    getAdvisorActiveCount,
    getAvailableCapacity,
    updateAdvisor,
    createAdvisorRequest,
    acceptAdvisorRequest,
    rejectAdvisorRequest,
    finishAdvisorship,
  };

  return <AdvisorContext.Provider value={value}>{children}</AdvisorContext.Provider>;
}

export function useAdvisors() {
  return useContext(AdvisorContext);
}
