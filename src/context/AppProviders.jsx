import { AdvisorProvider } from './AdvisorContext'
import { AuthProvider } from './AuthContext'
import { DataProvider } from './DataContext'
import { DeliverableProvider } from './DeliverableContext'
import { ProjectProvider } from './ProjectContext'
import { ReviewProvider } from './ReviewContext'

export default function AppProviders({ children }) {
  return (
    <DataProvider>
      <AuthProvider>
        <ProjectProvider>
          <AdvisorProvider>
            <DeliverableProvider>
              <ReviewProvider>
                {children}
              </ReviewProvider>
            </DeliverableProvider>
          </AdvisorProvider>
        </ProjectProvider>
      </AuthProvider>
    </DataProvider>
  )
}
