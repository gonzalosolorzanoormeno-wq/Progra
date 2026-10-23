# Guía rápida HU-3 — Asesores y asignación

## Archivos que debes conocer

- `src/pages/students/DirectorioAsesores.jsx`
- `src/pages/advisor/MiFichaAsesor.jsx`
- `src/pages/advisor/SolicitudesRecibidas.jsx`
- `src/pages/advisor/MisAsesorados.jsx`
- `src/context/AdvisorContext.jsx`
- `public/assets/css/hu3.css`

## Flujo principal

1. El estudiante entra al directorio.
2. Puede buscar y filtrar asesores.
3. `createAdvisorRequest` valida que exista trabajo, que no haya solicitud activa y que el asesor tenga cupo.
4. El asesor ve la solicitud en su bandeja.
5. `acceptAdvisorRequest` vuelve a validar el cupo y crea la asesoría.
6. El trabajo pasa a `En desarrollo`.
7. La asesoría aparece en `Mis asesorados`.
8. `finishAdvisorship` registra fecha y motivo de término, y al dejar de ser activa libera un cupo.

## Cupo disponible

No se guarda como un dato independiente. Se calcula así:

```text
cupo disponible = cupo máximo - asesorías activas
```

Esto evita que el valor quede desactualizado.
