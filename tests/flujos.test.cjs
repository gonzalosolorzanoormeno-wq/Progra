const test = require('node:test')
const assert = require('node:assert/strict')
const { fixture, validation } = require('./context-helpers.cjs')

test('Registro: errores por campo y correo institucional válido', () => {
  const f = fixture()
  const result = f.auth().registerStudent({ names: '', last_names: '', code: '', email: 'x@aloe.ulima.edu.pe', password: 'corta', career_id: 999, cycle: 20 })
  assert.equal(result.ok, false)
  assert.ok(result.errors.names && result.errors.password && result.errors.career_id && result.errors.cycle)
  assert.equal(validation.validEmail('@ulima.edu.pe'), false)
})

test('Coordinador: invitación vinculada al correo, duplicados y cuenta editable', () => {
  const f = fixture()
  assert.equal(f.auth().registerCoordinator('COORD-2026-2', 'Nueva Persona', 'otro@ulima.edu.pe', 'Prueba123*').ok, false)
  assert.equal(f.auth().registerCoordinator('COORD-2026-2', 'Nueva Persona', 'coordinador@ulima.edu.pe', 'Prueba123*').ok, false)
  assert.equal(f.auth().registerCoordinator('COORD-2026-2', 'Nueva Persona', 'nuevo.coordinador@ulima.edu.pe', 'Prueba123*').ok, true)
  const user = f.data.users.at(-1)
  f.as(user.id)
  assert.equal(f.auth().updateCurrentAccount({ names: 'Nombre', last_names: 'Apellido' }).ok, true)
  assert.equal(f.data.users.at(-1).last_names, 'Apellido')
  assert.equal(f.data.invitations[0].used, true)
})

test('Recordarme: sesión temporal, persistente y cierre de sesión', () => {
  const f = fixture()
  assert.equal(f.auth().login('rosa.quispe@aloe.ulima.edu.pe', 'Demo123*', false).ok, true)
  assert.ok(f.session.getItem('tfc_entrega1_session'))
  assert.equal(f.local.getItem('session'), null)
  assert.equal(f.auth().login('rosa.quispe@aloe.ulima.edu.pe', 'Demo123*', true).ok, true)
  assert.ok(f.local.getItem('session'))
  assert.equal(f.session.getItem('tfc_entrega1_session'), null)
  f.auth().logout()
  assert.equal(f.auth().currentUser, null)
})

test('Cuenta: ciclo fuera de rango y usuario bloqueado', () => {
  const f = fixture().as(2)
  assert.equal(f.auth().updateCurrentAccount({ names: 'Rosa', last_names: 'Quispe', career_id: 1, cycle: 99 }).ok, false)
  f.data.users.find(user => user.id === 2).active = false
  assert.equal(f.auth().currentUser, null)
})

test('Trabajo: concluido permanece accesible y no puede editarse', () => {
  const f = fixture().as(2)
  f.data.projectMembers.push({ id: 99, final_project_id: 4, student_id: 3, responsible: false })
  assert.equal(f.projects().canAccessProject(4), true)
  assert.equal(f.projects().canManageProject(4), false)
  assert.ok(f.projects().getStudentProjects(3).some(item => item.id === 2))
  assert.equal(f.projects().canAccessProject(8), false)
})

test('Equipo: solo responsable, integrante existente y responsable protegido', () => {
  const f = fixture().as(1)
  assert.equal(f.projects().removeProjectMember(1, 1).ok, false)
  assert.equal(f.projects().setResponsible(1, 999).ok, false)
  assert.equal(f.projects().addProjectMember(1, 999).ok, false)
  f.as(2)
  assert.equal(f.projects().removeProjectMember(1, 1).ok, false)
})

test('Concluir: motivo requerido, historial conservado y cupo liberado', () => {
  const f = fixture().as(2)
  assert.equal(f.projects().changeProjectStatus(2, 'Concluido', '').ok, false)
  assert.equal(f.projects().changeProjectStatus(2, 'Concluido', 'Trabajo terminado').ok, true)
  assert.equal(f.projects().canAccessProject(2), true)
  assert.equal(f.projects().canManageProject(2), false)
  assert.ok(f.data.advisorships.find(item => item.final_project_id === 2).end_date)
})

test('Solicitud: línea incompatible y responsable ajeno bloqueados', () => {
  const f = fixture().as(1)
  assert.equal(f.advisors().createAdvisorRequest(1, 3, 'Sustento de asesoría suficientemente largo para probar.').type, 'line-mismatch')
  f.as(2)
  assert.equal(f.advisors().createAdvisorRequest(1, 2, 'Sustento de asesoría suficientemente largo para probar.').type, 'forbidden')
})

test('Solicitud: solo una pendiente por trabajo', () => {
  const f = fixture().as(1)
  assert.equal(f.advisors().createAdvisorRequest(1, 2, 'Sustento de asesoría suficientemente largo para probar.').ok, true)
  assert.equal(f.advisors().createAdvisorRequest(1, 4, 'Sustento de asesoría suficientemente largo para probar.').type, 'active-request')
})

test('Aceptar: rechazada, asesor ajeno y cupo agotado bloqueados', () => {
  const f = fixture().as(4)
  f.data.advisorRequests[0].status = 'Rechazada'
  assert.equal(f.advisors().acceptAdvisorRequest(1).type, 'invalid-status')
  f.as(5)
  assert.equal(f.advisors().acceptAdvisorRequest(2).type, 'forbidden')
  f.as(4)
  f.data.advisors[0].max_capacity = 3
  assert.equal(f.advisors().acceptAdvisorRequest(2).type, 'no-capacity')
})

test('Plan: acceso del asesor ajeno denegado y orden por fecha', () => {
  const f = fixture().as(5)
  assert.equal(f.deliverables().createPlanFromTemplate(1, 2).ok, false)
  assert.equal(f.deliverables().saveDeliverable(2, { name: 'Hito', due_date: '2026-11-01', weight: 20 }, 1).ok, false)
  f.data.deliverables[0].due_date = '2026-12-01'
  const dates = f.deliverables().getDeliverablesByProject(2).map(item => item.due_date)
  assert.equal(dates.join(','), [...dates].sort().join(','))
})

test('Entregable: peso no numérico, fecha inválida y plan ajeno', () => {
  const f = fixture().as(4)
  assert.equal(f.deliverables().saveDeliverable(2, { name: 'Hito', due_date: '2026-11-01', weight: 'abc' }, 4).ok, false)
  assert.equal(f.deliverables().saveDeliverable(2, { name: 'Hito', due_date: '2026-02-30', weight: 20 }, 4).ok, false)
  assert.equal(f.deliverables().saveDeliverable(2, { name: 'Hito', due_date: '2026-11-01', weight: 20 }, 8).ok, false)
})

test('Entregable aprobado o con avances no puede eliminarse', () => {
  const f = fixture().as(4)
  assert.equal(f.deliverables().deleteDeliverable(1).type, 'approved')
  assert.equal(f.deliverables().deleteDeliverable(4).type, 'has-advances')
})

test('Avance: enlace inválido, pesos incompletos y nueva versión pendiente', () => {
  const f = fixture().as(2)
  assert.equal(f.deliverables().submitAdvance(5, 'https://', 'Descripción suficientemente larga.').ok, false)
  assert.equal(f.deliverables().submitAdvance(4, 'https://example.com/v3', 'Descripción suficientemente larga.').ok, false)
  f.data.deliverables.find(item => item.id === 5).weight = 15
  assert.equal(f.deliverables().submitAdvance(5, 'https://example.com/v1', 'Descripción suficientemente larga.').ok, false)
})

test('Revisión: solo asesor activo, comentario obligatorio y resultado válido', () => {
  const f = fixture().as(2)
  assert.equal(f.reviews().reviewAdvance(5, 'Aprobado', '').ok, false)
  f.as(5)
  assert.equal(f.reviews().canAccessAdvance(5), false)
  f.as(4)
  assert.equal(f.reviews().reviewAdvance(5, 'Observado', '').type, 'comment-required')
  assert.equal(f.reviews().reviewAdvance(5, 'Inventado', '').ok, false)
  assert.equal(f.reviews().reviewAdvance(5, 'Aprobado', 'Buen trabajo.').ok, true)
  assert.equal(f.deliverables().getProjectProgress(2), 75)
  assert.equal(f.reviews().reviewAdvance(5, 'Aprobado', '').ok, false)
})

test('Comentarios: acceso propio y cierre del trabajo en modo lectura', () => {
  const f = fixture().as(1)
  assert.equal(f.reviews().addAdvanceComment(5, 'Comentario ajeno').ok, false)
  f.as(2)
  assert.equal(f.reviews().addAdvanceComment(5, 'Respuesta del estudiante').ok, true)
  f.projects().changeProjectStatus(2, 'Concluido', 'Finalizado')
  assert.equal(f.reviews().canAccessAdvance(5), true)
  assert.equal(f.reviews().addAdvanceComment(5, 'Nueva respuesta').ok, false)
})

test('Días de vencimiento: ayer, hoy y mañana sin redondeo de horas', () => {
  const now = new Date(2026, 9, 14, 15, 30)
  assert.equal(validation.daysUntil('2026-10-13', now), -1)
  assert.equal(validation.daysUntil('2026-10-14', now), 0)
  assert.equal(validation.daysUntil('2026-10-15', now), 1)
})

test('Flujo integrado: solicitud → asesoría → plan → avance → observación → versión → aprobación', () => {
  const f = fixture().as(1)
  const request = f.advisors().createAdvisorRequest(1, 1, 'Solicito asesoría por la compatibilidad con la línea de investigación.').request
  assert.ok(request)
  f.as(4)
  assert.equal(f.advisors().acceptAdvisorRequest(request.id).ok, true)
  assert.equal(f.data.finalProjects.find(item => item.id === 1).status, 'En desarrollo')
  assert.equal(f.deliverables().createPlanFromTemplate(1, 1).ok, true)
  const deliverable = f.deliverables().getDeliverablesByProject(1)[0]
  f.as(1)
  const advance = f.deliverables().submitAdvance(deliverable.id, 'https://example.com/v1', 'Primer avance con una descripción del contenido presentado.').advance
  assert.ok(advance)
  f.as(4)
  assert.equal(f.reviews().addAdvanceComment(advance.id, 'Revisar el planteamiento.').ok, true)
  assert.equal(f.reviews().reviewAdvance(advance.id, 'Observado', 'Corrige la formulación del objetivo.').ok, true)
  f.as(1)
  assert.equal(f.reviews().addAdvanceComment(advance.id, 'He incorporado las correcciones.').ok, true)
  const next = f.deliverables().submitAdvance(deliverable.id, 'https://example.com/v2', 'Segunda versión que incorpora las correcciones del asesor.').advance
  assert.equal(next.version_number, 2)
  f.as(4)
  assert.equal(f.reviews().reviewAdvance(next.id, 'Aprobado', '').ok, true)
  assert.equal(f.deliverables().getProjectProgress(1), deliverable.weight)
})
