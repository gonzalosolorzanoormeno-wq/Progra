import { createContext, useContext } from 'react'
import { nextId } from '../helpers/tfc'
import { useAuth } from './AuthContext'
import { useAdvisors } from './AdvisorContext'
import { useData } from './DataContext'
import { useDeliverables } from './DeliverableContext'

const ReviewContext = createContext()

export function ReviewProvider({ children }) {
  const {
    advances,
    advanceReviews,
    setAdvanceReviews,
    advanceComments,
    setAdvanceComments,
    deliveryPlans,
    deliverables,
    setDeliverables,
    finalProjects,
    projectMembers,
  } = useData()

  const {
    currentUser,
    currentAdvisor,
    currentStudent,
  } = useAuth()

  const { advisorships } = useAdvisors()
  const { getDeliverablesByProject } = useDeliverables()

  function getProjectForAdvance(advanceId) {
    const advance = advances.find(item => item.id === Number(advanceId))
    const deliverable = deliverables.find(item => item.id === advance?.deliverable_id)
    const plan = deliveryPlans.find(item => item.id === deliverable?.delivery_plan_id)
    return finalProjects.find(item => item.id === plan?.final_project_id) || null
  }

  function canAccessAdvance(advanceId) {
    const project = getProjectForAdvance(advanceId)
    if (!project || !currentUser) return false
    if (currentStudent) return projectMembers.some(item => item.final_project_id === project.id && item.student_id === currentStudent.id)
    return Boolean(currentAdvisor && advisorships.some(item => item.final_project_id === project.id && item.advisor_id === currentAdvisor.id))
  }

  function canReviewAdvance(advanceId) {
    const project = getProjectForAdvance(advanceId)
    return Boolean(currentAdvisor && project?.status === 'En desarrollo' && advisorships.some(item => item.final_project_id === project.id && item.advisor_id === currentAdvisor.id && item.end_date === null))
  }

  function getPendingAdvancesByAdvisor(advisorId) {
    const projectIds = advisorships
      .filter((item) => {
        return (
          item.advisor_id === Number(advisorId) &&
          item.end_date === null
        )
      })
      .map((item) => item.final_project_id)

    const deliverableIds = deliveryPlans
      .filter((plan) => projectIds.includes(plan.final_project_id))
      .flatMap((plan) => {
        return deliverables
          .filter((item) => item.delivery_plan_id === plan.id)
          .map((item) => item.id)
      })

    return advances
      .filter((advance) => {
        const belongsToAdvisor = deliverableIds.includes(advance.deliverable_id)
        const alreadyReviewed = advanceReviews.some(
          (review) => review.advance_id === advance.id
        )

        return belongsToAdvisor && !alreadyReviewed
      })
      .sort((a, b) => {
        return new Date(a.submitted_at) - new Date(b.submitted_at)
      })
  }

  function getReviewByAdvance(advanceId) {
    return advanceReviews.find(
      (item) => item.advance_id === Number(advanceId)
    ) || null
  }

  function getCommentsByAdvance(advanceId) {
    return advanceComments
      .filter((item) => item.advance_id === Number(advanceId))
      .sort((a, b) => {
        return new Date(a.created_at) - new Date(b.created_at)
      })
  }

  function addAdvanceComment(advanceId, content, parentCommentId = null) {
    if (!canAccessAdvance(advanceId)) return { ok: false, message: 'No tienes acceso a este avance.' }
    const project = getProjectForAdvance(advanceId)
    if (project.status !== 'En desarrollo') return { ok: false, message: 'El trabajo está en modo de lectura.' }
    if (currentAdvisor && !canReviewAdvance(advanceId)) return { ok: false, message: 'La asesoría ya no está activa.' }
    if (parentCommentId && !advanceComments.some(item => item.id === Number(parentCommentId) && item.advance_id === Number(advanceId))) return { ok: false, message: 'El comentario no pertenece a este avance.' }
    if (!content?.trim()) {
      return { ok: false }
    }

    const comment = {
      id: nextId(advanceComments),
      advance_id: Number(advanceId),
      user_id: currentUser.id,
      parent_comment_id: parentCommentId
        ? Number(parentCommentId)
        : null,
      content: content.trim(),
      created_at: new Date().toISOString(),
    }

    setAdvanceComments((current) => [...current, comment])

    return { ok: true }
  }

  function reviewAdvance(advanceId, result, instructions) {
    if (!canReviewAdvance(advanceId)) return { ok: false, message: 'Solo el asesor activo puede revisar este avance.' }
    if (!['Aprobado', 'Observado'].includes(result)) return { ok: false, message: 'Selecciona un resultado válido.' }
    const advance = advances.find(
      (item) => item.id === Number(advanceId)
    )

    if (!advance) {
      return {
        ok: false,
        message: 'Avance no encontrado.',
      }
    }

    if (result === 'Observado' && !instructions?.trim()) {
      return {
        ok: false,
        type: 'comment-required',
        message: 'Indica qué debe corregir el estudiante.',
      }
    }

    const alreadyReviewed = advanceReviews.some(
      (item) => item.advance_id === advance.id
    )

    if (alreadyReviewed) {
      return {
        ok: false,
        message: 'Este avance ya fue revisado.',
      }
    }

    const review = {
      id: nextId(advanceReviews),
      advance_id: advance.id,
      advisor_id: currentAdvisor.id,
      result,
      correction_instructions: instructions?.trim() || '',
      reviewed_at: new Date().toISOString(),
    }

    setAdvanceReviews((current) => [...current, review])

    setDeliverables((current) => {
      return current.map((item) => {
        if (item.id === advance.deliverable_id) {
          return {
            ...item,
            status: result,
          }
        }

        return item
      })
    })

    if (instructions?.trim()) {
      addAdvanceComment(advance.id, instructions.trim())
    }

    return { ok: true }
  }

  const value = {
    advanceReviews,
    advanceComments,
    getDeliverablesByProject,
    getPendingAdvancesByAdvisor,
    getReviewByAdvance,
    getCommentsByAdvance,
    addAdvanceComment,
    reviewAdvance,
    canAccessAdvance,
    canReviewAdvance,
  }

  return (
    <ReviewContext.Provider value={value}>
      {children}
    </ReviewContext.Provider>
  )
}

export function useReviews() {
  return useContext(ReviewContext)
}
