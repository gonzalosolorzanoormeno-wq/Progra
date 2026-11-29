import { useEffect, useState } from 'react';
import { apiFetch } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useProjects } from '../../context/ProjectContext';
import useStudentProject from '../../hooks/useStudentProject';
import ConfirmDialog from '../../components/ConfirmDialog';

export default function EquipoTrabajo() {
  const [students, setStudents] = useState([]);
  const {
    getProjectMembers,
    canManageProject,
    addProjectMember,
    removeProjectMember,
    setResponsible,
  } = useProjects();
  const project = useStudentProject();
  const [search, setSearch] = useState('');
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [action, setAction] = useState(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (search.trim().length < 2) {
      setStudents([]);
      return;
    }
    let cancelled = false;
    apiFetch(`/api/students/search?q=${encodeURIComponent(search.trim())}`)
      .then((list) => {
        if (!cancelled)
          setStudents(
            list.map((student) => ({
              id: student.user_id,
              code: student.codigo_alumno,
              names: student.user.nombres,
              last_names: student.user.apellidos,
            }))
          );
      })
      .catch((requestError) => {
        if (!cancelled) setError(requestError.message);
      });
    return () => {
      cancelled = true;
    };
  }, [search]);

  if (!project)
    return (
      <section className="app-page">
        <div className="tfc-card access-card">
          <h1>Trabajo no disponible</h1>
          <a className="tfc-btn primary" href="/student/trabajo">
            Ver mis trabajos
          </a>
        </div>
      </section>
    );
  const members = getProjectMembers(project.id);
  const editable = canManageProject(project.id);
  const candidates = students
    .filter(
      (student) =>
        !members.some((member) => member.student_id === student.id) &&
        `${student.names} ${student.last_names} ${student.code}`
          .toLowerCase()
          .includes(search.toLowerCase())
    )
    .slice(0, 5);
  function showResult(result, success) {
    setError(
      result.ok
        ? ''
        : result.message || 'El estudiante ya participa en un trabajo vigente.'
    );
    setNotice(result.ok ? success : '');
  }

  async function handleAdd(studentId) {
    setBusy(true);
    const result = await addProjectMember(project.id, studentId);
    setBusy(false);
    showResult(result, 'Integrante agregado.');
  }

  async function confirm() {
    setBusy(true);
    const result =
      action.type === 'remove'
        ? await removeProjectMember(project.id, action.member.student_id)
        : await setResponsible(project.id, action.member.student_id);
    setBusy(false);
    showResult(
      result,
      action.type === 'remove'
        ? 'Integrante retirado.'
        : 'Responsable actualizado. La gestión del equipo se transfirió al integrante seleccionado.'
    );
    setAction(null);
  }

  return (
    <section className="app-page">
      <div className="page-title">
        <div>
          <h1>Equipo de trabajo</h1>
          <p>{project.title}</p>
        </div>
        <a
          className="tfc-btn primary"
          href={`/student/trabajo/ficha?project=${project.id}`}
        >
          Ver ficha
        </a>
      </div>
      {notice && <div className="tfc-alert success">{notice}</div>}
      {error && <div className="tfc-alert danger">{error}</div>}
      {!editable && (
        <div className="tfc-alert info">
          Solo lectura: los cambios corresponden al responsable de un trabajo vigente.
        </div>
      )}
      <div className="team-layout">
        {editable && (
          <div className="tfc-card panel">
            <h2>Buscar estudiante</h2>
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Nombre o código"
            />
            <div className="candidate-list">
              {candidates.length ? (
                candidates.map((student) => (
                  <div className="candidate-row" key={student.id}>
                    <div>
                      <b>
                        {student.names} {student.last_names}
                      </b>
                      <small>{student.code}</small>
                    </div>
                    <button
                      className="tfc-btn outline small"
                      disabled={busy}
                      onClick={() => handleAdd(student.id)}
                    >
                      Agregar
                    </button>
                  </div>
                ))
              ) : (
                <p>No hay estudiantes para esta búsqueda.</p>
              )}
            </div>
          </div>
        )}
        <div className="tfc-card panel">
          <h2>Integrantes · {members.length} de 3</h2>
          <div className="member-list">
            {members.map((member) => (
              <div className="member-row" key={member.id}>
                <div className="grow">
                  <b>
                    {member.student.names} {member.student.last_names}
                  </b>
                  <small>{member.student.code}</small>
                </div>
                {member.responsible ? (
                  <span className="tfc-status warning">Responsable</span>
                ) : (
                  editable && (
                    <>
                      <button
                        className="link-btn"
                        disabled={busy}
                        onClick={() => setAction({ type: 'responsible', member })}
                      >
                        Marcar responsable
                      </button>
                      <button
                        className="link-btn danger"
                        disabled={busy}
                        onClick={() => setAction({ type: 'remove', member })}
                      >
                        Retirar
                      </button>
                    </>
                  )
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
      {action && (
        <ConfirmDialog
          title={
            action.type === 'remove' ? 'Retirar integrante' : 'Transferir responsabilidad'
          }
          onCancel={() => setAction(null)}
          onConfirm={confirm}
        >
          <p>
            {action.type === 'remove'
              ? 'Se retirará del equipo a'
              : 'La responsabilidad se transferirá a'}{' '}
            <b>
              {action.member.student.names} {action.member.student.last_names}
            </b>
            .
          </p>
        </ConfirmDialog>
      )}
    </section>
  );
}
