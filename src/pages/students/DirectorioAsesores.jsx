import { useMemo, useState } from 'react';
import EmptyState from '../../components/EmptyState';
import TfcModal from '../../components/TfcModal';
import FieldError from '../../components/FieldError';
import { useAdvisors } from '../../context/AdvisorContext';
import { useAuth } from '../../context/AuthContext';
import { useProjects } from '../../context/ProjectContext';

export default function DirectorioAsesores({ publicMode = false }) {
  const {
    advisors,
    advisorRequests,
    researchLines,
    getAvailableCapacity,
    getDepartmentName,
    createAdvisorRequest,
  } = useAdvisors();

  const { departments, currentStudent } = useAuth();

  const { getCurrentProject, getResearchLineName, canManageProject } = useProjects();

  const [search, setSearch] = useState('');
  const [line, setLine] = useState('');
  const [department, setDepartment] = useState('');
  const [onlyAvailable, setOnlyAvailable] = useState(true);
  const [sort, setSort] = useState('capacity');

  const [selected, setSelected] = useState(null);
  const [modal, setModal] = useState('');
  const [message, setMessage] = useState('');
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [submittingRequest, setSubmittingRequest] = useState(false);

  const project = publicMode ? null : getCurrentProject(currentStudent?.id);

  const filteredAdvisors = useMemo(() => {
    let rows = advisors.filter((advisor) => {
      const fullName = `${advisor.names} ${advisor.last_names}`.toLowerCase();
      const matchesSearch = fullName.includes(search.toLowerCase());
      const matchesLine = !line || advisor.research_line_ids.includes(Number(line));
      const matchesDepartment =
        !department || advisor.department_id === Number(department);
      const matchesAvailability = !onlyAvailable || getAvailableCapacity(advisor.id) > 0;

      return matchesSearch && matchesLine && matchesDepartment && matchesAvailability;
    });

    if (sort === 'capacity') {
      rows = [...rows].sort((a, b) => {
        return getAvailableCapacity(b.id) - getAvailableCapacity(a.id);
      });
    } else {
      rows = [...rows].sort((a, b) => {
        const nameA = `${a.names} ${a.last_names}`;
        const nameB = `${b.names} ${b.last_names}`;
        return nameA.localeCompare(nameB);
      });
    }

    return rows;
  }, [advisors, search, line, department, onlyAvailable, sort, getAvailableCapacity]);

  function getActiveRequest() {
    if (!project) return null;

    return (
      advisorRequests.find((request) => {
        return request.final_project_id === project.id && request.status === 'Pendiente';
      }) || null
    );
  }

  function openRequest(advisor) {
    setSelected(advisor);
    setError('');

    if (publicMode) {
      window.location.href = '/login';
      return;
    }

    if (!project) {
      setModal('no-project');
      return;
    }

    if (!canManageProject(project.id)) {
      setNotice('Solo el responsable puede solicitar asesoría.');
      return;
    }
    if (!advisor.research_line_ids.includes(project.research_line_id)) {
      setNotice('Elige un asesor que atienda la línea de investigación de tu trabajo.');
      return;
    }
    if (getActiveRequest()) {
      setModal('active');
      return;
    }

    if (getAvailableCapacity(advisor.id) <= 0) {
      setModal('full');
      return;
    }

    setMessage('');
    setModal('request');
  }

  async function sendRequest() {
    setError('');
    setSubmittingRequest(true);

    const result = await createAdvisorRequest(project.id, selected.id, message);

    setSubmittingRequest(false);

    if (!result.ok) {
      if (result.type === 'active-request') {
        setModal('active');
        return;
      }

      if (result.type === 'no-capacity') {
        setModal('full');
        return;
      }

      if (result.type === 'message-short') {
        setError(result.message || 'Escribe un sustento de al menos 15 caracteres.');
        return;
      }

      setError(result.message || 'No se pudo enviar la solicitud.');
      return;
    }

    setModal('');
    setNotice(
      'Solicitud enviada correctamente. El asesor podrá revisarla desde su bandeja.'
    );
  }

  function clearFilters() {
    setSearch('');
    setLine('');
    setDepartment('');
    setOnlyAvailable(true);
    setSort('capacity');
  }

  const activeRequest = getActiveRequest();
  const activeRequestAdvisor = activeRequest
    ? advisors.find((advisor) => advisor.id === activeRequest.advisor_id)
    : null;

  return (
    <section className="app-page">
      <div className="breadcrumb">Inicio › Directorio de asesores</div>

      <div className="page-title">
        <div>
          <h1>Directorio de asesores</h1>
          <p>
            {advisors.length} asesores · filtra por línea, departamento o cupo disponible
          </p>
        </div>

        <label className="compact-label">
          Ordenar por
          <select value={sort} onChange={(event) => setSort(event.target.value)}>
            <option value="capacity">Cupo disponible</option>
            <option value="name">Nombre</option>
          </select>
        </label>
      </div>

      {notice && <div className="tfc-alert success">{notice}</div>}

      <div className="tfc-card directory-toolbar">
        <label>
          Buscar
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Nombre del asesor..."
          />
        </label>

        <label>
          Línea de investigación
          <select value={line} onChange={(event) => setLine(event.target.value)}>
            <option value="">Todas</option>
            {researchLines.map((researchLine) => (
              <option key={researchLine.id} value={researchLine.id}>
                {researchLine.name}
              </option>
            ))}
          </select>
        </label>

        <label>
          Departamento
          <select
            value={department}
            onChange={(event) => setDepartment(event.target.value)}
          >
            <option value="">Todos</option>
            {departments.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name}
              </option>
            ))}
          </select>
        </label>

        <label className="check filter-check">
          <input
            type="checkbox"
            checked={onlyAvailable}
            onChange={(event) => setOnlyAvailable(event.target.checked)}
          />
          Solo con cupo
        </label>
      </div>

      {filteredAdvisors.length > 0 ? (
        <div className="advisor-grid">
          {filteredAdvisors.map((advisor) => {
            const available = getAvailableCapacity(advisor.id);
            const prefix =
              advisor.academic_degree === 'Doctora'
                ? 'Dra.'
                : advisor.academic_degree === 'Doctor'
                  ? 'Dr.'
                  : advisor.academic_degree === 'Magíster'
                    ? 'Mg.'
                    : 'Ing.';

            return (
              <article className="tfc-card advisor-card" key={advisor.id}>
                <div className="advisor-card-head">
                  <div className="tfc-avatar">
                    {advisor.names[0]}
                    {advisor.last_names[0]}
                  </div>

                  <div>
                    <h3>
                      {prefix} {advisor.names} {advisor.last_names}
                    </h3>
                    <small>{getDepartmentName(advisor.department_id)}</small>
                  </div>
                </div>

                <div className="chip-row">
                  {advisor.research_line_ids.map((id) => (
                    <span className="tfc-chip" key={id}>
                      {getResearchLineName(id)}
                    </span>
                  ))}
                </div>

                <p className="clamp">{advisor.experience}</p>

                <div className="advisor-card-foot">
                  <b className={available ? 'green' : 'orange'}>
                    Cupo {available} de {advisor.max_capacity}
                  </b>

                  <button
                    className="tfc-btn primary small"
                    disabled={
                      !publicMode &&
                      (available === 0 ||
                        (project &&
                          !advisor.research_line_ids.includes(project.research_line_id)))
                    }
                    onClick={() => openRequest(advisor)}
                  >
                    {publicMode
                      ? 'Iniciar sesión'
                      : project &&
                          !advisor.research_line_ids.includes(project.research_line_id)
                        ? 'Otra línea'
                        : 'Solicitar asesor'}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <EmptyState
          icon="⌕"
          title="Ningún asesor coincide"
          text="No encontramos asesores con los filtros seleccionados. Prueba quitando algún filtro."
          action={
            <button className="tfc-btn outline" onClick={clearFilters}>
              Quitar filtros
            </button>
          }
        />
      )}

      {modal === 'request' && selected && (
        <TfcModal
          title="Solicitar asesoría"
          eyebrow="HU-3 · Estudiante"
          onClose={() => setModal('')}
          footer={
            <>
              <button className="tfc-btn ghost" onClick={() => setModal('')}>
                Cancelar
              </button>
              <button
                className="tfc-btn primary"
                disabled={submittingRequest}
                onClick={sendRequest}
              >
                {submittingRequest ? 'Enviando...' : 'Enviar solicitud'}
              </button>
            </>
          }
        >
          <div className="request-advisor">
            <div className="tfc-avatar">
              {selected.names[0]}
              {selected.last_names[0]}
            </div>
            <div>
              <b>
                {selected.names} {selected.last_names}
              </b>
              <small>
                Cupo {getAvailableCapacity(selected.id)} de {selected.max_capacity}
              </small>
            </div>
          </div>

          <div className="tfc-card inset">
            <small>Tu trabajo</small>
            <b>{project?.title}</b>
            <p>{getResearchLineName(project?.research_line_id)}</p>
          </div>

          <label>
            Mensaje de sustento
            <textarea
              rows="6"
              value={message}
              onChange={(event) => setMessage(event.target.value)}
              placeholder="Explica por qué solicitas a este asesor y cómo se relaciona con tu trabajo..."
            />
            <small>{message.trim().length} / mínimo 15 caracteres</small>
            <FieldError error={error} />
          </label>

          <div className="tfc-alert success">
            Solo se admite una solicitud activa por trabajo. Mientras esté pendiente no
            podrás solicitar a otro asesor.
          </div>
        </TfcModal>
      )}

      {modal === 'active' && (
        <TfcModal
          title="Ya tienes una solicitud activa"
          eyebrow="HU-3 · Validación"
          onClose={() => setModal('')}
          footer={
            <button className="tfc-btn outline" onClick={() => setModal('')}>
              Cerrar
            </button>
          }
        >
          <div className="tfc-alert warning">
            Mientras esta solicitud esté pendiente no puedes enviar otra.
          </div>

          <b>
            {activeRequestAdvisor?.names} {activeRequestAdvisor?.last_names}
          </b>
          <p>{activeRequest?.message}</p>
        </TfcModal>
      )}

      {modal === 'full' && selected && (
        <TfcModal
          title="Este asesor no tiene cupo"
          eyebrow="HU-3 · Validación"
          onClose={() => setModal('')}
          footer={
            <button className="tfc-btn outline" onClick={() => setModal('')}>
              Cerrar
            </button>
          }
        >
          <div className="tfc-alert danger">
            {selected.names} {selected.last_names} llegó a su capacidad máxima de{' '}
            {selected.max_capacity} asesorías.
          </div>
          <p>Prueba con otro asesor que tenga cupo disponible.</p>
        </TfcModal>
      )}

      {modal === 'no-project' && (
        <TfcModal
          title="Primero registra tu trabajo"
          eyebrow="HU-3 · Validación"
          onClose={() => setModal('')}
          footer={
            <a className="tfc-btn primary" href="/student/trabajo/nuevo">
              Registrar trabajo
            </a>
          }
        >
          <p>Necesitas un trabajo vigente para poder solicitar asesoría.</p>
        </TfcModal>
      )}
    </section>
  );
}
