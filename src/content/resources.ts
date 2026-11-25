export type ResourceBlock =
  | { type: 'p'; text: string }
  | { type: 'h3'; text: string }
  | { type: 'ul'; items: string[] }
  | { type: 'ol'; items: string[] }
  | { type: 'callout'; title: string; text: string }
  | { type: 'table'; head: string[]; rows: string[][] }

export interface ResourceSection {
  id: string
  title: string
  blocks: ResourceBlock[]
}

export interface ResourceArticle {
  slug: string
  title: string
  seoTitle: string
  seoDescription: string
  category: string
  summary: string
  updated: string
  readingTime: string
  sections: ResourceSection[]
  faqs?: { question: string; answer: string }[]
  related: { label: string; to: string }[]
}

export const resources: ResourceArticle[] = [
  {
    slug: 'descripcion-general',
    title: 'Qué es ClassClick y cómo se organiza',
    seoTitle: 'Qué es ClassClick: plataforma de gestión institucional',
    seoDescription:
      'ClassClick reúne la gestión de instituciones deportivas, educativas, gimnasios y natatorios en una sola plataforma Web, PWA y Android.',
    category: 'Producto',
    summary:
      'Una visión general de la plataforma, sus cuatro soluciones y los módulos que comparten.',
    updated: '2026-11-23',
    readingTime: '5 min',
    sections: [
      {
        id: 'que-es',
        title: 'Una plataforma, cuatro realidades',
        blocks: [
          {
            type: 'p',
            text: 'ClassClick es una plataforma de gestión para instituciones que trabajan con personas, actividades y pagos recurrentes. Reúne alumnos o socios, cursos o comisiones, asistencias, documentación, comunicaciones y finanzas en un mismo entorno.',
          },
          {
            type: 'p',
            text: 'La plataforma se organiza en cuatro soluciones: Deportiva, Educativa, Fitness y Natatorios. Cada una conserva su lenguaje y sus flujos, pero comparte la misma base de usuarios, permisos, pagos y comunicación.',
          },
          {
            type: 'ul',
            items: [
              'Deportiva: clubes, escuelas y academias con cursos, cuotas, indumentaria, eventos y partidos.',
              'Educativa: instituciones y sedes con comisiones, materias, asistencias, calificaciones, documentación y certificados.',
              'Fitness: gimnasios y estudios con socios, membresías, planes, horarios, cupos y cobranza.',
              'Natatorios: natatorios y escuelas de natación con piletas, niveles, cupos, recuperaciones y acceso QR/NFC.',
            ],
          },
        ],
      },
      {
        id: 'modulos',
        title: 'Módulos compartidos',
        blocks: [
          {
            type: 'p',
            text: 'Más allá de la vertical, varias capacidades se repiten porque responden a necesidades comunes de gestión:',
          },
          {
            type: 'ul',
            items: [
              'Personas: alumnos, socios, familias, docentes o instructores.',
              'Estructura: cursos, comisiones, actividades, horarios y cupos.',
              'Operación: asistencias, documentación, comunicaciones y reportes.',
              'Finanzas: cuotas, pagos, comprobantes y Mercado Pago con la cuenta de la institución.',
              'Acceso: carnet o credencial digital y validación según el equipamiento disponible.',
            ],
          },
          {
            type: 'callout',
            title: 'Alcance configurable',
            text: 'No todas las instituciones necesitan todos los módulos. El alcance se define durante la implementación y se refleja en los permisos de cada usuario.',
          },
        ],
      },
      {
        id: 'experiencia',
        title: 'Web, PWA y app Android',
        blocks: [
          {
            type: 'p',
            text: 'ClassClick se usa desde el navegador. La interfaz se adapta a computadoras, tablets y celulares. En dispositivos compatibles puede instalarse como PWA. Además, alumnos y socios cuentan con una aplicación Android.',
          },
          {
            type: 'p',
            text: 'La experiencia móvil está pensada para tareas concretas: consultar el carnet, revisar una cuota, tomar asistencia o recibir una novedad. Las tareas administrativas más amplias se realizan con mayor comodidad en escritorio. La administración completa y la operación de Natatorios se usan desde Web y PWA.',
          },
        ],
      },
      {
        id: 'implementacion',
        title: 'Cómo se pone en marcha',
        blocks: [
          {
            type: 'ol',
            items: [
              'Conversación inicial para entender la operación y el alcance.',
              'Alta de la institución, identidad visual y usuario administrador.',
              'Configuración de la estructura inicial: personas, actividades y permisos.',
              'Carga de datos y recorrido de los circuitos principales.',
              'Configuración de pagos, accesos y servicios externos con la institución.',
            ],
          },
          {
            type: 'p',
            text: 'La puesta en marcha es acompañada. Los cobros y servicios externos se configuran con las credenciales de la institución.',
          },
        ],
      },
    ],
    related: [
      { label: 'Comparar soluciones', to: '/comparar' },
      { label: 'Guía de implementación', to: '/recursos/guia-de-implementacion' },
      { label: 'Disponibilidad de las soluciones', to: '/recursos/estado-de-las-soluciones' },
    ],
  },
  {
    slug: 'guia-deportiva',
    title: 'Guía funcional de ClassClick Deportiva',
    seoTitle: 'Guía funcional de ClassClick Deportiva',
    seoDescription:
      'Recorrido por los módulos de Deportiva: alumnos, cursos, asistencias, cuotas, documentación, carnet, indumentaria, eventos, partidos y reportes.',
    category: 'Guías por solución',
    summary:
      'Qué puede gestionar un club, escuela o academia con ClassClick Deportiva y cómo se conectan sus módulos.',
    updated: '2026-11-23',
    readingTime: '7 min',
    sections: [
      {
        id: 'para-quien',
        title: 'Para quién es',
        blocks: [
          {
            type: 'p',
            text: 'Deportiva está pensada para clubes, escuelas deportivas, academias y organizaciones que gestionan alumnos o socios, actividades, profesores, cuotas y competencias.',
          },
          {
            type: 'p',
            text: 'La plataforma permite ordenar la administración sin separar la información deportiva de la administrativa. Un alumno tiene su legajo, su curso, su estado de cuota, su documentación y su carnet en el mismo entorno.',
          },
        ],
      },
      {
        id: 'personas',
        title: 'Personas y estructura',
        blocks: [
          {
            type: 'ul',
            items: [
              'Alumnos y socios con datos de contacto y legajo.',
              'Familias, responsables y hermanos con descuentos asociados.',
              'Cursos, categorías, horarios y cupos.',
              'Profesores y entrenadores asignados a cada actividad.',
              'Usuarios administrativos con permisos por módulo.',
            ],
          },
        ],
      },
      {
        id: 'operacion',
        title: 'Operación diaria',
        blocks: [
          {
            type: 'ul',
            items: [
              'Asistencias manuales o por QR desde la plataforma.',
              'Documentación con solicitudes, revisión y archivos.',
              'Carnet digital del alumno desde el celular.',
              'Novedades y notificaciones para la comunidad.',
              'Indumentaria con catálogo, stock, pedidos y entregas.',
            ],
          },
        ],
      },
      {
        id: 'finanzas',
        title: 'Cuotas y cobranza',
        blocks: [
          {
            type: 'p',
            text: 'La institución define cuotas, vencimientos, becas y descuentos. El equipo registra pagos y comprobantes, y consulta la situación de cada alumno.',
          },
          {
            type: 'p',
            text: 'Mercado Pago forma parte de la plataforma. La institución conecta su cuenta para habilitar el cobro online de las cuotas que correspondan.',
          },
        ],
      },
      {
        id: 'competencia',
        title: 'Eventos, partidos y torneos',
        blocks: [
          {
            type: 'ul',
            items: [
              'Eventos con inscripción y control de acceso por QR.',
              'Convocatorias, alineaciones y resultados de partidos.',
              'Torneos con grupos, participantes, resultados y estadísticas.',
              'Sponsors y página pública de la institución.',
            ],
          },
        ],
      },
      {
        id: 'alcance',
        title: 'Alcance y puesta en marcha',
        blocks: [
          {
            type: 'p',
            text: 'Deportiva es la solución con mayor recorrido dentro de ClassClick. Aun así, el alcance final de módulos, permisos y medios de pago se ajusta a cada institución durante la prueba y la implementación.',
          },
          {
            type: 'callout',
            title: 'Antes de operar',
            text: 'Se revisan datos iniciales, permisos y circuitos de cobranza. Los cobros online se habilitan con la cuenta de Mercado Pago de la institución.',
          },
        ],
      },
    ],
    faqs: [
      { question: '¿Puedo migrar mi lista de alumnos?', answer: 'La carga inicial se coordina durante la implementación. El alcance de la migración depende del formato y la calidad de los datos disponibles.' },
      { question: '¿Incluye indumentaria y eventos?', answer: 'Sí, son módulos de la solución. El alcance contratado se confirma con la institución.' },
      { question: '¿Los profesores tienen su propio acceso?', answer: 'Sí. Acceden a sus cursos, asistencias y tareas según los permisos definidos.' },
    ],
    related: [
      { label: 'Landing Deportiva', to: '/deportiva' },
      { label: 'Gestión de cuotas', to: '/funcionalidades/gestion-de-cuotas' },
      { label: 'Control de asistencia', to: '/funcionalidades/control-de-asistencia' },
    ],
  },
  {
    slug: 'guia-educativa',
    title: 'Guía funcional de ClassClick Educativa',
    seoTitle: 'Guía funcional de ClassClick Educativa',
    seoDescription:
      'Recorrido por los módulos de Educativa: sedes, alumnos, familias, docentes, comisiones, materias, asistencias, calificaciones, documentación, certificados y finanzas.',
    category: 'Guías por solución',
    summary:
      'Cómo se organiza la gestión académica y administrativa de una institución educativa en ClassClick.',
    updated: '2026-11-23',
    readingTime: '8 min',
    sections: [
      {
        id: 'para-quien',
        title: 'Para quién es',
        blocks: [
          {
            type: 'p',
            text: 'Educativa está pensada para colegios, institutos, academias y centros de formación que necesitan ordenar la gestión académica, la documentación y la administración en una sola plataforma.',
          },
          {
            type: 'p',
            text: 'La solución contempla instituciones con una o varias sedes, equipos administrativos, docentes, estudiantes y familias.',
          },
        ],
      },
      {
        id: 'estructura',
        title: 'Instituciones, sedes y personas',
        blocks: [
          {
            type: 'ul',
            items: [
              'Instituciones y sedes con configuración propia.',
              'Alumnos con legajo, responsables y autorizaciones.',
              'Docentes, staff y permisos por rol.',
              'Familias con acceso a la información de sus hijos.',
              'Auditoría de acciones administrativas.',
            ],
          },
        ],
      },
      {
        id: 'academico',
        title: 'Estructura académica',
        blocks: [
          {
            type: 'ul',
            items: [
              'Formaciones, comisiones, materias y planes de estudio.',
              'Ciclos académicos, horarios y espacios.',
              'Planificación y calendario institucional.',
              'Asistencias por comisión y reportes.',
              'Evaluaciones, calificaciones y mesas de examen.',
              'Trayectoria académica, promociones y graduados.',
            ],
          },
        ],
      },
      {
        id: 'contenidos',
        title: 'Contenidos y comunicación',
        blocks: [
          {
            type: 'ul',
            items: [
              'Biblioteca y materiales de estudio.',
              'Tareas y entregas de estudiantes.',
              'Mensajes y comunicaciones por rol.',
              'Documentación y trámites con estados.',
              'Certificados con verificación pública por QR.',
            ],
          },
        ],
      },
      {
        id: 'finanzas',
        title: 'Finanzas y pagos',
        blocks: [
          {
            type: 'p',
            text: 'La institución define cuotas, becas y medios de pago. La plataforma contempla el registro de pagos, la revisión de comprobantes y la consulta del estado de cuenta de cada familia.',
          },
          {
            type: 'p',
            text: 'Mercado Pago forma parte de la plataforma. La institución conecta su cuenta para habilitar el cobro online de las cuotas que correspondan.',
          },
        ],
      },
      {
        id: 'estado',
        title: 'Implementación acompañada',
        blocks: [
          {
            type: 'p',
            text: 'Educativa se implementa con acompañamiento del equipo. La estructura académica, las migraciones, los permisos, los cobros y las integraciones se configuran con cada institución.',
          },
          {
            type: 'callout',
            title: 'Puesta en marcha',
            text: 'La implementación se planifica con la institución. No es un despliegue automático y los cobros online se habilitan con la cuenta de Mercado Pago correspondiente.',
          },
        ],
      },
    ],
    faqs: [
      { question: '¿Puedo gestionar varias sedes?', answer: 'La solución contempla instituciones con varias sedes. La configuración concreta se define en la implementación.' },
      { question: '¿Los docentes pueden cargar notas?', answer: 'El portal docente contempla asistencias, calificaciones y materiales según los permisos definidos por la institución.' },
      { question: '¿Los certificados son verificables?', answer: 'Sí. La plataforma contempla certificados con código público de validación.' },
      { question: '¿La solución ya está en producción?', answer: 'Educativa se implementa con acompañamiento. La puesta en marcha se coordina con la institución y no es un despliegue automático.' },
    ],
    related: [
      { label: 'Landing Educativa', to: '/educativa' },
      { label: 'Gestión documental', to: '/funcionalidades/gestion-documental' },
      { label: 'Comunicaciones', to: '/funcionalidades/comunicaciones' },
    ],
  },
  {
    slug: 'guia-fitness',
    title: 'Guía funcional de ClassClick Fitness',
    seoTitle: 'Guía funcional de ClassClick Fitness',
    seoDescription:
      'Recorrido por los módulos de Fitness: socios, planes, membresías, actividades, horarios, cupos, asistencias, cuotas y pagos.',
    category: 'Guías por solución',
    summary:
      'Cómo ordenar socios, membresías, clases y cobranza en un gimnasio o centro de entrenamiento.',
    updated: '2026-11-23',
    readingTime: '7 min',
    sections: [
      {
        id: 'para-quien',
        title: 'Para quién es',
        blocks: [
          {
            type: 'p',
            text: 'Fitness está pensada para gimnasios, estudios y centros de entrenamiento que trabajan con socios, planes, clases y pagos recurrentes.',
          },
        ],
      },
      {
        id: 'socios',
        title: 'Socios y familias',
        blocks: [
          {
            type: 'ul',
            items: [
              'Alta de socios con datos y estado.',
              'Grupos familiares y vínculos.',
              'Historial de membresías y asistencias.',
              'Portal del socio con su información y credencial.',
            ],
          },
        ],
      },
      {
        id: 'membresias',
        title: 'Planes y membresías',
        blocks: [
          {
            type: 'ul',
            items: [
              'Planes con vigencia y condiciones.',
              'Altas, renovaciones y cambios.',
              'Cuotas y cargos asociados.',
              'Seguimiento de vencimientos y estado de pago.',
            ],
          },
        ],
      },
      {
        id: 'clases',
        title: 'Actividades, horarios y cupos',
        blocks: [
          {
            type: 'ul',
            items: [
              'Modalidades y actividades del establecimiento.',
              'Horarios y calendario.',
              'Inscripciones con cupos.',
              'Lista de espera cuando la clase se completa.',
              'Asistencias por clase y por socio.',
            ],
          },
        ],
      },
      {
        id: 'cobranza',
        title: 'Cuotas y cobranza',
        blocks: [
          {
            type: 'p',
            text: 'La institución define planes y cuotas. El equipo registra pagos y comprobantes, y consulta la situación de cada socio. Mercado Pago forma parte de la plataforma y se conecta con la cuenta de la institución.',
          },
        ],
      },
      {
        id: 'alcance',
        title: 'Alcance y puesta en marcha',
        blocks: [
          {
            type: 'p',
            text: 'Los módulos de Fitness están implementados para la gestión de socios, membresías, horarios y cobranza. La puesta en marcha y el alcance se coordinan con la institución, especialmente si necesita un control de acceso específico.',
          },
          {
            type: 'callout',
            title: 'Control de acceso',
            text: 'La validación de ingresos por QR está disponible desde la plataforma. La modalidad y el equipamiento se definen con la institución.',
          },
        ],
      },
    ],
    faqs: [
      { question: '¿Puedo gestionar clases con cupo?', answer: 'Sí. La solución contempla horarios, inscripciones, cupos y listas de espera.' },
      { question: '¿El socio puede ver su membresía?', answer: 'Sí, desde su portal accede a su membresía, horarios, asistencias, pagos y credencial.' },
      { question: '¿Incluye control de acceso?', answer: 'Sí, con validación de credencial QR desde la plataforma. La modalidad y el equipamiento se definen con la institución.' },
    ],
    related: [
      { label: 'Landing Fitness', to: '/fitness' },
      { label: 'Inscripciones y cupos', to: '/funcionalidades/inscripciones-y-cupos' },
      { label: 'Gestión de cuotas', to: '/funcionalidades/gestion-de-cuotas' },
    ],
  },
  {
    slug: 'guia-natatorios',
    title: 'Guía funcional de ClassClick Natatorios',
    seoTitle: 'Guía funcional de ClassClick Natatorios',
    seoDescription:
      'Recorrido por Natatorios: socios, familias, piletas, niveles, cupos, inscripciones, asistencias, recuperaciones, evaluaciones, cuotas y acceso QR/NFC.',
    category: 'Guías por solución',
    summary:
      'Cómo se organiza la operación de un natatorio: personas, clases, niveles, cupos, recuperaciones y acceso.',
    updated: '2026-11-23',
    readingTime: '9 min',
    sections: [
      {
        id: 'para-quien',
        title: 'Para quién es',
        blocks: [
          {
            type: 'p',
            text: 'Natatorios está pensada para natatorios, escuelas de natación y centros acuáticos que gestionan socios, grupos familiares, clases por nivel, cupos, recuperaciones y acceso a instalaciones.',
          },
        ],
      },
      {
        id: 'personas',
        title: 'Socios y grupos familiares',
        blocks: [
          {
            type: 'ul',
            items: [
              'Socios individuales con su información y estado.',
              'Grupos familiares y responsables.',
              'Inscripciones y contratos.',
              'Portal del socio y credencial digital.',
            ],
          },
        ],
      },
      {
        id: 'operacion',
        title: 'Piletas, actividades y niveles',
        blocks: [
          {
            type: 'ul',
            items: [
              'Piletas y espacios físicos.',
              'Actividades y niveles.',
              'Profesores e instructores asignados.',
              'Horarios, calendario y cupos.',
              'Evaluaciones y cambios de nivel.',
            ],
          },
        ],
      },
      {
        id: 'clases',
        title: 'Inscripciones, asistencias y recuperaciones',
        blocks: [
          {
            type: 'ul',
            items: [
              'Inscripciones con control de capacidad.',
              'Asistencias por clase.',
              'Recuperaciones con reglas y estados.',
              'Clases de prueba con seguimiento.',
              'Natación libre con disponibilidad, reservas y políticas.',
            ],
          },
        ],
      },
      {
        id: 'acceso',
        title: 'Acceso QR/NFC',
        blocks: [
          {
            type: 'p',
            text: 'El módulo de acceso permite validar credenciales QR y, con hardware compatible, NFC. La modalidad concreta se define con la institución antes de la puesta en marcha.',
          },
        ],
      },
      {
        id: 'finanzas',
        title: 'Cuotas, descuentos y saldos',
        blocks: [
          {
            type: 'p',
            text: 'La institución define planes, cuotas y descuentos. La plataforma contempla saldos, deuda, pagos y comprobantes. Mercado Pago forma parte de la plataforma y se conecta con la cuenta de la institución.',
          },
        ],
      },
      {
        id: 'estado',
        title: 'Implementación y equipamiento',
        blocks: [
          {
            type: 'p',
            text: 'Los módulos de Natatorios están implementados. El control de acceso QR/NFC se implementa según el equipamiento disponible; las políticas de auditoría y retención de datos se definen con la institución.',
          },
          {
            type: 'callout',
            title: 'Acceso y equipamiento',
            text: 'La validación QR funciona desde dispositivos compatibles. NFC requiere hardware específico. La modalidad se acuerda con la institución antes de operar.',
          },
        ],
      },
    ],
    faqs: [
      { question: '¿Puedo gestionar recuperaciones?', answer: 'Sí. La solución contempla clases perdidas, recuperaciones y su historial. Las reglas se configuran con la institución.' },
      { question: '¿El acceso QR/NFC está incluido?', answer: 'Sí. La validación QR está disponible; NFC requiere hardware compatible. La modalidad se define con la institución en la implementación.' },
      { question: '¿Se pueden recibir clases de prueba?', answer: 'Sí. Existe un circuito de solicitud y seguimiento de clases de prueba.' },
    ],
    related: [
      { label: 'Landing Natatorios', to: '/natatorios' },
      { label: 'Control de acceso', to: '/funcionalidades/control-de-acceso' },
      { label: 'Inscripciones y cupos', to: '/funcionalidades/inscripciones-y-cupos' },
    ],
  },
  {
    slug: 'comparacion-de-soluciones',
    title: 'Comparación de soluciones por tipo de institución',
    seoTitle: 'Comparación de soluciones ClassClick por institución',
    seoDescription:
      'Compará Deportiva, Educativa, Fitness y Natatorios según personas, actividades, asistencias, finanzas, documentación y accesos.',
    category: 'Comparación',
    summary:
      'Una guía para elegir la solución que mejor se adapta a la operación de tu institución.',
    updated: '2026-11-23',
    readingTime: '6 min',
    sections: [
      {
        id: 'como-elegir',
        title: 'Cómo elegir',
        blocks: [
          {
            type: 'p',
            text: 'La diferencia principal no está en el tamaño de la institución sino en el tipo de vínculo que gestiona: alumnos de un club, estudiantes de una institución académica, socios de un gimnasio o familias de un natatorio.',
          },
          {
            type: 'ul',
            items: [
              'Si gestionás cursos deportivos, cuotas, indumentaria y competencias, la referencia es Deportiva.',
              'Si gestionás comisiones, materias, calificaciones y certificados, la referencia es Educativa.',
              'Si gestionás planes, membresías, clases y cupos, la referencia es Fitness.',
              'Si gestionás piletas, niveles, recuperaciones y acceso, la referencia es Natatorios.',
            ],
          },
        ],
      },
      {
        id: 'matriz',
        title: 'Matriz comparativa',
        blocks: [
          {
            type: 'table',
            head: ['Capacidad', 'Deportiva', 'Educativa', 'Fitness', 'Natatorios'],
            rows: [
              ['Alumnos y socios', 'Sí', 'Sí', 'Sí', 'Sí'],
              ['Familias y responsables', 'Sí', 'Sí', 'Grupos familiares', 'Grupos familiares'],
              ['Cursos / comisiones / actividades', 'Cursos', 'Comisiones', 'Actividades', 'Niveles'],
              ['Asistencias', 'Sí, con QR', 'Sí', 'Sí', 'Sí'],
              ['Calificaciones', '—', 'Sí', '—', 'Evaluación de nivel'],
              ['Cuotas y pagos', 'Sí', 'Sí', 'Sí', 'Sí'],
              ['Mercado Pago', 'Sí, cuenta propia', 'Sí, cuenta propia', 'Sí, cuenta propia', 'Sí, cuenta propia'],
              ['Documentación', 'Sí', 'Sí', 'Sí', 'Sí'],
              ['Carnet / credencial', 'Credencial del alumno', 'Credencial y certificados', 'Credencial del socio', 'Credencial QR/NFC'],
              ['Indumentaria', 'Sí', '—', '—', '—'],
              ['Partidos y torneos', 'Sí', '—', '—', '—'],
              ['Biblioteca y materiales', 'Materiales', 'Sí', '—', '—'],
              ['Recuperaciones', 'Según actividad', '—', '—', 'Sí'],
              ['Control de acceso', 'Consultar (eventos)', 'Consultar', 'QR', 'QR/NFC'],
              ['Comunicaciones', 'Sí', 'Sí', 'Sí', 'Sí'],
              ['Inscripciones y cupos', 'Cursos y eventos', 'Inscripciones y comisiones', 'Clases y cupos', 'Inscripciones y cupos'],
              ['Plataformas', 'Web, PWA y Android', 'Web, PWA y Android', 'Web, PWA y Android', 'Web y PWA'],
              ['Reportes', 'Sí', 'Sí', 'Sí', 'Sí'],
            ],
          },
        ],
      },
      {
        id: 'combinaciones',
        title: 'Instituciones con más de una operación',
        blocks: [
          {
            type: 'p',
            text: 'Una institución puede tener un club y un natatorio, o un colegio con actividades deportivas. ClassClick contempla estructuras multiempresa y permisos por contexto, pero la combinación concreta debe evaluarse durante la implementación.',
          },
          {
            type: 'callout',
            title: 'No hay una solución universal',
            text: 'La recomendación se basa en la operación real, no en el nombre de la institución. Durante la prueba se revisan los circuitos que la institución necesita.',
          },
        ],
      },
    ],
    related: [
      { label: 'Comparar en detalle', to: '/comparar' },
      { label: 'Deportiva', to: '/deportiva' },
      { label: 'Educativa', to: '/educativa' },
      { label: 'Fitness', to: '/fitness' },
      { label: 'Natatorios', to: '/natatorios' },
    ],
  },
  {
    slug: 'preguntas-frecuentes',
    title: 'Preguntas frecuentes por solución',
    seoTitle: 'Preguntas frecuentes de ClassClick',
    seoDescription:
      'Respuestas sobre prueba gratuita, pagos, accesos, datos, PWA y alcance de las soluciones Deportiva, Educativa, Fitness y Natatorios.',
    category: 'Ayuda',
    summary:
      'Las dudas más habituales antes de solicitar una prueba o implementar ClassClick.',
    updated: '2026-11-23',
    readingTime: '6 min',
    sections: [
      {
        id: 'generales',
        title: 'Generales',
        blocks: [
          { type: 'h3', text: '¿En qué plataformas está disponible ClassClick?' },
          { type: 'p', text: 'ClassClick está disponible en Web, como PWA instalable y mediante su aplicación Android para alumnos y socios. La administración completa y la operación de Natatorios se usan desde Web y PWA. Consultá con el equipo por el acceso a la app.' },
          { type: 'h3', text: '¿Necesito hardware especial?' },
          { type: 'p', text: 'Para la gestión general, no. Si la institución usa lectores QR/NFC o dispositivos de acceso, la compatibilidad se define según el equipamiento disponible.' },
          { type: 'h3', text: '¿Puedo probar antes de contratar?' },
          { type: 'p', text: 'Sí. La prueba es de 7 días, con alta guiada y sin tarjeta para solicitarla. La suscripción comienza cuando se confirma el plan.' },
        ],
      },
      {
        id: 'deportiva',
        title: 'Deportiva',
        blocks: [
          { type: 'p', text: '¿Puedo gestionar cuotas, indumentaria y eventos? Sí, son módulos de la solución. El alcance contratado se confirma en la implementación.' },
          { type: 'p', text: '¿Los profesores pueden tomar asistencia? Sí, desde su panel y según los permisos definidos.' },
        ],
      },
      {
        id: 'educativa',
        title: 'Educativa',
        blocks: [
          { type: 'p', text: '¿Se pueden gestionar varias sedes? La solución lo contempla. La configuración se define con la institución.' },
          { type: 'p', text: '¿Cómo se implementa? La puesta en marcha es acompañada y se coordina con la institución; no es un despliegue automático.' },
        ],
      },
      {
        id: 'fitness',
        title: 'Fitness',
        blocks: [
          { type: 'p', text: '¿Puedo controlar cupos y listas de espera? Sí. La solución contempla horarios, cupos y lista de espera.' },
          { type: 'p', text: '¿El socio puede pagar online? Sí. La institución conecta su cuenta de Mercado Pago y habilita el cobro de las cuotas que correspondan.' },
        ],
      },
      {
        id: 'natatorios',
        title: 'Natatorios',
        blocks: [
          { type: 'p', text: '¿Se pueden gestionar recuperaciones? Sí. La institución define las reglas y la plataforma conserva el historial.' },
          { type: 'p', text: '¿El acceso QR/NFC está incluido? Sí. La validación QR está disponible; NFC requiere hardware compatible. La modalidad se define con la institución.' },
        ],
      },
      {
        id: 'datos',
        title: 'Datos y privacidad',
        blocks: [
          { type: 'p', text: 'La información se administra por institución, con roles y permisos. El tratamiento de datos se describe en la Política de Privacidad y en los Términos y Condiciones.' },
          { type: 'p', text: 'Para consultas de privacidad, el canal publicado es soporte@classclick.com.ar.' },
        ],
      },
    ],
    related: [
      { label: 'Prueba y contratación', to: '/recursos/prueba-y-contratacion' },
      { label: 'Política de Privacidad', to: '/privacidad' },
      { label: 'Términos y Condiciones', to: '/terminos' },
    ],
  },
  {
    slug: 'prueba-y-contratacion',
    title: 'Cómo funciona la prueba gratis y la contratación',
    seoTitle: 'Prueba gratis y contratación de ClassClick',
    seoDescription:
      'Condiciones de la prueba de 7 días, alta guiada, alcance del plan y inicio de la suscripción mensual.',
    category: 'Comercial',
    summary:
      'Qué incluye la prueba, qué se necesita para empezar y cuándo comienza la suscripción.',
    updated: '2026-11-23',
    readingTime: '4 min',
    sections: [
      {
        id: 'prueba',
        title: 'La prueba',
        blocks: [
          {
            type: 'ul',
            items: [
              'Duración: 7 días.',
              'Alta guiada por el equipo de ClassClick.',
              'No se solicita tarjeta para pedir la prueba.',
              'Se configura la estructura inicial de la institución.',
              'Se recorren los circuitos principales con acompañamiento.',
            ],
          },
          {
            type: 'p',
            text: 'La prueba no es un entorno vacío: se prepara con la identidad y la estructura inicial de la institución para que el equipo pueda evaluar el ajuste real.',
          },
        ],
      },
      {
        id: 'requisitos',
        title: 'Qué necesitamos para empezar',
        blocks: [
          {
            type: 'ul',
            items: [
              'Nombre de la institución y tipo de operación.',
              'Datos de contacto de la persona responsable.',
              'Cantidad aproximada de alumnos o socios.',
              'Una idea inicial de cursos, comisiones o actividades.',
              'Confirmación de quiénes necesitarán acceso.',
            ],
          },
          {
            type: 'p',
            text: 'No es necesario tener toda la información ordenada de antemano. La implementación inicial se construye junto al equipo.',
          },
        ],
      },
      {
        id: 'suscripcion',
        title: 'Después de la prueba',
        blocks: [
          {
            type: 'p',
            text: 'Si la plataforma se ajusta a la operación, se confirma el plan y el alcance. La suscripción es mensual y comienza en ese momento, no durante la prueba.',
          },
          {
            type: 'p',
            text: 'El importe final depende de la cantidad de alumnos o socios, las sedes y los módulos contratados. Los valores públicos se muestran solo cuando están definidos; de lo contrario se informa “Consultar” o “A medida”.',
          },
          {
            type: 'callout',
            title: 'Sin cargos sorpresa',
            text: 'El alcance, los importes y cualquier servicio adicional se informan antes de activar la suscripción.',
          },
        ],
      },
      {
        id: 'baja',
        title: 'Continuidad y baja',
        blocks: [
          {
            type: 'p',
            text: 'Las condiciones de continuidad, cancelación y conservación de datos se rigen por los Términos y Condiciones publicados. Si necesitás exportar información, el equipo puede orientarte sobre el alcance disponible.',
          },
        ],
      },
    ],
    related: [
      { label: 'Solicitar prueba', to: '/prueba-gratis' },
      { label: 'Términos y Condiciones', to: '/terminos' },
      { label: 'Guía de implementación', to: '/recursos/guia-de-implementacion' },
    ],
  },
  {
    slug: 'guia-de-implementacion',
    title: 'Guía de implementación inicial',
    seoTitle: 'Guía de implementación inicial de ClassClick',
    seoDescription:
      'Pasos para poner en marcha ClassClick: alcance, alta, estructura, datos, usuarios, configuración y acompañamiento.',
    category: 'Implementación',
    summary:
      'Un recorrido práctico para que la institución pase de la prueba a la operación diaria.',
    updated: '2026-11-23',
    readingTime: '6 min',
    sections: [
      {
        id: 'etapa-1',
        title: '1. Definir el alcance',
        blocks: [
          {
            type: 'p',
            text: 'Antes de cargar datos, se acuerda qué necesita la institución y qué módulos se van a utilizar. Esto evita configurar funciones que no forman parte de la operación.',
          },
          {
            type: 'ul',
            items: [
              'Tipo de institución y estructura.',
              'Cantidad de sedes y usuarios.',
              'Circuitos de cobranza y documentación.',
              'Necesidades de acceso o integraciones.',
            ],
          },
        ],
      },
      {
        id: 'etapa-2',
        title: '2. Alta y configuración',
        blocks: [
          {
            type: 'ol',
            items: [
              'Crear la institución y el usuario administrador.',
              'Configurar identidad visual y datos generales.',
              'Definir cursos, comisiones, actividades o piletas.',
              'Configurar cuotas, medios de pago y permisos.',
            ],
          },
        ],
      },
      {
        id: 'etapa-3',
        title: '3. Carga inicial',
        blocks: [
          {
            type: 'p',
            text: 'Se cargan las personas y la estructura mínima para probar los circuitos. La migración de datos existentes se evalúa según el formato y la calidad de la información disponible.',
          },
          {
            type: 'callout',
            title: 'Datos sintéticos en pruebas',
            text: 'Durante las pruebas se utilizan datos de ejemplo o datos controlados. No se publican capturas con información personal.',
          },
        ],
      },
      {
        id: 'etapa-4',
        title: '4. Puesta en marcha',
        blocks: [
          {
            type: 'ul',
            items: [
              'Permisos de cada rol.',
              'Circuito de cuotas y comprobantes.',
              'Conexión de la cuenta de Mercado Pago.',
              'Notificaciones push y correo según los canales habilitados.',
              'Acceso QR/NFC con el equipamiento disponible.',
            ],
          },
        ],
      },
      {
        id: 'etapa-5',
        title: '5. Acompañamiento',
        blocks: [
          {
            type: 'p',
            text: 'La puesta en marcha incluye acompañamiento para el equipo administrativo. Las consultas posteriores se canalizan por WhatsApp o el correo de soporte publicado.',
          },
        ],
      },
    ],
    related: [
      { label: 'Prueba y contratación', to: '/recursos/prueba-y-contratacion' },
      { label: 'Disponibilidad de las soluciones', to: '/recursos/estado-de-las-soluciones' },
      { label: 'Contacto', to: '/contacto' },
    ],
  },
  {
    slug: 'estado-de-las-soluciones',
    title: 'Disponibilidad de las soluciones',
    seoTitle: 'Disponibilidad de las soluciones de ClassClick',
    seoDescription:
      'Funcionalidades disponibles en ClassClick, soluciones que las incluyen y alcance que se define con cada institución según su operación.',
    category: 'Transparencia',
    summary:
      'Qué está disponible en las cuatro soluciones y qué se define según la operación o el equipamiento de cada institución.',
    updated: '2026-11-23',
    readingTime: '5 min',
    sections: [
      {
        id: 'criterios',
        title: 'Cómo leer la disponibilidad',
        blocks: [
          {
            type: 'table',
            head: ['Estado', 'Qué significa'],
            rows: [
              ['Disponible', 'La función forma parte de la plataforma y se incluye según el plan y el alcance contratado.'],
              ['Consultar', 'La modalidad se define con la institución según su operación o el equipamiento disponible.'],
            ],
          },
          {
            type: 'p',
            text: 'Mercado Pago forma parte de la plataforma y cada institución conecta su propia cuenta. El control de acceso se adapta al equipamiento: QR desde dispositivos compatibles, NFC con hardware específico o registro manual.',
          },
        ],
      },
      {
        id: 'deportiva',
        title: 'Deportiva',
        blocks: [
          {
            type: 'p',
            text: 'Es la solución con mayor recorrido. Los módulos principales de gestión deportiva están implementados. El alcance se ajusta a cada institución.',
          },
          {
            type: 'ul',
            items: [
              'Disponibles: alumnos, cursos, asistencias, cuotas, Mercado Pago, documentación, carnet, comunicaciones, inscripciones, indumentaria, eventos, partidos y reportes.',
              'Consultar: control de acceso para eventos y credenciales, según la modalidad que defina la institución.',
              'Plataformas: Web, PWA y app Android para alumnos y socios.',
            ],
          },
        ],
      },
      {
        id: 'educativa',
        title: 'Educativa',
        blocks: [
          {
            type: 'callout',
            title: 'Implementación acompañada',
            text: 'La estructura académica, los usuarios y los circuitos de cobranza se configuran junto a la institución. No es un despliegue automático.',
          },
          {
            type: 'ul',
            items: [
              'Disponibles: estructura académica, alumnos, familias, docentes, asistencias, calificaciones, documentación, certificados, comunicaciones, cuotas, Mercado Pago, inscripciones y reportes.',
              'Consultar: control de acceso, que se evalúa según la operación; no es un módulo central de la solución.',
              'Plataformas: Web, PWA y app Android para alumnos y socios.',
            ],
          },
        ],
      },
      {
        id: 'fitness',
        title: 'Fitness',
        blocks: [
          {
            type: 'p',
            text: 'Los módulos de socios, membresías, planes, horarios, cupos, asistencias, documentación y cobranza están implementados. La puesta en marcha se coordina con la institución.',
          },
          {
            type: 'ul',
            items: [
              'Disponibles: socios, familias, planes, membresías, actividades, horarios, cupos, lista de espera, asistencias, cuotas, Mercado Pago, documentación, comunicaciones, inscripciones, reportes y control de acceso por QR.',
              'Plataformas: Web, PWA y app Android para alumnos y socios.',
            ],
          },
        ],
      },
      {
        id: 'natatorios',
        title: 'Natatorios',
        blocks: [
          {
            type: 'p',
            text: 'Los módulos de socios, familias, piletas, actividades, niveles, instructores, horarios, cupos, inscripciones, contratos, cuotas, asistencias, recuperaciones, clases de prueba, evaluaciones, natación libre y reportes están implementados.',
          },
          {
            type: 'ul',
            items: [
              'Disponibles: operación del natatorio, administración financiera, Mercado Pago, documentación, comunicaciones, carnet digital y control de acceso.',
              'El control de acceso admite QR y NFC con hardware compatible. La modalidad y las políticas de auditoría y retención se definen con la institución.',
              'Plataformas: Web y PWA para la administración y la operación del natatorio.',
            ],
          },
        ],
      },
      {
        id: 'comercial',
        title: 'Qué no prometemos',
        blocks: [
          {
            type: 'ul',
            items: [
              'No prometemos compatibilidad con cualquier hardware, lector o proveedor.',
              'No publicamos testimonios, clientes ni estadísticas que no estén autorizados.',
              'No mostramos interfaces simuladas como si fueran capturas reales.',
            ],
          },
        ],
      },
    ],
    related: [
      { label: 'Catálogo de funcionalidades', to: '/funcionalidades' },
      { label: 'Guía de implementación', to: '/recursos/guia-de-implementacion' },
      { label: 'Contacto', to: '/contacto' },
    ],
  },
  {
    slug: 'seguridad-y-datos',
    title: 'Seguridad, roles y tratamiento de datos',
    seoTitle: 'Seguridad y tratamiento de datos en ClassClick',
    seoDescription:
      'Cómo se organizan los accesos por institución, los roles y el tratamiento de datos en ClassClick.',
    category: 'Transparencia',
    summary:
      'Principios de acceso, permisos y datos que aplican a las cuatro soluciones.',
    updated: '2026-11-23',
    readingTime: '5 min',
    sections: [
      {
        id: 'acceso',
        title: 'Acceso por institución',
        blocks: [
          {
            type: 'p',
            text: 'La información se organiza por institución. Cada usuario accede al contexto que le corresponde y a los módulos habilitados para su rol.',
          },
          {
            type: 'ul',
            items: [
              'Roles administrativos, docentes, estudiantes, familias o socios.',
              'Permisos por módulo y por contexto.',
              'Separación de datos entre instituciones.',
              'Validación del acceso en el backend, no solo en la interfaz.',
            ],
          },
        ],
      },
      {
        id: 'archivos',
        title: 'Documentación y archivos',
        blocks: [
          {
            type: 'p',
            text: 'Los documentos se almacenan en un entorno privado y se acceden mediante autorización. La política de almacenamiento y retención se define con la institución.',
          },
        ],
      },
      {
        id: 'terceros',
        title: 'Servicios de terceros',
        blocks: [
          {
            type: 'p',
            text: 'Mercado Pago se conecta con la cuenta de cada institución. Correo, notificaciones push y almacenamiento se configuran según la operación y los canales que habilite la institución.',
          },
          {
            type: 'callout',
            title: 'Datos personales',
            text: 'El tratamiento de datos se describe en la Política de Privacidad. Las consultas pueden enviarse a soporte@classclick.com.ar.',
          },
        ],
      },
      {
        id: 'responsabilidad',
        title: 'Responsabilidad de la institución',
        blocks: [
          {
            type: 'ul',
            items: [
              'Definir qué datos solicita y con qué finalidad.',
              'Administrar los usuarios y permisos de su equipo.',
              'Informar a las familias sobre el uso de la plataforma.',
              'Conservar las autorizaciones que correspondan.',
            ],
          },
        ],
      },
    ],
    related: [
      { label: 'Política de Privacidad', to: '/privacidad' },
      { label: 'Términos y Condiciones', to: '/terminos' },
      { label: 'Disponibilidad de las soluciones', to: '/recursos/estado-de-las-soluciones' },
    ],
  },
]

export function getResource(slug: string): ResourceArticle | undefined {
  return resources.find((resource) => resource.slug === slug)
}

export const resourceCategories = [
  'Producto',
  'Guías por solución',
  'Comparación',
  'Ayuda',
  'Comercial',
  'Implementación',
  'Transparencia',
]
