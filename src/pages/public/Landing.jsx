import { useTfc } from '../../context/TfcContext';

export default function Landing() {
  const { advisors, researchLines, getAvailableCapacity, getResearchLineName } = useTfc();
  const available = advisors
    .filter((item) => getAvailableCapacity(item.id) > 0)
    .slice(0, 3);

  return (
    <section className="public-page">
      <div className="hero-card">
        <div className="hero-copy">
          <div className="tfc-eyebrow">Seguimiento académico · 2026-2</div>
          <h1>Del registro de la propuesta hasta la sustentación, en un solo lugar</h1>
          <p>
            Registra tu trabajo, solicita asesor, entrega avances, recibe
            retroalimentación y consulta el progreso de tu proyecto.
          </p>
          <div className="hero-actions">
            <a className="tfc-btn primary" href="/registro-estudiante">
              Registrar mi trabajo
            </a>
            <a className="tfc-btn outline" href="/directorio-publico">
              Ver directorio de asesores
            </a>
          </div>
        </div>
        <div className="hero-steps" id="como-funciona">
          <div className="tfc-eyebrow">El proceso en 5 pasos</div>
          {[
            'Registra tu trabajo y tu equipo',
            'Solicita y confirma un asesor',
            'Define los entregables y registra avances',
            'Recibe retroalimentación',
            'Consulta tu progreso',
          ].map((item, index) => (
            <div className="hero-step" key={item}>
              <span>{index + 1}</span>
              <b>{item}</b>
            </div>
          ))}
          <a className="info-text-link" href="/como-funciona">
            Conocer el recorrido completo →
          </a>
        </div>
      </div>

      <div className="public-grid">
        <div className="tfc-card public-section">
          <div className="section-head">
            <div>
              <h2>Asesores con cupo disponible</h2>
              <p>Consulta perfiles por línea de investigación.</p>
            </div>
            <a href="/directorio-publico">Ver el directorio completo</a>
          </div>
          <div className="mini-advisor-grid">
            {available.map((advisor) => (
              <article key={advisor.id} className="mini-advisor">
                <div className="tfc-avatar">
                  {advisor.names[0]}
                  {advisor.last_names[0]}
                </div>
                <div>
                  <strong>
                    {advisor.names} {advisor.last_names}
                  </strong>
                  <small>
                    {advisor.research_line_ids
                      .slice(0, 2)
                      .map(getResearchLineName)
                      .join(' · ')}
                  </small>
                  <b>
                    Cupo {getAvailableCapacity(advisor.id)} de {advisor.max_capacity}
                  </b>
                </div>
              </article>
            ))}
          </div>
        </div>

        <aside className="tfc-card public-section" id="cronograma">
          <h2>Cronograma 2026-2</h2>
          <div className="timeline-small">
            <b>Registro de propuestas</b>
            <span>Agosto – septiembre</span>
          </div>
          <div className="timeline-small">
            <b>Asignación de asesores</b>
            <span>Septiembre – octubre</span>
          </div>
          <div className="timeline-small">
            <b>Seguimiento de avances</b>
            <span>Octubre – noviembre</span>
          </div>
          <div className="timeline-small">
            <b>Sustentaciones</b>
            <span>Diciembre</span>
          </div>
          <a className="info-text-link" href="/cronograma">
            Ver cronograma completo →
          </a>
        </aside>
      </div>

      <div className="tfc-card public-faq" id="preguntas">
        <h2>Preguntas frecuentes</h2>
        <p>
          <b>¿Se suben archivos?</b> No. Los avances se registran mediante un enlace al
          documento y una descripción.
        </p>
        <p>
          <b>¿Puedo tener dos asesores activos?</b> No. Cada trabajo mantiene una sola
          asesoría vigente.
        </p>
        <a className="info-text-link" href="/preguntas-frecuentes">
          Consultar todas las preguntas →
        </a>
      </div>
    </section>
  );
}
