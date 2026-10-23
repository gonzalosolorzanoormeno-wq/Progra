import { createContext, useContext } from 'react'
import { nextId } from '../helpers/tfc'
import { useAuth } from './AuthContext'
import { useData } from './DataContext'
import { useProjects } from './ProjectContext'

const AdvisorContext = createContext()

export function AdvisorProvider({ children }) {
  const {
    advisorRequests,
    setAdvisorRequests,
    advisorships,
    setAdvisorships,
    researchLines,
    setFinalProjects,
    projectMembers,
  } = useData()

  const {
    advisors,
    currentStudent,
    currentAdvisor,
    updateAdvisorRecord,
    getDepartmentName,
    departments,
    academicDegrees,
  } = useAuth()

  const {
    finalProjects,
    getCurrentProject,
    getResearchLineName,
  } = useProjects()

  function getActiveAdvisorshipByProject(projectId) {
    return advisorships.find((item) => {
      return (
        item.final_project_id === Number(projectId) &&
        item.end_date === null
      )
    }) || null
  }

  function getAdvisorActiveCount(advisorId) {
    return advisorships.filter((item) => {
      return (
        item.advisor_id === Number(advisorId) &&
        item.end_date === null
      )
    }).length
  }

  function getAvailableCapacity(advisorId) {
    const advisor = advisors.find(
      (item) => item.id === Number(advisorId)
    )

    if (!advisor) return 0

    return Math.max(
      advisor.max_capacity - getAdvisorActiveCount(advisorId),
      0
    )
  }

  function updateAdvisor(advisorId, values) {
    const advisor = advisors.find(item => item.id === Number(advisorId))
    if (!currentAdvisor || currentAdvisor.id !== advisor?.id) return { ok: false, message: 'Solo puedes editar tu ficha.' }
    const errors = {}
    if (!departments.some(item => item.id === Number(values.department_id))) errors.department_id = 'Selecciona un departamento válido.'
    if (!academicDegrees.includes(values.academic_degree)) errors.academic_degree = 'Selecciona un grado académico válido.'
    if (!values.experience?.trim()) errors.experience = 'Describe tu experiencia.'
    if (!String(values.max_capacity ?? '').trim() || !Number.isInteger(Number(values.max_capacity)) || Number(values.max_capacity) < getAdvisorActiveCount(advisorId)) errors.max_capacity = 'Ingresa un cupo entero que cubra tus asesorías activas.'
    if (!Array.isArray(values.research_line_ids) || !values.research_line_ids.length || values.research_line_ids.length > 3 || values.research_line_ids.some(id => !researchLines.some(item => item.id === Number(id)))) errors.research_line_ids = 'Selecciona entre una y tres líneas válidas.'
    if (Object.keys(errors).length) return { ok: false, errors, message: 'Revisa los campos señalados.' }
    updateAdvisorRecord(advisorId, values)
    return { ok: true }
  }

  function createAdvisorRequest(finalProjectId, advisorId, message) {
    const project = finalProjects.find(
      (item) => item.id === Number(finalProjectId)
    )

    if (!project) {
      return {
        ok: false,
        type: 'not-found',
      }
    }
    if (!currentStudent || !projectMembers.some(item => item.final_project_id === project.id && item.student_id === currentStudent.id && item.responsible)) return { ok: false, type: 'forbidden', message: 'Solo el responsable puede solicitar asesoría.' }
    if (project.status !== 'Propuesta') return { ok: false, type: 'invalid-status', message: 'Solo los trabajos en propuesta pueden solicitar un asesor.' }
    const advisor = advisors.find(item => item.id === Number(advisorId))
    if (!advisor?.research_line_ids.includes(project.research_line_id)) return { ok: false, type: 'line-mismatch', message: 'El asesor debe atender la línea de investigación de tu trabajo.' }

    if (getActiveAdvisorshipByProject(project.id)) {
      return {
        ok: false,
        type: 'has-advisor',
      }
    }

    const activeRequest = advisorRequests.find((item) => {
      return (
        item.final_project_id === project.id &&
        item.status === 'Pendiente'
      )
    })

    if (activeRequest) {
      return {
        ok: false,
        type: 'active-request',
        request: activeRequest,
      }
    }

    if (getAvailableCapacity(advisorId) <= 0) {
      return {
        ok: false,
        type: 'no-capacity',
      }
    }

    if (!message?.trim() || message.trim().length < 30) {
      return {
        ok: false,
        type: 'message-short',
      }
    }

    const request = {
      id: nextId(advisorRequests),
      final_project_id: project.id,
      advisor_id: Number(advisorId),
      requested_by_student_id:
        currentStudent?.id || project.responsible_student_id,
      message: message.trim(),
      status: 'Pendiente',
      response_reason: '',
      requested_at: new Date().toISOString(),
      answered_at: null,
    }

    setAdvisorRequests((current) => [...current, request])

    return {
      ok: true,
      request,
    }
  }

  function acceptAdvisorRequest(requestId) {
    const request = advisorRequests.find(
      (item) => item.id === Number(requestId)
    )

    if (!request) {
      return {
        ok: false,
        type: 'not-found',
      }
    }
    if (!currentAdvisor || currentAdvisor.id !== request.advisor_id) return { ok: false, type: 'forbidden' }
    if (request.status !== 'Pendiente') return { ok: false, type: 'invalid-status' }
    const project = finalProjects.find(item => item.id === request.final_project_id)
    const advisor = advisors.find(item => item.id === request.advisor_id)
    if (project?.status !== 'Propuesta' || !advisor?.research_line_ids.includes(project.research_line_id)) return { ok: false, type: 'invalid-project' }

    if (getAvailableCapacity(request.advisor_id) <= 0) {
      return {
        ok: false,
        type: 'no-capacity',
      }
    }

    if (getActiveAdvisorshipByProject(request.final_project_id)) {
      return {
        ok: false,
        type: 'already-assigned',
      }
    }

    setAdvisorRequests((current) => {
      return current.map((item) => {
        if (item.id === request.id) {
          return {
            ...item,
            status: 'Aceptada',
            answered_at: new Date().toISOString(),
          }
        }

        return item
      })
    })

    setAdvisorships((current) => {
      const advisorship = {
        id: nextId(current),
        final_project_id: request.final_project_id,
        advisor_id: request.advisor_id,
        advisor_request_id: request.id,
        start_date: new Date().toISOString(),
        end_date: null,
        end_reason: '',
      }

      return [...current, advisorship]
    })

    setFinalProjects((current) => {
      return current.map((item) => {
        if (item.id === request.final_project_id) {
          return {
            ...item,
            status: 'En desarrollo',
          }
        }

        return item
      })
    })

    return { ok: true }
  }

  function rejectAdvisorRequest(requestId, reason) {
    const request = advisorRequests.find(item => item.id === Number(requestId))
    if (!request || !currentAdvisor || request.advisor_id !== currentAdvisor.id || request.status !== 'Pendiente') return { ok: false, message: 'La solicitud no está pendiente o no te pertenece.' }
    if (!reason?.trim()) {
      return {
        ok: false,
        message: 'Registra el motivo del rechazo.',
      }
    }

    setAdvisorRequests((current) => {
      return current.map((item) => {
        if (item.id === Number(requestId)) {
          return {
            ...item,
            status: 'Rechazada',
            response_reason: reason.trim(),
            answered_at: new Date().toISOString(),
          }
        }

        return item
      })
    })

    return { ok: true }
  }

  function finishAdvisorship(advisorshipId, reason) {
    const active = advisorships.find(item => item.id === Number(advisorshipId))
    if (!active || !currentAdvisor || active.advisor_id !== currentAdvisor.id || active.end_date !== null) return { ok: false, message: 'La asesoría no está activa o no te pertenece.' }
    if (!reason?.trim()) {
      return {
        ok: false,
        message: 'Registra el motivo.',
      }
    }

    const advisorship = advisorships.find(
      (item) => item.id === Number(advisorshipId)
    )

    setAdvisorships((current) => {
      return current.map((item) => {
        if (item.id === Number(advisorshipId)) {
          return {
            ...item,
            end_date: new Date().toISOString(),
            end_reason: reason.trim(),
          }
        }

        return item
      })
    })

    if (advisorship) {
      setFinalProjects((current) => {
        return current.map((item) => {
          if (item.id === advisorship.final_project_id) {
            return {
              ...item,
              status: ['Concluido', 'Desistido'].includes(item.status) ? item.status : 'Propuesta',
            }
          }

          return item
        })
      })
    }

    return { ok: true }
  }

  const value = {
    researchLines,
    advisors,
    currentAdvisor,
    advisorRequests,
    advisorships,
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
  }

  return (
    <AdvisorContext.Provider value={value}>
      {children}
    </AdvisorContext.Provider>
  )
}

export function useAdvisors() {
  return useContext(AdvisorContext)
}
