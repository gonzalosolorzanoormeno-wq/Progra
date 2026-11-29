-- migrate:up

-- 1. USUARIOS (todos con contraseña: Ulima2026)
INSERT INTO users (id, nombres, apellidos, correo, password_hash, rol, telefono, estado) VALUES
(1, 'Rosa Elena', 'Quispe Mendoza', 'rquispe@aloe.ulima.edu.pe', '$2b$10$liJztleCu3udplyjMK/N7OslHTfJxZnsx49plpaLpUaP.D8r8hY3u', 'estudiante', '987654321', 'activo'),
(2, 'Diego Alonso', 'Ramírez Puente', 'dramirez@aloe.ulima.edu.pe', '$2b$10$liJztleCu3udplyjMK/N7OslHTfJxZnsx49plpaLpUaP.D8r8hY3u', 'estudiante', '987111222', 'activo'),
(3, 'Jorge Luis', 'Tapia Bendezú', 'jtapia@aloe.ulima.edu.pe', '$2b$10$liJztleCu3udplyjMK/N7OslHTfJxZnsx49plpaLpUaP.D8r8hY3u', 'estudiante', '987333444', 'activo'),
(4, 'Mariela', 'Quispe Ramos', 'mquispe@ulima.edu.pe', '$2b$10$liJztleCu3udplyjMK/N7OslHTfJxZnsx49plpaLpUaP.D8r8hY3u', 'asesor', '999111222', 'activo'),
(5, 'Julio César', 'Vargas Aliaga', 'jvargas@ulima.edu.pe', '$2b$10$liJztleCu3udplyjMK/N7OslHTfJxZnsx49plpaLpUaP.D8r8hY3u', 'asesor', '999333444', 'activo'),
(6, 'Carmen Rosa', 'Velásquez Ayala', 'cvelasquez@ulima.edu.pe', '$2b$10$liJztleCu3udplyjMK/N7OslHTfJxZnsx49plpaLpUaP.D8r8hY3u', 'coordinador', '999555666', 'activo');

-- 2. ESTUDIANTES
INSERT INTO students (user_id, codigo_alumno, carrera, ciclo) VALUES
(1, '20211357', 'Ingeniería de Sistemas', 'Décimo'),
(2, '20210984', 'Ingeniería de Sistemas', 'Décimo'),
(3, '20210771', 'Ingeniería Industrial', 'Noveno');

-- 3. ASESORES Y SUS LÍNEAS
INSERT INTO advisors (user_id, grado_academico, departamento, experiencia, cupo_maximo) VALUES
(4, 'Doctor', 'Ingeniería de Sistemas', 'Doce años como docente investigadora en analítica educativa y ciencia de datos.', 6),
(5, 'Magíster', 'Ingeniería Industrial', 'Diez años en gestión de operaciones y optimización de procesos.', 5);

INSERT INTO advisor_lines (advisor_id, linea_investigacion) VALUES
(4, 'Ciencia de datos aplicada'),
(4, 'Innovación educativa'),
(4, 'Ingeniería de software'),
(5, 'Gestión de operaciones'),
(5, 'Automatización y control');

-- 4. TRABAJO DE FIN DE CARRERA Y EQUIPO
INSERT INTO projects (id, codigo, titulo, linea_investigacion, carrera, resumen, objetivos, palabras_clave, estado, advisor_id) VALUES
(1, 'TFC-2026-2-047', 'Modelo predictivo de deserción en estudiantes de primer ciclo', 'Ciencia de datos aplicada', 'Ingeniería de Sistemas', 'Se propone un modelo de clasificación que estime la probabilidad de deserción de estudiantes de primer ciclo a partir de datos académicos y de asistencia.', '1. Construir la base analítica. 2. Entrenar y comparar tres modelos. 3. Validar con Tutoría.', 'deserción,aprendizaje automático,primer ciclo', 'en_desarrollo', 4);

INSERT INTO project_members (project_id, student_id, es_responsable) VALUES
(1, 1, TRUE),
(1, 2, FALSE);

-- 5. SOLICITUD DE ASESORÍA ACEPTADA
INSERT INTO advisory_requests (project_id, advisor_id, mensaje_sustento, estado, resolved_at) VALUES
(1, 4, 'Elegimos su asesoría por su experiencia en analítica educativa.', 'aceptada', CURRENT_TIMESTAMP);

-- 6. PLAN DE ENTREGABLES (suma de pesos = 100)
INSERT INTO deliverables (id, project_id, orden, nombre, descripcion, fecha_limite, peso, es_obligatorio, estado) VALUES
(1, 1, 1, 'Plan de investigación', 'Planteamiento del problema, objetivos y cronograma.', '2026-08-28', 15, TRUE, 'aprobado'),
(2, 1, 2, 'Marco teórico', 'Revisión de literatura y estado del arte.', '2026-09-18', 20, TRUE, 'aprobado'),
(3, 1, 3, 'Diseño metodológico', 'Definición de muestra, variables y validación.', '2026-10-09', 20, TRUE, 'aprobado'),
(4, 1, 4, 'Resultados preliminares', 'Primeros resultados del modelo entrenado.', '2026-11-15', 20, TRUE, 'pendiente'),
(5, 1, 5, 'Informe final', 'Documento completo listo para sustentación.', '2026-12-05', 25, TRUE, 'pendiente');

-- 7. AJUSTAR SECUENCIAS DE POSTGRESQL (evita errores de ID duplicado al crear nuevos registros)
SELECT setval('users_id_seq', (SELECT MAX(id) FROM users));
SELECT setval('projects_id_seq', (SELECT MAX(id) FROM projects));
SELECT setval('deliverables_id_seq', (SELECT MAX(id) FROM deliverables));

-- migrate:down
DELETE FROM submission_comments;
DELETE FROM deliverable_submissions;
DELETE FROM deliverables;
DELETE FROM advisory_requests;
DELETE FROM project_members;
DELETE FROM projects;
DELETE FROM advisor_lines;
DELETE FROM advisors;
DELETE FROM students;
DELETE FROM users;