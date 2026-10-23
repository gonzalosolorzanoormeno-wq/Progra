# Estructura de la primera entrega

## Context por historia

| Historia | Archivo principal | Responsabilidad |
| --- | --- | --- |
| HU-1 | `src/context/AuthContext.jsx` | Registro, login, sesión, cuenta y recuperación |
| HU-2 | `src/context/ProjectContext.jsx` | Trabajo, equipo, responsable y estados |
| HU-3 | `src/context/AdvisorContext.jsx` | Directorio, solicitudes, cupos y asesorías |
| HU-4 | `src/context/DeliverableContext.jsx` | Plan, entregables, avances y versiones |
| HU-5 | `src/context/ReviewContext.jsx` | Revisión, comentarios, aprobación y observación |

`DataContext.jsx` solo mantiene los arreglos compartidos y su persistencia en `localStorage`. No contiene reglas de negocio de una historia concreta.

`TfcContext.jsx` es una fachada pequeña para conservar compatibilidad con algunas pantallas construidas antes de la separación. Las nuevas pantallas pueden importar directamente el Context de su historia.

## HU-3 de Gonzalo

Los archivos principales son:

- `src/pages/students/DirectorioAsesores.jsx`
- `src/pages/advisor/MiFichaAsesor.jsx`
- `src/pages/advisor/SolicitudesRecibidas.jsx`
- `src/pages/advisor/MisAsesorados.jsx`
- `src/context/AdvisorContext.jsx`
- `public/assets/css/hu3.css`

La lógica está separada en funciones con nombres directos, por ejemplo `createAdvisorRequest`, `acceptAdvisorRequest`, `rejectAdvisorRequest` y `finishAdvisorship`.

## Estilos

Los estilos se separan por historia para evitar un único archivo CSS grande:

```text
public/assets/css/
├── tfc-common.css
├── hu1.css
├── hu2.css
├── hu3.css
├── hu4.css
└── hu5.css
```
