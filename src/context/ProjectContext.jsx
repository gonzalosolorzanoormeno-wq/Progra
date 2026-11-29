import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { useAuth } from './AuthContext';
import { useData } from './DataContext';
import { validateProject, validationFailure } from '../helpers/validation';
import { apiFetch } from '../services/api';

const ProjectContext = createContext();

const STATUS_FROM_API = {
  propuesta: 'Propuesta',
  en_desarrollo: 'En desarrollo',
  concluido: 'Concluido',
  desistido: 'Desistido',
};

const STATUS_TO_API = {
  Propuesta: 'propuesta',
  'En desarrollo': 'en_desarrollo',
  Concluido: 'concluido',
  Desistido: 'desistido',
};

function normalizeProject(apiProject, researchLines = []) {
  if (!apiProject) return null;
  const matchedLine = researchLines.find(
    (item) =>
      item.name.toLowerCase() ===
      String(apiProject.linea_investigacion || '').toLowerCase()
  );
  const members = apiProject.members || [];
  const responsibleMember = members.find((m) => m.es_responsable);

  return {
    id: apiProject.id,
    code: apiProject.codigo,
    title: apiProject.titulo,
    summary: apiProject.resumen,
    objectives: apiProject.objetivos,
    keywords: Array.isArray(apiProject.palabras_clave)
      ? apiProject.palabras_clave
      : String(apiProject.palabras_clave || '')
          .split(',')
          .map((word) => word.trim())
          .filter(Boolean),
    research_line_id: matchedLine ? matchedLine.id : apiProject.linea_investigacion,
    research_line: apiProject.linea_investigacion,
    status: STATUS_FROM_API[apiProject.estado] || apiProject.estado,
    status_reason: apiProject.motivo_estado || '',
    advisor_id: apiProject.advisor_id ?? null,
    responsible_student_id: responsibleMember ? responsibleMember.student_id : null,
    created_at: apiProject.created_at,
    _raw: apiProject,
  };
}

function normalizeMembers(apiProject, students = []) {
  if (!apiProject?.members) return [];
  return apiProject.members.map((m) => {
    const studentUser = m.student?.user;
    const matchedStudent =
      students.find((s) => s.id === m.student_id) ||
      (studentUser
        ? {
            id: m.student_id,
            code: m.student?.codigo_alumno || '',
            names: studentUser.nombres || '',
            last_names: studentUser.apellidos || '',
            email: studentUser.correo || '',
          }
        : null);

    return {
      id: m.id,
      final_project_id: apiProject.id,
      student_id: m.student_id,
      responsible: Boolean(m.es_responsable),
      student: matchedStudent,
    };
  });
}

export function ProjectProvider({ children }) {
  const { researchLines, semester } = useData();
  const { students, currentUser, currentStudent } = useAuth();

  const [projectError, setProjectError] = useState('');
  const [finalProjects, setFinalProjects] = useState([]);
  const [projectMembers, setProjectMembers] = useState([]);
  const [loadingProjects, setLoadingProjects] = useState(false);

  const refreshProjects = useCallback(async () => {
    if (!currentUser) {
      setFinalProjects([]);
      setProjectMembers([]);
      return [];
    }

    setLoadingProjects(true);
    try {
      setProjectError('');
      const list = await apiFetch('/api/projects');
      const arr = Array.isArray(list) ? list : [];
      const normalizedProjects = arr.map((p) => normalizeProject(p, researchLines));
      const normalizedMembers = arr.flatMap((p) => normalizeMembers(p, students));

      setFinalProjects(normalizedProjects);
      setProjectMembers(normalizedMembers);
      return normalizedProjects;
    } catch (error) {
      setProjectError(error.message);
      return [];
    } finally {
      setLoadingProjects(false);
    }
  }, [currentUser, researchLines, students]);

  useEffect(() => {
    refreshProjects();
  }, [refreshProjects]);

  function getResearchLineName(id) {
    return researchLines.find((item) => item.id === Number(id))?.name || String(id || '');
  }

  function getProjectMembers(projectId) {
    return projectMembers
      .filter((item) => item.final_project_id === Number(projectId))
      .map((member) => ({
        ...member,
        student: member.student || students.find((item) => item.id === member.student_id),
      }))
      .filter((item) => item.student);
  }

  function getStudentProjects(studentId, onlyCurrent = false) {
    const projectIds = projectMembers
      .filter((item) => item.student_id === Number(studentId))
      .map((item) => item.final_project_id);

    return finalProjects.filter((project) => {
      const belongsToStudent = projectIds.includes(project.id);
      const isCurrent = ['Propuesta', 'En desarrollo'].includes(project.status);
      return belongsToStudent && (!onlyCurrent || isCurrent);
    });
  }

  function getCurrentProject(studentId = currentStudent?.id) {
    if (!studentId) return null;
    return getStudentProjects(studentId, true)[0] || null;
  }

  function canAccessProject(projectId) {
    return Boolean(
      currentStudent &&
        projectMembers.some(
          (item) =>
            item.final_project_id === Number(projectId) &&
            item.student_id === currentStudent.id
        )
    );
  }

  function canManageProject(projectId) {
    const project = finalProjects.find((item) => item.id === Number(projectId));
    return (
      canAccessProject(projectId) &&
      ['Propuesta', 'En desarrollo'].includes(project?.status) &&
      projectMembers.some(
        (item) =>
          item.final_project_id === project.id &&
          item.student_id === currentStudent.id &&
          item.responsible
      )
    );
  }

  async function saveProject(values, projectId = null) {
    if (!currentStudent) {
      return { ok: false, message: 'No hay estudiante autenticado.' };
    }
    const errors = validateProject(values, researchLines);
    if (Object.keys(errors).length) return validationFailure(errors);

    const payload = {
      titulo: values.title.trim(),
      resumen: values.summary.trim(),
      objetivos: values.objectives.trim(),
      linea_investigacion: getResearchLineName(values.research_line_id),
      palabras_clave: Array.isArray(values.keywords) ? values.keywords : [],
      semestre: semester,
    };

    try {
      if (projectId) {
        const updated = await apiFetch(`/api/projects/${projectId}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
        await refreshProjects();
        return { ok: true, id: updated?.id || projectId };
      }

      const created = await apiFetch('/api/projects', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      await refreshProjects();
      return { ok: true, id: created?.id };
    } catch (err) {
      return {
        ok: false,
        message: err.message || 'No se pudo guardar el trabajo.',
        errors: err.errors || {},
      };
    }
  }

  async function addProjectMember(projectId, studentIdOrCode) {
    if (!studentIdOrCode) {
      return { ok: false, message: 'Ingresa el código o ID del estudiante.' };
    }

    const body =
      typeof studentIdOrCode === 'number'
        ? { student_id: studentIdOrCode }
        : { codigo_alumno: String(studentIdOrCode).trim() };

    try {
      await apiFetch(`/api/projects/${projectId}/members`, {
        method: 'POST',
        body: JSON.stringify(body),
      });
      await refreshProjects();
      return { ok: true };
    } catch (err) {
      return { ok: false, message: err.message || 'No se pudo agregar al integrante.' };
    }
  }

  async function removeProjectMember(projectId, studentId) {
    try {
      await apiFetch(`/api/projects/${projectId}/members/${studentId}`, {
        method: 'DELETE',
      });
      await refreshProjects();
      return { ok: true };
    } catch (err) {
      return { ok: false, message: err.message || 'No se pudo retirar al integrante.' };
    }
  }

  async function setResponsible(projectId, studentId) {
    try {
      await apiFetch(`/api/projects/${projectId}/responsible/${studentId}`, {
        method: 'PATCH',
        body: JSON.stringify({ student_id: Number(studentId) }),
      });
      await refreshProjects();
      return { ok: true };
    } catch (err) {
      return {
        ok: false,
        message: err.message || 'No se pudo transferir la responsabilidad.',
      };
    }
  }

  async function changeProjectStatus(projectId, status, reason) {
    const apiStatus = STATUS_TO_API[status] || status;
    try {
      await apiFetch(`/api/projects/${projectId}/status`, {
        method: 'PATCH',
        body: JSON.stringify({
          estado: apiStatus,
          motivo: reason?.trim() || '',
        }),
      });
      await refreshProjects();
      return { ok: true };
    } catch (err) {
      return {
        ok: false,
        message: err.message || 'No se pudo cambiar el estado del trabajo.',
      };
    }
  }

  const value = {
    researchLines,
    finalProjects,
    projectMembers,
    loadingProjects,
    projectError,
    refreshProjects,
    getResearchLineName,
    getProjectMembers,
    getStudentProjects,
    getCurrentProject,
    canAccessProject,
    canManageProject,
    saveProject,
    addProjectMember,
    removeProjectMember,
    setResponsible,
    changeProjectStatus,
  };

  return <ProjectContext.Provider value={value}>{children}</ProjectContext.Provider>;
}

export function useProjects() {
  return useContext(ProjectContext);
}
