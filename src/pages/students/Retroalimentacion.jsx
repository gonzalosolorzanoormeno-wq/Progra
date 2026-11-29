import { useState } from 'react';
import { useTfc } from '../../context/TfcContext';
import useStudentProject from '../../hooks/useStudentProject';
import StatusTag from '../../components/StatusTag';
import EmptyState from '../../components/EmptyState';
import FieldError from '../../components/FieldError';

export default function Retroalimentacion() {
  const {
    getDeliverablesByProject,
    getAdvancesByDeliverable,
    getReviewByAdvance,
    getCommentsByAdvance,
    addAdvanceComment,
    users,
  } = useTfc();
  const project = useStudentProject();
  const rows = project ? getDeliverablesByProject(project.id) : [];
  const [reply, setReply] = useState({});
  const [errors, setErrors] = useState({});
  const [notice, setNotice] = useState('');
  const [sendingId, setSendingId] = useState(null);

  const feedback = rows
    .flatMap((deliverable) =>
      getAdvancesByDeliverable(deliverable.id).map((advance) => ({
        deliverable,
        advance,
        review: getReviewByAdvance(advance.id),
        comments: getCommentsByAdvance(advance.id),
      }))
    )
    .filter((item) => item.review || item.comments.length)
    .sort(
      (a, b) =>
        new Date(b.comments.at(-1)?.created_at || b.review?.reviewed_at) -
        new Date(a.comments.at(-1)?.created_at || a.review?.reviewed_at)
    );

  async function send(advanceId) {
    const content = reply[advanceId] || '';
    if (!content.trim()) {
      setErrors({ ...errors, [advanceId]: 'Escribe tu respuesta.' });
      return;
    }
    setSendingId(advanceId);
    const result = await addAdvanceComment(advanceId, content);
    setSendingId(null);
    if (!result.ok) {
      setErrors({ ...errors, [advanceId]: result.message });
      return;
    }
    setErrors({ ...errors, [advanceId]: '' });
    setReply({ ...reply, [advanceId]: '' });
    setNotice('Respuesta registrada.');
  }

  function author(comment) {
    if (comment.author_role === 'advisor') return 'Asesor';
    if (comment.author_role === 'student') return 'Estudiante';
    const user = users.find((item) => item.id === comment.user_id);
    return user?.role === 'advisor'
      ? 'Asesor'
      : user?.role === 'student'
        ? 'Estudiante'
        : 'Usuario';
  }

  return (
    <section className="app-page">
      <div className="page-title">
        <div>
          <h1>Retroalimentación</h1>
          <p>
            {project?.title || 'Selecciona un trabajo para consultar sus comentarios.'}
          </p>
        </div>
        {project && (
          <a
            className="tfc-btn outline"
            href={`/student/trabajo/consolidado?project=${project.id}`}
          >
            Vista consolidada
          </a>
        )}
      </div>
      {notice && <div className="tfc-alert success">{notice}</div>}
      {feedback.length ? (
        <div className="feedback-list">
          {feedback.map(({ deliverable, advance, review, comments }) => (
            <article className="tfc-card feedback-card" key={advance.id}>
              <div className="feedback-head">
                <div>
                  <div className="tfc-eyebrow">
                    {deliverable.name} · v{advance.version_number}
                  </div>
                  <h3>
                    {review
                      ? `Avance ${review.result.toLowerCase()}`
                      : 'Comentarios del avance'}
                  </h3>
                </div>
                <StatusTag value={review?.result || 'Pendiente de revisión'} />
              </div>
              {review?.correction_instructions && (
                <p className="feedback-main">{review.correction_instructions}</p>
              )}
              <div className="comment-list compact">
                {comments.map((comment) => (
                  <div className="comment" key={comment.id}>
                    <b>{author(comment)}</b>
                    <p>{comment.content}</p>
                    <small>
                      {new Date(comment.created_at).toLocaleDateString('es-PE')}
                    </small>
                  </div>
                ))}
              </div>
              <div className="feedback-actions">
                <a
                  className="link-btn"
                  href={`/student/historial/${deliverable.id}?project=${project.id}`}
                >
                  Ver historial de versiones
                </a>
                {project.status === 'En desarrollo' && (
                  <div>
                    <div className="reply-box">
                      <input
                        value={reply[advance.id] || ''}
                        onChange={(event) =>
                          setReply({ ...reply, [advance.id]: event.target.value })
                        }
                        placeholder="Responder al asesor"
                      />
                      <button
                        className="tfc-btn outline small"
                        disabled={sendingId === advance.id}
                        onClick={() => send(advance.id)}
                      >
                        {sendingId === advance.id ? 'Enviando...' : 'Responder'}
                      </button>
                    </div>
                    <FieldError error={errors[advance.id]} />
                  </div>
                )}
              </div>
            </article>
          ))}
        </div>
      ) : (
        <EmptyState
          title="Aún no hay retroalimentación"
          text="Los comentarios aparecerán aquí incluso antes de que el asesor apruebe u observe el avance."
          action={
            <a
              className="tfc-btn outline"
              href={
                project
                  ? `/student/entregables?project=${project.id}`
                  : '/student/trabajo'
              }
            >
              Ver trabajo
            </a>
          }
        />
      )}
    </section>
  );
}
