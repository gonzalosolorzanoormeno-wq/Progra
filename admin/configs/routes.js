import { Router } from 'express';
import * as admins from '../controllers/admin_controllers.js';
import * as carrers from '../controllers/carrer_controllers.js';
import * as owners from '../controllers/owner_controllers.js';
import * as enterprises from '../controllers/enterprise_controllers.js';
import * as students from '../controllers/student_controllers.js';
import * as advisors from '../controllers/advisor_controllers.js';
import * as nationApis from '../apis/nations_apis.js';
import { requireAuth } from '../../configs/middlewares.js';

const router = Router();

// Rutas originales de la plantilla del profesor
router.get('/admin', requireAuth, admins.home);
router.get('/admin/players', requireAuth, admins.home);
router.get('/admin/teams', requireAuth, admins.home);
router.get('/admin/leagues', requireAuth, admins.home);
router.get('/admin/nations', requireAuth, admins.home);
router.get('/admin/catalogs', requireAuth, admins.home);
router.get('/api/v1/nations', nationApis.listNations);
router.get('/api/v1/nations/:id', nationApis.getNationById);
router.post('/api/v1/nations', nationApis.createNation);
router.put('/api/v1/nations/:id', nationApis.updateNation);
router.delete('/api/v1/nations/:id', nationApis.deleteNation);
router.get('/admin/carrers', carrers.home);
router.get('/owner', owners.home);
router.get('/enterprise', enterprises.home);
router.get('/enterprise/convocatorias', enterprises.home);
router.get('/enterprise/convocatorias/nueva', enterprises.home);
router.get('/enterprise/postulantes', enterprises.home);
router.get('/enterprise/perfil', enterprises.home);
router.get('/enterprise/resenas', enterprises.home);
router.get('/enterprise/cambiar-contrasena', enterprises.home);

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
