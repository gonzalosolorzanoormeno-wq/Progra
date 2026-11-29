import { NavLink } from 'react-router-dom';
import { useAdvisors } from '../context/AdvisorContext';
import { useAuth } from '../context/AuthContext';

function initials(names = '', lastNames = '') {
  return `${names.charAt(0)}${lastNames.charAt(0)}`.toUpperCase();
}

function advisorPrefix(academicDegree) {
  if (academicDegree === 'Doctora') return 'Dra.';
  if (academicDegree === 'Doctor') return 'Dr.';
  return 'Mg.';
}

export default function TfcHeader({ role }) {
  const { semester, currentStudent, currentAdvisor, currentUser, logout, getCareerName } =
    useAuth();

  const { getAvailableCapacity } = useAdvisors();

  const profile = role === 'student' ? currentStudent : currentAdvisor;

  const base =
    role === 'student' ? '/student' : role === 'advisor' ? '/advisor' : '/coordinator';

  const studentLinks = [
    ['Mi trabajo', '/student/trabajo'],
    ['Entregables', '/student/entregables'],
    ['Retroalimentación', '/student/retroalimentacion'],
    ['Directorio de asesores', '/student/directorio-asesores'],
    ['Mi sustentación', '/student/sustentacion'],
    ['Mi cuenta', '/student/cuenta'],
  ];

  const advisorLinks = [
    ['Mis asesorados', '/advisor/asesorados'],
    ['Solicitudes', '/advisor/solicitudes'],
    ['Bandeja de revisión', '/advisor/revision'],
    ['Mi ficha', '/advisor/ficha'],
    ['Mi cuenta', '/advisor/cuenta'],
  ];

  const links =
    role === 'student'
      ? studentLinks
      : role === 'advisor'
        ? advisorLinks
        : [
            ['Inicio', '/coordinator'],
            ['Mi cuenta', '/coordinator/cuenta'],
          ];

  const names = profile?.names || currentUser?.names || '';
  const lastNames = profile?.last_names || currentUser?.last_names || '';

  async function closeSession() {
    await logout();
    window.location.href = '/login';
  }

  return (
    <>
      <header className="tfc-header">
        <a className="tfc-brand" href={base}>
          <span className="tfc-brand-mark">▮</span>
          <span>
            <strong>Trabajos de Fin de Carrera</strong>
            <small>Universidad de Lima · Facultad de Ingeniería</small>
          </span>
        </a>

        <div className="tfc-header-right">
          {role === 'advisor' && currentAdvisor && (
            <span className="tfc-capacity-chip">
              Cupo disponible{' '}
              <b>
                {getAvailableCapacity(currentAdvisor.id)} de {currentAdvisor.max_capacity}
              </b>
            </span>
          )}

          <span className={`tfc-role tfc-role-${role}`}>
            {role === 'student'
              ? 'Estudiante'
              : role === 'advisor'
                ? 'Asesor'
                : 'Coordinador'}
          </span>

          <span className="tfc-user-circle">{initials(names, lastNames)}</span>

          <span className="tfc-user-data">
            <strong>
              {role === 'advisor'
                ? `${advisorPrefix(currentAdvisor?.academic_degree)} ${names} ${lastNames}`
                : `${names} ${lastNames}`}
            </strong>

            <small>
              {role === 'student'
                ? `${currentStudent?.code || ''} · ${getCareerName(currentStudent?.career_id)}`
                : 'Trabajos de Fin de Carrera'}
            </small>
          </span>
        </div>
      </header>

      <nav className="tfc-nav">
        <div className="tfc-nav-links">
          {links.map(([label, href]) => (
            <NavLink
              key={href}
              to={href}
              className={({ isActive }) => (isActive ? 'active' : '')}
            >
              {label}
            </NavLink>
          ))}
        </div>

        <div className="tfc-nav-meta">
          <span>Semestre {semester}</span>
          <button className="tfc-nav-button" onClick={closeSession}>
            Cerrar sesión
          </button>
        </div>
      </nav>
    </>
  );
}
