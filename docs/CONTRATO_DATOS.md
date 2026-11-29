# Contrato de datos de la entrega final

El servidor devuelve JSON directamente: arreglos para listados, objetos para detalles y `{ error, errors? }` para errores HTTP. Las rutas privadas comprueban la sesión de Express y el acceso al trabajo concreto.

## Campos compartidos

| Entidad | API y PostgreSQL | Equivalencias en Context |
| --- | --- | --- |
| Usuario | id, nombres, apellidos, correo, rol, estado | id, names, last_names, email, role, active |
| Asesor | user_id, grado_academico, departamento, experiencia, cupo_maximo, lines | id, academic_degree, department_id, experience, max_capacity, research_line_ids |
| Trabajo | id, codigo, titulo, linea_investigacion, resumen, objetivos, palabras_clave, estado, advisor_id, members | id, code, title, research_line_id, summary, objectives, keywords, status, advisor_id |
| Solicitud | id, project_id, advisor_id, mensaje_sustento, estado, motivo_resolucion, created_at, resolved_at | id, final_project_id, advisor_id, message, status, response_reason, requested_at, answered_at |
| Entregable | id, project_id, nombre, descripcion, fecha_limite, peso, orden, es_obligatorio, estado, submissions | id, delivery_plan_id, name, description, due_date, weight, position, required, status |
| Avance | id, deliverable_id, submitted_by, version, enlace_documento, descripcion, desenlace, created_at, comments | id, deliverable_id, student_id, version_number, document_url, description, estado_revision, submitted_at |
| Comentario | id, submission_id, author_id, tipo, contenido, created_at, author | id, advance_id, user_id, author_role, content, created_at |

Los Context adaptan nombres para conservar las pantallas existentes. Las escrituras envían siempre los campos del servidor. El plan corresponde al conjunto de entregables de un proyecto; no necesita una tabla adicional.

Estados del trabajo: `propuesta`, `en_desarrollo`, `concluido`, `desistido`. Solicitudes: `pendiente`, `aceptada`, `rechazada`, `retirada`, `terminada`. Entregables: `pendiente`, `entregado`, `entregado_con_retraso`, `observado`, `aprobado`. Desenlace de avance: `en_revision`, `observado`, `aprobado`.

## Rutas que conectan las historias

| Operación | Ruta | Cuerpo |
| --- | --- | --- |
| Login | POST /api/auth/login | correo, password, remember |
| Logout | POST /api/auth/logout | Sin cuerpo |
| Cuenta | GET y PUT /api/auth/me | nombres, apellidos, telefono y datos académicos del rol |
| Invitación | POST /api/auth/invitations | correo |
| Registro coordinador | POST /api/auth/register/coordinator | token, nombres, apellidos, correo, password |
| Solicitar recuperación | POST /api/auth/recovery/request | correo |
| Restablecer contraseña | POST /api/auth/recovery/reset | token, newPassword |
| Trabajos propios | GET /api/projects | Filtro opcional estado |
| Crear trabajo | POST /api/projects | titulo, linea_investigacion, resumen, objetivos, palabras_clave |
| Buscar integrantes | GET /api/students/search?q=... | Sin cuerpo |
| Añadir integrante | POST /api/projects/:id/members | student_id o codigo_alumno |
| Responsable | PATCH /api/projects/:id/responsible/:studentId | Sin cuerpo |
| Estado del trabajo | PATCH /api/projects/:id/status | estado, motivo |
| Directorio | GET /api/advisors | Filtros opcionales q, linea, disponible |
| Ficha propia | PUT /api/advisors/me | experiencia, cupo_maximo, lineas, grado_academico, departamento |
| Solicitar asesoría | POST /api/advisory-requests | project_id, advisor_id, mensaje_sustento |
| Resolver solicitud | PATCH /api/advisory-requests/:id/respond | accion y motivo si rechaza |
| Terminar asesoría | PATCH /api/advisory-requests/:id/finish | motivo |
| Listar o crear hitos | GET y POST /api/projects/:projectId/deliverables | Campos del entregable para POST |
| Crear plantilla | POST /api/projects/:projectId/deliverables/plan | items con suma de pesos 100 |
| Editar o borrar hito | PUT y DELETE /api/deliverables/:id | Campos del entregable para PUT |
| Presentar avance | POST /api/deliverables/:id/submissions | enlace_documento, descripcion |
| Pendientes de revisión | GET /api/reviews/pending | Sin cuerpo |
| Comentarios | GET y POST /api/submissions/:id/comments | contenido para POST |
| Revisar | PATCH /api/submissions/:id/review | desenlace, comentario |

## Reglas de integración

Solo el responsable modifica el trabajo y equipo. Un estudiante participa como máximo en un trabajo vigente. Solo el asesor asignado modifica el plan y revisa avances; los integrantes presentan avances y responden. Los trabajos cerrados se conservan para consulta.

Solo hay una solicitud pendiente por trabajo. Aceptar verifica nuevamente línea y cupo dentro de una transacción. Terminar guarda el motivo, libera al asesor y devuelve el trabajo a propuesta.

Los pesos son enteros de 1 a 100 y deben sumar 100 antes de recibir avances. No se presenta otra versión mientras la última esté en revisión o aprobada. Las versiones y comentarios se conservan. El progreso suma los pesos aprobados.
