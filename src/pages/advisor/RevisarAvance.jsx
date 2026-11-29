import { useState } from 'react';
import { useParams } from 'react-router-dom';
import { useTfc } from '../../context/TfcContext';
import TfcModal from '../../components/TfcModal';
import FieldError from '../../components/FieldError';
import StatusTag from '../../components/StatusTag';
import EmptyState from '../../components/EmptyState';

export default function RevisarAvance() {
  const { id } = useParams();
  const {
    advances,
    deliverables,
    deliveryPlans,
    finalProjects,
    students,
    users,
    getCommentsByAdvance,
    addAdvanceComment,
    reviewAdvance,
    getReviewByAdvance,
    canAccessAdvance,
    canReviewAdvance,
    getAdvancesByDeliverable,
  } = useTfc();
  const advance = advances.find((item) => item.id === Number(id));
  const deliverable = deliverables.find((item) => item.id === advance?.deliverable_id);
  const plan = deliveryPlans.find((item) => item.id === deliverable?.delivery_plan_id);
  const project = finalProjects.find((item) => item.id === plan?.final_project_id);
  const student =
    advance?.student || students.find((item) => item.id === advance?.student_id);
  const [comment, setComment] = useState('');
  const [modal, setModal] = useState('');
  const [instructions, setInstructions] = useState('');
  const [error, setError] = useState('');
  const [commentError, setCommentError] = useState('');
  const [notice, setNotice] = useState('');
  const [sendingComment, setSendingComment] = useState(false);
  const [confirmingReview, setConfirmingReview] = useState(false);

  if (!advance || !canAccessAdvance(advance.id))
    return (
      <section className="app-page">
        <EmptyState
          title="Avance no disponible"
          text="No existe o no pertenece a tus asesorías."
          action={
            <a className="tfc-btn primary" href="/advisor/revision">
              Volver a bandeja
            </a>
          }
        />
      </section>
    );
  const comments = getCommentsByAdvance(advance.id);
  const review = getReviewByAdvance(advance.id);
  const editable = canReviewAdvance(advance.id);
  const versions = getAdvancesByDeliverable(advance.deliverable_id);

  function authorName(item) {
    if (item.author_role === 'advisor') return 'Asesor';
    if (item.author_role === 'student') return 'Estudiante';
    const user = users.find((u) => u.id === item.user_id);
    if (user?.role === 'advisor') return 'Asesor';
    if (user?.role === 'student') return 'Estudiante';
    return 'Usuario';
  }

  async function sendComment() {
    if (!comment.trim()) {
      setCommentError('Escribe un comentario.');
      return;
    }
    setSendingComment(true);
    const result = await addAdvanceComment(advance.id, comment);
    setSendingComment(false);
    if (!result.ok) {
      setCommentError(result.message);
      return;
    }
    setCommentError('');
    setComment('');
    setNotice('Comentario registrado.');
  }

  async function confirm() {
    setConfirmingReview(true);
    const result = await reviewAdvance(
      advance.id,
      modal === 'approve' ? 'Aprobado' : 'Observado',
      instructions
    );
    setConfirmingReview(false);
    if (!result.ok) {
      setError(result.message);
      return;
    }
    setNotice(
      modal === 'approve'
        ? 'Avance aprobado correctamente.'
        : 'Avance observado. El estudiante puede registrar una nueva versión.'
    );
    setModal('');
  }

  return (
    <section className="app-page">
      <div className="page-title">
        <div>
          <h1>
            {deliverable?.name} · versión {advance.version_number}
          </h1>
          <p>{project?.title}</p>
        </div>
        <a className="tfc-btn outline" href="/advisor/revision">
          Volver a bandeja
        </a>
      </div>
      {notice && <div className="tfc-alert success">{notice}</div>}
      <div className="review-layout">
        <div>
          <div className="tfc-card panel">
            <div className="section-head">
              <div>
                <h2>Datos del avance</h2>
                <p>
                  {student?.names} {student?.last_names} ·{' '}
                  {new Date(advance.submitted_at).toLocaleString('es-PE')}
                </p>
              </div>
              <StatusTag value={review?.result || 'En revisión'} />
            </div>
            <p>{advance.description}</p>
            <a
              className="tfc-btn primary"
              href={advance.document_url}
              target="_blank"
              rel="noreferrer"
            >
              Abrir documento
            </a>
          </div>
          <div className="tfc-card panel">
            <h2>Historial de versiones</h2>
            {versions.map((version) => (
              <p key={version.id}>
                <a href={`/advisor/revision/${version.id}`}>
                  Versión {version.version_number}
                </a>{' '}
                · {getReviewByAdvance(version.id)?.result || 'Pendiente de revisión'} ·{' '}
                {new Date(version.submitted_at).toLocaleDateString('es-PE')}
              </p>
            ))}
          </div>
        </div>
        <aside className="tfc-card panel comment-panel">
          <h2>Comentarios</h2>
          <div className="comment-list">
            {comments.length ? (
              comments.map((item) => (
                <div
                  className={`comment ${authorName(item) === 'Asesor' ? 'advisor' : ''}`}
                  key={item.id}
                >
                  <div className="comment-meta">
                    <b>{authorName(item)}</b>
                    <span>{new Date(item.created_at).toLocaleDateString('es-PE')}</span>
                  </div>
                  <p>{item.content}</p>
                </div>
              ))
            ) : (
              <p>Aún no hay comentarios.</p>
            )}
          </div>
          {editable ? (
            <>
              <label>
                Dejar comentario
                <textarea
                  rows="4"
                  value={comment}
                  onChange={(event) => setComment(event.target.value)}
                />
                <FieldError error={commentError} />
              </label>
              <button
                className="tfc-btn outline block"
                disabled={sendingComment}
                onClick={sendComment}
              >
                {sendingComment ? 'Enviando...' : 'Agregar comentario'}
              </button>
            </>
          ) : (
            <p>Consulta en modo de lectura.</p>
          )}
          {review ? (
            <div
              className={`tfc-alert ${review.result === 'Aprobado' ? 'success' : 'warning'}`}
            >
              Este avance fue {review.result.toLowerCase()}.
            </div>
          ) : (
            editable && (
              <div className="review-actions">
                <button
                  className="tfc-btn primary"
                  onClick={() => {
                    setModal('approve');
                    setInstructions('');
                    setError('');
                  }}
                >
                  Aprobar avance
                </button>
                <button
                  className="tfc-btn warning"
                  onClick={() => {
                    setModal('observe');
                    setInstructions('');
                    setError('');
                  }}
                >
                  Observar avance
                </button>
              </div>
            )
          )}
        </aside>
      </div>
      {modal && (
        <TfcModal
          title={modal === 'approve' ? 'Aprobar avance' : 'Observar avance'}
          onClose={() => setModal('')}
          footer={
            <>
              <button className="tfc-btn ghost" onClick={() => setModal('')}>
                Cancelar
              </button>
              <button
                className="tfc-btn primary"
                disabled={confirmingReview}
                onClick={confirm}
              >
                {confirmingReview ? 'Confirmando...' : 'Confirmar'}
              </button>
            </>
          }
        >
          <p>
            {modal === 'approve'
              ? 'Su peso se sumará al avance del trabajo.'
              : 'Indica las correcciones necesarias para la siguiente versión.'}
          </p>
          <label>
            {modal === 'approve' ? 'Comentario opcional' : 'Correcciones obligatorias'}
            <textarea
              rows="5"
              value={instructions}
              onChange={(event) => setInstructions(event.target.value)}
            />
            <FieldError error={error} />
          </label>
        </TfcModal>
      )}
    </section>
  );
}
