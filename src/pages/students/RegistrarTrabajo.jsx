import { useEffect, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useProjects } from '../../context/ProjectContext';
import { useSavedState } from '../../hooks/useSavedState';
import useStudentProject from '../../hooks/useStudentProject';
import FieldError from '../../components/FieldError';

const blank = {
  title: '',
  research_line_id: '',
  summary: '',
  objectives: '',
  keywords: '',
};
export default function RegistrarTrabajo({ edit = false }) {
  const { currentStudent } = useAuth();
  const { researchLines, getCurrentProject, canManageProject, saveProject } =
    useProjects();
  const project = useStudentProject();
  const active = getCurrentProject(currentStudent?.id);
  const [draft, setDraft] = useSavedState(`draft_${currentStudent?.id}`, blank);
  const [form, setForm] = useState(draft);
  const [errors, setErrors] = useState({});
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [createdId, setCreatedId] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (edit && project)
      setForm({
        title: project.title,
        research_line_id: project.research_line_id,
        summary: project.summary,
        objectives: project.objectives,
        keywords: (project.keywords || []).join(', '),
      });
  }, [edit, project]);

  async function submit(event) {
    event.preventDefault();
    setError('');
    setNotice('');
    const values = {
      ...form,
      research_line_id: Number(form.research_line_id),
      keywords: form.keywords
        .split(',')
        .map((word) => word.trim())
        .filter(Boolean),
    };
    setSubmitting(true);
    const result = await saveProject(values, edit ? project?.id : null);
    setSubmitting(false);
    setErrors(result.errors || {});
    if (!result.ok) {
      setError(result.errors ? '' : result.message);
      return;
    }
    if (!edit) {
      setDraft(blank);
      setCreatedId(result.id);
    }
    setNotice(
      edit
        ? 'Trabajo actualizado correctamente.'
        : 'Trabajo registrado. Continúa con el equipo.'
    );
  }

  if (createdId)
    return (
      <section className="app-page">
        <div className="tfc-card access-card">
          <h1>Trabajo registrado</h1>
          <p>{notice}</p>
          <a
            className="tfc-btn primary"
            href={`/student/trabajo/equipo?project=${createdId}`}
          >
            Conformar equipo
          </a>
        </div>
      </section>
    );
  if ((!edit && active) || (edit && (!project || !canManageProject(project.id))))
    return (
      <section className="app-page">
        <div className="tfc-card access-card">
          <h1>
            {edit ? 'No puedes editar este trabajo' : 'Ya tienes un trabajo vigente'}
          </h1>
          <p>
            {edit
              ? 'La edición corresponde al responsable de un trabajo vigente.'
              : 'Solo puedes participar en un trabajo vigente a la vez.'}
          </p>
          <a className="tfc-btn primary" href="/student/trabajo">
            Ver mis trabajos
          </a>
        </div>
      </section>
    );
  function field(name, label, textarea = false) {
    return (
      <label>
        {label}
        {textarea ? (
          <textarea name={name} rows="5" value={form[name]} onChange={change} />
        ) : (
          <input name={name} value={form[name]} onChange={change} />
        )}
        <FieldError error={errors[name]} />
      </label>
    );
  }
  function change(event) {
    setForm({ ...form, [event.target.name]: event.target.value });
  }
  return (
    <section className="app-page">
      <div className="page-title">
        <div>
          <h1>{edit ? 'Editar mi trabajo' : 'Registrar mi trabajo de fin de carrera'}</h1>
          <p>Completa la información académica del trabajo.</p>
        </div>
      </div>
      {notice && <div className="tfc-alert success">{notice}</div>}
      {error && <div className="tfc-alert danger">{error}</div>}
      <div className="form-with-help">
        <form className="tfc-card large-form" onSubmit={submit} noValidate>
          {field('title', 'Título del trabajo')}
          <div className="form-grid two">
            <label>
              Línea de investigación
              <select
                name="research_line_id"
                value={form.research_line_id}
                onChange={change}
              >
                <option value="">Selecciona una línea</option>
                {researchLines.map((line) => (
                  <option key={line.id} value={line.id}>
                    {line.name}
                  </option>
                ))}
              </select>
              <FieldError error={errors.research_line_id} />
            </label>
            {field('keywords', 'Palabras clave separadas por comas')}
          </div>
          {field('summary', 'Resumen', true)}
          {field('objectives', 'Objetivos', true)}
          <div className="form-actions">
            <a className="tfc-btn ghost" href="/student/trabajo">
              Cancelar
            </a>
            {!edit && (
              <button
                className="tfc-btn outline"
                type="button"
                onClick={() => {
                  setDraft(form);
                  setNotice(
                    'Borrador guardado. Puedes recuperarlo al volver a esta pantalla.'
                  );
                }}
              >
                Guardar borrador
              </button>
            )}
            <button className="tfc-btn primary" disabled={submitting}>
              {submitting
                ? 'Guardando...'
                : edit
                  ? 'Guardar cambios'
                  : 'Registrar trabajo'}
            </button>
          </div>
        </form>
        <aside className="help-stack">
          <div className="tfc-card help-card">
            <b>Qué sigue</b>
            <p>
              Conforma tu equipo, designa al responsable y solicita un asesor de la misma
              línea.
            </p>
          </div>
        </aside>
      </div>
    </section>
  );
}
