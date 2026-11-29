import { useTfc } from '../../context/TfcContext';
import useStudentProject from '../../hooks/useStudentProject';
import StatusTag from '../../components/StatusTag';
import ProgressBar from '../../components/ProgressBar';

export default function VistaConsolidada() {
  const {
    currentStudent,
    getCurrentProject,
    getDeliverablesByProject,
    getProjectProgress,
    getActiveAdvisorshipByProject,
    advisorships,
    advisors,
    getAdvancesByDeliverable,
    getReviewByAdvance,
  } = useTfc();
  const project = useStudentProject();
  if (!project)
    return (
      <section className="app-page">
        <div className="tfc-card access-card">
          <h1>Sin trabajo vigente</h1>
        </div>
      </section>
    );
  const rows = getDeliverablesByProject(project.id);
  const progress = getProjectProgress(project.id);
  const a =
    getActiveAdvisorshipByProject(project.id) ||
    [...advisorships].reverse().find((item) => item.final_project_id === project.id);
  const advisor = advisors.find((x) => x.id === a?.advisor_id);
  let last = null;
  rows.forEach((d) =>
    getAdvancesByDeliverable(d.id).forEach((v) => {
      const r = getReviewByAdvance(v.id);
      if (r && (!last || new Date(r.reviewed_at) > new Date(last.reviewed_at)))
        last = { ...r, deliverable: d };
    })
  );
  return (
    <section className="app-page">
      <div className="breadcrumb">Inicio › Mi trabajo › Vista consolidada</div>
      <div className="project-hero tfc-card">
        <div>
          <div className="tfc-eyebrow">{project.code}</div>
          <h1>{project.title}</h1>
          <StatusTag value={project.status} />
        </div>
        <div className="project-progress-line">
          <ProgressBar value={progress} />
          <span>
            {rows.filter((x) => x.status === 'Aprobado').length} de {rows.length}{' '}
            entregables aprobados
          </span>
        </div>
      </div>
      <div className="project-layout">
        <div className="tfc-card panel">
          <h2>Línea de tiempo del trabajo</h2>
          <div className="deliverable-timeline">
            {!rows.length && <p>Aún no hay un plan de entregables.</p>}
            {rows.map((d, i) => (
              <div className="deliverable-row" key={d.id}>
                <div className="timeline-number">{i + 1}</div>
                <div className="grow">
                  <b>{d.name}</b>
                  <small>
                    {d.due_date} · Peso {d.weight}%
                  </small>
                </div>
                <StatusTag value={d.status} />
              </div>
            ))}
          </div>
        </div>
        <aside>
          <div className="tfc-card side-panel">
            <h3>Última retroalimentación</h3>
            {last ? (
              <>
                <StatusTag value={last.result} />
                <p>{last.correction_instructions || 'Aprobado sin observaciones.'}</p>
                <a href={`/student/retroalimentacion?project=${project.id}`}>
                  Ver todas las revisiones
                </a>
              </>
            ) : (
              <p className="muted">Aún no hay revisiones.</p>
            )}
          </div>
          <div className="tfc-card side-panel">
            <h3>Asesor</h3>
            {advisor ? (
              <>
                <b>
                  {advisor.names} {advisor.last_names}
                </b>
                <p>{advisor.email}</p>
              </>
            ) : (
              <p>Sin asesor asignado.</p>
            )}
          </div>
        </aside>
      </div>
    </section>
  );
}
