import { useProjects } from '../context/ProjectContext';
import { useAdvisors } from '../context/AdvisorContext';
import { useDeliverables } from '../context/DeliverableContext';

export default function DataLoadError() {
  const { projectError } = useProjects();
  const { advisorError } = useAdvisors();
  const { deliverableError } = useDeliverables();
  const message = projectError || advisorError || deliverableError;
  if (!message) return null;
  return (
    <div className="tfc-alert danger" role="alert">
      No se pudieron cargar los datos: {message}
    </div>
  );
}
