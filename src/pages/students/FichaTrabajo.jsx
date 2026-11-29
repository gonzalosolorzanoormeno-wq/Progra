import { useState } from 'react';
import useStudentProject from '../../hooks/useStudentProject';
import FieldError from '../../components/FieldError';
import { useTfc } from '../../context/TfcContext';
import StatusTag from '../../components/StatusTag';
import ProgressBar from '../../components/ProgressBar';
import TfcModal from '../../components/TfcModal';

export default function FichaTrabajo() {
  const {
    currentStudent,
    getCurrentProject,
    getProjectMembers,
    getResearchLineName,
    getActiveAdvisorshipByProject,
    advisors,
    advisorships,
    canManageProject,
    getDeliverablesByProject,
    getProjectProgress,
    changeProjectStatus,
  } = useTfc();
  const project = useStudentProject();
  const [statusModal, setStatusModal] = useState('');
  const [reason, setReason] = useState('');
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [savingStatus, setSavingStatus] = useState(false);

  if (!project)
    return (
      <section className="app-page">
        <div className="breadcrumb">Inicio › Mi trabajo</div>
        <div className="tfc-card access-card">
          <h1>Aún no tienes un trabajo vigente</h1>
          <p>Registra tu propuesta para comenzar.</p>
          <a className="tfc-btn primary" href="/student/trabajo/nuevo">
            Registrar trabajo
          </a>
        </div>
      </section>
    );
  const editable = canManageProject(project.id);
  const members = getProjectMembers(project.id);
  const advisorship =
    getActiveAdvisorshipByProject(project.id) ||
    [...advisorships].reverse().find((item) => item.final_project_id === project.id);
  const advisor = advisorship
    ? advisors.find((x) => x.id === advisorship.advisor_id)
    : null;
  const rows = getDeliverablesByProject(project.id);
  const progress = getProjectProgress(project.id);

  async function changeStatus() {
    setError('');
    setSavingStatus(true);
    const r = await changeProjectStatus(project.id, statusModal, reason);
    setSavingStatus(false);
    if (!r.ok) return setError(r.message);
    setNotice(`Estado actualizado a ${statusModal}.`);
    setStatusModal('');
    setReason('');
  }

  return (
    <section className="app-page">
      <div className="breadcrumb">Inicio › Mi trabajo › Ficha</div>
      <div className="project-hero tfc-card">
        <div>
          <div className="tfc-eyebrow">{project.code}</div>
          <h1>{project.title}</h1>
          <p>
            {getResearchLineName(project.research_line_id)} ·{' '}
            {members.map((x) => `${x.student.names} ${x.student.last_names}`).join(', ')}
          </p>
        </div>
        <div className="project-hero-actions">
          <>
            {editable && (
              <a
                className="tfc-btn outline"
                href={`/student/trabajo/editar?project=${project.id}`}
              >
                Editar ficha
              </a>
            )}
          </>
          {editable && (
            <button
              className="tfc-btn danger-outline"
              onClick={() => setStatusModal('Desistido')}
            >
              Cambiar estado
            </button>
          )}
        </div>
        <div className="project-progress-line">
          <ProgressBar value={progress} />
          <span>
            {rows.filter((x) => x.status === 'Aprobado').length} de {rows.length || 0}{' '}
            entregables aprobados
          </span>
        </div>
      </div>
      {notice && <div className="tfc-alert success">{notice}</div>}
      {!editable && (
        <div className="tfc-alert info">
          Consulta de la ficha. Los trabajos finalizados se conservan en modo de lectura.
        </div>
      )}
      <div className="form-actions">
        <a
          className="tfc-btn outline"
          href={`/student/trabajo/consolidado?project=${project.id}`}
        >
          Vista consolidada
        </a>
        <a
          className="tfc-btn outline"
          href={`/student/entregables?project=${project.id}`}
        >
          Ver entregables
        </a>
      </div>
      <div className="project-layout">
        <div>
          <div className="tfc-card panel">
            <h2>Resumen</h2>
            <p>{project.summary}</p>
            <h3>Objetivos</h3>
            <p>{project.objectives}</p>
            <div>
              {(project.keywords || []).map((k) => (
                <span className="tfc-chip" key={k}>
                  {k}
                </span>
              ))}
            </div>
          </div>
          {!advisor && (
            <div className="tfc-card no-advisor">
              <div className="no-advisor-icon">○</div>
              <h2>Aún no tienes asesor</h2>
              <p>
                Elige un asesor con disponibilidad y envía una solicitud con el sustento
                de tu trabajo.
              </p>
              <a className="tfc-btn primary" href="/student/directorio-asesores">
                Buscar asesor con cupo
              </a>
            </div>
          )}
        </div>
        <aside>
          <div className="tfc-card side-panel">
            <h3>Equipo</h3>
            {members.map((m) => (
              <div className="small-person" key={m.id}>
                <span>
                  {m.student.names[0]}
                  {m.student.last_names[0]}
                </span>
                <div>
                  <b>
                    {m.student.names} {m.student.last_names}
                  </b>
                  <small>{m.responsible ? 'Responsable' : 'Integrante'}</small>
                </div>
              </div>
            ))}
            <a href={`/student/trabajo/equipo?project=${project.id}`}>Ver equipo</a>
          </div>
          <div className="tfc-card side-panel">
            <h3>Asesoría</h3>
            {advisor ? (
              <>
                <b>
                  {advisor.names} {advisor.last_names}
                </b>
                <p>{advisorship.end_date ? 'Asesoría finalizada' : 'Asesoría activa'}</p>
                <a href={`/student/entregables?project=${project.id}`}>
                  Plan de entregables
                </a>
              </>
            ) : (
              <>
                <p>Sin asesor asignado.</p>
                <a className="tfc-btn warning block" href="/student/directorio-asesores">
                  Solicitar asesor
                </a>
              </>
            )}
          </div>
          <div className="tfc-card side-panel">
            <h3>Estado</h3>
            <StatusTag value={project.status} />
            {editable && project.status === 'En desarrollo' && (
              <button
                className="tfc-btn outline block"
                onClick={() => setStatusModal('Concluido')}
              >
                Marcar concluido
              </button>
            )}
          </div>
        </aside>
      </div>
      {statusModal && (
        <TfcModal
          title="Cambiar estado del trabajo"
          eyebrow="HU-2 · Estado"
          onClose={() => setStatusModal('')}
          footer={
            <>
              <button className="tfc-btn ghost" onClick={() => setStatusModal('')}>
                Cancelar
              </button>
              <button
                className={`tfc-btn ${statusModal === 'Desistido' ? 'danger' : 'primary'}`}
                disabled={savingStatus}
                onClick={changeStatus}
              >
                {savingStatus ? 'Guardando...' : 'Guardar cambio'}
              </button>
            </>
          }
        >
          <p>
            El trabajo pasará a <b>{statusModal}</b>.
          </p>
          <label>
            Motivo del cambio
            <textarea
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Registra el motivo..."
            />
            <FieldError error={error} />
          </label>
        </TfcModal>
      )}
    </section>
  );
}
