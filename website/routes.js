import { Router } from 'express';
import * as controller from './controllers.js';

const router = Router();

// Tema 10 - Primera entrega: interfaz React con datos en frontend
router.get('/', controller.tfc);
router.get('/como-funciona', controller.tfc);
router.get('/cronograma', controller.tfc);
router.get('/preguntas-frecuentes', controller.tfc);
router.get('/login', controller.tfc);
router.get('/registro-estudiante', controller.tfc);
router.get('/registro-asesor', controller.tfc);
router.get('/registro-coordinador', controller.tfc);
router.get('/recuperar', controller.tfc);
router.get('/directorio-publico', controller.tfc);
router.get('/acceso-denegado', controller.tfc);
router.get('/pagina-no-encontrada', controller.tfc);
router.get('/coordinator', controller.tfc);
router.get('/coordinator/cuenta', controller.tfc);
router.get('/coordinator/{*path}', controller.tfc);

export default router;
