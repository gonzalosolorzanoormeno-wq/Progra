import { createContext, useContext } from 'react'
import { nextId } from '../helpers/tfc'
import { useAuth } from './AuthContext'
import { useData } from './DataContext'
import { localDate, validateDeliverable, validationFailure } from '../helpers/validation'

const DeliverableContext = createContext()

export function DeliverableProvider({ children }) {
  const {
    deliveryPlans,
    setDeliveryPlans,
    deliverables,
    setDeliverables,
    advances,
    setAdvances,
    advanceReviews,
    deliveryPlanTemplates,
    advisorships,
    finalProjects,
    projectMembers,
  } = useData()

  const { currentStudent, currentAdvisor } = useAuth()

  function canDefinePlan(projectId) {
    const project = finalProjects.find(item => item.id === Number(projectId))
    return Boolean(currentAdvisor && project?.status === 'En desarrollo' && advisorships.some(item => item.final_project_id === project.id && item.advisor_id === currentAdvisor.id && item.end_date === null))
  }

  function canSubmitToProject(projectId) {
    return Boolean(currentStudent && finalProjects.some(item => item.id === Number(projectId) && item.status === 'En desarrollo') && projectMembers.some(item => item.final_project_id === Number(projectId) && item.student_id === currentStudent.id))
  }

  function getPlanByProject(projectId) {
    return deliveryPlans.find(
      (item) => item.final_project_id === Number(projectId)
    ) || null
  }

  function getDeliverablesByProject(projectId) {
    const plan = getPlanByProject(projectId)

    if (!plan) return []

    return deliverables
      .filter((item) => item.delivery_plan_id === plan.id)
      .sort((a, b) => a.due_date.localeCompare(b.due_date) || a.position - b.position)
  }

  function createPlanFromTemplate(projectId, advisorId, templateId = 1) {
    if (!canDefinePlan(projectId) || currentAdvisor.id !== Number(advisorId)) return { ok: false, message: 'Solo el asesor activo puede definir el plan de este trabajo.' }
    const existingPlan = getPlanByProject(projectId)

    if (existingPlan) {
      return {
        ok: false,
        type: 'exists',
        plan: existingPlan,
      }
    }

    const template = deliveryPlanTemplates.find(
      (item) => item.id === Number(templateId)
    )

    if (!template) {
      return {
        ok: false,
        type: 'template-not-found',
      }
    }

    const planId = nextId(deliveryPlans)
    const startDate = new Date()
    startDate.setDate(startDate.getDate() + 14)

    const plan = {
      id: planId,
      final_project_id: Number(projectId),
      advisor_id: Number(advisorId),
      template_id: template.id,
      created_at: new Date().toISOString(),
    }

    setDeliveryPlans((current) => [...current, plan])

    const firstDeliverableId = nextId(deliverables)

    const newDeliverables = template.items.map((item, index) => {
      const dueDate = new Date(startDate)
      dueDate.setDate(dueDate.getDate() + index * 18)

      return {
        id: firstDeliverableId + index,
        delivery_plan_id: planId,
        name: item.name,
        description: item.description,
        due_date: localDate(dueDate),
        weight: item.weight,
        required: item.required,
        position: index + 1,
        status: 'Pendiente',
      }
    })

    setDeliverables((current) => [...current, ...newDeliverables])

    return {
      ok: true,
      planId,
    }
  }

  function saveDeliverable(projectId, values, deliverableId = null) {
    if (!canDefinePlan(projectId)) return { ok: false, message: 'Solo el asesor activo puede modificar este plan.' }
    const errors = validateDeliverable(values)
    if (Object.keys(errors).length) return validationFailure(errors)
    const plan = getPlanByProject(projectId)

    if (!plan) {
      return {
        ok: false,
        type: 'no-plan',
      }
    }

    const weight = Number(values.weight)

    if (!values.name?.trim() || !values.due_date || weight <= 0) {
      return {
        ok: false,
        message: 'Completa nombre, fecha y peso.',
      }
    }

    const projectDeliverables = getDeliverablesByProject(projectId)

    const otherWeight = projectDeliverables
      .filter((item) => item.id !== Number(deliverableId))
      .reduce((sum, item) => sum + Number(item.weight), 0)

    if (otherWeight + weight > 100) {
      return {
        ok: false,
        type: 'weight-over',
        total: otherWeight + weight,
      }
    }

    if (deliverableId) {
      const currentDeliverable = deliverables.find(
        (item) => item.id === Number(deliverableId)
      )
      if (!currentDeliverable || currentDeliverable.delivery_plan_id !== plan.id) return { ok: false, message: 'El entregable no pertenece a este plan.' }

      if (currentDeliverable?.status === 'Aprobado') {
        return {
          ok: false,
          type: 'approved',
        }
      }

      setDeliverables((current) => {
        return current.map((item) => {
          if (item.id === Number(deliverableId)) {
            return {
              ...item,
              name: values.name.trim(),
              description: values.description?.trim() || '',
              due_date: values.due_date,
              weight,
              required: Boolean(values.required),
            }
          }

          return item
        })
      })

      return { ok: true }
    }

    const deliverable = {
      id: nextId(deliverables),
      delivery_plan_id: plan.id,
      name: values.name.trim(),
      description: values.description?.trim() || '',
      due_date: values.due_date,
      weight,
      required: Boolean(values.required),
      position: projectDeliverables.length + 1,
      status: 'Pendiente',
    }

    setDeliverables((current) => [...current, deliverable])

    return { ok: true }
  }

  function deleteDeliverable(deliverableId) {
    const deliverable = deliverables.find(
      (item) => item.id === Number(deliverableId)
    )
    const plan = deliveryPlans.find(item => item.id === deliverable?.delivery_plan_id)
    if (!plan || !canDefinePlan(plan.final_project_id)) return { ok: false, message: 'No puedes modificar este plan.' }

    if (!deliverable) {
      return { ok: false }
    }

    if (deliverable.status === 'Aprobado') {
      return {
        ok: false,
        type: 'approved',
      }
    }

    const hasAdvances = advances.some(
      (item) => item.deliverable_id === deliverable.id
    )

    if (hasAdvances) {
      return {
        ok: false,
        type: 'has-advances',
      }
    }

    setDeliverables((current) => {
      return current
        .filter((item) => item.id !== deliverable.id)
        .map((item) => {
          const shouldMovePosition =
            item.delivery_plan_id === deliverable.delivery_plan_id &&
            item.position > deliverable.position

          if (shouldMovePosition) {
            return {
              ...item,
              position: item.position - 1,
            }
          }

          return item
        })
    })

    return { ok: true }
  }

  function getAdvancesByDeliverable(deliverableId) {
    return advances
      .filter((item) => item.deliverable_id === Number(deliverableId))
      .sort((a, b) => b.version_number - a.version_number)
  }

  function submitAdvance(deliverableId, documentUrl, description) {
    const deliverable = deliverables.find(
      (item) => item.id === Number(deliverableId)
    )

    if (!deliverable) {
      return {
        ok: false,
        message: 'Entregable no encontrado.',
      }
    }
    const plan = deliveryPlans.find(item => item.id === deliverable.delivery_plan_id)
    if (!plan || !canSubmitToProject(plan.final_project_id)) return { ok: false, message: 'Solo los integrantes pueden presentar avances de un trabajo en desarrollo.' }
    const total = getDeliverablesByProject(plan.final_project_id).reduce((sum, item) => sum + Number(item.weight), 0)
    if (Math.abs(total - 100) > 0.000001) return { ok: false, message: 'El asesor debe completar los pesos del plan hasta 100% antes de recibir avances.' }
    const errors = {}
    try {
      const url = new URL(documentUrl.trim())
      if (!['http:', 'https:'].includes(url.protocol)) errors.document_url = 'Usa un enlace http:// o https:// válido.'
    } catch { errors.document_url = 'Ingresa un enlace válido al documento.' }
    if (description.trim().length < 20) errors.description = 'Describe el avance con al menos 20 caracteres.'
    if (Object.keys(errors).length) return validationFailure(errors)

    if (!/^https?:\/\//i.test(documentUrl.trim())) {
      return {
        ok: false,
        message: 'Ingresa un enlace válido que empiece con http:// o https://.',
      }
    }

    if (description.trim().length < 20) {
      return {
        ok: false,
        message: 'Describe brevemente el contenido del avance.',
      }
    }

    if (deliverable.status === 'Aprobado') {
      return {
        ok: false,
        message: 'El entregable ya fue aprobado.',
      }
    }

    const previousAdvances = getAdvancesByDeliverable(deliverable.id)

    if (previousAdvances.length > 0) {
      const latestReview = advanceReviews.find(
        (item) => item.advance_id === previousAdvances[0].id
      )

      if (!latestReview || latestReview.result !== 'Observado') {
        return {
          ok: false,
          message: 'Solo puedes subir una nueva versión cuando la anterior haya sido observada.',
        }
      }
    }

    const submittedAt = new Date().toISOString()

    const advance = {
      id: nextId(advances),
      deliverable_id: deliverable.id,
      student_id: currentStudent.id,
      version_number: previousAdvances.length + 1,
      document_url: documentUrl.trim(),
      description: description.trim(),
      submitted_at: submittedAt,
    }

    setAdvances((current) => [...current, advance])

    const late = localDate() > deliverable.due_date

    setDeliverables((current) => {
      return current.map((item) => {
        if (item.id === deliverable.id) {
          return {
            ...item,
            status: late ? 'Entregado con retraso' : 'Entregado',
          }
        }

        return item
      })
    })

    return {
      ok: true,
      late,
      advance,
    }
  }

  function getProjectProgress(projectId) {
    const projectDeliverables = getDeliverablesByProject(projectId)

    if (!projectDeliverables.length) return 0

    return projectDeliverables
      .filter((item) => item.status === 'Aprobado')
      .reduce((sum, item) => sum + Number(item.weight), 0)
  }

  const value = {
    deliveryPlanTemplates,
    deliveryPlans,
    deliverables,
    advances,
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
  }

  return (
    <DeliverableContext.Provider value={value}>
      {children}
    </DeliverableContext.Provider>
  )
}

export function useDeliverables() {
  return useContext(DeliverableContext)
}
