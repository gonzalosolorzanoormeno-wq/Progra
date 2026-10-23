import AppProviders from './AppProviders'
import { useAdvisors } from './AdvisorContext'
import { useAuth } from './AuthContext'
import { useData } from './DataContext'
import { useDeliverables } from './DeliverableContext'
import { useProjects } from './ProjectContext'
import { useReviews } from './ReviewContext'

// Este archivo solo mantiene una entrada común para las vistas existentes.
// La lógica ya está separada por historia de usuario en sus propios Context.
export function TfcProvider({ children }) {
  return (
    <AppProviders>
      {children}
    </AppProviders>
  )
}

export function useTfc() {
  const data = useData()
  const auth = useAuth()
  const projects = useProjects()
  const advisors = useAdvisors()
  const deliverables = useDeliverables()
  const reviews = useReviews()

  return {
    ...data,
    ...auth,
    ...projects,
    ...advisors,
    ...deliverables,
    ...reviews,
  }
}
