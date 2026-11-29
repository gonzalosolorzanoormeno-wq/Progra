const test = require('node:test');
const assert = require('node:assert/strict');
const bcrypt = require('bcryptjs');
const { startFixture } = require('./integration-helpers.cjs');

function expect(result, status) {
  assert.equal(result.status, status, JSON.stringify(result.body));
  return result.body;
}

test(
  'Flujo real HU1 a HU5 con PostgreSQL y sesiones de Express',
  {
    skip:
      !process.env.TEST_DATABASE_URL &&
      'Configura TEST_DATABASE_URL con una base local tfc_test_...',
    timeout: 120000,
  },
  async (t) => {
    const app = await startFixture();
    t.after(() => app.close());
    const student = app.browserClient();
    const member = app.browserClient();
    const stranger = app.browserClient();
    const advisor = app.browserClient();
    const otherAdvisor = app.browserClient();
    const coordinator = app.browserClient();
    const studentData = {
      nombres: 'Alumno',
      apellidos: 'Prueba',
      correo: 'prueba@aloe.ulima.edu.pe',
      password: 'Prueba123*',
      codigo_alumno: 'TEST001',
      carrera: 'Ingeniería de Sistemas',
      ciclo: '9',
    };
    const advisorData = {
      nombres: 'Asesor',
      apellidos: 'Prueba',
      correo: 'asesor.prueba@ulima.edu.pe',
      password: 'Prueba123*',
      grado_academico: 'Doctor',
      departamento: 'Ingeniería de Sistemas',
    };
    let studentUser;
    let memberUser;
    let advisorUser;
    let project;
    let advisoryRequest;
    let deliverable;
    let advance;

    await t.test('Sin sesión se rechaza acceso privado', async () => {
      expect(await student('/api/projects'), 401);
    });

    await t.test('Registro persiste y nunca devuelve el hash', async () => {
      studentUser = expect(
        await student('/api/auth/register/student', 'POST', studentData),
        201
      ).user;
      assert.equal(studentUser.password_hash, undefined);
      assert.equal(studentUser.student.codigo_alumno, 'TEST001');
      const row = (
        await app.client.query('SELECT password_hash FROM users WHERE id=$1', [
          studentUser.id,
        ])
      ).rows[0];
      assert.ok(await bcrypt.compare(studentData.password, row.password_hash));
      expect(await stranger('/api/auth/register/student', 'POST', studentData), 409);
      memberUser = expect(
        await member('/api/auth/register/student', 'POST', {
          ...studentData,
          correo: 'miembro@aloe.ulima.edu.pe',
          codigo_alumno: 'TEST002',
        }),
        201
      ).user;
      expect(
        await stranger('/api/auth/register/student', 'POST', {
          ...studentData,
          correo: 'ajeno@aloe.ulima.edu.pe',
          codigo_alumno: 'TEST003',
        }),
        201
      );
      advisorUser = expect(
        await advisor('/api/auth/register/advisor', 'POST', advisorData),
        201
      ).user;
      expect(
        await otherAdvisor('/api/auth/register/advisor', 'POST', {
          ...advisorData,
          correo: 'otro.asesor@ulima.edu.pe',
        }),
        201
      );
    });

    await t.test('Perfil académico se guarda en BD y servidor valida ciclo', async () => {
      expect(
        await student('/api/auth/me', 'PUT', {
          nombres: 'Alumno',
          apellidos: 'Prueba',
          carrera: 'Ingeniería Industrial',
          ciclo: '10',
        }),
        200
      );
      assert.equal(expect(await student('/api/auth/me'), 200).student.ciclo, '10');
      expect(
        await student('/api/auth/me', 'PUT', {
          nombres: 'Alumno',
          apellidos: 'Prueba',
          ciclo: '99',
        }),
        400
      );
    });

    await t.test('Proyecto, equipo y responsable se guardan correctamente', async () => {
      project = expect(
        await student('/api/projects', 'POST', {
          titulo: 'Sistema de seguimiento de proyectos académicos de prueba',
          linea_investigacion: 'Ingeniería de software',
          resumen: 'Resumen de prueba.',
          objetivos: 'Comprobar la integración completa.',
          palabras_clave: ['integración', 'pruebas'],
        }),
        201
      );
      expect(
        await student(`/api/projects/${project.id}/members`, 'POST', {
          codigo_alumno: 'TEST002',
        }),
        201
      );
      expect(await stranger(`/api/projects/${project.id}`), 403);
      expect(
        await stranger(`/api/projects/${project.id}`, 'PUT', {
          titulo: 'Modificación ajena que debe ser rechazada',
        }),
        403
      );
      expect(
        await member(`/api/projects/${project.id}`, 'PUT', {
          titulo: 'Modificación sin ser responsable del equipo',
        }),
        403
      );
      expect(
        await student(
          `/api/projects/${project.id}/responsible/${memberUser.id}`,
          'PATCH',
          {}
        ),
        200
      );
      expect(
        await member(
          `/api/projects/${project.id}/responsible/${studentUser.id}`,
          'PATCH',
          {}
        ),
        200
      );
      expect(
        await member('/api/projects', 'POST', {
          titulo: 'Otro trabajo vigente que debería ser rechazado',
          linea_investigacion: 'Ingeniería de software',
          resumen: 'Resumen',
          objetivos: 'Objetivos',
          palabras_clave: ['prueba'],
        }),
        409
      );
    });

    await t.test('Asesor: ficha real, líneas y cupo', async () => {
      const profile = expect(
        await advisor('/api/advisors/me', 'PUT', {
          experiencia: 'Experiencia de investigación y desarrollo de software.',
          cupo_maximo: 1,
          lineas: ['Ingeniería de software'],
          grado_academico: 'Magíster',
          departamento: 'Ingeniería de Sistemas',
        }),
        200
      );
      assert.equal(profile.cupos_disponibles, 1);
      assert.deepEqual(profile.lineas, ['Ingeniería de software']);
      assert.equal(
        expect(await advisor('/api/auth/me'), 200).advisor.grado_academico,
        'Magíster'
      );
    });

    await t.test('Solicitud única, responsable y compatibilidad de línea', async () => {
      expect(
        await member('/api/advisory-requests', 'POST', {
          project_id: project.id,
          advisor_id: advisorUser.id,
          mensaje_sustento: 'Solicitamos asesoría para esta prueba de integración.',
        }),
        403
      );
      advisoryRequest = expect(
        await student('/api/advisory-requests', 'POST', {
          project_id: project.id,
          advisor_id: advisorUser.id,
          mensaje_sustento: 'Solicitamos asesoría para esta prueba de integración.',
        }),
        201
      );
      expect(
        await student('/api/advisory-requests', 'POST', {
          project_id: project.id,
          advisor_id: advisorUser.id,
          mensaje_sustento: 'Una segunda solicitud que debe ser rechazada.',
        }),
        409
      );
      expect(
        await otherAdvisor(
          `/api/advisory-requests/${advisoryRequest.id}/respond`,
          'PATCH',
          { accion: 'aceptar' }
        ),
        403
      );
    });

    await t.test('Aceptar asigna trabajo, cambia estado y ocupa cupo', async () => {
      expect(
        await advisor(`/api/advisory-requests/${advisoryRequest.id}/respond`, 'PATCH', {
          accion: 'aceptar',
        }),
        200
      );
      assert.ok(
        expect(await advisor('/api/projects'), 200).some((item) => item.id === project.id)
      );
      assert.equal(
        expect(await student(`/api/projects/${project.id}`), 200).estado,
        'en_desarrollo'
      );
      assert.equal(
        expect(await student(`/api/advisors/${advisorUser.id}`), 200).cupos_disponibles,
        0
      );
    });

    await t.test('Plan atómico suma 100 y rechaza autores ajenos', async () => {
      const body = {
        items: [
          {
            nombre: 'Informe de prueba',
            descripcion: 'Documento principal',
            fecha_limite: '2099-12-01',
            peso: 100,
            es_obligatorio: true,
          },
        ],
      };
      expect(
        await stranger(`/api/projects/${project.id}/deliverables/plan`, 'POST', body),
        403
      );
      expect(
        await otherAdvisor(`/api/projects/${project.id}/deliverables/plan`, 'POST', body),
        403
      );
      expect(
        await advisor(`/api/projects/${project.id}/deliverables/plan`, 'POST', {
          items: [{ ...body.items[0], peso: 50 }],
        }),
        400
      );
      const plan = expect(
        await advisor(`/api/projects/${project.id}/deliverables/plan`, 'POST', body),
        201
      );
      deliverable = plan[0];
      assert.equal(deliverable.peso, 100);
      expect(
        await advisor(`/api/projects/${project.id}/deliverables/plan`, 'POST', body),
        409
      );
    });

    await t.test('Avance v1: validar URL y autor; esperar revisión', async () => {
      const body = {
        enlace_documento: 'https://example.org/avance-v1',
        descripcion: 'Descripción suficientemente completa del primer avance.',
      };
      expect(
        await stranger(`/api/deliverables/${deliverable.id}/submissions`, 'POST', body),
        403
      );
      expect(
        await student(`/api/deliverables/${deliverable.id}/submissions`, 'POST', {
          ...body,
          enlace_documento: 'javascript:alert(1)',
        }),
        400
      );
      advance = expect(
        await student(`/api/deliverables/${deliverable.id}/submissions`, 'POST', body),
        201
      );
      assert.equal(advance.version, 1);
      expect(
        await student(`/api/deliverables/${deliverable.id}/submissions`, 'POST', body),
        409
      );
      assert.ok(
        expect(await advisor('/api/reviews/pending'), 200).some(
          (item) => item.id === advance.id
        )
      );
      expect(await stranger(`/api/submissions/${advance.id}/comments`), 403);
    });

    await t.test('Comentarios y observación quedan en historial', async () => {
      expect(
        await advisor(`/api/submissions/${advance.id}/comments`, 'POST', {
          contenido: 'Revisar las referencias bibliográficas.',
        }),
        201
      );
      expect(
        await student(`/api/submissions/${advance.id}/comments`, 'POST', {
          contenido: 'Corregiré las referencias en la siguiente versión.',
        }),
        201
      );
      expect(
        await otherAdvisor(`/api/submissions/${advance.id}/review`, 'PATCH', {
          desenlace: 'aprobado',
          comentario: 'Aprobación ajena que debe ser rechazada.',
        }),
        403
      );
      expect(
        await advisor(`/api/submissions/${advance.id}/review`, 'PATCH', {
          desenlace: 'observado',
          comentario: 'Completar las referencias antes de aprobar.',
        }),
        200
      );
      const comments = expect(
        await student(`/api/submissions/${advance.id}/comments`),
        200
      );
      assert.equal(comments.length, 3);
      assert.ok(comments.every((item) => item.author && item.contenido));
    });

    await t.test('Versión v2 aprobada conserva v1 y lleva avance al 100%', async () => {
      const next = expect(
        await member(`/api/deliverables/${deliverable.id}/submissions`, 'POST', {
          enlace_documento: 'https://example.org/avance-v2',
          descripcion: 'Nueva versión con todas las referencias corregidas.',
        }),
        201
      );
      assert.equal(next.version, 2);
      expect(
        await advisor(`/api/submissions/${next.id}/review`, 'PATCH', {
          desenlace: 'aprobado',
          comentario: 'El avance cumple los criterios solicitados.',
        }),
        200
      );
      const items = expect(
        await student(`/api/projects/${project.id}/deliverables`),
        200
      );
      assert.equal(items[0].submissions.length, 2);
      assert.equal(
        items
          .filter((item) => item.estado === 'aprobado')
          .reduce((sum, item) => sum + item.peso, 0),
        100
      );
      expect(await advisor(`/api/deliverables/${deliverable.id}`, 'DELETE'), 409);
    });

    await t.test('Terminar asesoría persiste y libera cupo', async () => {
      expect(
        await advisor(`/api/advisory-requests/${advisoryRequest.id}/finish`, 'PATCH', {
          motivo: 'Cambio de disponibilidad por motivos académicos.',
        }),
        200
      );
      const updated = expect(await student(`/api/projects/${project.id}`), 200);
      assert.equal(updated.advisor_id, null);
      assert.equal(updated.estado, 'propuesta');
      assert.equal(
        expect(await student(`/api/advisors/${advisorUser.id}`), 200).cupos_disponibles,
        1
      );
      assert.equal(
        expect(await advisor('/api/advisory-requests'), 200).find(
          (item) => item.id === advisoryRequest.id
        ).estado,
        'terminada'
      );
    });

    await t.test('Cerrar trabajo requiere motivo y mantiene consulta', async () => {
      expect(
        await student(`/api/projects/${project.id}/status`, 'PATCH', {
          estado: 'desistido',
          motivo: 'Decisión del equipo de cerrar este proyecto de prueba.',
        }),
        200
      );
      assert.equal(
        expect(await student(`/api/projects/${project.id}`), 200).estado,
        'desistido'
      );
      expect(
        await student(`/api/projects/${project.id}`, 'PUT', {
          titulo: 'Este cambio no debe guardarse por trabajo cerrado',
        }),
        409
      );
    });

    await t.test('Recuperación cambia contraseña y el enlace es de un uso', async () => {
      const result = expect(
        await stranger('/api/auth/recovery/request', 'POST', {
          correo: studentData.correo,
        }),
        200
      );
      const token = new URL(result.resetUrl, app.base).searchParams.get('token');
      expect(
        await stranger('/api/auth/recovery/reset', 'POST', {
          token,
          newPassword: 'Nueva123*',
        }),
        200
      );
      expect(
        await stranger('/api/auth/recovery/reset', 'POST', {
          token,
          newPassword: 'Otra123*',
        }),
        400
      );
      expect(
        await student('/api/auth/login', 'POST', {
          correo: studentData.correo,
          password: studentData.password,
        }),
        401
      );
      expect(
        await student('/api/auth/login', 'POST', {
          correo: studentData.correo,
          password: 'Nueva123*',
          remember: true,
        }),
        200
      );
    });

    await t.test('Invitación vinculada a correo crea cuenta real', async () => {
      const hash = await bcrypt.hash('Coord123*', 10);
      await app.client.query(
        "INSERT INTO users(nombres,apellidos,correo,password_hash,rol) VALUES ('Coordinador','Prueba','coord.prueba@ulima.edu.pe',$1,'coordinador')",
        [hash]
      );
      expect(
        await coordinator('/api/auth/login', 'POST', {
          correo: 'coord.prueba@ulima.edu.pe',
          password: 'Coord123*',
        }),
        200
      );
      const result = expect(
        await coordinator('/api/auth/invitations', 'POST', {
          correo: 'nuevo.coord@ulima.edu.pe',
        }),
        201
      );
      const token = new URL(result.invitationUrl, app.base).searchParams.get('token');
      const body = {
        token,
        nombres: 'Nuevo',
        apellidos: 'Coordinador',
        correo: 'otro@ulima.edu.pe',
        password: 'Coord123*',
      };
      expect(await stranger('/api/auth/register/coordinator', 'POST', body), 400);
      expect(
        await stranger('/api/auth/register/coordinator', 'POST', {
          ...body,
          correo: 'nuevo.coord@ulima.edu.pe',
        }),
        201
      );
      expect(await stranger('/api/auth/logout', 'POST'), 200);
      expect(
        await stranger('/api/auth/login', 'POST', {
          correo: 'nuevo.coord@ulima.edu.pe',
          password: 'Coord123*',
        }),
        200
      );
      expect(
        await stranger('/api/auth/register/coordinator', 'POST', {
          ...body,
          correo: 'nuevo.coord@ulima.edu.pe',
        }),
        409
      );
    });

    await t.test('Bloqueo y cierre de sesión se comprueban en servidor', async () => {
      await app.client.query("UPDATE users SET estado='bloqueado' WHERE id=$1", [
        advisorUser.id,
      ]);
      expect(await advisor('/api/auth/me'), 403);
      expect(await student('/api/auth/logout', 'POST'), 200);
      expect(await student('/api/projects'), 401);
    });
    await t.test(
      'La aceptación simultánea respeta el último cupo disponible',
      async () => {
        const supervisor = app.browserClient();
        const registered = expect(
          await supervisor('/api/auth/register/advisor', 'POST', {
            ...advisorData,
            correo: 'cupo.concurrente@ulima.edu.pe',
          }),
          201
        ).user;
        expect(
          await supervisor('/api/advisors/me', 'PUT', {
            experiencia: 'Experiencia de investigación en desarrollo de sistemas.',
            cupo_maximo: 1,
            lineas: ['Ingeniería de software'],
          }),
          200
        );
        const requests = [];
        for (const number of [1, 2]) {
          const racer = app.browserClient();
          expect(
            await racer('/api/auth/register/student', 'POST', {
              ...studentData,
              correo: `concurrente${number}@aloe.ulima.edu.pe`,
              codigo_alumno: `RACE${number}`,
            }),
            201
          );
          const work = expect(
            await racer('/api/projects', 'POST', {
              titulo: `Proyecto concurrente de prueba número ${number}`,
              linea_investigacion: 'Ingeniería de software',
              resumen: 'Resumen de prueba.',
              objetivos: 'Validar el cupo del asesor.',
              palabras_clave: ['concurrencia'],
            }),
            201
          );
          requests.push(
            expect(
              await racer('/api/advisory-requests', 'POST', {
                project_id: work.id,
                advisor_id: registered.id,
                mensaje_sustento: 'Solicitamos su asesoría para la prueba concurrente.',
              }),
              201
            )
          );
        }
        const responses = await Promise.all(
          requests.map((request) =>
            supervisor(`/api/advisory-requests/${request.id}/respond`, 'PATCH', {
              accion: 'aceptar',
            })
          )
        );
        assert.equal(responses.filter((response) => response.status === 200).length, 1);
        assert.equal(responses.filter((response) => response.status === 409).length, 1);
        assert.equal(expect(await supervisor('/api/projects'), 200).length, 1);
      }
    );

    await t.test(
      'Las cuentas de demostración de la semilla pueden iniciar sesión',
      async () => {
        const demo = app.browserClient();
        for (const correo of [
          'rquispe@aloe.ulima.edu.pe',
          'jtapia@aloe.ulima.edu.pe',
          'mquispe@ulima.edu.pe',
          'cvelasquez@ulima.edu.pe',
        ]) {
          expect(
            await demo('/api/auth/login', 'POST', { correo, password: 'Ulima2026' }),
            200
          );
        }
      }
    );
  }
);
