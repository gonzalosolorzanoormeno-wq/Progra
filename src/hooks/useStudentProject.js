import { useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useProjects } from '../context/ProjectContext';

// El ID de la URL se resuelve únicamente entre los trabajos del estudiante.
export default function useStudentProject() {
  const [params] = useSearchParams();
  const { currentStudent } = useAuth();
  const { getStudentProjects, getCurrentProject } = useProjects();
  const projectId = params.get('project');
  const projects = getStudentProjects(currentStudent?.id);
  if (projectId !== null)
    return projects.find((item) => item.id === Number(projectId)) || null;
  return getCurrentProject(currentStudent?.id) || projects.at(-1) || null;
}
