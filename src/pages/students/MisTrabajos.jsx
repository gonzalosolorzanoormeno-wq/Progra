import { useState } from 'react';
import { useTfc } from '../../context/TfcContext';
import StatusTag from '../../components/StatusTag';
import ProgressBar from '../../components/ProgressBar';

export default function MisTrabajos() {
  const { currentStudent, getStudentProjects, getResearchLineName, getProjectProgress } =
    useTfc();
  const [filter, setFilter] = useState('Todos');
  const projects = currentStudent ? getStudentProjects(currentStudent.id, false) : [];
  const shown =
    filter === 'Todos' ? projects : projects.filter((x) => x.status === filter);
  const current = projects.find((x) => ['Propuesta', 'En desarrollo'].includes(x.status));
  return (
    <section className="app-page">
      <div className="breadcrumb">Inicio › Mi trabajo</div>
      <div className="page-title">
        <div>
          <h1>Mi trabajo</h1>
          <p>Consulta tus trabajos y continúa con el trabajo vigente.</p>
        </div>
        {!current && (
          <a className="tfc-btn primary" href="/student/trabajo/nuevo">
            Registrar trabajo
          </a>
        )}
      </div>
      {current && (
        <div className="tfc-card current-work">
          <div>
            <div className="tfc-eyebrow">Trabajo vigente</div>
            <h2>{current.title}</h2>
            <p>
              {current.code} · {getResearchLineName(current.research_line_id)}
            </p>
            <StatusTag value={current.status} />
          </div>
          <div className="current-work-progress">
            <span>Avance calculado</span>
            <ProgressBar value={getProjectProgress(current.id)} />
            <a className="tfc-btn primary" href="/student/trabajo/ficha">
              Ver ficha del trabajo
            </a>
          </div>
        </div>
      )}
      <div className="toolbar simple">
        <label>
          Filtrar por estado
          <select value={filter} onChange={(e) => setFilter(e.target.value)}>
            <option>Todos</option>
            <option>Propuesta</option>
            <option>En desarrollo</option>
            <option>Concluido</option>
            <option>Desistido</option>
          </select>
        </label>
      </div>
      <div className="work-list">
        {shown.map((project) => (
          <article className="tfc-card work-row" key={project.id}>
            <div>
              <div className="tfc-eyebrow">{project.code}</div>
              <h3>{project.title}</h3>
              <p>{getResearchLineName(project.research_line_id)}</p>
            </div>
            <div className="work-row-actions">
              <StatusTag value={project.status} />
              <a
                className="tfc-btn outline"
                href={`/student/trabajo/ficha?project=${project.id}`}
              >
                {['Propuesta', 'En desarrollo'].includes(project.status)
                  ? 'Abrir'
                  : 'Ver ficha · solo lectura'}
              </a>
            </div>
          </article>
        ))}
      </div>
      {!shown.length && (
        <div className="tfc-card tfc-empty">
          <div className="tfc-empty-icon">＋</div>
          <h2>No hay trabajos para este filtro</h2>
          <p>Cambia el filtro o registra un trabajo cuando no tengas otro vigente.</p>
        </div>
      )}
    </section>
  );
}
