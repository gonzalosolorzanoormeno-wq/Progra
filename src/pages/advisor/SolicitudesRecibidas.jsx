import { useMemo, useState } from 'react';
import EmptyState from '../../components/EmptyState';
import StatusTag from '../../components/StatusTag';
import TfcModal from '../../components/TfcModal';
import FieldError from '../../components/FieldError';
import { useAdvisors } from '../../context/AdvisorContext';
import { useAuth } from '../../context/AuthContext';
import { useProjects } from '../../context/ProjectContext';

export default function SolicitudesRecibidas() {
  const { currentAdvisor, students } = useAuth();

  const {
    advisorRequests,
    getAvailableCapacity,
    acceptAdvisorRequest,
    rejectAdvisorRequest,
  } = useAdvisors();

  const { finalProjects } = useProjects();

  const [tab, setTab] = useState('pending');
  const [requestToReject, setRequestToReject] = useState(null);
  const [reason, setReason] = useState('');
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [processingId, setProcessingId] = useState(null);

  const rows = useMemo(() => {
    return advisorRequests
      .filter((request) => {
        const belongsToAdvisor = request.advisor_id === currentAdvisor?.id;
        const matchesTab =
          tab === 'pending'
            ? request.status === 'Pendiente'
            : request.status !== 'Pendiente';

        return belongsToAdvisor && matchesTab;
      })
      .sort((a, b) => {
        return new Date(b.requested_at) - new Date(a.requested_at);
      });
  }, [advisorRequests, currentAdvisor, tab]);

  const availableCapacity = getAvailableCapacity(currentAdvisor?.id);

  const pendingCount = advisorRequests.filter((request) => {
    return request.advisor_id === currentAdvisor?.id && request.status === 'Pendiente';
  }).length;

  function getProject(id) {
    const known = finalProjects.find((project) => project.id === id);
    const stored = advisorRequests.find(
      (request) => request.final_project_id === id
    )?.project;
    return (
      known ||
      (stored ? { id: stored.id, title: stored.titulo, code: stored.codigo } : null)
    );
  }

  function getRequester(id) {
    const known = students.find((student) => student.id === id);
    const member = advisorRequests
      .flatMap((request) => request.project?.members || [])
      .find((item) => item.student_id === id);
    const user = member?.student?.user;
    return (
      known ||
      (user
        ? {
            names: user.nombres,
            last_names: user.apellidos,
            code: member.student.codigo_alumno,
          }
        : null)
    );
  }

  async function acceptRequest(id) {
    setError('');
    setProcessingId(id);

    const result = await acceptAdvisorRequest(id);

    setProcessingId(null);

    if (!result.ok) {
      if (result.type === 'no-capacity') {
        setError('Tu cupo está completo. Termina una asesoría antes de aceptar otra.');
      } else {
        setError(result.message || 'No se pudo aceptar la solicitud.');
      }
      return;
    }

    setNotice('Solicitud aceptada. El trabajo ahora aparece en Mis asesorados.');
  }

  function openReject(request) {
    setRequestToReject(request);
    setReason('');
    setError('');
  }

  async function confirmReject() {
    if (reason.trim().length < 10) {
      setError('El motivo debe tener al menos 10 caracteres.');
      return;
    }

    setProcessingId(requestToReject.id);

    const result = await rejectAdvisorRequest(requestToReject.id, reason);

    setProcessingId(null);

    if (!result.ok) {
      setError(result.message);
      return;
    }

    setRequestToReject(null);
    setReason('');
    setNotice('Solicitud rechazada y motivo registrado.');
  }

  return (
    <section className="app-page">
      <div className="breadcrumb">Inicio › Solicitudes</div>

      <div className="page-title">
        <div>
          <h1>Solicitudes recibidas</h1>
          <p>
            {pendingCount} solicitudes pendientes · {availableCapacity} cupos disponibles
          </p>
        </div>

        <div className="tabs">
          <button
            className={tab === 'pending' ? 'active' : ''}
            onClick={() => setTab('pending')}
          >
            Pendientes
          </button>

          <button
            className={tab === 'resolved' ? 'active' : ''}
            onClick={() => setTab('resolved')}
          >
            Resueltas
          </button>
        </div>
      </div>

      {notice && <div className="tfc-alert success">{notice}</div>}

      {error && !requestToReject && <div className="tfc-alert danger">{error}</div>}

      {availableCapacity === 0 && tab === 'pending' && (
        <div className="tfc-alert warning">
          <b>Cupo completo · 0 de {currentAdvisor?.max_capacity}</b>
          <br />
          Para aceptar una nueva solicitud debes terminar una asesoría vigente. Los
          botones de aceptar quedan deshabilitados.
        </div>
      )}

      {rows.length > 0 ? (
        <div className="request-list">
          {rows.map((request) => {
            const project = getProject(request.final_project_id);
            const student = getRequester(request.requested_by_student_id);
            const busy = processingId === request.id;

            return (
              <article className="tfc-card request-card" key={request.id}>
                <div className="request-head">
                  <div>
                    <h3>{project?.title}</h3>
                    <p>
                      {project?.code} · {student?.names} {student?.last_names}
                    </p>
                  </div>

                  <StatusTag value={request.status} />
                </div>

                <blockquote>“{request.message}”</blockquote>

                <div className="request-foot">
                  <small>
                    Solicitada{' '}
                    {new Date(request.requested_at).toLocaleDateString('es-PE')}
                  </small>

                  {request.status === 'Pendiente' ? (
                    <div>
                      <button
                        className="tfc-btn danger-outline small"
                        disabled={busy}
                        onClick={() => openReject(request)}
                      >
                        Rechazar
                      </button>

                      <button
                        className="tfc-btn primary small"
                        disabled={availableCapacity === 0 || busy}
                        onClick={() => acceptRequest(request.id)}
                      >
                        {busy ? 'Procesando...' : 'Aceptar asesoría'}
                      </button>
                    </div>
                  ) : (
                    request.response_reason && (
                      <small>Motivo: {request.response_reason}</small>
                    )
                  )}
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <EmptyState
          icon="✉"
          title={
            tab === 'pending'
              ? 'Sin solicitudes pendientes'
              : 'Aún no hay solicitudes resueltas'
          }
          text={
            tab === 'pending'
              ? `Tienes ${availableCapacity} cupos disponibles. Los estudiantes te encontrarán según tus líneas de investigación.`
              : 'Las solicitudes aceptadas o rechazadas aparecerán aquí.'
          }
          action={
            tab === 'pending' ? (
              <a className="tfc-btn outline" href="/advisor/ficha">
                Revisar mi ficha
              </a>
            ) : null
          }
        />
      )}

      {requestToReject && (
        <TfcModal
          title="Rechazar solicitud"
          eyebrow="HU-3 · Asesor"
          onClose={() => setRequestToReject(null)}
          footer={
            <>
              <button className="tfc-btn ghost" onClick={() => setRequestToReject(null)}>
                Cancelar
              </button>

              <button
                className="tfc-btn danger"
                disabled={processingId === requestToReject.id}
                onClick={confirmReject}
              >
                {processingId === requestToReject.id
                  ? 'Rechazando...'
                  : 'Rechazar solicitud'}
              </button>
            </>
          }
        >
          <label>
            Motivo del rechazo
            <textarea
              rows="5"
              value={reason}
              onChange={(event) => setReason(event.target.value)}
              placeholder="Explica brevemente el motivo..."
            />
            <FieldError error={error} />
          </label>

          <div className="tfc-alert info">
            El estudiante podrá consultar el motivo y enviar una nueva solicitud a otro
            asesor.
          </div>
        </TfcModal>
      )}
    </section>
  );
}
