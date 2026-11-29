import { useTfc } from '../../context/TfcContext';
import EmptyState from '../../components/EmptyState';

export default function BandejaRevision() {
  const {
    currentAdvisor,
    getPendingAdvancesByAdvisor,
    deliverables,
    deliveryPlans,
    finalProjects,
  } = useTfc();
  const rows = getPendingAdvancesByAdvisor(currentAdvisor?.id);
  function detail(advance) {
    const deliverable = deliverables.find((x) => x.id === advance.deliverable_id);
    const plan = deliveryPlans.find((x) => x.id === deliverable?.delivery_plan_id);
    const project = finalProjects.find((x) => x.id === plan?.final_project_id);
    return { deliverable, project };
  }
  return (
    <section className="app-page">
      <div className="breadcrumb">Inicio › Bandeja de revisión</div>
      <div className="page-title">
        <div>
          <h1>Bandeja de revisión</h1>
          <p>{rows.length} avances pendientes · ordenados por antigüedad de entrega</p>
        </div>
      </div>
      {rows.length ? (
        <div className="tfc-card table-panel">
          <table className="tfc-table">
            <thead>
              <tr>
                <th>Trabajo</th>
                <th>Entregable</th>
                <th>Versión</th>
                <th>Entregado</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {rows.map((a) => {
                const d = detail(a);
                return (
                  <tr key={a.id}>
                    <td>
                      <b>{d.project?.title}</b>
                      <small>{d.project?.code}</small>
                    </td>
                    <td>{d.deliverable?.name}</td>
                    <td>v{a.version_number}</td>
                    <td>{new Date(a.submitted_at).toLocaleDateString('es-PE')}</td>
                    <td>
                      <a
                        className="tfc-btn primary small"
                        href={`/advisor/revision/${a.id}`}
                      >
                        Revisar
                      </a>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <EmptyState
          icon="✓"
          title="Sin avances por revisar"
          text="Revisaste todo lo que tus asesorados entregaron."
          action={
            <a className="tfc-btn outline" href="/advisor/asesorados">
              Ver mis asesorados
            </a>
          }
        />
      )}
    </section>
  );
}
