# Tema 10 — Seguimiento de trabajos de fin de carrera

Proyecto de Programación Web 2026-2. Esta carpeta corresponde a la **primera entrega**: React con enrutamiento, hooks y Context; los datos se manejan íntegramente en frontend mediante JSON/localStorage. No se implementan todavía servicios REST ni base de datos.

## Alcance del grupo (5 integrantes)

- HU-1 Cuenta y acceso
- HU-2 Registro del trabajo
- HU-3 Asesores y asignación
- HU-4 Plan de entregables
- HU-5 Revisión y retroalimentación

HU-6 aparece en la navegación como referencia, pero se muestra fuera del alcance del equipo.

## Ejecutar

```bash
npm install
npm run dev
```

Abrir: `http://localhost:3000/`

> Vite construye primero los archivos React. Si abres la web mientras todavía está compilando, espera a que aparezca `built` en la consola y actualiza el navegador.

## Usuarios de demostración

Todos usan la contraseña `Demo123*`.

| Caso | Correo |
| --- | --- |
| Estudiante con propuesta, útil para HU-2/HU-3 | `jorge.tapia@aloe.ulima.edu.pe` |
| Estudiante con plan y retroalimentación, útil para HU-4/HU-5 | `rosa.quispe@aloe.ulima.edu.pe` |
| Estudiante sin trabajo, útil para registrar uno desde cero | `nuevo.alumno@aloe.ulima.edu.pe` |
| Asesor con solicitudes, asesorados y revisiones | `mquispe@ulima.edu.pe` |

La pantalla de login tiene botones para cargar estas credenciales automáticamente.

## Flujos recomendados para probar

### Flujo HU-2 / HU-3
1. Inicia sesión como Jorge.
2. Abre Mi trabajo y revisa la ficha/equipo.
3. Entra al Directorio de asesores y envía una solicitud.
4. Cierra sesión e ingresa como Mariela.
5. Abre Solicitudes y acepta la solicitud.
6. El trabajo pasa a `En desarrollo` y aparece en Mis asesorados.

### Flujo HU-4 / HU-5
1. Inicia sesión como Rosa.
2. Abre Entregables y revisa el plan e historial.
3. Cierra sesión e ingresa como Mariela.
4. Abre Bandeja de revisión y revisa un avance.
5. Aprueba u observa el avance.
6. Regresa como Rosa y comprueba Retroalimentación y el porcentaje de avance.

## Datos

- Semilla: `src/data/data.json`
- Persistencia local compartida: `src/context/DataContext.jsx`
- HU-1 / cuenta y acceso: `src/context/AuthContext.jsx`
- HU-2 / trabajo y equipo: `src/context/ProjectContext.jsx`
- HU-3 / asesores y asignación: `src/context/AdvisorContext.jsx`
- HU-4 / entregables y avances: `src/context/DeliverableContext.jsx`
- HU-5 / revisión y retroalimentación: `src/context/ReviewContext.jsx`
- Contrato compartido: `docs/CONTRATO_DATOS.md`
- Diagrama aprobado: `docs/db_diagram_tema10_revisado_v2.puml`

Los cambios se guardan en `localStorage` para poder alternar entre roles durante la demostración.

Para restablecer la demo, cierra sesión y pulsa **Restablecer demo** en la navegación pública. La acción pide confirmación y recarga los datos semilla.

## Estructura principal

```text
src/
├── components/       # componentes comunes
├── context/          # Context separados por historia de usuario
├── data/             # JSON semilla
├── entries/          # entradas React por tipo de interfaz
├── pages/
│   ├── public/       # HU-1 pública
│   ├── students/     # HU-2, HU-3, HU-4, HU-5 estudiante
│   ├── advisor/      # HU-3, HU-4, HU-5 asesor
│   └── shared/       # cuenta y vistas compartidas
├── hooks/            # persistencia en localStorage
├── helpers/          # funciones pequeñas compartidas
└── partials/         # encabezado, navegación y footer
```

Se mantiene la estructura general de la plantilla del profesor: Express/EJS sirve el contenedor y Vite genera las entradas React.

## Organización del código

La lógica dejó de estar concentrada en un solo archivo. Cada historia funcional tiene su propio Context. `TfcContext.jsx` se conserva únicamente como fachada de compatibilidad para algunas vistas existentes y ya no contiene reglas de negocio.

Los estilos también están separados:

- `public/assets/css/tfc-common.css`: estilos comunes.
- `public/assets/css/hu1.css`: cuenta y acceso.
- `public/assets/css/hu2.css`: trabajo y equipo.
- `public/assets/css/hu3.css`: asesores y asignación.
- `public/assets/css/hu4.css`: plan de entregables.
- `public/assets/css/hu5.css`: revisión y retroalimentación.

La HU-3 fue además reescrita con código expandido y funciones separadas para facilitar lectura, mantenimiento y sustentación individual.


## Versión corregida de la primera entrega

El alcance sigue siendo HU-1 a HU-5, con datos en JSON y almacenamiento del navegador. Express/EJS sirve las pantallas de la plantilla; no se añadió una API ni una base de datos para estas historias.

Para ejecutar desde una carpeta nueva:

```bash
npm ci
npm run dev
```

Abrir `http://localhost:3000/`. `npm run dev` compila antes de arrancar Express y mantiene Vite en modo de observación. Si el puerto está ocupado, cierra la instancia anterior.

Para comprobar la lógica y compilar:

```bash
npm test
npm run build
```

Se incluyen 18 pruebas aisladas de las funciones reales de los Context. Los hooks y el almacenamiento están controlados en estas pruebas; no sustituyen la comprobación visual de las pantallas.

Cuenta de coordinador de demostración: `coordinador@ulima.edu.pe`, contraseña `Demo123*`. La invitación de ejemplo `COORD-2026-2` corresponde a `nuevo.coordinador@ulima.edu.pe`. El coordinador puede usar su cuenta; el tablero de HU-7 queda fuera del alcance.

La opción Recordarme guarda la sesión en localStorage; sin marcarla se usa sessionStorage. Los datos del proyecto permanecen en localStorage en ambos casos. La recuperación de contraseña y los usuarios son una simulación de frontend.

La lista de correcciones y las comprobaciones están en `docs/CORRECCIONES_ENTREGA1.md`.


## Vistas públicas independientes

Cada opción de la navegación pública tiene su propia vista:

- Inicio: `/`.
- Directorio de asesores: `/directorio-publico`.
- Cómo funciona: `/como-funciona`, con recorrido de cinco etapas y responsabilidades por rol.
- Cronograma: `/cronograma`, con calendario orientativo y filtros por mes.
- Preguntas frecuentes: `/preguntas-frecuentes`, con búsqueda sin distinción de tildes, filtros por tema, respuestas desplegables y estado vacío.

Los contenidos informativos se editan en `src/data/publicInfo.js`. El calendario público es una referencia de la demostración; las fechas concretas de los entregables se consultan en el plan del trabajo.

Las tres vistas nuevas tienen componentes propios en `src/pages/public` y estilos en `public/assets/css/public-info.css`. Se verificó su navegación y las interacciones de búsqueda y filtrado, junto con la adaptación a móvil.
