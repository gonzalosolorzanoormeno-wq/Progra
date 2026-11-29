import { useTfc } from '../../context/TfcContext';
import useStudentProject from '../../hooks/useStudentProject';
import { daysUntil } from '../../helpers/validation';
import StatusTag from '../../components/StatusTag';
import EmptyState from '../../components/EmptyState';

const days = daysUntil;
export default function AlertasEntregables() {
  const { currentStudent, getCurrentProject, getDeliverablesByProject } = useTfc();
  const project = useStudentProject();
  const rows = project ? getDeliverablesByProject(project.id) : [];
  const alerts = rows.filter(
    (x) =>
      !['Aprobado', 'Entregado', 'Entregado con retraso'].includes(x.status) &&
      days(x.due_date) <= 14
  );
  if (!project)
    return (
      <section className="app-page">
        <EmptyState
          title="Trabajo no disponible"
          text="Selecciona un trabajo para consultar sus alertas."
          action={
            <a className="tfc-btn primary" href="/student/trabajo">
              Mis trabajos
            </a>
          }
        />
      </section>
    );
  return (
    <section className="app-page">
      <div className="breadcrumb">Inicio › Entregables › Alertas</div>
      <div className="page-title">
        <div>
          <h1>Alertas de vencimiento</h1>
          <p>Entregables vencidos y próximos a vencer en los siguientes 14 días.</p>
        </div>
        <a
          className="tfc-btn outline"
          href={
            project
              ? `/student/entregables?project=${project.id}`
              : '/student/entregables'
          }
        >
          Ver plan completo
        </a>
      </div>
      {alerts.length ? (
        <div className="alert-list">
          {alerts.map((x) => {
            const d = days(x.due_date);
            return (
              <article
                className={`tfc-card deadline-card ${d < 0 ? 'danger' : d <= 5 ? 'warning' : ''}`}
                key={x.id}
              >
                <div>
                  <StatusTag
                    value={d < 0 ? 'Vencido' : d <= 5 ? 'Próximo' : 'Pendiente'}
                  />
                  <h3>
                    {x.position}. {x.name}
                  </h3>
                  <p>{x.description}</p>
                </div>
                <div className="deadline-side">
                  <b>
                    {d < 0
                      ? `${Math.abs(d)} días vencido`
                      : d === 0
                        ? 'Vence hoy'
                        : `Faltan ${d} días`}
                  </b>
                  <a
                    className="tfc-btn primary small"
                    href={
                      project
                        ? `/student/entregables?project=${project.id}`
                        : '/student/entregables'
                    }
                  >
                    Registrar avance
                  </a>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <EmptyState
          icon="✓"
          title="Todo al día"
          text="No tienes entregables vencidos ni próximos a vencer en los siguientes 14 días."
          action={
            <a
              className="tfc-btn outline"
              href={
                project
                  ? `/student/entregables?project=${project.id}`
                  : '/student/entregables'
              }
            >
              Ver plan de entregables
            </a>
          }
        />
      )}
    </section>
  );
}
