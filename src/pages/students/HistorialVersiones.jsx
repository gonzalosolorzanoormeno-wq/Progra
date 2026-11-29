import { useParams } from 'react-router-dom';
import { useTfc } from '../../context/TfcContext';
import EmptyState from '../../components/EmptyState';
import StatusTag from '../../components/StatusTag';

export default function HistorialVersiones() {
  const { id } = useParams();
  const {
    deliverables,
    getAdvancesByDeliverable,
    getReviewByAdvance,
    getCommentsByAdvance,
    canAccessProject,
    deliveryPlans,
  } = useTfc();
  const d = deliverables.find((x) => x.id === Number(id));
  const versions = d ? getAdvancesByDeliverable(d.id) : [];
  const plan = deliveryPlans.find((item) => item.id === d?.delivery_plan_id);
  if (!d || !plan || !canAccessProject(plan.final_project_id))
    return (
      <section className="app-page">
        <div className="tfc-card access-card">
          <h1>Entregable no encontrado</h1>
        </div>
      </section>
    );
  return (
    <section className="app-page">
      <div className="breadcrumb">Inicio › Retroalimentación › Historial</div>
      <div className="page-title">
        <div>
          <h1>Historial de versiones · {d.name}</h1>
          <p>{versions.length} versiones registradas</p>
        </div>
        <a
          className="tfc-btn outline"
          href={`/student/retroalimentacion?project=${plan.final_project_id}`}
        >
          Volver
        </a>
      </div>
      <div className="version-list">
        {!versions.length && (
          <EmptyState
            title="Sin versiones registradas"
            text="El historial aparecerá después de presentar el primer avance."
          />
        )}
        {versions.map((v) => {
          const r = getReviewByAdvance(v.id);
          const comments = getCommentsByAdvance(v.id);
          return (
            <article className="tfc-card version-card" key={v.id}>
              <div className="version-head">
                <div>
                  <b>Versión {v.version_number}</b>
                  <small>
                    Entregada {new Date(v.submitted_at).toLocaleString('es-PE')}
                  </small>
                </div>
                <StatusTag value={r?.result || 'Pendiente de revisión'} />
              </div>
              <p>{v.description}</p>
              <a href={v.document_url} target="_blank" rel="noreferrer">
                Abrir documento ↗
              </a>
              {r && (
                <div
                  className={`tfc-alert ${r.result === 'Aprobado' ? 'success' : 'warning'}`}
                >
                  {r.correction_instructions || 'Versión aprobada sin observaciones.'}
                </div>
              )}
              {comments.length > 0 && (
                <div className="comment-list compact">
                  {comments.map((c) => (
                    <div className="comment" key={c.id}>
                      <p>{c.content}</p>
                      <small>{new Date(c.created_at).toLocaleDateString('es-PE')}</small>
                    </div>
                  ))}
                </div>
              )}
            </article>
          );
        })}
      </div>
    </section>
  );
}
