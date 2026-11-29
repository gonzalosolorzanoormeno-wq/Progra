import { Router } from 'express';
import * as students from '../controllers/student_controllers.js';
import * as advisors from '../controllers/advisor_controllers.js';
import * as usersApis from '../apis/users_apis.js';
import { requireAuth } from '../../configs/auth_middleware.js';
import * as projectsApis from '../apis/projects_apis.js';
import { requireRole } from '../../configs/auth_middleware.js';
import * as advisorsApis from '../apis/advisors_apis.js';
import * as deliverablesApis from '../apis/deliverables_apis.js';
import * as reviewsApis from '../apis/reviews_apis.js';

const router = Router();

// Rutas públicas de HU-1
router.get('/api/auth/config', usersApis.getAuthConfig);
router.post('/api/auth/login', usersApis.login);
router.post('/api/auth/logout', usersApis.logout);
router.post('/api/auth/register/student', usersApis.registerStudent);
router.post('/api/auth/register/advisor', usersApis.registerAdvisor);
router.post('/api/auth/register/coordinator', usersApis.registerCoordinator);
router.post('/api/auth/recovery/request', usersApis.requestPasswordRecovery);
router.post('/api/auth/recovery/reset', usersApis.resetPassword);

// Rutas protegidas de HU-1 (el middleware requireAuth va en medio)
router.get('/api/auth/me', requireAuth, usersApis.getMe);
router.put('/api/auth/me', requireAuth, usersApis.updateProfile);
router.put('/api/auth/password', requireAuth, usersApis.changePassword);
router.post(
  '/api/auth/invitations',
  requireAuth,
  requireRole('coordinador'),
  usersApis.createCoordinatorInvitation
);

// HU-2: Trabajos y equipo
router.get('/api/projects', requireAuth, projectsApis.listMyProjects);
router.get('/api/projects/:id', requireAuth, projectsApis.getProjectById);
router.post(
  '/api/projects',
  requireAuth,
  requireRole('estudiante'),
  projectsApis.createProject
);
router.put(
  '/api/projects/:id',
  requireAuth,
  requireRole('estudiante'),
  projectsApis.updateProject
);
router.patch(
  '/api/projects/:id/status',
  requireAuth,
  requireRole('estudiante'),
  projectsApis.changeStatus
);
router.post(
  '/api/projects/:id/members',
  requireAuth,
  requireRole('estudiante'),
  projectsApis.addMember
);
router.delete(
  '/api/projects/:id/members/:studentId',
  requireAuth,
  requireRole('estudiante'),
  projectsApis.removeMember
);
router.patch(
  '/api/projects/:id/responsible/:studentId',
  requireAuth,
  requireRole('estudiante'),
  projectsApis.setResponsible
);
router.get('/api/students/search', requireAuth, projectsApis.searchStudents);

// HU-3: Directorio de asesores y solicitudes de asesoría
router.get('/api/advisors', advisorsApis.listAdvisors);
router.get('/api/advisors/:id', advisorsApis.getAdvisorById);
router.put(
  '/api/advisors/me',
  requireAuth,
  requireRole('asesor'),
  advisorsApis.updateMyProfile
);
router.get('/api/advisory-requests', requireAuth, advisorsApis.listRequests);
router.post(
  '/api/advisory-requests',
  requireAuth,
  requireRole('estudiante'),
  advisorsApis.sendRequest
);
router.patch(
  '/api/advisory-requests/:id/respond',
  requireAuth,
  requireRole('asesor'),
  advisorsApis.respondRequest
);
router.patch(
  '/api/advisory-requests/:id/withdraw',
  requireAuth,
  requireRole('estudiante'),
  advisorsApis.withdrawRequest
);
router.patch(
  '/api/advisory-requests/:id/finish',
  requireAuth,
  requireRole('asesor'),
  advisorsApis.finishAdvisorship
);

// HU-4: Plan de entregables y avances
router.get(
  '/api/projects/:projectId/deliverables',
  requireAuth,
  deliverablesApis.listByProject
);
router.post(
  '/api/projects/:projectId/deliverables',
  requireAuth,
  requireRole('asesor'),
  deliverablesApis.createDeliverable
);
router.post(
  '/api/projects/:projectId/deliverables/plan',
  requireAuth,
  requireRole('asesor'),
  deliverablesApis.createPlanFromTemplate
);
router.get('/api/deliverables/:id', requireAuth, deliverablesApis.getById);
router.put(
  '/api/deliverables/:id',
  requireAuth,
  requireRole('asesor'),
  deliverablesApis.updateDeliverable
);
router.delete(
  '/api/deliverables/:id',
  requireAuth,
  requireRole('asesor'),
  deliverablesApis.deleteDeliverable
);
router.post(
  '/api/deliverables/:id/submissions',
  requireAuth,
  requireRole('estudiante'),
  deliverablesApis.submitAdvance
);

// HU-5: Revisión y retroalimentación
router.get(
  '/api/reviews/pending',
  requireAuth,
  requireRole('asesor'),
  reviewsApis.listPendingForAdvisor
);
router.get('/api/submissions/:id', requireAuth, reviewsApis.getSubmissionDetail);
router.get('/api/submissions/:id/comments', requireAuth, reviewsApis.listComments);
router.post('/api/submissions/:id/comments', requireAuth, reviewsApis.addComment);
router.patch(
  '/api/submissions/:id/review',
  requireAuth,
  requireRole('asesor'),
  reviewsApis.reviewSubmission
);

// Tema 10 - Estudiante (HU-1 a HU-5)
const studentRoutes = [
  '/student',
  '/student/trabajo',
  '/student/trabajo/nuevo',
  '/student/trabajo/editar',
  '/student/trabajo/equipo',
  '/student/trabajo/ficha',
  '/student/trabajo/consolidado',
  '/student/directorio-asesores',
  '/student/entregables',
  '/student/alertas',
  '/student/retroalimentacion',
  '/student/cuenta',
  '/student/sustentacion',
];
studentRoutes.forEach((route) => router.get(route, students.home));
router.get('/student/historial/:id', students.home);

// Tema 10 - Asesor (HU-1, HU-3, HU-4 y HU-5)
const advisorRoutes = [
  '/advisor',
  '/advisor/asesorados',
  '/advisor/solicitudes',
  '/advisor/revision',
  '/advisor/plan',
  '/advisor/ficha',
  '/advisor/cuenta',
];
advisorRoutes.forEach((route) => router.get(route, advisors.home));
router.get('/advisor/revision/:id', advisors.home);
router.get('/student/{*path}', students.home);
router.get('/advisor/{*path}', advisors.home);

export default router;
