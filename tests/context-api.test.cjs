const test = require('node:test');
const assert = require('node:assert/strict');
const { startFixture } = require('./integration-helpers.cjs');
const { frontendFixture } = require('./frontend-helpers.cjs');

test(
  'Los Context reales completan el flujo usando las rutas y datos del servidor',
  {
    skip:
      !process.env.TEST_DATABASE_URL && 'Requiere una base PostgreSQL local tfc_test_...',
    timeout: 120000,
  },
  async (t) => {
    const app = await startFixture();
    t.after(() => app.close());
    const student = frontendFixture(app.browserClient());
    const advisor = frontendFixture(app.browserClient());
    let project;
    let request;
    let deliverable;
    let advance;

    await t.test('Registro y normalización del perfil', async () => {
      const result = await student.auth.registerStudent({
        names: 'Interfaz',
        last_names: 'Estudiante',
        email: 'interfaz@aloe.ulima.edu.pe',
        password: 'Prueba123*',
        confirm: 'Prueba123*',
        code: 'UI001',
        career_id: 1,
        cycle: 9,
      });
      assert.equal(result.ok, true, result.message);
      student.render();
      assert.equal(student.auth.currentUser.role, 'student');
      const registered = await advisor.auth.registerAdvisor({
        names: 'Interfaz',
        last_names: 'Asesor',
        email: 'interfaz.asesor@ulima.edu.pe',
        password: 'Prueba123*',
        confirm: 'Prueba123*',
        academic_degree: 'Doctor',
        department_id: 1,
      });
      assert.equal(registered.ok, true, registered.message);
      advisor.render();
    });

    await t.test(
      'Guardar trabajo conserva palabras clave y miembros reales',
      async () => {
        const result = await student.projects.saveProject({
          title: 'Proyecto creado desde el Context real de React',
          summary: 'Resumen del trabajo',
          objectives: 'Comprobar la integración',
          research_line_id: 6,
          keywords: ['pruebas', 'React'],
        });
        assert.equal(result.ok, true, result.message);
        student.render();
        project = student.projects.getCurrentProject();
        assert.equal(project.keywords.join(','), 'pruebas,React');
        assert.equal(
          student.projects.getProjectMembers(project.id)[0].student.names,
          'Interfaz'
        );
      }
    );

    await t.test(
      'Ficha de asesor, solicitud y aceptación desde los Context',
      async () => {
        await advisor.advisors.refreshAdvisors();
        advisor.render();
        const saved = await advisor.advisors.updateAdvisor(
          advisor.auth.currentAdvisor.id,
          {
            academic_degree: 'Magíster',
            department_id: 1,
            experience: 'Experiencia de investigación y desarrollo de sistemas.',
            max_capacity: 2,
            research_line_ids: [6],
          }
        );
        assert.equal(saved.ok, true, saved.message);
        advisor.render();
        const result = await student.advisors.createAdvisorRequest(
          project.id,
          advisor.auth.currentAdvisor.id,
          'Solicitamos su asesoría para este trabajo de integración.'
        );
        assert.equal(result.ok, true, result.message);
        request = result.request;
        await advisor.advisors.refreshRequests();
        advisor.render();
        const accepted = await advisor.advisors.acceptAdvisorRequest(request.id);
        assert.equal(accepted.ok, true, accepted.message);
        advisor.render();
        assert.equal(advisor.projects.finalProjects[0].id, project.id);
        assert.equal(advisor.advisors.advisorships[0].end_date, null);
      }
    );

    await t.test('Plantilla y primer avance usan campos compatibles', async () => {
      const result = await advisor.deliverables.createPlanFromTemplate(
        project.id,
        advisor.auth.currentAdvisor.id
      );
      assert.equal(result.ok, true, result.message);
      advisor.render();
      await student.projects.refreshProjects();
      student.render();
      await student.deliverables.refreshAllDeliverables();
      student.render();
      deliverable = student.deliverables.getDeliverablesByProject(project.id)[0];
      assert.ok(deliverable.name && deliverable.weight > 0);
      const sent = await student.deliverables.submitAdvance(
        deliverable.id,
        'https://example.org/context-v1',
        'Descripción del avance enviado desde el Context de React.'
      );
      assert.equal(sent.ok, true, sent.message);
      student.render();
      advance = student.deliverables.getAdvancesByDeliverable(deliverable.id)[0];
      assert.equal(advance.version_number, 1);
      assert.equal(advance.document_url, 'https://example.org/context-v1');
    });

    await t.test(
      'Observación y comentarios aparecen en la retroalimentación',
      async () => {
        await advisor.deliverables.refreshAllDeliverables();
        advisor.render();
        assert.ok(
          advisor.reviews
            .getPendingAdvancesByAdvisor(advisor.auth.currentAdvisor.id)
            .some((item) => item.id === advance.id)
        );
        const reviewed = await advisor.reviews.reviewAdvance(
          advance.id,
          'Observado',
          'Completar las referencias y corregir el resumen.'
        );
        assert.equal(reviewed.ok, true, reviewed.message);
        await student.deliverables.refreshAllDeliverables();
        student.render();
        assert.equal(student.reviews.getReviewByAdvance(advance.id).result, 'Observado');
        assert.equal(
          student.reviews.getCommentsByAdvance(advance.id)[0].author_role,
          'advisor'
        );
        const replied = await student.reviews.addAdvanceComment(
          advance.id,
          'Las referencias serán corregidas en la versión siguiente.'
        );
        assert.equal(replied.ok, true, replied.message);
      }
    );

    await t.test('Nueva versión aprobada actualiza avance ponderado', async () => {
      student.render();
      const sent = await student.deliverables.submitAdvance(
        deliverable.id,
        'https://example.org/context-v2',
        'Nueva versión con las observaciones corregidas por completo.'
      );
      assert.equal(sent.ok, true, sent.message);
      student.render();
      const latest = student.deliverables.getAdvancesByDeliverable(deliverable.id)[0];
      assert.equal(latest.version_number, 2);
      await advisor.deliverables.refreshAllDeliverables();
      advisor.render();
      const approved = await advisor.reviews.reviewAdvance(latest.id, 'Aprobado', '');
      assert.equal(approved.ok, true, approved.message);
      await student.deliverables.refreshAllDeliverables();
      student.render();
      assert.equal(
        student.deliverables.getProjectProgress(project.id),
        deliverable.weight
      );
    });

    await t.test(
      'Cierre de asesoría guarda motivo y libera cupo desde React',
      async () => {
        const result = await advisor.advisors.finishAdvisorship(
          request.id,
          'Término de la asesoría por cambio de disponibilidad.'
        );
        assert.equal(result.ok, true, result.message);
        advisor.render();
        assert.equal(
          advisor.advisors.getAvailableCapacity(advisor.auth.currentAdvisor.id),
          2
        );
        assert.equal(
          advisor.advisors.advisorRequests.find((item) => item.id === request.id).status,
          'Terminada'
        );
      }
    );
    await t.test(
      'Cerrar trabajo conserva historial y permite registrar otro',
      async () => {
        const result = await student.projects.changeProjectStatus(
          project.id,
          'Desistido',
          'El equipo decide cerrar este proyecto de prueba.'
        );
        assert.equal(result.ok, true, result.message);
        student.render();
        assert.equal(student.projects.getCurrentProject(), null);
        assert.equal(student.projects.canAccessProject(project.id), true);
        assert.equal(student.projects.canManageProject(project.id), false);
        assert.equal(
          student.projects.getStudentProjects(student.auth.currentStudent.id).length,
          1
        );
      }
    );
  }
);
