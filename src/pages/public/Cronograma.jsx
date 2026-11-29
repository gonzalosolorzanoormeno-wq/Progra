import { useState } from 'react';
import PublicInfoHero from '../../components/PublicInfoHero';
import InfoIcon from '../../components/InfoIcon';
import { calendarStages } from '../../data/publicInfo';
import { useAuth } from '../../context/AuthContext';

const months = [
  [8, 'Agosto'],
  [9, 'Septiembre'],
  [10, 'Octubre'],
  [11, 'Noviembre'],
  [12, 'Diciembre'],
];

export default function Cronograma() {
  const { semester } = useAuth();
  const [month, setMonth] = useState(null);
  const stages = calendarStages.filter(
    (stage) => month === null || stage.months.includes(month)
  );
  return (
    <section className="public-info">
      <div className="info-breadcrumb">
        <a href="/">Inicio</a>
        <span>/</span>Cronograma
      </div>
      <PublicInfoHero
        eyebrow={`Calendario de referencia · ${semester}`}
        title="Organiza el semestre. Avanza con claridad."
        description="Una vista de las etapas del trabajo para anticipar qué viene después. Las fechas concretas de tus entregables están en el plan de tu proyecto."
        aside={
          <>
            <div className="info-calendar-symbol">
              <InfoIcon name="calendar" />
            </div>
            <span className="info-aside-label">Periodo académico</span>
            <strong className="info-semester">{semester}</strong>
            <span className="info-period-label">Agosto — diciembre</span>
          </>
        }
      >
        <a className="tfc-btn primary" href="/login">
          Consultar mi plan →
        </a>
      </PublicInfoHero>
      <div className="info-section-heading">
        <div>
          <div className="info-kicker">Vista del periodo</div>
          <h2>Encuentra tu siguiente etapa</h2>
        </div>
        <span className="info-reference-label">Calendario orientativo</span>
      </div>
      <div className="info-months" role="group" aria-label="Filtrar etapas por mes">
        <button
          className={month === null ? 'selected' : ''}
          aria-pressed={month === null}
          onClick={() => setMonth(null)}
        >
          Todo el periodo
        </button>
        {months.map(([number, label]) => (
          <button
            key={number}
            className={month === number ? 'selected' : ''}
            aria-pressed={month === number}
            onClick={() => setMonth(number)}
          >
            {label}
          </button>
        ))}
      </div>
      <p className="info-filter-result" role="status">
        {stages.length} {stages.length === 1 ? 'etapa' : 'etapas'} ·{' '}
        {month === null
          ? 'periodo completo'
          : months.find((item) => item[0] === month)[1]}
      </p>
      <div className="info-calendar-grid">
        <div className="info-calendar-list">
          {stages.map((stage) => (
            <article className="info-calendar-stage" key={stage.id}>
              <div className="info-stage-period">
                <span className="info-icon">
                  <InfoIcon name={stage.icon} />
                </span>
                <b>{stage.range}</b>
                <span>{semester}</span>
              </div>
              <div className="info-stage-content">
                <span className="info-role">{stage.role}</span>
                <h3>{stage.title}</h3>
                <p>{stage.description}</p>
                <ul>
                  {stage.tasks.map((task) => (
                    <li key={task}>{task}</li>
                  ))}
                </ul>
              </div>
            </article>
          ))}
        </div>
        <aside className="info-calendar-notes">
          <div className="info-note-card">
            <div className="info-kicker">Tu calendario personal</div>
            <h3>Lo que cuenta es tu plan.</h3>
            <p>
              El asesor define las fechas de cada hito. Revisa el plan de entregables de
              tu trabajo para conocer sus vencimientos.
            </p>
            <a href="/login">Ingresar a mis entregables →</a>
          </div>
          <div className="info-note-card light">
            <span className="info-icon">
              <InfoIcon name="check" />
            </span>
            <h3>Antes de una entrega</h3>
            <ul>
              <li>Revisa la fecha límite.</li>
              <li>Comprueba el acceso al documento.</li>
              <li>Describe lo que contiene tu versión.</li>
              <li>Consulta las últimas observaciones.</li>
            </ul>
          </div>
        </aside>
      </div>
      <div className="info-bottom-banner">
        <div>
          <h2>Una buena planificación empieza con una ruta.</h2>
          <p>Conoce qué hace cada rol durante el desarrollo del trabajo.</p>
        </div>
        <a className="tfc-btn outline" href="/como-funciona">
          Cómo funciona →
        </a>
      </div>
    </section>
  );
}
