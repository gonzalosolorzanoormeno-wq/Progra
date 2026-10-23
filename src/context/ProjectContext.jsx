import { createContext, useContext } from 'react'
import { nextId } from '../helpers/tfc'
import { useAuth } from './AuthContext'
import { useData } from './DataContext'
import { validateProject, validationFailure } from '../helpers/validation'

const ProjectContext = createContext()

export function ProjectProvider({ children }) {
  const {
    finalProjects,
    setFinalProjects,
    projectMembers,
    setProjectMembers,
    researchLines,
    semester,
    advisorships,
    setAdvisorships,
    setAdvisorRequests,
  } = useData()

  const {
    students,
    currentStudent,
  } = useAuth()

  function getResearchLineName(id) {
    return researchLines.find((item) => item.id === Number(id))?.name || ''
  }

  function getProjectMembers(projectId) {
    return projectMembers
      .filter((item) => item.final_project_id === Number(projectId))
      .map((member) => {
        return {
          ...member,
          student: students.find((item) => item.id === member.student_id),
        }
      })
      .filter((item) => item.student)
  }

  function getStudentProjects(studentId, onlyCurrent = false) {
    const projectIds = projectMembers
      .filter((item) => item.student_id === Number(studentId))
      .map((item) => item.final_project_id)

    return finalProjects.filter((project) => {
      const belongsToStudent = projectIds.includes(project.id)
      const isCurrent = ['Propuesta', 'En desarrollo'].includes(project.status)

      return belongsToStudent && (!onlyCurrent || isCurrent)
    })
  }

  function getCurrentProject(studentId = currentStudent?.id) {
    if (!studentId) return null
    return getStudentProjects(studentId, true)[0] || null
  }

  function canAccessProject(projectId) {
    return Boolean(currentStudent && projectMembers.some(item => item.final_project_id === Number(projectId) && item.student_id === currentStudent.id))
  }

  function canManageProject(projectId) {
    const project = finalProjects.find(item => item.id === Number(projectId))
    return canAccessProject(projectId) && ['Propuesta', 'En desarrollo'].includes(project?.status) &&
      projectMembers.some(item => item.final_project_id === project.id && item.student_id === currentStudent.id && item.responsible)
  }

  function saveProject(values, projectId = null) {
    if (!currentStudent) {
      return {
        ok: false,
        message: 'No hay estudiante autenticado.',
      }
    }
    const errors = validateProject(values, researchLines)
    if (Object.keys(errors).length) return validationFailure(errors)
    if (projectId && !canManageProject(projectId)) return { ok: false, message: 'Solo el responsable puede editar un trabajo vigente de su equipo.' }

    const activeProject = getCurrentProject(currentStudent.id)

    if (!projectId && activeProject) {
      return {
        ok: false,
        type: 'active-project',
        project: activeProject,
      }
    }

    const hasMissingFields =
      !values.title?.trim() ||
      !values.summary?.trim() ||
      !values.objectives?.trim() ||
      !values.research_line_id

    if (hasMissingFields) {
      return {
        ok: false,
        type: 'validation',
        message: 'Completa los campos obligatorios.',
      }
    }

    if (projectId) {
      setFinalProjects((current) => {
        return current.map((item) => {
          if (item.id === Number(projectId)) {
            return {
              ...item,
              title: values.title.trim(),
              summary: values.summary.trim(),
              objectives: values.objectives.trim(),
              research_line_id: Number(values.research_line_id),
              keywords: values.keywords || [],
            }
          }

          return item
        })
      })

      return {
        ok: true,
        id: projectId,
      }
    }

    const id = nextId(finalProjects)

    const project = {
      id,
      code: `TFC-${semester}-${String(id + 90).padStart(3, '0')}`,
      title: values.title.trim(),
      summary: values.summary.trim(),
      objectives: values.objectives.trim(),
      keywords: values.keywords || [],
      research_line_id: Number(values.research_line_id),
      status: 'Propuesta',
      status_reason: '',
      responsible_student_id: currentStudent.id,
      created_at: new Date().toISOString(),
    }

    setFinalProjects((current) => [...current, project])

    setProjectMembers((current) => {
      const member = {
        id: nextId(current),
        final_project_id: id,
        student_id: currentStudent.id,
        responsible: true,
      }

      return [...current, member]
    })

    return {
      ok: true,
      id,
    }
  }

  function addProjectMember(projectId, studentId) {
    if (!canManageProject(projectId)) return { ok: false, message: 'Solo el responsable puede modificar el equipo de un trabajo vigente.' }
    if (!students.some(item => item.id === Number(studentId))) return { ok: false, message: 'Estudiante no encontrado.' }
    const project = finalProjects.find(
      (item) => item.id === Number(projectId)
    )

    if (!project) {
      return {
        ok: false,
        message: 'Trabajo no encontrado.',
      }
    }

    if (getStudentProjects(studentId, true).length > 0) {
      return {
        ok: false,
        type: 'student-busy',
        student: students.find((item) => item.id === Number(studentId)),
      }
    }

    const members = getProjectMembers(projectId)

    if (members.length >= 3) {
      return {
        ok: false,
        message: 'El equipo admite como máximo 3 integrantes.',
      }
    }

    setProjectMembers((current) => {
      const member = {
        id: nextId(current),
        final_project_id: Number(projectId),
        student_id: Number(studentId),
        responsible: false,
      }

      return [...current, member]
    })

    return { ok: true }
  }

  function removeProjectMember(projectId, studentId) {
    if (!canManageProject(projectId)) return { ok: false, message: 'Solo el responsable puede modificar el equipo de un trabajo vigente.' }
    const member = projectMembers.find((item) => {
      return (
        item.final_project_id === Number(projectId) &&
        item.student_id === Number(studentId)
      )
    })
    if (!member) return { ok: false, message: 'El estudiante no pertenece a este equipo.' }

    if (member?.responsible) {
      return {
        ok: false,
        message: 'Primero designa a otro responsable.',
      }
    }

    setProjectMembers((current) => {
      return current.filter((item) => {
        return !(
          item.final_project_id === Number(projectId) &&
          item.student_id === Number(studentId)
        )
      })
    })

    return { ok: true }
  }

  function setResponsible(projectId, studentId) {
    if (!canManageProject(projectId)) return { ok: false, message: 'Solo el responsable puede transferir esta función.' }
    if (!projectMembers.some(item => item.final_project_id === Number(projectId) && item.student_id === Number(studentId))) return { ok: false, message: 'Selecciona un integrante del equipo.' }
    setProjectMembers((current) => {
      return current.map((item) => {
        if (item.final_project_id === Number(projectId)) {
          return {
            ...item,
            responsible: item.student_id === Number(studentId),
          }
        }

        return item
      })
    })

    setFinalProjects((current) => {
      return current.map((item) => {
        if (item.id === Number(projectId)) {
          return {
            ...item,
            responsible_student_id: Number(studentId),
          }
        }

        return item
      })
    })
    return { ok: true }
  }

  function changeProjectStatus(projectId, status, reason) {
    if (!canManageProject(projectId)) return { ok: false, message: 'Solo el responsable puede cambiar el estado de un trabajo vigente.' }
    const project = finalProjects.find(item => item.id === Number(projectId))
    const allowed = project.status === 'Propuesta' ? ['Desistido'] : ['Desistido', 'Concluido']
    if (!allowed.includes(status)) return { ok: false, message: 'Esta transición de estado no está permitida.' }
    if (['Desistido', 'Concluido'].includes(status) && !reason?.trim()) {
      return {
        ok: false,
        message: 'Registra el motivo del cambio.',
      }
    }

    setFinalProjects((current) => {
      return current.map((item) => {
        if (item.id === Number(projectId)) {
          return {
            ...item,
            status,
            status_reason: reason?.trim() || '',
          }
        }

        return item
      })
    })
    // Un trabajo finalizado deja de consumir un cupo; se conserva su historial.
    const finishedAt = new Date().toISOString()
    setAdvisorships(current => current.map(item => item.final_project_id === Number(projectId) && item.end_date === null ? { ...item, end_date: finishedAt, end_reason: `Trabajo ${status.toLowerCase()}: ${reason.trim()}` } : item))
    setAdvisorRequests(current => current.map(item => item.final_project_id === Number(projectId) && item.status === 'Pendiente' ? { ...item, status: 'Rechazada', response_reason: 'El trabajo dejó de estar vigente.', answered_at: finishedAt } : item))

    return { ok: true }
  }

  const value = {
    researchLines,
    finalProjects,
    projectMembers,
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
  }

  return (
    <ProjectContext.Provider value={value}>
      {children}
    </ProjectContext.Provider>
  )
}

export function useProjects() {
  return useContext(ProjectContext)
}
