import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { useData } from './DataContext';
import {
  validateAccount,
  validateRegistration,
  validationFailure,
} from '../helpers/validation';
import { apiFetch } from '../services/api';

const AuthContext = createContext();
const EMPTY_LIST = [];
const ROLE_MAP = {
  estudiante: 'student',
  asesor: 'advisor',
  coordinador: 'coordinator',
};

function normalizeApiUser(
  apiUser,
  { careers = [], departments = [], researchLines = [], semester = '' }
) {
  if (!apiUser) {
    return { currentUser: null, currentStudent: null, currentAdvisor: null };
  }

  const role = ROLE_MAP[apiUser.rol] || apiUser.rol;
  const studentData = apiUser.student || null;
  const advisorData = apiUser.advisor || null;

  const currentUser = {
    id: apiUser.id,
    email: apiUser.correo,
    names: apiUser.nombres,
    last_names: apiUser.apellidos,
    telefono: apiUser.telefono || '',
    role,
    active: apiUser.estado !== 'bloqueado',
    student_id: studentData ? apiUser.id : null,
    advisor_id: advisorData ? apiUser.id : null,
  };

  const matchedCareer = studentData
    ? careers.find(
        (c) => c.name.toLowerCase() === String(studentData.carrera || '').toLowerCase()
      )
    : null;

  const currentStudent = studentData
    ? {
        id: apiUser.id,
        code: studentData.codigo_alumno,
        names: apiUser.nombres,
        last_names: apiUser.apellidos,
        email: apiUser.correo,
        career_id: matchedCareer ? matchedCareer.id : studentData.carrera,
        career: studentData.carrera,
        cycle: Number(studentData.ciclo) || studentData.ciclo,
        semester,
      }
    : null;

  const matchedDept = advisorData
    ? departments.find(
        (d) =>
          d.name.toLowerCase() === String(advisorData.departamento || '').toLowerCase()
      )
    : null;

  const currentAdvisor = advisorData
    ? {
        id: apiUser.id,
        names: apiUser.nombres,
        last_names: apiUser.apellidos,
        email: apiUser.correo,
        academic_degree: advisorData.grado_academico,
        department_id: matchedDept ? matchedDept.id : advisorData.departamento,
        department: advisorData.departamento,
        experience: advisorData.experiencia || '',
        max_capacity: advisorData.cupo_maximo ?? 5,
        research_line_ids: (advisorData.lines || [])
          .map((line) => {
            return researchLines.find((item) => item.name === line.linea_investigacion)
              ?.id;
          })
          .filter(Boolean),
        metrics: {
          total_advised: 0,
          completed: 0,
          review_time: '-',
          jury_count: 0,
        },
      }
    : null;

  return { currentUser, currentStudent, currentAdvisor };
}

export function AuthProvider({ children }) {
  const { careers, departments, academicDegrees, researchLines, semester } = useData();
  const [rawUser, setRawUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const refreshCurrentUser = useCallback(async () => {
    try {
      const user = await apiFetch('/api/auth/me');
      setRawUser(user);
      return user;
    } catch (error) {
      setRawUser(null);
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshCurrentUser();
  }, [refreshCurrentUser]);

  const { currentUser, currentStudent, currentAdvisor } = useMemo(() => {
    return normalizeApiUser(rawUser, { careers, departments, researchLines, semester });
  }, [rawUser, careers, departments, researchLines, semester]);

  function getCareerName(id) {
    return careers.find((item) => item.id === Number(id))?.name || String(id || '');
  }

  function getDepartmentName(id) {
    return departments.find((item) => item.id === Number(id))?.name || String(id || '');
  }

  function failure(error) {
    return { ok: false, message: error.message, errors: error.errors || {} };
  }

  async function createSession(path, body) {
    try {
      const result = await apiFetch(path, { method: 'POST', body: JSON.stringify(body) });
      setRawUser(result.user);
      return { ok: true, role: ROLE_MAP[result.user.rol] };
    } catch (error) {
      return failure(error);
    }
  }

  async function login(email, password, remember = false) {
    return createSession('/api/auth/login', {
      correo: email.trim().toLowerCase(),
      password,
      remember,
    });
  }

  async function logout() {
    await apiFetch('/api/auth/logout', { method: 'POST' });
    setRawUser(null);
  }

  async function registerStudent(form) {
    const errors = validateRegistration(form, 'student', { careers }, []);
    if (Object.keys(errors).length) return validationFailure(errors);
    return createSession('/api/auth/register/student', {
      nombres: form.names.trim(),
      apellidos: form.last_names.trim(),
      correo: form.email.trim().toLowerCase(),
      password: form.password,
      codigo_alumno: form.code.trim(),
      carrera: getCareerName(form.career_id),
      ciclo: String(form.cycle),
    });
  }

  async function registerAdvisor(form) {
    const errors = validateRegistration(
      form,
      'advisor',
      { departments, academicDegrees },
      []
    );
    if (Object.keys(errors).length) return validationFailure(errors);
    return createSession('/api/auth/register/advisor', {
      nombres: form.names.trim(),
      apellidos: form.last_names.trim(),
      correo: form.email.trim().toLowerCase(),
      password: form.password,
      grado_academico: form.academic_degree,
      departamento: getDepartmentName(form.department_id),
    });
  }

  async function registerCoordinator(form) {
    return createSession('/api/auth/register/coordinator', {
      token: form.code.trim(),
      nombres: form.names.trim(),
      apellidos: form.last_names.trim(),
      correo: form.email.trim().toLowerCase(),
      password: form.password,
    });
  }

  async function updateCurrentAccount(values) {
    if (!currentUser)
      return { ok: false, message: 'Inicia sesión para editar tu cuenta.' };
    const errors = validateAccount(values, currentUser.role, {
      careers,
      departments,
      academicDegrees,
    });
    if (Object.keys(errors).length) return validationFailure(errors);
    try {
      const updated = await apiFetch('/api/auth/me', {
        method: 'PUT',
        body: JSON.stringify({
          nombres: values.names.trim(),
          apellidos: values.last_names.trim(),
          telefono: values.telefono ?? currentUser.telefono,
          carrera: getCareerName(values.career_id),
          ciclo: String(values.cycle ?? ''),
          grado_academico: values.academic_degree,
          departamento: getDepartmentName(values.department_id),
        }),
      });
      setRawUser(updated);
      return { ok: true };
    } catch (error) {
      return failure(error);
    }
  }

  async function changePassword(currentPassword, newPassword) {
    try {
      await apiFetch('/api/auth/password', {
        method: 'PUT',
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      return { ok: true };
    } catch (error) {
      return failure(error);
    }
  }

  async function requestPasswordRecovery(email) {
    try {
      const result = await apiFetch('/api/auth/recovery/request', {
        method: 'POST',
        body: JSON.stringify({ correo: email.trim().toLowerCase() }),
      });
      return { ok: true, ...result };
    } catch (error) {
      return failure(error);
    }
  }

  async function resetPassword(token, newPassword) {
    try {
      const result = await apiFetch('/api/auth/recovery/reset', {
        method: 'POST',
        body: JSON.stringify({ token, newPassword }),
      });
      setRawUser(null);
      return { ok: true, ...result };
    } catch (error) {
      return failure(error);
    }
  }

  const value = {
    semester,
    careers,
    departments,
    academicDegrees,
    users: EMPTY_LIST,
    students: EMPTY_LIST,
    advisors: EMPTY_LIST,
    session: currentUser ? { user_id: currentUser.id } : null,
    loading,
    currentUser,
    currentStudent,
    currentAdvisor,
    login,
    logout,
    registerStudent,
    registerAdvisor,
    registerCoordinator,
    updateCurrentAccount,
    changePassword,
    requestPasswordRecovery,
    resetPassword,
    refreshCurrentUser,
    getCareerName,
    getDepartmentName,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  return useContext(AuthContext);
}
