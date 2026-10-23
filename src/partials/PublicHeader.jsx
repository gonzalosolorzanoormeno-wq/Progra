import { NavLink } from 'react-router-dom'
import { useState } from 'react'
import { useAuth } from '../context/AuthContext'
import ConfirmDialog from '../components/ConfirmDialog'

export default function PublicHeader() {
  const { resetDemo } = useAuth()
  const [reset, setReset] = useState(false)
  return (
    <>
      <header className="tfc-header public">
        <a className="tfc-brand" href="/">
          <span className="tfc-brand-mark">▮</span>
          <span>
            <strong>Trabajos de Fin de Carrera</strong>
            <small>Universidad de Lima · Facultad de Ingeniería</small>
          </span>
        </a>
        <div className="tfc-public-actions">
          <a className="tfc-btn ghost" href="/login">Iniciar sesión</a>
          <a className="tfc-btn primary" href="/registro-estudiante">Crear cuenta</a>
        </div>
      </header>
      <nav className="tfc-nav public-nav">
        <div className="tfc-nav-links">
          <NavLink to="/" end>Inicio</NavLink>
          <NavLink to="/directorio-publico">Directorio de asesores</NavLink>
          <NavLink to="/como-funciona">Cómo funciona</NavLink>
          <NavLink to="/cronograma">Cronograma</NavLink>
          <NavLink to="/preguntas-frecuentes">Preguntas frecuentes</NavLink>
        </div>
        <div className="tfc-nav-meta"><span>Semestre 2026-2</span><button className="tfc-nav-button" onClick={() => setReset(true)}>Restablecer demo</button></div>
      </nav>
      {reset && <ConfirmDialog title="Restablecer demostración" onCancel={() => setReset(false)} onConfirm={resetDemo} confirmText="Restablecer"><p>Se quitarán los cambios de esta demostración en el navegador y se cargarán nuevamente los datos de ejemplo. La sesión se cerrará.</p></ConfirmDialog>}
    </>
  )
}
