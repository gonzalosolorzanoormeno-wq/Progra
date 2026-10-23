# Correcciones de la primera entrega

Se corrigió la copia del ZIP recibido, conservando la arquitectura React con Context y la plantilla Express/EJS. No se cambió el diagrama ni se añadieron servicios de datos para HU-1 a HU-5.

## Cuenta y acceso

- Errores de registro y edición junto a los campos.
- Validación del formato y dominio del correo, duplicados, código de alumno, ciclo y catálogos.
- Invitación de coordinador vinculada al correo, con control de uso y vencimiento si está definido.
- Inicio de sesión y cuenta del coordinador sin implementar HU-7.
- Recordarme conectado a la persistencia de sesión.
- Recuperación simulada con pasos enteros de 1 a 3.

## Trabajos y equipo

- Ficha, equipo, entregables, retroalimentación y vista consolidada consultables por ID para trabajos propios, incluidos los finalizados.
- Los trabajos concluidos y desistidos se conservan en lectura.
- Borrador guardado por estudiante y recuperado al regresar.
- Validación de integrantes y gestión del equipo por su responsable.
- Confirmación al retirar integrantes y transferir responsabilidad; notificación del resultado.
- Al finalizar un trabajo se cierran sus asesorías activas y solicitudes pendientes, conservando el historial y liberando el cupo.

## Asesores y asignación

- Solicitudes limitadas a asesores de la misma línea del trabajo, con cupo disponible.
- Aceptación y rechazo únicamente para solicitudes pendientes del asesor conectado.
- Validación de estado del trabajo, duplicados y cupo al aceptar.
- Término de asesoría limitado al asesor activo, conservando los estados finales del trabajo.
- Ficha con validaciones de cupo, experiencia y catálogos, y errores junto a los campos.

## Entregables y avances

- Fechas iniciales de los planes calculadas desde la fecha de creación.
- Línea de tiempo ordenada por fecha.
- Edición del plan reservada al asesor activo del trabajo.
- Pesos numéricos y fechas válidas; el total debe ser 100% antes de recibir avances.
- Confirmación antes de eliminar; se bloquean entregables aprobados o con avances.
- Enlaces http/https válidos y descripción del avance validada.
- Nuevas versiones únicamente tras observar la versión anterior.
- Alertas calculadas por fecha de calendario y filtradas por proximidad.

## Revisión y retroalimentación

- Acceso a avances e historiales según pertenencia al trabajo o asesoría.
- Revisión limitada al asesor activo, con resultado válido y correcciones obligatorias al observar.
- Historial completo en la pantalla del asesor.
- Comentarios visibles al estudiante antes de la aprobación u observación, con posibilidad de respuesta.
- Estado visible de la revisión actualizado después de guardar.

## Integración y presentación

- Persistencia del estado fuera de los actualizadores de React para respetar StrictMode.
- Diálogo compartido con control de foco, Escape y navegación por teclado.
- Vistas de error para rutas desconocidas de estudiante y asesor.
- Estilos responsivos cargados después de los estilos de cada historia.
- Semilla ajustada: líneas compatibles con las solicitudes y asesorías; entregables coherentes con la última versión.
- Compilación y arranque compatibles con Windows.
- Restablecimiento de la demo con confirmación.

## Validación realizada

- `npm test`: 18 pruebas de lógica, incluidos permisos, validaciones, estados, pesos y flujo integrado entre roles.
- `npm run build`: compilación Vite.
- Navegador: acceso de estudiante, asesor y coordinador; bandeja e historial del asesor; error al observar sin correcciones; comentario antes de revisión visible al estudiante; cierre de trabajo con consulta posterior de ficha y entregables en lectura.
- Comprobación visual de retroalimentación en móvil de 390 × 844 y ficha en escritorio de 1920 × 1080, sin desbordamiento horizontal en las vistas comprobadas.

La validación visual fue representativa; no certifica coincidencia píxel por píxel con las 53 páginas de mockups. Las pruebas de Context usan hooks y almacenamiento simulados. Git, reparto individual de contribuciones y aprobación del diagrama deben resolverse con el grupo y el docente.


## Actualización V2 de navegación pública

Se añadieron vistas independientes para Cómo funciona, Cronograma y Preguntas frecuentes. Inicio y Directorio de asesores conservan sus vistas. La navegación utiliza rutas React y Express registra las tres rutas nuevas para permitir acceso directo y recarga.

El diseño mantiene los colores verdes, fondos claros y tipografía con serif del proyecto. Incluye recorrido por etapas, tarjetas de roles, calendario filtrable, buscador de preguntas con filtros por tema y acordeones accesibles. Las fechas del calendario son orientativas, sin atribuirles aprobación del docente.

Validación de V2: compilación Vite correcta; navegación por las tres rutas; filtro de octubre mostrando dos etapas; búsqueda de contraseña sin tildes; apertura de respuesta; búsqueda sin resultados y recuperación mediante Quitar filtros; cronograma y preguntas frecuentes sin desbordamiento horizontal a 390 px.
