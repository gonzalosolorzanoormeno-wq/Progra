import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useTfc } from '../../context/TfcContext';
import FieldError from '../../components/FieldError';
import ConfirmDialog from '../../components/ConfirmDialog';
import EmptyState from '../../components/EmptyState';
import { localDate } from '../../helpers/validation';

function emptyForm() {
  return { name: '', description: '', due_date: localDate(), weight: '', required: true };
}
export default function PlanEntregablesAdvisor() {
  const {
    currentAdvisor,
    advisorships,
    finalProjects,
    getPlanByProject,
    getDeliverablesByProject,
    createPlanFromTemplate,
    saveDeliverable,
    deleteDeliverable,
    deliveryPlanTemplates,
    canDefinePlan,
  } = useTfc();
  const [params] = useSearchParams();
  const requested = params.get('project');
  const active = advisorships.filter(
    (item) => item.advisor_id === currentAdvisor?.id && item.end_date === null
  );
  const id = requested === null ? active[0]?.final_project_id : Number(requested);
  const assigned = advisorships.some(
    (item) => item.final_project_id === id && item.advisor_id === currentAdvisor?.id
  );
  const project = assigned ? finalProjects.find((item) => item.id === id) : null;
  const plan = project ? getPlanByProject(project.id) : null;
  const rows = project ? getDeliverablesByProject(project.id) : [];
  const editable = project && canDefinePlan(project.id);
  const [form, setForm] = useState(emptyForm);
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [errors, setErrors] = useState({});
  const [creatingPlan, setCreatingPlan] = useState(false);
  const [savingItem, setSavingItem] = useState(false);
  const [deletingItem, setDeletingItem] = useState(false);
  const total = rows.reduce((sum, row) => sum + Number(row.weight), 0);

  async function create() {
    setError('');
    setNotice('');
    setCreatingPlan(true);
    const result = await createPlanFromTemplate(
      project.id,
      currentAdvisor.id,
      deliveryPlanTemplates[0]?.id
    );
    setCreatingPlan(false);
    setError(result.ok ? '' : result.message || 'No se pudo crear el plan.');
    if (result.ok)
      setNotice('Plan creado desde la plantilla. Revisa sus fechas y pesos.');
  }

  async function save(event) {
    event.preventDefault();
    setNotice('');
    setError('');
    setSavingItem(true);
    const result = await saveDeliverable(project.id, form, editing?.id);
    setSavingItem(false);
    setErrors(
      result.errors ||
        (result.type === 'weight-over'
          ? {
              weight: `El total quedaría en ${result.total}%. Reduce otros pesos primero.`,
            }
          : {})
    );
    if (!result.ok) {
      if (!result.errors && result.type !== 'weight-over')
        setError(result.message || 'No se puede editar un entregable aprobado.');
      return;
    }
    setNotice(editing ? 'Entregable actualizado.' : 'Entregable agregado.');
    setEditing(null);
    setForm(emptyForm());
  }

  async function remove() {
    setDeletingItem(true);
    const result = await deleteDeliverable(deleting.id);
    setDeletingItem(false);
    setError(
      result.ok
        ? ''
        : result.message ||
            (result.type === 'approved'
              ? 'No se puede eliminar un entregable aprobado.'
              : 'Este entregable ya tiene avances.')
    );
    if (result.ok) {
      setNotice('Entregable eliminado.');
      if (editing?.id === deleting.id) {
        setEditing(null);
        setForm(emptyForm());
      }
    }
    setDeleting(null);
  }

  function edit(row) {
    setEditing(row);
    setErrors({});
    setError('');
    setNotice('');
    setForm({
      name: row.name,
      description: row.description,
      due_date: row.due_date,
      weight: row.weight,
      required: row.required,
    });
  }
  if (!project)
    return (
      <section className="app-page">
        <EmptyState
          title="Trabajo no disponible"
          text="Selecciona un trabajo de tus asesorías."
          action={
            <a className="tfc-btn primary" href="/advisor/asesorados">
              Mis asesorados
            </a>
          }
        />
      </section>
    );
  return (
    <section className="app-page">
      <div className="page-title">
        <div>
          <h1>
            {editable
              ? 'Definir el plan de entregables'
              : 'Plan de entregables · solo lectura'}
          </h1>
          <p>{project.title}</p>
        </div>
        <a className="tfc-btn outline" href="/advisor/asesorados">
          Volver
        </a>
      </div>
      {notice && <div className="tfc-alert success">{notice}</div>}
      {error && <div className="tfc-alert danger">{error}</div>}
      {!plan ? (
        <EmptyState
          title="Aún no existe un plan"
          text="El asesor activo puede crearlo desde la plantilla."
          action={
            editable && (
              <button
                className="tfc-btn primary"
                disabled={creatingPlan}
                onClick={create}
              >
                {creatingPlan ? 'Creando...' : 'Crear desde plantilla'}
              </button>
            )
          }
        />
      ) : (
        <div className="plan-editor">
          {editable && (
            <form className="tfc-card panel" onSubmit={save} noValidate>
              <h2>{editing ? 'Editar entregable' : 'Nuevo entregable'}</h2>
              <label>
                Nombre
                <input
                  value={form.name}
                  onChange={(event) => setForm({ ...form, name: event.target.value })}
                />
                <FieldError error={errors.name} />
              </label>
              <label>
                Descripción
                <textarea
                  rows="4"
                  value={form.description}
                  onChange={(event) =>
                    setForm({ ...form, description: event.target.value })
                  }
                />
              </label>
              <div className="form-grid two">
                <label>
                  Fecha límite
                  <input
                    type="date"
                    value={form.due_date}
                    onChange={(event) =>
                      setForm({ ...form, due_date: event.target.value })
                    }
                  />
                  <FieldError error={errors.due_date} />
                </label>
                <label>
                  Peso (%)
                  <input
                    type="number"
                    step="any"
                    value={form.weight}
                    onChange={(event) => setForm({ ...form, weight: event.target.value })}
                  />
                  <FieldError error={errors.weight} />
                </label>
              </div>
              <label className="check">
                <input
                  type="checkbox"
                  checked={form.required}
                  onChange={(event) =>
                    setForm({ ...form, required: event.target.checked })
                  }
                />
                Entregable obligatorio
              </label>
              <div className="form-actions">
                {editing && (
                  <button
                    type="button"
                    className="tfc-btn ghost"
                    onClick={() => {
                      setEditing(null);
                      setForm(emptyForm());
                      setErrors({});
                    }}
                  >
                    Cancelar
                  </button>
                )}
                <button className="tfc-btn primary" disabled={savingItem}>
                  {savingItem
                    ? 'Guardando...'
                    : editing
                      ? 'Guardar cambios'
                      : 'Agregar entregable'}
                </button>
              </div>
            </form>
          )}
          <div className="tfc-card panel">
            <h2>Entregables · total {total}%</h2>
            {Math.abs(total - 100) > 0.000001 && (
              <div className="tfc-alert warning">
                El plan debe sumar 100% para que los estudiantes puedan registrar avances.
              </div>
            )}
            <div className="editor-list">
              {rows.length ? (
                rows.map((row) => (
                  <div className="editor-row" key={row.id}>
                    <div>
                      <b>{row.name}</b>
                      <small>
                        {row.due_date} · {row.weight}% ·{' '}
                        {row.required ? 'Obligatorio' : 'Opcional'} · {row.status}
                      </small>
                    </div>
                    {editable && (
                      <div>
                        <button
                          className="link-btn"
                          disabled={row.status === 'Aprobado'}
                          onClick={() => edit(row)}
                        >
                          Editar
                        </button>
                        <button
                          className="link-btn danger"
                          disabled={row.status === 'Aprobado' || deletingItem}
                          onClick={() => setDeleting(row)}
                        >
                          Eliminar
                        </button>
                      </div>
                    )}
                  </div>
                ))
              ) : (
                <p>No hay entregables. Agrega el primer hito del plan.</p>
              )}
            </div>
          </div>
        </div>
      )}
      {deleting && (
        <ConfirmDialog
          title="Eliminar entregable"
          onCancel={() => setDeleting(null)}
          onConfirm={remove}
          confirmText={deletingItem ? 'Eliminando...' : 'Eliminar'}
        >
          <p>
            Se eliminará <b>{deleting.name}</b>. Después revisa que los pesos sumen 100%.
          </p>
        </ConfirmDialog>
      )}
    </section>
  );
}
