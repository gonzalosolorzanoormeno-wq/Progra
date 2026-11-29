import { useState } from 'react';
import FieldError from '../../components/FieldError';
import TfcModal from '../../components/TfcModal';
import { useAdvisors } from '../../context/AdvisorContext';
import { useAuth } from '../../context/AuthContext';
import { useData } from '../../context/DataContext';
import { useDeliverables } from '../../context/DeliverableContext';
import { useProjects } from '../../context/ProjectContext';
import { useReviews } from '../../context/ReviewContext';

function advisorPrefix(academicDegree) {
  if (academicDegree === 'Doctora') return 'Dra.';
  if (academicDegree === 'Doctor') return 'Dr.';
  return 'Mg.';
}

export default function MiFichaAsesor() {
  const { currentAdvisor, departments, academicDegrees, getDepartmentName } = useAuth();

  const { advisorRequests, getAdvisorActiveCount, getAvailableCapacity, updateAdvisor } =
    useAdvisors();

  const { researchLines } = useData();
  const { deliveryPlans } = useDeliverables();
  const { getResearchLineName } = useProjects();
  const { getPendingAdvancesByAdvisor } = useReviews();

  const [edit, setEdit] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [errors, setErrors] = useState({});
  const [form, setForm] = useState({});
  const [savingProfile, setSavingProfile] = useState(false);

  const advisor = currentAdvisor;

  if (!advisor) return null;

  const activeAdvisorships = getAdvisorActiveCount(advisor.id);
  const availableCapacity = getAvailableCapacity(advisor.id);

  const usedPercentage = advisor.max_capacity
    ? Math.round((activeAdvisorships / advisor.max_capacity) * 100)
    : 0;

  const pendingRequests = advisorRequests.filter((request) => {
    return request.advisor_id === advisor.id && request.status === 'Pendiente';
  }).length;

  const pendingReviews = getPendingAdvancesByAdvisor(advisor.id).length;

  const definedPlans = deliveryPlans.filter(
    (plan) => plan.advisor_id === advisor.id
  ).length;

  function openEdit() {
    setForm({
      academic_degree: advisor.academic_degree,
      department_id: advisor.department_id,
      research_line_ids: [...advisor.research_line_ids],
      experience: advisor.experience,
      max_capacity: advisor.max_capacity,
    });

    setError('');
    setErrors({});
    setEdit(true);
  }

  function toggleResearchLine(id) {
    const selectedLines = form.research_line_ids || [];

    if (selectedLines.includes(id)) {
      setForm({
        ...form,
        research_line_ids: selectedLines.filter((lineId) => lineId !== id),
      });
      return;
    }

    if (selectedLines.length >= 3) {
      setError('Puedes seleccionar hasta 3 líneas de investigación.');
      return;
    }

    setForm({
      ...form,
      research_line_ids: [...selectedLines, id],
    });
  }

  async function saveProfile() {
    setError('');
    setSavingProfile(true);

    const result = await updateAdvisor(advisor.id, {
      ...form,
      department_id: Number(form.department_id),
      max_capacity: Number(form.max_capacity),
    });

    setSavingProfile(false);

    if (!result.ok) {
      setErrors(result.errors || {});
      setError(result.errors ? '' : result.message);
      return;
    }

    setErrors({});
    setEdit(false);
    setNotice('Ficha actualizada correctamente.');
  }

  return (
    <section className="app-page">
      <div className="breadcrumb">Inicio › Mi ficha de asesor</div>

      <div className="page-title">
        <div>
          <h1>Mi ficha de asesor</h1>
          <p>Así te ven los estudiantes en el directorio público.</p>
        </div>

        <button className="tfc-btn outline" onClick={openEdit}>
          Editar ficha
        </button>
      </div>

      {notice && <div className="tfc-alert success">{notice}</div>}

      <div className="profile-layout">
        <div>
          <div className="tfc-card advisor-profile">
            <div className="tfc-avatar large">
              {advisor.names[0]}
              {advisor.last_names[0]}
            </div>

            <div>
              <h2>
                {advisorPrefix(advisor.academic_degree)} {advisor.names}{' '}
                {advisor.last_names}
              </h2>

              <p>
                {advisor.academic_degree} · Departamento de{' '}
                {getDepartmentName(advisor.department_id)} · {advisor.email}
              </p>

              <div className="chip-row">
                {advisor.research_line_ids.map((id) => (
                  <span className="tfc-chip" key={id}>
                    {getResearchLineName(id)}
                  </span>
                ))}
              </div>
            </div>
          </div>

          <div className="tfc-card panel">
            <h2>Experiencia</h2>
            <p>{advisor.experience}</p>

            <div className="metric-grid">
              <div>
                <span>Trabajos asesorados</span>
                <b>{advisor.metrics.total_advised}</b>
              </div>
              <div>
                <span>Concluidos</span>
                <b>{advisor.metrics.completed}</b>
              </div>
              <div>
                <span>Tiempo de revisión</span>
                <b>{advisor.metrics.review_time}</b>
              </div>
              <div>
                <span>Sustentaciones como jurado</span>
                <b>{advisor.metrics.jury_count}</b>
              </div>
            </div>
          </div>
        </div>

        <aside>
          <div className="tfc-card side-panel">
            <div className="tfc-eyebrow">Cupo de asesoría</div>

            <div className="capacity-big">
              <b>{availableCapacity}</b>
              disponibles de {advisor.max_capacity}
            </div>

            <div className="tfc-progress">
              <div style={{ width: `${usedPercentage}%` }} />
            </div>

            <small>
              {activeAdvisorships} trabajos a cargo · {100 - usedPercentage}% de cupo
              disponible
            </small>
          </div>

          <div className="tfc-card side-panel">
            <div className="tfc-eyebrow">Pendientes de ti</div>

            <div className="weight-row">
              <span>Solicitudes recibidas</span>
              <b>{pendingRequests}</b>
            </div>

            <div className="weight-row">
              <span>Avances por revisar</span>
              <b>{pendingReviews}</b>
            </div>

            <div className="weight-row">
              <span>Planes definidos</span>
              <b>{definedPlans}</b>
            </div>

            <a className="tfc-btn outline block" href="/advisor/revision">
              Ir a bandeja de revisión
            </a>
          </div>
        </aside>
      </div>

      {edit && (
        <TfcModal
          title="Editar mi ficha"
          eyebrow="HU-3 · Asesor"
          onClose={() => setEdit(false)}
          footer={
            <>
              <button className="tfc-btn ghost" onClick={() => setEdit(false)}>
                Cancelar
              </button>

              <button
                className="tfc-btn primary"
                disabled={savingProfile}
                onClick={saveProfile}
              >
                {savingProfile ? 'Guardando...' : 'Guardar ficha'}
              </button>
            </>
          }
        >
          <div className="form-grid two">
            <label>
              Grado académico
              <select
                value={form.academic_degree || ''}
                onChange={(event) => {
                  setForm({
                    ...form,
                    academic_degree: event.target.value,
                  });
                }}
              >
                {academicDegrees.map((degree) => (
                  <option key={degree}>{degree}</option>
                ))}
              </select>
              <FieldError error={errors.academic_degree} />
            </label>

            <label>
              Departamento
              <select
                value={form.department_id || 1}
                onChange={(event) => {
                  setForm({
                    ...form,
                    department_id: event.target.value,
                  });
                }}
              >
                {departments.map((department) => (
                  <option key={department.id} value={department.id}>
                    {department.name}
                  </option>
                ))}
              </select>
              <FieldError error={errors.department_id} />
            </label>
          </div>

          <label>
            Líneas de investigación
            <div className="choice-chips">
              {researchLines.map((researchLine) => (
                <button
                  type="button"
                  key={researchLine.id}
                  className={
                    form.research_line_ids?.includes(researchLine.id) ? 'selected' : ''
                  }
                  onClick={() => toggleResearchLine(researchLine.id)}
                >
                  {researchLine.name}
                </button>
              ))}
            </div>
            <FieldError error={errors.research_line_ids} />
          </label>

          <label>
            Experiencia
            <textarea
              rows="5"
              value={form.experience || ''}
              onChange={(event) => {
                setForm({
                  ...form,
                  experience: event.target.value,
                });
              }}
            />
            <FieldError error={errors.experience} />
          </label>

          <label>
            Cupo máximo
            <input
              type="number"
              min={activeAdvisorships}
              value={form.max_capacity ?? ''}
              onChange={(event) => {
                setForm({
                  ...form,
                  max_capacity: event.target.value,
                });
              }}
            />
            <FieldError error={errors.max_capacity} />
          </label>

          {error && <div className="tfc-alert danger">{error}</div>}
        </TfcModal>
      )}
    </section>
  );
}
