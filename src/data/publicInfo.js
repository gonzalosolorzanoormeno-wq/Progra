export const processSteps = [
  {
    title: 'Dale forma a tu propuesta',
    role: 'Estudiante',
    description:
      'Registra el título, la línea de investigación, el resumen y los objetivos. Forma tu equipo y elige quién será responsable.',
    result: 'Trabajo en propuesta',
    icon: 'document',
  },
  {
    title: 'Encuentra al asesor indicado',
    role: 'Estudiante + asesor',
    description:
      'Explora el directorio y solicita asesoría a un docente de tu línea con cupo disponible. El asesor revisará tu mensaje y aceptará o rechazará la solicitud.',
    result: 'Asesoría asignada',
    icon: 'people',
  },
  {
    title: 'Traza una ruta de entregables',
    role: 'Asesor',
    description:
      'El asesor define los hitos del trabajo, sus fechas límite y sus pesos. Consulta el plan para saber qué preparar y cuándo presentarlo.',
    result: 'Plan de trabajo definido',
    icon: 'calendar',
  },
  {
    title: 'Presenta y mejora tus avances',
    role: 'Estudiante + asesor',
    description:
      'Comparte el enlace a tu documento y describe lo realizado. Recibe comentarios, responde y presenta una nueva versión cuando el avance haya sido observado.',
    result: 'Versiones y retroalimentación',
    icon: 'message',
  },
  {
    title: 'Consulta el progreso y conserva tu trabajo',
    role: 'Estudiante',
    description:
      'Sigue el porcentaje de avance que aportan los entregables aprobados. Al cerrar el trabajo, su ficha y su historial permanecen disponibles para consulta.',
    result: 'Historial del trabajo',
    icon: 'check',
  },
];

// Calendario orientativo de la demo; las fechas de cada entregable están en su plan.
export const calendarStages = [
  {
    id: 'propuesta',
    title: 'Registro de propuestas',
    range: 'Agosto — septiembre',
    months: [8, 9],
    role: 'Estudiante',
    description:
      'Define el tema, registra la información del trabajo y conforma el equipo.',
    tasks: [
      'Elegir la línea de investigación',
      'Completar resumen y objetivos',
      'Designar al responsable',
    ],
    icon: 'document',
  },
  {
    id: 'asesoria',
    title: 'Asignación de asesores',
    range: 'Septiembre — octubre',
    months: [9, 10],
    role: 'Estudiante + asesor',
    description: 'Encuentra un docente compatible con tu línea y formaliza la asesoría.',
    tasks: [
      'Consultar el directorio y el cupo',
      'Enviar el mensaje de sustento',
      'Revisar la respuesta del asesor',
    ],
    icon: 'people',
  },
  {
    id: 'seguimiento',
    title: 'Seguimiento de avances',
    range: 'Octubre — noviembre',
    months: [10, 11],
    role: 'Estudiante + asesor',
    description:
      'Organiza tus entregas y mejora cada versión a partir de la retroalimentación.',
    tasks: [
      'Consultar fechas y pesos del plan',
      'Registrar enlaces a los avances',
      'Responder y resolver observaciones',
    ],
    icon: 'message',
  },
  {
    id: 'cierre',
    title: 'Cierre del trabajo',
    range: 'Diciembre',
    months: [12],
    role: 'Estudiante',
    description:
      'Revisa el estado final y conserva la información del proceso académico.',
    tasks: [
      'Consultar el progreso consolidado',
      'Registrar el motivo de cierre',
      'Revisar la ficha y el historial',
    ],
    icon: 'check',
  },
];

export const faqItems = [
  {
    id: 'correo',
    category: 'Cuenta y acceso',
    question: '¿Qué correo necesito para registrarme?',
    answer:
      'Los estudiantes usan su correo @aloe.ulima.edu.pe y los asesores, @ulima.edu.pe. Completa tus datos personales y académicos y crea una contraseña de al menos ocho caracteres.',
  },
  {
    id: 'rol',
    category: 'Cuenta y acceso',
    question: '¿Cómo sé a qué sección ingresar?',
    answer:
      'Inicia sesión con tu correo y contraseña. El sistema abrirá la sección de tu rol: estudiante, asesor o coordinador. Cada rol cuenta con su propia navegación.',
  },
  {
    id: 'recuperacion',
    category: 'Cuenta y acceso',
    question: '¿Qué hago si olvidé mi contraseña?',
    answer:
      'Usa “¿Olvidaste tu contraseña?” en la pantalla de acceso. Indica tu correo y sigue los pasos para establecer una nueva contraseña. En esta demostración el enlace de recuperación se muestra en pantalla.',
  },
  {
    id: 'coordinador',
    category: 'Cuenta y acceso',
    question: '¿Cómo se registra un coordinador?',
    answer:
      'El registro requiere un código de invitación válido y el correo al que está vinculada. La invitación solo se puede utilizar una vez.',
  },
  {
    id: 'vigente',
    category: 'Trabajo y equipo',
    question: '¿Puedo participar en más de un trabajo vigente?',
    answer:
      'No. Un estudiante solo puede participar en un trabajo en propuesta o en desarrollo a la vez. Los trabajos finalizados permanecen en su historial.',
  },
  {
    id: 'responsable',
    category: 'Trabajo y equipo',
    question: '¿Qué puede hacer el responsable del equipo?',
    answer:
      'Gestiona la ficha, los integrantes, la solicitud de asesoría y el estado del trabajo. Puede transferir la responsabilidad a otro integrante. Los integrantes pueden consultar el trabajo y presentar avances durante su desarrollo.',
  },
  {
    id: 'cerrado',
    category: 'Trabajo y equipo',
    question: '¿Puedo consultar un trabajo concluido o desistido?',
    answer:
      'Sí. En “Mi trabajo”, filtra por el estado y abre su ficha en modo de lectura. También puedes consultar los entregables, las versiones y la retroalimentación conservada.',
  },
  {
    id: 'elegir',
    category: 'Asesores',
    question: '¿Cómo elijo un asesor para mi trabajo?',
    answer:
      'Busca un docente de la misma línea de investigación que tenga cupo disponible. Puedes filtrar por línea y departamento y ordenar el directorio por disponibilidad. El responsable envía la solicitud con un mensaje de sustento.',
  },
  {
    id: 'pendiente',
    category: 'Asesores',
    question: '¿Puedo enviar varias solicitudes al mismo tiempo?',
    answer:
      'Cada trabajo admite una sola solicitud pendiente. Espera la respuesta antes de solicitar otro asesor. Si se rechaza la solicitud, podrás consultar el motivo y buscar una nueva opción.',
  },
  {
    id: 'cupo',
    category: 'Asesores',
    question: '¿Qué significa el cupo disponible?',
    answer:
      'Es el número de trabajos adicionales que puede asumir el asesor, considerando su cupo máximo y sus asesorías activas. La disponibilidad se vuelve a comprobar al aceptar una solicitud.',
  },
  {
    id: 'enlace',
    category: 'Entregables y revisión',
    question: '¿Debo subir el archivo del avance?',
    answer:
      'No. Registra un enlace válido al documento y una descripción de su contenido. Comprueba que el asesor pueda abrir el enlace desde el servicio donde alojas el documento.',
  },
  {
    id: 'version',
    category: 'Entregables y revisión',
    question: '¿Cuándo puedo presentar una nueva versión?',
    answer:
      'Cuando el asesor observe la versión anterior. Consulta las correcciones, actualiza el documento y registra el nuevo enlace. El número de versión se asigna automáticamente y las versiones anteriores permanecen en el historial.',
  },
  {
    id: 'porcentaje',
    category: 'Entregables y revisión',
    question: '¿Cómo se calcula el porcentaje de avance?',
    answer:
      'Se suman los pesos de los entregables aprobados. Presentar un documento no aumenta por sí solo el porcentaje: el asesor debe aprobarlo. Los pesos del plan completo suman 100%.',
  },
  {
    id: 'retraso',
    category: 'Entregables y revisión',
    question: '¿Qué ocurre si presento después de la fecha límite?',
    answer:
      'Puedes registrar el avance y quedará identificado como entregado con retraso. Consulta las alertas para identificar hitos vencidos o próximos a vencer y revisa las fechas del plan de tu trabajo.',
  },
  {
    id: 'comentario',
    category: 'Entregables y revisión',
    question: '¿Dónde veo y respondo los comentarios del asesor?',
    answer:
      'En “Retroalimentación” encontrarás los comentarios, incluso antes de que el asesor emita una revisión. Puedes responder allí mientras el trabajo esté en desarrollo y consultar el historial de cada entregable.',
  },
];
