import { createContext, useContext } from 'react'
import seed from '../data/data.json'
import { useSavedState } from '../hooks/useSavedState'

const DataContext = createContext()

export function DataProvider({ children }) {
  const [users, setUsers] = useSavedState('users', seed.users)
  const [students, setStudents] = useSavedState('students', seed.students)
  const [advisors, setAdvisors] = useSavedState('advisors', seed.advisors)
  const [invitations, setInvitations] = useSavedState('invitations', seed.invitations)

  const [finalProjects, setFinalProjects] = useSavedState('projects', seed.final_projects)
  const [projectMembers, setProjectMembers] = useSavedState('members', seed.project_members)

  const [advisorRequests, setAdvisorRequests] = useSavedState(
    'advisor_requests',
    seed.advisor_requests
  )
  const [advisorships, setAdvisorships] = useSavedState(
    'advisorships',
    seed.advisorships
  )

  const [deliveryPlans, setDeliveryPlans] = useSavedState(
    'delivery_plans',
    seed.delivery_plans
  )
  const [deliverables, setDeliverables] = useSavedState(
    'deliverables',
    seed.deliverables
  )
  const [advances, setAdvances] = useSavedState('advances', seed.advances)

  const [advanceReviews, setAdvanceReviews] = useSavedState(
    'advance_reviews',
    seed.advance_reviews
  )
  const [advanceComments, setAdvanceComments] = useSavedState(
    'advance_comments',
    seed.advance_comments
  )

  const value = {
    users,
    setUsers,
    students,
    setStudents,
    advisors,
    setAdvisors,
    invitations,
    setInvitations,
    finalProjects,
    setFinalProjects,
    projectMembers,
    setProjectMembers,
    advisorRequests,
    setAdvisorRequests,
    advisorships,
    setAdvisorships,
    deliveryPlans,
    setDeliveryPlans,
    deliverables,
    setDeliverables,
    advances,
    setAdvances,
    advanceReviews,
    setAdvanceReviews,
    advanceComments,
    setAdvanceComments,
    careers: seed.careers,
    departments: seed.departments,
    academicDegrees: seed.academic_degrees,
    researchLines: seed.research_lines,
    deliveryPlanTemplates: seed.delivery_plan_templates,
    semester: seed.semester,
  }

  return (
    <DataContext.Provider value={value}>
      {children}
    </DataContext.Provider>
  )
}

export function useData() {
  return useContext(DataContext)
}
