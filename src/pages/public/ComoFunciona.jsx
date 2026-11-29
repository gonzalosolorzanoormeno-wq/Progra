import PublicInfoHero from '../../components/PublicInfoHero';
import InfoIcon from '../../components/InfoIcon';
import { processSteps } from '../../data/publicInfo';

export default function ComoFunciona() {
  return (
    <section className="public-info">
      <div className="info-breadcrumb">
        <a href="/">Inicio</a>
        <span>/</span>Cómo funciona
      </div>
      <PublicInfoHero
        eyebrow="Una ruta, un equipo, un objetivo"
        title="Tu trabajo, paso a paso."
        description="Conoce el recorrido de tu proyecto y cómo colaboran estudiantes y asesores en cada etapa."
        aside={
          <>
            <span className="info-hero-number">05</span>
            <span className="info-aside-label">pasos para avanzar</span>
            <div className="info-state-chain">
              <span>Propuesta</span>
              <span>En desarrollo</span>
              <span>Concluido</span>
            </div>
          </>
        }
      >
        <a className="tfc-btn primary" href="/registro-estudiante">
          Crear mi cuenta <span aria-hidden="true">↗</span>
        </a>
        <a className="info-text-link" href="/directorio-publico">
          Explorar asesores →
        </a>
      </PublicInfoHero>
      <div className="info-section-heading">
        <div>
          <div className="info-kicker">El recorrido</div>
          <h2>De la idea a un trabajo con seguimiento</h2>
        </div>
        <p>Cada etapa deja un registro que podrás consultar después.</p>
      </div>
      <div className="info-process">
        {processSteps.map((step, index) => (
          <article className="info-process-step" key={step.title}>
            <div className="info-step-index">{String(index + 1).padStart(2, '0')}</div>
            <div className="info-step-body">
              <div className="info-step-top">
                <span className="info-icon">
                  <InfoIcon name={step.icon} />
                </span>
                <span className="info-role">{step.role}</span>
              </div>
              <h3>{step.title}</h3>
              <p>{step.description}</p>
              <div className="info-result">
                <span aria-hidden="true">✓</span>
                {step.result}
              </div>
            </div>
          </article>
        ))}
      </div>
      <div className="info-section-heading">
        <div>
          <div className="info-kicker">Responsabilidades compartidas</div>
          <h2>Dos roles que trabajan en equipo</h2>
        </div>
      </div>
      <div className="info-role-grid">
        <article className="info-role-card">
          <span className="info-icon">
            <InfoIcon name="document" />
          </span>
          <h3>Como estudiante</h3>
          <p>Organiza tu propuesta, cuida las fechas y conserva cada avance.</p>
          <ul>
            <li>Registra y consulta tu trabajo.</li>
            <li>Solicita asesoría desde el equipo.</li>
            <li>Presenta avances y responde comentarios.</li>
          </ul>
          <a href="/registro-estudiante">Crear cuenta de estudiante →</a>
        </article>
        <article className="info-role-card">
          <span className="info-icon">
            <InfoIcon name="people" />
          </span>
          <h3>Como asesor</h3>
          <p>Acompaña al equipo con una ruta clara y retroalimentación útil.</p>
          <ul>
            <li>Mantén tu ficha y tus líneas de investigación.</li>
            <li>Resuelve las solicitudes de asesoría.</li>
            <li>Define entregables y revisa sus versiones.</li>
          </ul>
          <a href="/registro-asesor">Crear cuenta de asesor →</a>
        </article>
      </div>
      <div className="info-bottom-banner">
        <div>
          <h2>El siguiente paso empieza contigo.</h2>
          <p>Consulta el calendario de referencia y prepara tu primera propuesta.</p>
        </div>
        <a className="tfc-btn outline" href="/cronograma">
          Ver cronograma →
        </a>
      </div>
    </section>
  );
}
