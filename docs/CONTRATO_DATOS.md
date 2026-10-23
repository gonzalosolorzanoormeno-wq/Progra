# Contrato de datos compartidos — Tema 10

Primera entrega 2026-2. Los datos de prueba se encuentran en `src/data/data.json` y son consumidos por HU-1 a HU-5 mediante `src/context/TfcContext.jsx`.

## Usuario
- `id`: number
- `email`: string
- `password`: string (solo simulación de frontend en la primera entrega)
- `role`: `student | advisor | coordinator`
- `active`: boolean
- `student_id`: number | null
- `advisor_id`: number | null

## Estudiante
- `id`, `code`, `names`, `last_names`, `email`
- `career_id`: number
- `cycle`: number
- `semester`: string

## Asesor
- `id`, `names`, `last_names`, `email`
- `academic_degree`: string
- `department_id`: number
- `experience`: string
- `max_capacity`: number
- `research_line_ids`: number[]

El cupo disponible no se almacena: se calcula como `max_capacity - asesorías activas`.

## Trabajo de fin de carrera
- `id`, `code`, `title`, `summary`, `objectives`
- `keywords`: string[]
- `research_line_id`: number
- `status`: `Propuesta | En desarrollo | Concluido | Desistido`
- `status_reason`: string
- `responsible_student_id`: number

Los integrantes se relacionan mediante `project_members`.

## Solicitud de asesoría
- `id`, `final_project_id`, `advisor_id`, `requested_by_student_id`
- `message`: string
- `status`: `Pendiente | Aceptada | Rechazada`
- `response_reason`: string
- `requested_at`, `answered_at`

Regla: un trabajo solo puede tener una solicitud `Pendiente` a la vez.

## Asesoría
- `id`, `final_project_id`, `advisor_id`, `advisor_request_id`
- `start_date`, `end_date`, `end_reason`

Una asesoría es activa cuando `end_date === null`.

## Plan y entregable
`delivery_plans` relaciona trabajo y asesor. Cada `deliverable` contiene:
- `name`, `description`, `due_date`
- `weight`: number
- `required`: boolean
- `position`: number
- `status`: `Pendiente | Entregado | Entregado con retraso | Observado | Aprobado`

Los pesos del plan deben sumar 100%.

## Avance
- `id`, `deliverable_id`, `student_id`
- `version_number`: number
- `document_url`: string
- `description`: string
- `submitted_at`: datetime

Cada registro corresponde a una versión. Una nueva versión se permite después de que la anterior haya sido observada.

## Revisión y comentarios
`advance_reviews`:
- `advance_id`, `advisor_id`
- `result`: `Aprobado | Observado`
- `correction_instructions`
- `reviewed_at`

`advance_comments`:
- `advance_id`, `user_id`, `parent_comment_id`
- `content`, `created_at`

El porcentaje de avance del trabajo se calcula sumando el peso de los entregables con estado `Aprobado`.
