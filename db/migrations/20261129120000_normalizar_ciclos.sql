-- migrate:up
UPDATE students SET ciclo = '10' WHERE ciclo = 'Décimo';
UPDATE students SET ciclo = '9' WHERE ciclo = 'Noveno';

-- migrate:down
-- Los ciclos numéricos son compatibles con la interfaz y se conservan.
