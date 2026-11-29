-- migrate:up

-- ==========================================
-- HU-1: CUENTA Y ACCESO
-- ==========================================
CREATE TABLE users (
    id SERIAL PRIMARY KEY,
    nombres VARCHAR(100) NOT NULL,
    apellidos VARCHAR(100) NOT NULL,
    correo VARCHAR(150) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    rol VARCHAR(20) NOT NULL CHECK (rol IN ('estudiante', 'asesor', 'coordinador')),
    telefono VARCHAR(30),
    estado VARCHAR(20) NOT NULL DEFAULT 'activo' CHECK (estado IN ('activo', 'pendiente', 'bloqueado')),
    motivo_bloqueo TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE students (
    user_id INT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    codigo_alumno VARCHAR(20) NOT NULL UNIQUE,
    carrera VARCHAR(100) NOT NULL,
    ciclo VARCHAR(30) NOT NULL
);

CREATE TABLE advisors (
    user_id INT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    grado_academico VARCHAR(50) NOT NULL,
    departamento VARCHAR(100) NOT NULL,
    experiencia TEXT,
    cupo_maximo INT NOT NULL DEFAULT 5 CHECK (cupo_maximo >= 0)
);

CREATE TABLE advisor_lines (
    id SERIAL PRIMARY KEY,
    advisor_id INT NOT NULL REFERENCES advisors(user_id) ON DELETE CASCADE,
    linea_investigacion VARCHAR(120) NOT NULL,
    UNIQUE (advisor_id, linea_investigacion)
);

-- ==========================================
-- HU-2: REGISTRO DEL TRABAJO Y EQUIPO
-- ==========================================
CREATE TABLE projects (
    id SERIAL PRIMARY KEY,
    codigo VARCHAR(30) NOT NULL UNIQUE,
    titulo VARCHAR(200) NOT NULL,
    linea_investigacion VARCHAR(120) NOT NULL,
    carrera VARCHAR(100) NOT NULL,
    resumen TEXT NOT NULL,
    objetivos TEXT NOT NULL,
    palabras_clave TEXT NOT NULL,
    estado VARCHAR(20) NOT NULL DEFAULT 'propuesta' CHECK (estado IN ('propuesta', 'en_desarrollo', 'concluido', 'desistido')),
    motivo_estado TEXT,
    advisor_id INT REFERENCES advisors(user_id) ON DELETE SET NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE project_members (
    id SERIAL PRIMARY KEY,
    project_id INT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    student_id INT NOT NULL REFERENCES students(user_id) ON DELETE CASCADE,
    es_responsable BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (project_id, student_id)
);

-- ==========================================
-- HU-3: ASESORES Y SOLICITUDES DE ASESORÍA
-- ==========================================
CREATE TABLE advisory_requests (
    id SERIAL PRIMARY KEY,
    project_id INT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    advisor_id INT NOT NULL REFERENCES advisors(user_id) ON DELETE CASCADE,
    mensaje_sustento TEXT NOT NULL,
    estado VARCHAR(20) NOT NULL DEFAULT 'pendiente' CHECK (estado IN ('pendiente', 'aceptada', 'rechazada', 'retirada', 'terminada')),
    motivo_resolucion TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    resolved_at TIMESTAMP
);

-- ==========================================
-- HU-4: PLAN DE ENTREGABLES Y AVANCES
-- ==========================================
CREATE TABLE deliverables (
    id SERIAL PRIMARY KEY,
    project_id INT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    orden INT NOT NULL,
    nombre VARCHAR(150) NOT NULL,
    descripcion TEXT,
    fecha_limite DATE NOT NULL,
    peso INT NOT NULL CHECK (peso > 0 AND peso <= 100),
    es_obligatorio BOOLEAN NOT NULL DEFAULT TRUE,
    estado VARCHAR(25) NOT NULL DEFAULT 'pendiente' CHECK (estado IN ('pendiente', 'entregado', 'entregado_con_retraso', 'observado', 'aprobado')),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE deliverable_submissions (
    id SERIAL PRIMARY KEY,
    deliverable_id INT NOT NULL REFERENCES deliverables(id) ON DELETE CASCADE,
    submitted_by INT NOT NULL REFERENCES students(user_id),
    version INT NOT NULL,
    enlace_documento TEXT NOT NULL,
    descripcion TEXT NOT NULL,
    entregado_con_retraso BOOLEAN NOT NULL DEFAULT FALSE,
    desenlace VARCHAR(20) DEFAULT 'en_revision' CHECK (desenlace IN ('en_revision', 'aprobado', 'observado')),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (deliverable_id, version)
);

-- ==========================================
-- HU-5: REVISIÓN Y RETROALIMENTACIÓN
-- ==========================================
CREATE TABLE submission_comments (
    id SERIAL PRIMARY KEY,
    submission_id INT NOT NULL REFERENCES deliverable_submissions(id) ON DELETE CASCADE,
    author_id INT NOT NULL REFERENCES users(id),
    tipo VARCHAR(20) NOT NULL DEFAULT 'comentario' CHECK (tipo IN ('comentario', 'respuesta', 'observacion', 'aprobacion')),
    contenido TEXT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);


-- migrate:down
DROP TABLE IF EXISTS submission_comments;
DROP TABLE IF EXISTS deliverable_submissions;
DROP TABLE IF EXISTS deliverables;
DROP TABLE IF EXISTS advisory_requests;
DROP TABLE IF EXISTS project_members;
DROP TABLE IF EXISTS projects;
DROP TABLE IF EXISTS advisor_lines;
DROP TABLE IF EXISTS advisors;
DROP TABLE IF EXISTS students;
DROP TABLE IF EXISTS users;