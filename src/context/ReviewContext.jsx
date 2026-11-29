import { createContext, useContext, useMemo } from 'react';
import { useAuth } from './AuthContext';
import { useProjects } from './ProjectContext';
import { useDeliverables } from './DeliverableContext';
import { apiFetch } from '../services/api';

const ReviewContext = createContext();

function normalizeComment(comment, advanceId) {
  return {
    id: comment.id,
    advance_id: advanceId,
    user_id: comment.author_id,
    author_role: comment.author?.rol === 'asesor' ? 'advisor' : 'student',
    author_name: [comment.author?.nombres, comment.author?.apellidos]
      .filter(Boolean)
      .join(' '),
    content: comment.contenido,
    created_at: comment.created_at,
  };
}

export function ReviewProvider({ children }) {
  const { currentUser, currentAdvisor, currentStudent } = useAuth();
  const { finalProjects, projectMembers } = useProjects();
  const {
    advances,
    deliverables,
    deliveryPlans,
    loadingDeliverables,
    refreshAllDeliverables,
    syncProjectDeliverables,
    getDeliverablesByProject,
    getAdvancesByDeliverable,
  } = useDeliverables();

  const advanceComments = useMemo(() => {
    return advances.flatMap((advance) =>
      (advance._raw.comments || []).map((comment) =>
        normalizeComment(comment, advance.id)
      )
    );
  }, [advances]);

  const advanceReviews = useMemo(() => {
    return advances
      .filter((advance) => ['aprobado', 'observado'].includes(advance._raw.desenlace))
      .map((advance) => {
        const reviewComment = [...(advance._raw.comments || [])]
          .reverse()
          .find((comment) => ['aprobacion', 'observacion'].includes(comment.tipo));
        return {
          id: reviewComment?.id || advance.id,
          advance_id: advance.id,
          advisor_id: reviewComment?.author_id,
          result: advance._raw.desenlace === 'aprobado' ? 'Aprobado' : 'Observado',
          correction_instructions: reviewComment?.contenido || '',
          reviewed_at: reviewComment?.created_at || advance.submitted_at,
        };
      });
  }, [advances]);

  function getProjectForAdvance(advanceId) {
    const advance = advances.find((item) => item.id === Number(advanceId));
    const deliverable = deliverables.find((item) => item.id === advance?.deliverable_id);
    const plan = deliveryPlans.find((item) => item.id === deliverable?.delivery_plan_id);
    return finalProjects.find((item) => item.id === plan?.final_project_id);
  }

  function canAccessAdvance(advanceId) {
    const project = getProjectForAdvance(advanceId);
    if (!project || !currentUser) return false;
    if (currentAdvisor) return Number(project.advisor_id) === Number(currentAdvisor.id);
    return Boolean(
      currentStudent &&
        projectMembers.some(
          (member) =>
            member.final_project_id === project.id &&
            member.student_id === currentStudent.id
        )
    );
  }

  function canReviewAdvance(advanceId) {
    const project = getProjectForAdvance(advanceId);
    return Boolean(
      currentAdvisor &&
        project?.status === 'En desarrollo' &&
        Number(project.advisor_id) === Number(currentAdvisor.id)
    );
  }

  function getPendingAdvancesByAdvisor(advisorId) {
    if (Number(currentAdvisor?.id) !== Number(advisorId)) return [];
    return advances
      .filter(
        (advance) =>
          advance._raw.desenlace === 'en_revision' && canReviewAdvance(advance.id)
      )
      .sort(
        (first, second) => new Date(first.submitted_at) - new Date(second.submitted_at)
      );
  }

  function getReviewByAdvance(advanceId) {
    return (
      advanceReviews.find((review) => review.advance_id === Number(advanceId)) || null
    );
  }

  function getCommentsByAdvance(advanceId) {
    return advanceComments
      .filter((comment) => comment.advance_id === Number(advanceId))
      .sort((first, second) => new Date(first.created_at) - new Date(second.created_at));
  }

  async function addAdvanceComment(advanceId, content) {
    if (!canAccessAdvance(advanceId))
      return { ok: false, message: 'No tienes acceso a este avance.' };
    const project = getProjectForAdvance(advanceId);
    try {
      await apiFetch(`/api/submissions/${advanceId}/comments`, {
        method: 'POST',
        body: JSON.stringify({ contenido: content.trim() }),
      });
      await syncProjectDeliverables(project.id);
      return { ok: true };
    } catch (error) {
      return { ok: false, message: error.message };
    }
  }

  async function reviewAdvance(advanceId, result, instructions) {
    if (!canReviewAdvance(advanceId))
      return { ok: false, message: 'Solo el asesor asignado puede revisar este avance.' };
    if (!['Aprobado', 'Observado'].includes(result))
      return { ok: false, message: 'Resultado inválido.' };
    if (result === 'Observado' && (!instructions || instructions.trim().length < 10))
      return {
        ok: false,
        message: 'Indica las correcciones con al menos diez caracteres.',
      };
    const project = getProjectForAdvance(advanceId);
    try {
      await apiFetch(`/api/submissions/${advanceId}/review`, {
        method: 'PATCH',
        body: JSON.stringify({
          desenlace: result === 'Aprobado' ? 'aprobado' : 'observado',
          comentario: instructions?.trim() || 'Avance aprobado por el asesor.',
        }),
      });
      await syncProjectDeliverables(project.id);
      return { ok: true };
    } catch (error) {
      return { ok: false, message: error.message };
    }
  }

  const value = {
    advanceReviews,
    advanceComments,
    loadingReviews: loadingDeliverables,
    refreshReviewsAndComments: refreshAllDeliverables,
    getDeliverablesByProject,
    getAdvancesByDeliverable,
    getPendingAdvancesByAdvisor,
    getReviewByAdvance,
    getCommentsByAdvance,
    addAdvanceComment,
    reviewAdvance,
    canAccessAdvance,
    canReviewAdvance,
  };
  return <ReviewContext.Provider value={value}>{children}</ReviewContext.Provider>;
}

export function useReviews() {
  return useContext(ReviewContext);
}
