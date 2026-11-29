# Seguimiento de trabajos de fin de carrera

Programación Web 2026-2. Entrega final de HU-1 a HU-5 para el equipo de cinco integrantes.

Se conserva la estructura de la plantilla del profesor: React con Vite, Express y vistas EJS, APIs, servicios, repositorios, modelos Sequelize y PostgreSQL. El acceso utiliza sesiones de Express, como el ejemplo del profesor. Las contraseñas se guardan con bcrypt.

## Ejecutar

1. Instalar Node.js y extraer esta carpeta.
2. Colocar el `.env` del equipo dentro de la carpeta. La copia de trabajo local conserva la conexión existente; el ZIP no incluye credenciales. Para otra base, copiar `.env.example` como `.env` y completar sus valores.
3. Ejecutar:

```powershell
npm ci
npm run db:up
npm run dev
```

Abrir [http://localhost:3000](http://localhost:3000). Para iniciar sin observar cambios, ejecutar `npm run build` y `npm start`.

La URL `DB` de dbmate y las variables `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASS` y `DB_SSL` de Sequelize deben apuntar a la misma base. Supabase normalmente utiliza `DB_SSL=true` y `sslmode=require` en la URL. Configurar `SESSION_SECRET` con una cadena aleatoria propia.

Las migraciones originales crean el esquema y la semilla en una base vacía. Las tres migraciones nuevas añaden los códigos de recuperación e invitación, índices de integridad y ciclos numéricos. Para la base existente solo se aplican las migraciones pendientes: no hay que borrarla ni volver a cargar la semilla.

## Cómo comprobar las historias

1. Registrar un estudiante, crear un trabajo y añadir integrantes por código o nombre.
2. Enviar una solicitud como responsable a un asesor con cupo de la misma línea.
3. Ingresar como asesor, aceptar y abrir el trabajo desde Mis asesorados.
4. Crear su plan desde la plantilla; los pesos deben sumar 100 para recibir avances.
5. Ingresar como estudiante, enviar un enlace y la descripción del avance.
6. Ingresar como asesor, comentar y observar. El estudiante responde y presenta otra versión.
7. Aprobar la nueva versión y comprobar el historial y el progreso ponderado.
8. Cerrar sesión y entrar otra vez para comprobar persistencia. Terminar la asesoría conserva el motivo y libera el cupo.

Los usuarios y las operaciones de HU-1 a HU-5 se guardan en PostgreSQL. `src/data/catalogs.json` contiene solo carreras, departamentos, grados, líneas y plantillas. El navegador conserva únicamente borradores de formularios.

La semilla SQL contiene las cuentas `rquispe@aloe.ulima.edu.pe`, `jtapia@aloe.ulima.edu.pe`, `mquispe@ulima.edu.pe` y `cvelasquez@ulima.edu.pe`, con contraseña de demostración `Ulima2026`. Las cuentas nuevas se crean desde los formularios.

## Recuperación e invitaciones

El coordinador genera invitaciones desde su inicio. Cada enlace corresponde a un correo y se utiliza una vez. La recuperación también usa un enlace de un uso con vencimiento.

No se envían correos reales, de acuerdo con el alcance del curso. Para mostrar el enlace simulado durante una demostración local, configurar `DEMO_MODE=true` y `NODE_ENV=development`. En producción no se muestran enlaces de recuperación ni botones de cuentas de prueba.

## Organización del código

| Carpeta | Responsabilidad |
| --- | --- |
| admin/configs | Rutas y roles |
| admin/apis | Recibir HTTP y devolver JSON |
| admin/services | Validaciones y reglas de cada historia |
| admin/repositories | Consultas y transacciones de la base |
| admin/models | Modelos y relaciones Sequelize |
| src/context | Datos y acciones compartidos entre pantallas React |
| src/pages | Formularios y vistas |
| views | Contenedores EJS de React |
| db/migrations | Cambios de esquema y semilla |

El contrato actual está en `docs/CONTRATO_DATOS.md`. Los documentos que mencionan primera entrega se conservan como referencia histórica de la interfaz anterior.

## Pruebas y legibilidad

```powershell
npm run lint
npm run format:check
npm run build
npm test
```

Para incluir las pruebas de integración real, crear una base PostgreSQL LOCAL independiente llamada `tfc_test_integracion`:

```powershell
$env:TEST_DATABASE_URL = 'postgres://USUARIO:CONTRASENA@127.0.0.1:5432/tfc_test_integracion'
npm test
```

Las pruebas limpian únicamente esa base de prueba y aplican allí las migraciones. Rechazan servidores remotos y nombres que no comiencen por `tfc_test_`. Sin `TEST_DATABASE_URL`, se omiten las pruebas que necesitan PostgreSQL. No se debe usar la base del equipo para las pruebas.

`npm run format` aplica sangría y saltos de línea. La compilación tiene `minify: false`; el código fuente y los JavaScript generados permanecen en varias líneas.
