import { useState } from 'react';
import PublicInfoHero from '../../components/PublicInfoHero';
import InfoIcon from '../../components/InfoIcon';
import { faqItems } from '../../data/publicInfo';

const categories = ['Todas', ...new Set(faqItems.map((item) => item.category))];
const normalize = (value) =>
  value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();

export default function PreguntasFrecuentes() {
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('Todas');
  const matches = faqItems.filter(
    (item) =>
      (category === 'Todas' || item.category === category) &&
      normalize(`${item.question} ${item.answer}`).includes(normalize(search.trim()))
  );
  function reset() {
    setSearch('');
    setCategory('Todas');
  }
  return (
    <section className="public-info">
      <div className="info-breadcrumb">
        <a href="/">Inicio</a>
        <span>/</span>Preguntas frecuentes
      </div>
      <PublicInfoHero
        eyebrow="Respuestas para seguir avanzando"
        title="Tus dudas también tienen una ruta."
        description="Encuentra ayuda sobre tu cuenta, el equipo, la asesoría y la presentación de avances."
        aside={
          <>
            <div className="info-calendar-symbol">
              <InfoIcon name="message" />
            </div>
            <span className="info-aside-label">Ayuda por temas</span>
            <strong className="info-semester">04</strong>
            <span className="info-period-label">
              Cuenta · trabajo · asesores · entregables
            </span>
          </>
        }
      />
      <div className="info-faq-tools">
        <label className="info-search-label" htmlFor="faq-search">
          ¿Qué necesitas saber?
        </label>
        <div className="info-search">
          <span aria-hidden="true">⌕</span>
          <input
            id="faq-search"
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Busca por palabra: asesor, versión, contraseña…"
          />
          {search && (
            <button aria-label="Limpiar búsqueda" onClick={() => setSearch('')}>
              ×
            </button>
          )}
        </div>
        <div
          className="info-categories"
          role="group"
          aria-label="Filtrar preguntas por tema"
        >
          {categories.map((item) => (
            <button
              key={item}
              className={category === item ? 'selected' : ''}
              aria-pressed={category === item}
              onClick={() => setCategory(item)}
            >
              {item}
            </button>
          ))}
        </div>
      </div>
      <div className="info-faq-grid">
        <div>
          <p className="info-filter-result" role="status">
            {matches.length}{' '}
            {matches.length === 1 ? 'respuesta disponible' : 'respuestas disponibles'}
          </p>
          <div className="info-faq-list">
            {matches.length ? (
              matches.map((item) => (
                <details className="info-faq-item" key={item.id}>
                  <summary>
                    <span>
                      <small>{item.category}</small>
                      {item.question}
                    </span>
                    <span className="info-faq-plus" aria-hidden="true">
                      +
                    </span>
                  </summary>
                  <div className="info-faq-answer">
                    <p>{item.answer}</p>
                  </div>
                </details>
              ))
            ) : (
              <div className="info-faq-empty">
                <span className="info-icon">
                  <InfoIcon name="message" />
                </span>
                <h2>No encontramos esa pregunta.</h2>
                <p>Prueba otra palabra o consulta todos los temas.</p>
                <button className="tfc-btn outline" onClick={reset}>
                  Quitar filtros
                </button>
              </div>
            )}
          </div>
        </div>
        <aside className="info-calendar-notes">
          <div className="info-note-card">
            <div className="info-kicker">¿Primera vez aquí?</div>
            <h3>Empieza por el recorrido.</h3>
            <p>Conoce cómo se conectan la propuesta, la asesoría y los entregables.</p>
            <a href="/como-funciona">Ver cómo funciona →</a>
          </div>
          <div className="info-note-card light">
            <h3>Enlaces útiles</h3>
            <a className="info-help-link" href="/directorio-publico">
              Encontrar un asesor <span>↗</span>
            </a>
            <a className="info-help-link" href="/cronograma">
              Consultar el cronograma <span>↗</span>
            </a>
            <a className="info-help-link" href="/recuperar">
              Recuperar mi contraseña <span>↗</span>
            </a>
          </div>
        </aside>
      </div>
      <div className="info-bottom-banner">
        <div>
          <h2>Tu próximo avance comienza aquí.</h2>
          <p>Ingresa a tu cuenta para continuar con tu trabajo.</p>
        </div>
        <a className="tfc-btn outline" href="/login">
          Iniciar sesión →
        </a>
      </div>
    </section>
  );
}
