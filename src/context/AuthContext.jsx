import { createContext, useContext, useMemo, useState } from 'react'
import { nextId } from '../helpers/tfc'
import {
  clearTfcStorage,
  readStorage,
  removeStorage,
  saveStorage,
} from '../hooks/useSavedState'
import { useData } from './DataContext'
import { validateAccount, validateRegistration, validationFailure, validEmail } from '../helpers/validation'

const AuthContext = createContext()

export function AuthProvider({ children }) {
  const {
    users,
    setUsers,
    students,
    setStudents,
    advisors,
    setAdvisors,
    invitations,
    setInvitations,
    careers,
    departments,
    academicDegrees,
    semester,
  } = useData()

  const [session, setSessionState] = useState(() => {
    try {
      return JSON.parse(sessionStorage.getItem('tfc_entrega1_session')) || readStorage('session', null)
    } catch { return readStorage('session', null) }
  })

  function setSession(value, remember = false) {
    setSessionState(value)
    removeStorage('session')
    sessionStorage.removeItem('tfc_entrega1_session')
    if (value && remember) saveStorage('session', value)
    if (value && !remember) sessionStorage.setItem('tfc_entrega1_session', JSON.stringify(value))
  }

  const currentUser = useMemo(() => {
    return users.find((item) => item.id === session?.user_id && item.active) || null
  }, [users, session])

  const currentStudent = currentUser?.student_id
    ? students.find((item) => item.id === currentUser.student_id) || null
    : null

  const currentAdvisor = currentUser?.advisor_id
    ? advisors.find((item) => item.id === currentUser.advisor_id) || null
    : null

  function login(email, password, remember = false) {
    const normalizedEmail = email.trim().toLowerCase()
    const user = users.find((item) => item.email.toLowerCase() === normalizedEmail)

    if (!user || user.password !== password) {
      return {
        ok: false,
        message: 'Correo o contraseña incorrectos.',
      }
    }

    if (!user.active) {
      return {
        ok: false,
        message: 'La cuenta se encuentra bloqueada.',
      }
    }

    setSession({
      user_id: user.id,
      logged_at: new Date().toISOString(),
    }, remember)

    return {
      ok: true,
      role: user.role,
    }
  }

  function logout() {
    setSession(null)
  }

  function registerStudent(form) {
    const errors = validateRegistration(form, 'student', { careers }, users)
    if (students.some(item => item.code === form.code.trim())) errors.code = 'Ya existe un estudiante con este código.'
    if (Object.keys(errors).length) return validationFailure(errors)
    const email = form.email.trim().toLowerCase()

    if (!email.endsWith('@aloe.ulima.edu.pe')) {
      return {
        ok: false,
        field: 'email',
        message: 'Usa tu correo institucional @aloe.ulima.edu.pe.',
      }
    }

    const emailExists = users.some(
      (item) => item.email.toLowerCase() === email
    )

    if (emailExists) {
      return {
        ok: false,
        field: 'email',
        message: 'Ya existe una cuenta con este correo.',
      }
    }

    if (form.password.length < 8) {
      return {
        ok: false,
        field: 'password',
        message: 'La contraseña debe tener al menos 8 caracteres.',
      }
    }

    const studentId = nextId(students)
    const userId = nextId(users)

    const student = {
      id: studentId,
      code: form.code.trim(),
      names: form.names.trim(),
      last_names: form.last_names.trim(),
      email,
      career_id: Number(form.career_id),
      cycle: Number(form.cycle),
      semester,
    }

    const user = {
      id: userId,
      email,
      password: form.password,
      role: 'student',
      active: true,
      student_id: studentId,
      advisor_id: null,
    }

    setStudents((current) => [...current, student])
    setUsers((current) => [...current, user])

    return { ok: true }
  }

  function registerAdvisor(form) {
    const errors = validateRegistration(form, 'advisor', { departments, academicDegrees }, users)
    if (Object.keys(errors).length) return validationFailure(errors)
    const email = form.email.trim().toLowerCase()

    if (!email.endsWith('@ulima.edu.pe')) {
      return {
        ok: false,
        field: 'email',
        message: 'Usa tu correo institucional @ulima.edu.pe.',
      }
    }

    const emailExists = users.some(
      (item) => item.email.toLowerCase() === email
    )

    if (emailExists) {
      return {
        ok: false,
        field: 'email',
        message: 'Ya existe una cuenta con este correo.',
      }
    }

    if (form.password.length < 8) {
      return {
        ok: false,
        field: 'password',
        message: 'La contraseña debe tener al menos 8 caracteres.',
      }
    }

    const advisorId = nextId(advisors)
    const userId = nextId(users)

    const advisor = {
      id: advisorId,
      names: form.names.trim(),
      last_names: form.last_names.trim(),
      email,
      academic_degree: form.academic_degree,
      department_id: Number(form.department_id),
      experience: '',
      max_capacity: 3,
      research_line_ids: [],
      metrics: {
        total_advised: 0,
        completed: 0,
        review_time: '-',
        jury_count: 0,
      },
    }

    const user = {
      id: userId,
      email,
      password: form.password,
      role: 'advisor',
      active: true,
      student_id: null,
      advisor_id: advisorId,
    }

    setAdvisors((current) => [...current, advisor])
    setUsers((current) => [...current, user])

    return { ok: true }
  }

  function registerCoordinator(code, names, email, password) {
    const errors = {}
    if (!names?.trim()) errors.names = 'Ingresa tus nombres y apellidos.'
    if (!validEmail(email) || !email.trim().toLowerCase().endsWith('@ulima.edu.pe')) errors.email = 'Usa un correo válido @ulima.edu.pe.'
    if (users.some(item => item.email.toLowerCase() === email.trim().toLowerCase())) errors.email = 'Ya existe una cuenta con este correo.'
    if (String(password || '').length < 8) errors.password = 'Usa al menos 8 caracteres.'
    const invitation = invitations.find(
      (item) => item.code === code.trim() && !item.used
    )
    if (!invitation || (invitation.expires_at && new Date(invitation.expires_at) <= new Date())) errors.code = 'La invitación no es válida, venció o ya fue utilizada.'
    if (invitation?.email && invitation.email.toLowerCase() !== email.trim().toLowerCase()) errors.email = 'La invitación pertenece a otro correo.'
    if (Object.keys(errors).length) return validationFailure(errors)

    if (!invitation) {
      return {
        ok: false,
        message: 'La invitación no es válida o ya fue utilizada.',
      }
    }

    if (password.length < 8) {
      return {
        ok: false,
        message: 'La contraseña debe tener al menos 8 caracteres.',
      }
    }

    const userId = nextId(users)

    const user = {
      id: userId,
      email: email.trim().toLowerCase(),
      password,
      role: 'coordinator',
      active: true,
      student_id: null,
      advisor_id: null,
      names: names.trim(),
    }

    setUsers((current) => [...current, user])
    setInvitations((current) => {
      return current.map((item) => {
        if (item.id === invitation.id) {
          return { ...item, used: true }
        }

        return item
      })
    })

    return { ok: true }
  }

  function recoverPassword(email, newPassword) {
    const normalizedEmail = email.trim().toLowerCase()
    const user = users.find(
      (item) => item.email.toLowerCase() === normalizedEmail
    )

    if (!user) {
      return {
        ok: false,
        message: 'No encontramos una cuenta con ese correo.',
      }
    }

    if (newPassword && newPassword.length < 8) {
      return {
        ok: false,
        message: 'La nueva contraseña debe tener al menos 8 caracteres.',
      }
    }

    if (newPassword) {
      setUsers((current) => {
        return current.map((item) => {
          if (item.id === user.id) {
            return { ...item, password: newPassword }
          }

          return item
        })
      })
    }

    return { ok: true }
  }

  function updateCurrentAccount(values) {
    if (!currentUser) return { ok: false, message: 'Inicia sesión para editar tu cuenta.' }
    const errors = validateAccount(values, currentUser.role, { careers, departments, academicDegrees })
    if (Object.keys(errors).length) return validationFailure(errors)
    const personal = { names: values.names.trim(), last_names: values.last_names.trim() }

    if (currentUser.role === 'student' && currentStudent) {
      setStudents((current) => {
        return current.map((item) => {
          if (item.id === currentStudent.id) {
            return { ...item, ...personal, career_id: Number(values.career_id), cycle: Number(values.cycle) }
          }

          return item
        })
      })
      return { ok: true }
    }

    if (currentUser.role === 'advisor' && currentAdvisor) {
      setAdvisors((current) => {
        return current.map((item) => {
          if (item.id === currentAdvisor.id) {
            return { ...item, ...personal, academic_degree: values.academic_degree, department_id: Number(values.department_id) }
          }

          return item
        })
      })
    }
    if (currentUser.role === 'coordinator') setUsers(current => current.map(item => item.id === currentUser.id ? { ...item, ...personal } : item))
    return { ok: true }
  }

  function changePassword(currentPassword, newPassword) {
    if (!currentUser || currentUser.password !== currentPassword) {
      return {
        ok: false,
        message: 'La contraseña actual no es correcta.',
      }
    }

    if (newPassword.length < 8) {
      return {
        ok: false,
        message: 'La nueva contraseña debe tener al menos 8 caracteres.',
      }
    }

    setUsers((current) => {
      return current.map((item) => {
        if (item.id === currentUser.id) {
          return { ...item, password: newPassword }
        }

        return item
      })
    })

    return { ok: true }
  }

  function getCareerName(id) {
    return careers.find((item) => item.id === Number(id))?.name || ''
  }

  function getDepartmentName(id) {
    return departments.find((item) => item.id === Number(id))?.name || ''
  }

  function updateAdvisorRecord(advisorId, values) {
    setAdvisors((current) => {
      return current.map((item) => {
        if (item.id === Number(advisorId)) {
          return { ...item, ...values }
        }

        return item
      })
    })
  }

  function resetDemo() {
    clearTfcStorage()
    window.location.href = '/'
  }

  const value = {
    semester,
    careers,
    departments,
    academicDegrees,
    users,
    students,
    advisors,
    session,
    currentUser,
    currentStudent,
    currentAdvisor,
    login,
    logout,
    registerStudent,
    registerAdvisor,
    registerCoordinator,
    recoverPassword,
    updateCurrentAccount,
    changePassword,
    getCareerName,
    getDepartmentName,
    updateAdvisorRecord,
    resetDemo,
  }

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  return useContext(AuthContext)
}
