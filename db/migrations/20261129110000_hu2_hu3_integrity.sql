-- migrate:up
CREATE UNIQUE INDEX IF NOT EXISTS advisory_requests_one_pending_per_project
    ON advisory_requests (project_id)
    WHERE estado = 'pendiente';

CREATE UNIQUE INDEX IF NOT EXISTS project_members_one_responsible_per_project
    ON project_members (project_id)
    WHERE es_responsable = TRUE;

-- migrate:down
DROP INDEX IF EXISTS project_members_one_responsible_per_project;
DROP INDEX IF EXISTS advisory_requests_one_pending_per_project;