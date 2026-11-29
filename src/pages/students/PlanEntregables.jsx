import { useMemo, useState } from 'react';
import { useTfc } from '../../context/TfcContext';
import useStudentProject from '../../hooks/useStudentProject';
import FieldError from '../../components/FieldError';
import { daysUntil } from '../../helpers/validation';
import StatusTag from '../../components/StatusTag';
import ProgressBar from '../../components/ProgressBar';
import EmptyState from '../../components/EmptyState';
import TfcModal from '../../components/TfcModal';

function fmt(date) {
  if (!date) return '';
  const [y, m, d] = date.split('-');
  return `${d}/${m}/${y}`;
}

export default function PlanEntregables() {
  const {
    currentStudent,
    getCurrentProject,
    getDeliverablesByProject,
    getProjectProgress,
    submitAdvance,
    getAdvancesByDeliverable,
  } = useTfc();
  const project = useStudentProject();
  const rows = project ? getDeliverablesByProject(project.id) : [];
  const progress = project ? getProjectProgress(project.id) : 0;
  const [selected, setSelected] = useState(null);
  const [url, setUrl] = useState('');
  const [description, setDescription] = useState('');
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [errors, setErrors] = useState({});
  const [submittingAdvance, setSubmittingAdvance] = useState(false);
  const alerts = useMemo(
    () =>
      rows
        .filter(
          (x) =>
            ['Pendiente', 'Observado'].includes(x.status) && daysUntil(x.due_date) <= 14
        )
        .slice(0, 3),
    [rows]
  );

  function open(row) {
    setSelected(row);
    setUrl('');
    setDescription('');
    setError('');
    setErrors({});
  }

  async function submit() {
    setError('');
    setSubmittingAdvance(true);
    const r = await submitAdvance(selected.id, url, description);
    setSubmittingAdvance(false);
    if (!r.ok) {
      setErrors(r.errors || {});
      setError(r.errors ? '' : r.message);
      return;
    }
    setNotice(
      r.late ? 'Avance registrado con retraso.' : 'Avance registrado correctamente.'
    );
    setSelected(null);
  }

  if (!project)
    return (
      <section className="app-page">
        <EmptyState
          icon="＋"
          title="Aún no tienes un trabajo"
          text="Registra un trabajo antes de consultar entregables."
          action={
            <a className="tfc-btn primary" href="/student/trabajo/nuevo">
              Registrar trabajo
            </a>
          }
        />
      </section>
    );
  if (!rows.length)
    return (
      <section className="app-page">
        <div className="breadcrumb">Inicio › Entregables</div>
        <div className="page-title">
          <div>
            <h1>Plan de entregables</h1>
            <p>{project.title}</p>
          </div>
        </div>
        <EmptyState
          icon="⋮"
          title="Aún no hay plan definido"
          text="Tu asesor debe definir los entregables con sus fechas límite y pesos. Te avisaremos cuando el plan esté listo."
          action={
            <a
              className="tfc-btn outline"
              href={`/student/trabajo/ficha?project=${project.id}`}
            >
              Volver a mi trabajo
            </a>
          }
        />
      </section>
    );
  return (
    <section className="app-page">
      <div className="breadcrumb">Inicio › Entregables</div>
      <div className="page-title">
        <div>
          <h1>Plan de entregables</h1>
          <p>{project.title}</p>
        </div>
        <a className="tfc-btn outline" href={`/student/alertas?project=${project.id}`}>
          Ver alertas
        </a>
      </div>
      {notice && <div className="tfc-alert success">{notice}</div>}
      <div className="plan-layout">
        <div className="tfc-card panel">
          <div className="section-head">
            <div>
              <h2>Entregables</h2>
              <p>{rows.length} hitos ordenados por fecha</p>
            </div>
            <div className="progress-summary">
              <span>Avance acumulado</span>
              <ProgressBar value={progress} />
            </div>
          </div>
          <div className="deliverable-timeline">
            {rows.map((row, index) => {
              const versions = getAdvancesByDeliverable(row.id);
              return (
                <div
                  className={`deliverable-row ${row.status === 'Observado' ? 'observed' : ''}`}
                  key={row.id}
                >
                  <div className="timeline-number">{index + 1}</div>
                  <div className="grow">
                    <div className="deliverable-head">
                      <div>
                        <b>{row.name}</b>
                        <small>
                          Fecha límite: {fmt(row.due_date)} · Peso {row.weight}%{' '}
                          {row.required ? '· Obligatorio' : ''}
                        </small>
                      </div>
                      <StatusTag
                        value={
                          row.status === 'Pendiente' && daysUntil(row.due_date) < 0
                            ? 'Vencido sin presentar'
                            : row.status
                        }
                      />
                    </div>
                    <p>{row.description}</p>
                    {versions.length > 0 && (
                      <small>
                        Última versión: v{versions[0].version_number} ·{' '}
                        {new Date(versions[0].submitted_at).toLocaleDateString('es-PE')}
                      </small>
                    )}
                  </div>
                  <div className="deliverable-actions">
                    {project.status === 'En desarrollo' &&
                      row.status !== 'Aprobado' &&
                      (!versions.length || row.status === 'Observado') && (
                        <button
                          className={`tfc-btn ${row.status === 'Observado' ? 'warning' : 'outline'} small`}
                          onClick={() => open(row)}
                        >
                          {versions.length
                            ? 'Registrar nueva versión'
                            : 'Registrar avance'}
                        </button>
                      )}{' '}
                    {versions.length > 0 && (
                      <a
                        className="link-btn"
                        href={`/student/historial/${row.id}?project=${project.id}`}
                      >
                        Ver historial
                      </a>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
        <aside>
          <div className="tfc-card side-panel">
            <h3>Composición del avance</h3>
            {rows.map((x) => (
              <div className="weight-row" key={x.id}>
                <span>
                  {x.position}. {x.name}
                </span>
                <b>{x.weight}%</b>
              </div>
            ))}
            <div className="weight-row total">
              <span>Total</span>
              <b>{rows.reduce((s, x) => s + Number(x.weight), 0)}%</b>
            </div>
          </div>
          <div className="tfc-card side-panel">
            <h3>Alertas de vencimiento</h3>
            {alerts.length ? (
              alerts.map((x) => (
                <div className="mini-alert" key={x.id}>
                  <StatusTag value={x.status} />
                  <b>{x.name}</b>
                  <small>{fmt(x.due_date)}</small>
                </div>
              ))
            ) : (
              <p className="muted">Todo al día.</p>
            )}
            <a href={`/student/alertas?project=${project.id}`}>Ver alertas</a>
          </div>
        </aside>
      </div>
      {selected && (
        <TfcModal
          title="Registrar avance"
          eyebrow={`Entregable ${selected.position} · Estudiante`}
          onClose={() => setSelected(null)}
          footer={
            <>
              <button className="tfc-btn ghost" onClick={() => setSelected(null)}>
                Cancelar
              </button>
              <button
                className="tfc-btn primary"
                disabled={submittingAdvance}
                onClick={submit}
              >
                {submittingAdvance ? 'Registrando...' : 'Registrar avance'}
              </button>
            </>
          }
        >
          <div
            className={`tfc-alert ${new Date() > new Date(selected.due_date + 'T23:59:59') ? 'warning' : 'success'}`}
          >
            {new Date() > new Date(selected.due_date + 'T23:59:59')
              ? 'La fecha límite ya venció. El avance quedará registrado con retraso.'
              : 'Este entregable todavía se encuentra dentro del plazo.'}
          </div>
          {error && <div className="tfc-alert danger">{error}</div>}
          <label>
            Enlace al documento
            <input
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://drive.google.com/..."
            />
            <FieldError error={errors.document_url} />
          </label>
          <label>
            Descripción del avance
            <textarea
              rows="5"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe qué contiene esta versión..."
            />
            <FieldError error={errors.description} />
          </label>
          <div className="muted">
            La versión se asigna automáticamente según el historial.
          </div>
        </TfcModal>
      )}
    </section>
  );
}
