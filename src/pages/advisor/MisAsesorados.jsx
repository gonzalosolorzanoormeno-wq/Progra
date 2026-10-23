import { useState } from 'react'
import FieldError from '../../components/FieldError'
import EmptyState from '../../components/EmptyState'
import ProgressBar from '../../components/ProgressBar'
import StatusTag from '../../components/StatusTag'
import TfcModal from '../../components/TfcModal'
import { useAdvisors } from '../../context/AdvisorContext'
import { useAuth } from '../../context/AuthContext'
import { useDeliverables } from '../../context/DeliverableContext'
import { useProjects } from '../../context/ProjectContext'
import { useReviews } from '../../context/ReviewContext'

export default function MisAsesorados() {
  const { currentAdvisor } = useAuth()

  const {
    advisorships,
    finishAdvisorship,
  } = useAdvisors()

  const {
    finalProjects,
    getProjectMembers,
  } = useProjects()

  const {
    getProjectProgress,
    getDeliverablesByProject,
  } = useDeliverables()

  const { getPendingAdvancesByAdvisor } = useReviews()

  const [selected, setSelected] = useState(null)
  const [reason, setReason] = useState('')
  const [notice, setNotice] = useState('')
  const [error, setError] = useState('')

  const activeAdvisorships = advisorships.filter((advisorship) => {
    return (
      advisorship.advisor_id === currentAdvisor?.id &&
      advisorship.end_date === null
    )
  })

  const pendingAdvances = getPendingAdvancesByAdvisor(currentAdvisor?.id)

  function getProject(advisorship) {
    return finalProjects.find(
      (project) => project.id === advisorship.final_project_id
    )
  }

  function openFinish(advisorship) {
    setSelected(advisorship)
    setReason('')
    setError('')
  }

  function finish() {
    if (reason.trim().length < 10) {
      setError('El motivo debe tener al menos 10 caracteres.')
      return
    }

    const result = finishAdvisorship(selected.id, reason)

    if (!result.ok) {
      setError(result.message)
      return
    }

    setSelected(null)
    setReason('')
    setNotice(
      'Asesoría terminada. Tu cupo disponible aumentó automáticamente.'
    )
  }

  return (
    <section className="app-page">
      <div className="breadcrumb">
        Inicio › Mis asesorados
      </div>

      <div className="page-title">
        <div>
          <h1>Mis asesorados</h1>
          <p>
            {activeAdvisorships.length} trabajos a cargo · {pendingAdvances.length} avances pendientes de revisión
          </p>
        </div>

        <a
          className="tfc-btn outline"
          href="/advisor/revision"
        >
          Ir a bandeja de revisión
        </a>
      </div>

      {notice && (
        <div className="tfc-alert success">
          {notice}
        </div>
      )}

      {activeAdvisorships.length > 0 ? (
        <div className="advised-grid">
          {activeAdvisorships.map((advisorship) => {
            const project = getProject(advisorship)
            const progress = getProjectProgress(project.id)
            const deliverables = getDeliverablesByProject(project.id)
            const nextDeliverable = deliverables.find(
              (deliverable) => deliverable.status !== 'Aprobado'
            )
            const members = getProjectMembers(project.id)

            return (
              <article
                className="tfc-card advised-card"
                key={advisorship.id}
              >
                <div className="advised-top">
                  <StatusTag value={project.status} />
                  <small>{project.code}</small>
                </div>

                <h3>{project.title}</h3>

                <p>
                  {members
                    .map((member) => {
                      return `${member.student.names} ${member.student.last_names}`
                    })
                    .join(', ')}
                </p>

                <ProgressBar value={progress} />

                <small>
                  {nextDeliverable
                    ? `Próximo: ${nextDeliverable.name} · ${nextDeliverable.due_date}`
                    : 'Sin entregables pendientes'}
                </small>

                <div className="advised-actions">
                  <a
                    className="tfc-btn primary small"
                    href={`/advisor/plan?project=${project.id}`}
                  >
                    {deliverables.length ? 'Ver plan' : 'Definir plan'}
                  </a>

                  <button
                    className="tfc-btn danger-outline small"
                    onClick={() => openFinish(advisorship)}
                  >
                    Terminar asesoría
                  </button>
                </div>
              </article>
            )
          })}
        </div>
      ) : (
        <EmptyState
          icon="✓"
          title="No tienes asesorías activas"
          text="Cuando aceptes una solicitud, el trabajo aparecerá aquí."
          action={(
            <a className="tfc-btn outline" href="/advisor/solicitudes">
              Ver solicitudes
            </a>
          )}
        />
      )}

      {pendingAdvances.length > 0 && (
        <div className="tfc-card table-panel">
          <div className="section-head">
            <div>
              <h2>Avances pendientes de revisión</h2>
              <p>Los más antiguos aparecen primero.</p>
            </div>

            <a href="/advisor/revision">Ver todos</a>
          </div>

          <table className="tfc-table">
            <tbody>
              {pendingAdvances.slice(0, 4).map((advance) => (
                <tr key={advance.id}>
                  <td>Avance #{advance.id}</td>
                  <td>Versión {advance.version_number}</td>
                  <td>
                    {new Date(advance.submitted_at).toLocaleDateString('es-PE')}
                  </td>
                  <td>
                    <a href={`/advisor/revision/${advance.id}`}>
                      Revisar
                    </a>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {selected && (
        <TfcModal
          title="Terminar la asesoría"
          eyebrow="HU-3 · Asesor"
          onClose={() => setSelected(null)}
          footer={(
            <>
              <button
                className="tfc-btn ghost"
                onClick={() => setSelected(null)}
              >
                Cancelar
              </button>

              <button
                className="tfc-btn danger"
                onClick={finish}
              >
                Terminar asesoría
              </button>
            </>
          )}
        >
          <p>
            El trabajo <b>{getProject(selected)?.title}</b> dejará de aparecer en tus asesorías activas y podrá solicitar otro asesor.
          </p>

          <label>
            Motivo obligatorio
            <textarea
              rows="5"
              value={reason}
              onChange={(event) => setReason(event.target.value)}
              placeholder="Explica el motivo para la coordinación..."
            />
            <FieldError error={error} />
          </label>



          <div className="tfc-alert danger">
            La asesoría dejará de considerarse activa y tu cupo disponible aumentará en 1.
          </div>
        </TfcModal>
      )}
    </section>
  )
}
