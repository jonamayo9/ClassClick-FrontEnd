// scripts/clicky-public-knowledge/lucide-stub.mjs
var icon = () => null;
var Award = icon;
var BadgeCheck = icon;
var CalendarCheck = icon;
var CalendarDays = icon;
var ChartNoAxesCombined = icon;
var ClipboardCheck = icon;
var ClipboardList = icon;
var CreditCard = icon;
var Dumbbell = icon;
var FileCheck2 = icon;
var FileText = icon;
var GraduationCap = icon;
var Landmark = icon;
var Layers = icon;
var LifeBuoy = icon;
var ListChecks = icon;
var Medal = icon;
var MessagesSquare = icon;
var QrCode = icon;
var Receipt = icon;
var ShieldCheck = icon;
var Shirt = icon;
var Smartphone = icon;
var Sparkles = icon;
var Target = icon;
var Ticket = icon;
var Trophy = icon;
var UserCheck = icon;
var Users = icon;
var UsersRound = icon;
var WalletCards = icon;
var Waves = icon;

// src/content/verticals.ts
var verticals = {
  deportiva: {
    slug: "deportiva",
    name: "ClassClick Deportiva",
    shortName: "Deportiva",
    tagline: "Clubes, escuelas y academias deportivas",
    seoTitle: "Software para clubes y escuelas deportivas | ClassClick",
    seoDescription: "Software para clubes y escuelas deportivas. Gestion\xE1 alumnos, cursos, asistencias, cuotas, documentaci\xF3n, carnet, indumentaria y partidos en una sola plataforma.",
    eyebrow: "Deportiva",
    heroTitleLead: "La gesti\xF3n de tu club,",
    heroTitleAccent: "ordenada de punta a punta",
    heroDescription: "Alumnos, cursos, cuotas, asistencias, documentaci\xF3n, indumentaria, eventos y partidos en una plataforma pensada para el d\xEDa a d\xEDa de clubes, escuelas y academias deportivas.",
    heroFeatures: [
      { icon: UsersRound, label: "Alumnos" },
      { icon: Dumbbell, label: "Cursos" },
      { icon: WalletCards, label: "Cuotas" },
      { icon: ClipboardCheck, label: "Asistencias" },
      { icon: Shirt, label: "Indumentaria" },
      { icon: Trophy, label: "Partidos" }
    ],
    maturityLabel: "Base de gesti\xF3n deportiva",
    maturityNote: "Es la soluci\xF3n con mayor recorrido dentro de ClassClick. El alcance final de m\xF3dulos, permisos y medios de pago se ajusta a cada instituci\xF3n durante la implementaci\xF3n.",
    problems: [
      {
        title: "Planillas separadas para cada cosa",
        description: "Alumnos en un archivo, cuotas en otro y asistencias en papel. La informaci\xF3n se duplica y cuesta encontrar respuestas."
      },
      {
        title: "Cobranza dif\xEDcil de seguir",
        description: "Vencimientos, pagos parciales, comprobantes y deudas conviven sin una vista clara para administraci\xF3n."
      },
      {
        title: "Familias que preguntan todo por WhatsApp",
        description: "Sin un canal ordenado, cada novedad, cuota o evento genera mensajes repetidos al equipo."
      },
      {
        title: "Documentaci\xF3n dispersa",
        description: "Fichas, autorizaciones y documentaci\xF3n de alumnos quedan en carpetas o correos dif\xEDciles de auditar."
      },
      {
        title: "Indumentaria sin trazabilidad",
        description: "Pedidos, talles, pagos y entregas se gestionan de memoria o en conversaciones sueltas."
      },
      {
        title: "Partidos y convocatorias sin historial",
        description: "La informaci\xF3n del equipo se pierde entre mensajes y no queda disponible para la siguiente fecha."
      }
    ],
    benefits: [
      {
        icon: Layers,
        title: "Una sola fuente de informaci\xF3n",
        description: "Alumnos, familias, cursos, cuotas y documentaci\xF3n comparten la misma estructura de datos."
      },
      {
        icon: Receipt,
        title: "Cobranza con contexto",
        description: "Cada cuota se conecta con el alumno, su curso y su historial de pagos y comprobantes."
      },
      {
        icon: MessagesSquare,
        title: "Comunidad conectada",
        description: "Novedades, notificaciones y accesos para que alumnos y familias encuentren lo importante sin depender del boca a boca."
      }
    ],
    features: [
      {
        title: "Alumnos y socios",
        description: "Centraliz\xE1 datos personales, contacto, documentaci\xF3n y situaci\xF3n de cada alumno o socio.",
        icon: UsersRound,
        tags: ["Legajos", "Contacto", "Estado"]
      },
      {
        title: "Familias y hermanos",
        description: "Vincul\xE1 responsables, hermanos y descuentos familiares para evitar cargas duplicadas.",
        icon: Users,
        tags: ["Responsables", "Hermanos", "Descuentos"]
      },
      {
        title: "Cursos y profesores",
        description: "Organiz\xE1 cursos, categor\xEDas, horarios, cupos y responsables de cada actividad.",
        icon: Dumbbell,
        tags: ["Categor\xEDas", "Horarios", "Profesores"]
      },
      {
        title: "Asistencias y QR",
        description: "Registr\xE1 asistencias desde la plataforma o mediante QR y consult\xE1 el historial por curso.",
        icon: ClipboardCheck,
        tags: ["Manual", "QR", "Historial"]
      },
      {
        title: "Cuotas y cobranza",
        description: "Defin\xED cuotas, vencimientos, becas y descuentos. Revis\xE1 pagos, deudas y comprobantes.",
        icon: WalletCards,
        tags: ["Cuotas", "Becas", "Comprobantes"]
      },
      {
        title: "Mercado Pago",
        description: "La instituci\xF3n conecta su cuenta de Mercado Pago para que los alumnos paguen sus cuotas desde la plataforma.",
        icon: CreditCard,
        tags: ["Checkout", "Conciliaci\xF3n", "Cuenta propia"]
      },
      {
        title: "Documentaci\xF3n y legajos",
        description: "Gestion\xE1 tipos de documento, solicitudes, revisiones y archivos asociados a cada alumno.",
        icon: FileText,
        tags: ["Solicitudes", "Revisi\xF3n", "Archivos"]
      },
      {
        title: "Carnet digital",
        description: "El alumno accede a su credencial desde el celular, con los datos y el c\xF3digo de identificaci\xF3n.",
        icon: BadgeCheck,
        tags: ["Credencial", "QR", "M\xF3vil"]
      },
      {
        title: "Indumentaria",
        description: "Public\xE1 el cat\xE1logo, control\xE1 stock y segu\xED pedidos, comprobantes y entregas.",
        icon: Shirt,
        tags: ["Cat\xE1logo", "Stock", "Pedidos"]
      },
      {
        title: "Eventos y accesos",
        description: "Public\xE1 eventos, gestion\xE1 inscripciones y valid\xE1 el ingreso con QR.",
        icon: Ticket,
        tags: ["Inscripciones", "Check-in", "Operadores"]
      },
      {
        title: "Partidos y torneos",
        description: "Organiz\xE1 convocatorias, alineaciones, resultados, posiciones y estad\xEDsticas.",
        icon: Trophy,
        tags: ["Convocatorias", "Resultados", "Estad\xEDsticas"]
      },
      {
        title: "Comunicaciones",
        description: "Public\xE1 novedades y envi\xE1 notificaciones a los usuarios de la instituci\xF3n.",
        icon: MessagesSquare,
        tags: ["Novedades", "Push", "Historial"]
      },
      {
        title: "Sponsors y p\xE1gina p\xFAblica",
        description: "Mostr\xE1 sponsors y una p\xE1gina institucional con actividades, galer\xEDa y contacto.",
        icon: Sparkles,
        tags: ["Sponsors", "Landing", "Contacto"]
      },
      {
        title: "Reportes",
        description: "Consult\xE1 reportes de cobranza y gesti\xF3n, con exportaciones para el equipo administrativo.",
        icon: ChartNoAxesCombined,
        tags: ["Cobranza", "Exportaci\xF3n", "Indicadores"]
      }
    ],
    flows: [
      {
        title: "De la inscripci\xF3n al carnet digital",
        description: "Un circuito \xFAnico para dar de alta al alumno, ubicarlo en su curso y dejarlo operativo.",
        steps: [
          { title: "Alta del alumno", description: "Se cargan datos, responsable y documentaci\xF3n inicial." },
          { title: "Asignaci\xF3n al curso", description: "Se define categor\xEDa, horario y profesor responsable." },
          { title: "Cuota y estado", description: "Se generan las cuotas y se registra el medio de pago." },
          { title: "Credencial", description: "El alumno accede a su carnet digital desde el celular." }
        ]
      },
      {
        title: "Cobranza sin perseguir comprobantes",
        description: "La administraci\xF3n ve qu\xE9 se cobr\xF3, qu\xE9 est\xE1 pendiente y qu\xE9 necesita revisi\xF3n.",
        steps: [
          { title: "Definici\xF3n de cuotas", description: "Precios, vencimientos, becas y descuentos por instituci\xF3n." },
          { title: "Registro de pagos", description: "Pagos manuales, comprobantes o checkout de Mercado Pago." },
          { title: "Revisi\xF3n", description: "El equipo aprueba o rechaza comprobantes con trazabilidad." },
          { title: "Reporte", description: "Se consulta la cobranza y se exporta la informaci\xF3n necesaria." }
        ]
      },
      {
        title: "D\xEDa de partido",
        description: "La informaci\xF3n del equipo queda disponible antes, durante y despu\xE9s del encuentro.",
        steps: [
          { title: "Convocatoria", description: "Se seleccionan jugadores y se comunica la citaci\xF3n." },
          { title: "Alineaci\xF3n", description: "Se define la formaci\xF3n y se registra el plantel." },
          { title: "Resultado", description: "Se cargan goles, tarjetas y observaciones del partido." },
          { title: "Historial", description: "El cuerpo t\xE9cnico consulta resultados y estad\xEDsticas." }
        ]
      }
    ],
    portals: [
      {
        title: "Administraci\xF3n",
        description: "La vista completa de la instituci\xF3n para ordenar la operaci\xF3n diaria.",
        bullets: ["Alumnos y familias", "Cuotas y comprobantes", "Documentaci\xF3n", "Reportes"]
      },
      {
        title: "Profesores y entrenadores",
        description: "Acceso a los cursos asignados y a las tareas del d\xEDa.",
        bullets: ["Mis cursos", "Tomar asistencia", "Escanear QR", "Materiales"]
      },
      {
        title: "Alumnos y familias",
        description: "La informaci\xF3n personal y las novedades desde el celular.",
        bullets: ["Carnet digital", "Cuotas y pagos", "Novedades", "Documentos"]
      },
      {
        title: "Operadores de acceso",
        description: "Herramientas para eventos y validaci\xF3n de ingresos.",
        bullets: ["Eventos asignados", "Check-in QR", "Reporte de ingresos"]
      }
    ],
    screenshotIds: ["cobranza", "docente", "alumno"],
    faqs: [
      {
        question: "\xBFC\xF3mo organizo alumnos, cursos y profesores?",
        answer: "Solicit\xE1s la prueba y coordinamos el alta de la instituci\xF3n. Despu\xE9s defin\xEDs cursos, categor\xEDas, alumnos, profesores y usuarios iniciales con acompa\xF1amiento del equipo."
      },
      {
        question: "\xBFPuedo gestionar cuotas, eventos e indumentaria?",
        answer: "S\xED. ClassClick permite administrar cuotas y comprobantes, publicar eventos con control de acceso por QR y organizar el cat\xE1logo de indumentaria con pedidos y entregas. El alcance se confirma seg\xFAn el plan."
      },
      {
        question: "\xBFC\xF3mo funciona la asistencia por QR?",
        answer: "La instituci\xF3n define las actividades y sus responsables. Las asistencias se registran desde la plataforma y pueden validarse mediante QR, dejando el historial disponible."
      },
      {
        question: "\xBFMercado Pago est\xE1 incluido?",
        answer: "S\xED. La instituci\xF3n conecta su cuenta de Mercado Pago y habilita el checkout para las cuotas que correspondan."
      },
      {
        question: "\xBFEn qu\xE9 plataformas est\xE1 disponible ClassClick?",
        answer: "ClassClick est\xE1 disponible en Web, como PWA instalable y mediante su aplicaci\xF3n Android para alumnos y socios. La administraci\xF3n completa se usa desde la Web."
      }
    ],
    relatedFeatures: [
      "gestion-de-cuotas",
      "control-de-asistencia",
      "gestion-documental",
      "carnet-digital",
      "control-de-acceso",
      "comunicaciones",
      "reportes",
      "mercado-pago"
    ],
    docsSlug: "guia-deportiva",
    ctaTitle: "Tu club puede estar m\xE1s ordenado.",
    ctaDescription: "Solicit\xE1 una prueba guiada y te acompa\xF1amos en la configuraci\xF3n inicial de tu instituci\xF3n, cursos, cuotas y usuarios.",
    homeDescription: "Clubes, escuelas y academias deportivas."
  },
  educativa: {
    slug: "educativa",
    name: "ClassClick Educativa",
    shortName: "Educativa",
    tagline: "Colegios, institutos y centros de formaci\xF3n",
    seoTitle: "Software de gesti\xF3n educativa | ClassClick",
    seoDescription: "Software de gesti\xF3n educativa para colegios e institutos. Organiz\xE1 alumnos, comisiones, asistencias, calificaciones, documentaci\xF3n, certificados y finanzas.",
    eyebrow: "Educativa",
    heroTitleLead: "Toda la gesti\xF3n acad\xE9mica,",
    heroTitleAccent: "en un solo lugar",
    heroDescription: "Instituciones y sedes, alumnos y familias, docentes, comisiones, asistencias, calificaciones, documentaci\xF3n, certificados y finanzas en una plataforma pensada para la vida acad\xE9mica.",
    heroFeatures: [
      { icon: UsersRound, label: "Alumnos" },
      { icon: GraduationCap, label: "Comisiones" },
      { icon: ClipboardCheck, label: "Asistencias" },
      { icon: Award, label: "Calificaciones" },
      { icon: FileText, label: "Documentaci\xF3n" },
      { icon: ChartNoAxesCombined, label: "Reportes" }
    ],
    maturityLabel: "Implementaci\xF3n guiada",
    maturityNote: "Soluci\xF3n preparada para implementaci\xF3n acompa\xF1ada. La puesta en marcha, las migraciones y los permisos se coordinan con la instituci\xF3n. No se presenta como un despliegue autom\xE1tico.",
    problems: [
      {
        title: "Informaci\xF3n acad\xE9mica repartida",
        description: "Planes, comisiones, notas y asistencias viven en planillas distintas y no siempre coinciden."
      },
      {
        title: "Familias sin visibilidad",
        description: "Las consultas sobre asistencia, notas, cuotas o documentaci\xF3n terminan en el equipo administrativo."
      },
      {
        title: "Documentaci\xF3n y tr\xE1mites manuales",
        description: "Solicitudes, autorizaciones y certificados requieren seguimiento uno por uno."
      },
      {
        title: "Cierre de cursada complejo",
        description: "La trayectoria, las promociones y los certificados se reconstruyen al final del ciclo."
      },
      {
        title: "Finanzas desconectadas de lo acad\xE9mico",
        description: "Las cuotas no siempre reflejan la situaci\xF3n real de cada alumno y su comisi\xF3n."
      },
      {
        title: "Demasiados canales de comunicaci\xF3n",
        description: "Novedades, mensajes y documentos se dispersan entre correo, grupos y papeles."
      }
    ],
    benefits: [
      {
        icon: GraduationCap,
        title: "Trayectoria visible",
        description: "La informaci\xF3n acad\xE9mica de cada alumno se organiza por ciclo, comisi\xF3n y estado."
      },
      {
        icon: FileCheck2,
        title: "Menos tr\xE1mites repetidos",
        description: "Documentaci\xF3n, solicitudes y certificados se gestionan con un flujo identificable."
      },
      {
        icon: MessagesSquare,
        title: "Familias y docentes informados",
        description: "Cada rol accede a lo que necesita sin depender del mismo canal de mensajes."
      }
    ],
    features: [
      {
        title: "Instituciones y sedes",
        description: "Configur\xE1 la estructura de la instituci\xF3n, sus sedes y los permisos de cada equipo.",
        icon: Landmark,
        tags: ["Sedes", "Permisos", "Estructura"]
      },
      {
        title: "Alumnos y responsables",
        description: "Centraliz\xE1 legajos, datos de contacto, responsables, autorizaciones y v\xEDnculos familiares.",
        icon: UsersRound,
        tags: ["Legajos", "Familias", "Autorizaciones"]
      },
      {
        title: "Docentes y staff",
        description: "Administr\xE1 docentes, equipos de gesti\xF3n y el acceso de cada rol a sus m\xF3dulos.",
        icon: UserCheck,
        tags: ["Docentes", "Staff", "Roles"]
      },
      {
        title: "Formaciones y comisiones",
        description: "Organiz\xE1 formaciones, comisiones, horarios, cupos y responsables acad\xE9micos.",
        icon: GraduationCap,
        tags: ["Comisiones", "Horarios", "Cupos"]
      },
      {
        title: "Materias y planes de estudio",
        description: "Defin\xED estructuras acad\xE9micas, materias, planes y ciclos de cursada.",
        icon: Layers,
        tags: ["Materias", "Planes", "Ciclos"]
      },
      {
        title: "Calendario acad\xE9mico",
        description: "Public\xE1 fechas, eventos y calendarios para la instituci\xF3n, docentes y estudiantes.",
        icon: CalendarDays,
        tags: ["Calendario", "Eventos", "Fechas"]
      },
      {
        title: "Asistencias",
        description: "Registr\xE1 asistencias por comisi\xF3n y consult\xE1 reportes por alumno o curso.",
        icon: ClipboardCheck,
        tags: ["Comisiones", "Reportes", "Docentes"]
      },
      {
        title: "Calificaciones y evaluaciones",
        description: "Carg\xE1 evaluaciones y calificaciones, con seguimiento acad\xE9mico por estudiante.",
        icon: Award,
        tags: ["Notas", "Evaluaciones", "Seguimiento"]
      },
      {
        title: "Ex\xE1menes",
        description: "Organiz\xE1 mesas, ex\xE1menes y resultados dentro del ciclo acad\xE9mico.",
        icon: ListChecks,
        tags: ["Mesas", "Resultados", "Ciclo"]
      },
      {
        title: "Biblioteca y materiales",
        description: "Compart\xED materiales y recursos de estudio con docentes y estudiantes.",
        icon: FileText,
        tags: ["Materiales", "Biblioteca", "Recursos"]
      },
      {
        title: "Tareas y entregas",
        description: "Public\xE1 tareas y permit\xED que los estudiantes registren sus entregas.",
        icon: ClipboardList,
        tags: ["Tareas", "Entregas", "Seguimiento"]
      },
      {
        title: "Documentaci\xF3n y tr\xE1mites",
        description: "Gestion\xE1 solicitudes, documentaci\xF3n y tr\xE1mites con estados y responsables.",
        icon: FileCheck2,
        tags: ["Tr\xE1mites", "Solicitudes", "Estados"]
      },
      {
        title: "Certificados con QR",
        description: "Emit\xED certificados y verific\xE1 su autenticidad mediante un c\xF3digo p\xFAblico.",
        icon: QrCode,
        tags: ["Certificados", "QR", "Validaci\xF3n"]
      },
      {
        title: "Comunicaciones",
        description: "Envi\xE1 mensajes y novedades a los distintos roles de la instituci\xF3n.",
        icon: MessagesSquare,
        tags: ["Mensajes", "Novedades", "Roles"]
      },
      {
        title: "Finanzas y pagos",
        description: "Defin\xED cuotas, becas y medios de pago, y revis\xE1 pagos y comprobantes.",
        icon: WalletCards,
        tags: ["Cuotas", "Becas", "Pagos"]
      },
      {
        title: "Trayectoria acad\xE9mica",
        description: "Consult\xE1 el recorrido del alumno, sus promociones y su situaci\xF3n de graduaci\xF3n.",
        icon: ChartNoAxesCombined,
        tags: ["Trayectoria", "Graduados", "Historial"]
      }
    ],
    flows: [
      {
        title: "De la admisi\xF3n al legajo",
        description: "La instituci\xF3n incorpora al alumno con su familia, documentaci\xF3n y situaci\xF3n inicial.",
        steps: [
          { title: "Inscripci\xF3n", description: "Se registran los datos del alumno y sus responsables." },
          { title: "Documentaci\xF3n", description: "Se solicitan y revisan los documentos requeridos." },
          { title: "Asignaci\xF3n", description: "Se ubica al alumno en la formaci\xF3n y comisi\xF3n correspondiente." },
          { title: "Legajo", description: "La informaci\xF3n queda disponible para el equipo autorizado." }
        ]
      },
      {
        title: "Ciclo acad\xE9mico completo",
        description: "Asistencia, evaluaci\xF3n y certificaci\xF3n comparten la misma estructura acad\xE9mica.",
        steps: [
          { title: "Comisi\xF3n", description: "Docentes, horarios y materias quedan definidos." },
          { title: "Asistencias", description: "Se registran por clase y se consultan reportes." },
          { title: "Evaluaciones", description: "Se cargan notas y se sigue la situaci\xF3n de cada alumno." },
          { title: "Certificado", description: "Se emite el certificado con verificaci\xF3n por QR." }
        ]
      },
      {
        title: "Familia informada y al d\xEDa",
        description: "El portal de familias re\xFAne lo acad\xE9mico y lo administrativo sin mezclar canales.",
        steps: [
          { title: "Acceso", description: "Cada familia ingresa con sus credenciales." },
          { title: "Consulta", description: "Ve la situaci\xF3n de sus hijos, novedades y documentaci\xF3n." },
          { title: "Pago", description: "Consulta cuotas y paga online o registra el pago seg\xFAn el medio habilitado." },
          { title: "Seguimiento", description: "El equipo administrativo ve el estado de cada cuenta." }
        ]
      }
    ],
    portals: [
      {
        title: "Administraci\xF3n y gesti\xF3n",
        description: "La vista completa para coordinar la instituci\xF3n y sus sedes.",
        bullets: ["Alumnos y familias", "Comisiones y materias", "Finanzas", "Auditor\xEDa"]
      },
      {
        title: "Docentes",
        description: "El espacio de trabajo para la cursada y el seguimiento.",
        bullets: ["Mis comisiones", "Asistencias", "Calificaciones", "Materiales"]
      },
      {
        title: "Estudiantes",
        description: "La informaci\xF3n acad\xE9mica y administrativa del estudiante.",
        bullets: ["Formaciones", "Calificaciones", "Tareas", "Certificados"]
      },
      {
        title: "Familias",
        description: "El acceso de responsables a la informaci\xF3n de sus hijos.",
        bullets: ["Situaci\xF3n acad\xE9mica", "Documentaci\xF3n", "Pagos", "Autorizaciones"]
      }
    ],
    screenshotIds: [],
    captureNote: "Las capturas de Educativa se muestran durante la demo guiada para reflejar la configuraci\xF3n real de cada instituci\xF3n. No publicamos pantallas con datos de alumnos ni interfaces simuladas.",
    faqs: [
      {
        question: "\xBFC\xF3mo empiezo a ordenar alumnos y comisiones?",
        answer: "Solicit\xE1s la prueba y coordinamos el alta de la instituci\xF3n. Despu\xE9s definimos la estructura inicial de formaciones, comisiones, alumnos y usuarios, con acompa\xF1amiento del equipo."
      },
      {
        question: "\xBFPuedo gestionar cuotas, becas y comprobantes?",
        answer: "S\xED. La instituci\xF3n define precios, vencimientos, becas y medios de pago. ClassClick permite registrar pagos, revisar comprobantes y consultar el estado de la cobranza. El alcance se define con la instituci\xF3n."
      },
      {
        question: "\xBFC\xF3mo acceden docentes, alumnos y familias?",
        answer: "Cada instituci\xF3n administra sus usuarios y permisos. Las personas ingresan desde la pantalla de inicio de sesi\xF3n y acceden \xFAnicamente a los m\xF3dulos que les corresponden."
      },
      {
        question: "\xBFLos certificados se pueden verificar?",
        answer: "S\xED. ClassClick contempla certificados con c\xF3digo de verificaci\xF3n p\xFAblica. La emisi\xF3n y las plantillas se configuran con la instituci\xF3n."
      },
      {
        question: "\xBFC\xF3mo se implementa Educativa?",
        answer: "La implementaci\xF3n es acompa\xF1ada: se configura la estructura acad\xE9mica, los usuarios y los circuitos de cobranza junto a la instituci\xF3n. No es un despliegue autom\xE1tico."
      },
      {
        question: "\xBFEn qu\xE9 plataformas est\xE1 disponible ClassClick?",
        answer: "ClassClick est\xE1 disponible en Web, como PWA instalable y mediante su aplicaci\xF3n Android para alumnos y socios. La administraci\xF3n completa se usa desde la Web."
      }
    ],
    relatedFeatures: [
      "gestion-de-cuotas",
      "control-de-asistencia",
      "gestion-documental",
      "comunicaciones",
      "reportes",
      "mercado-pago",
      "inscripciones-y-cupos",
      "carnet-digital"
    ],
    docsSlug: "guia-educativa",
    ctaTitle: "Tu instituci\xF3n educativa puede estar m\xE1s ordenada.",
    ctaDescription: "Solicit\xE1 una prueba guiada y te acompa\xF1amos en la configuraci\xF3n inicial de la instituci\xF3n, comisiones, cuotas y usuarios.",
    homeDescription: "Colegios, institutos, academias y centros de formaci\xF3n."
  },
  fitness: {
    slug: "fitness",
    name: "ClassClick Fitness",
    shortName: "Fitness",
    tagline: "Gimnasios, estudios y centros de entrenamiento",
    seoTitle: "Software para gimnasios y gesti\xF3n de socios | ClassClick",
    seoDescription: "Software para gimnasios y gesti\xF3n de socios. Administr\xE1 membres\xEDas, actividades, horarios, cupos, asistencias, cuotas y pagos en una sola plataforma.",
    eyebrow: "Fitness y gimnasios",
    heroTitleLead: "Socios, membres\xEDas y clases",
    heroTitleAccent: "bajo control",
    heroDescription: "Gestion\xE1 socios, planes, actividades, horarios, cupos, asistencias, cuotas y pagos desde una sola plataforma. Pensada para gimnasios, estudios y centros de entrenamiento que necesitan ordenar su operaci\xF3n diaria.",
    heroFeatures: [
      { icon: Users, label: "Socios" },
      { icon: CreditCard, label: "Membres\xEDas" },
      { icon: CalendarDays, label: "Horarios" },
      { icon: ClipboardCheck, label: "Asistencias" },
      { icon: WalletCards, label: "Cuotas" },
      { icon: Smartphone, label: "Portal del socio" }
    ],
    maturityLabel: "Implementaci\xF3n guiada",
    maturityNote: "M\xF3dulos implementados para socios, membres\xEDas, horarios y cobranza. La puesta en marcha y el alcance se coordinan con la instituci\xF3n; el control de acceso se define seg\xFAn el equipamiento.",
    problems: [
      {
        title: "Membres\xEDas vencidas sin aviso",
        description: "Sin un seguimiento claro, las renovaciones dependen de que alguien recuerde revisar cada caso."
      },
      {
        title: "Clases llenas y cupos dif\xEDciles de controlar",
        description: "Las inscripciones se mezclan entre mensajes, planillas y decisiones de \xFAltimo momento."
      },
      {
        title: "Cobranza con poca visibilidad",
        description: "Cuotas, pagos y comprobantes no siempre reflejan el estado real de cada socio."
      },
      {
        title: "Asistencias sin historial",
        description: "No hay una forma simple de saber qui\xE9n vino, qu\xE9 clase tom\xF3 y c\xF3mo evoluciona su participaci\xF3n."
      },
      {
        title: "Socios que no encuentran su informaci\xF3n",
        description: "Consultar una membres\xEDa o un pago requiere escribirle al equipo administrativo."
      },
      {
        title: "Demasiadas herramientas para poco tiempo",
        description: "El equipo dedica m\xE1s energ\xEDa a ordenar planillas que a acompa\xF1ar a los socios."
      }
    ],
    benefits: [
      {
        icon: CalendarCheck,
        title: "Renovaciones a la vista",
        description: "Cada membres\xEDa tiene estado, vigencia y cuotas asociadas para que el equipo se anticipe."
      },
      {
        icon: Target,
        title: "Cupos y listas de espera",
        description: "Las clases tienen capacidad y una lista de espera para ordenar la demanda."
      },
      {
        icon: Smartphone,
        title: "Autonom\xEDa del socio",
        description: "El socio consulta su membres\xEDa, horarios, asistencias y pagos desde su propio acceso."
      }
    ],
    features: [
      {
        title: "Socios",
        description: "Centraliz\xE1 datos, contacto, estado y v\xEDnculos de cada socio del establecimiento.",
        icon: Users,
        tags: ["Legajos", "Estado", "Contacto"]
      },
      {
        title: "Grupos familiares",
        description: "Vincul\xE1 socios de una misma familia para ordenar la administraci\xF3n y los descuentos.",
        icon: UsersRound,
        tags: ["Familias", "V\xEDnculos", "Descuentos"]
      },
      {
        title: "Planes y membres\xEDas",
        description: "Defin\xED planes, vigencias y condiciones. Gestion\xE1 altas, renovaciones y cambios.",
        icon: CreditCard,
        tags: ["Planes", "Vigencia", "Renovaciones"]
      },
      {
        title: "Modalidades y actividades",
        description: "Organiz\xE1 las actividades del gimnasio y las modalidades que ofrece cada una.",
        icon: Dumbbell,
        tags: ["Actividades", "Modalidades", "Cat\xE1logo"]
      },
      {
        title: "Horarios y calendario",
        description: "Public\xE1 horarios, clases y calendario para el equipo y los socios.",
        icon: CalendarDays,
        tags: ["Clases", "Calendario", "Agenda"]
      },
      {
        title: "Inscripciones y cupos",
        description: "Gestion\xE1 inscripciones a clases y control\xE1 la capacidad de cada horario.",
        icon: ListChecks,
        tags: ["Inscripciones", "Cupos", "Capacidad"]
      },
      {
        title: "Lista de espera",
        description: "Cuando una clase se completa, la lista de espera mantiene el orden de la demanda.",
        icon: ClipboardList,
        tags: ["Espera", "Cupos", "Prioridad"]
      },
      {
        title: "Asistencias",
        description: "Registr\xE1 asistencias y consult\xE1 el historial por socio, actividad o per\xEDodo.",
        icon: ClipboardCheck,
        tags: ["Clases", "Historial", "Reportes"]
      },
      {
        title: "Cuotas y cargos",
        description: "Gener\xE1 cuotas y cargos asociados a cada membres\xEDa con su estado de pago.",
        icon: WalletCards,
        tags: ["Cuotas", "Cargos", "Estado"]
      },
      {
        title: "Pagos y comprobantes",
        description: "Registr\xE1 pagos, revis\xE1 comprobantes y consult\xE1 la situaci\xF3n de cada socio.",
        icon: Receipt,
        tags: ["Pagos", "Comprobantes", "Cobranza"]
      },
      {
        title: "Mercado Pago",
        description: "La instituci\xF3n conecta su cuenta de Mercado Pago para cobrar membres\xEDas y cuotas desde la plataforma.",
        icon: CreditCard,
        tags: ["Checkout", "Conciliaci\xF3n", "Cuenta propia"]
      },
      {
        title: "Documentaci\xF3n",
        description: "Gestion\xE1 documentos y fichas asociadas a la administraci\xF3n de socios.",
        icon: FileText,
        tags: ["Documentos", "Fichas", "Archivos"]
      },
      {
        title: "Portal del socio",
        description: "El socio consulta su membres\xEDa, horarios, asistencias, pagos y credencial.",
        icon: Smartphone,
        tags: ["Membres\xEDa", "Pagos", "Credencial"]
      },
      {
        title: "Reportes y administraci\xF3n",
        description: "Consult\xE1 indicadores de socios, membres\xEDas y cobranza para tomar decisiones.",
        icon: ChartNoAxesCombined,
        tags: ["Indicadores", "Cobranza", "Gesti\xF3n"]
      },
      {
        title: "Control de acceso",
        description: "Valid\xE1 el ingreso de los socios con credencial QR desde la plataforma, seg\xFAn la modalidad que defina la instituci\xF3n.",
        icon: QrCode,
        tags: ["QR", "Ingresos", "Credencial"]
      }
    ],
    flows: [
      {
        title: "Alta de socio y membres\xEDa",
        description: "El socio queda registrado con su plan, vigencia y situaci\xF3n de cobranza.",
        steps: [
          { title: "Alta", description: "Se cargan los datos personales y de contacto." },
          { title: "Plan", description: "Se selecciona el plan y la modalidad contratada." },
          { title: "Cuota", description: "Se genera el cargo inicial y se registra el pago." },
          { title: "Acceso", description: "El socio ya puede consultar su informaci\xF3n y credencial." }
        ]
      },
      {
        title: "Clase, cupo y lista de espera",
        description: "La capacidad de cada clase queda bajo control sin depender de mensajes manuales.",
        steps: [
          { title: "Horario", description: "Se publica la clase con su capacidad y responsable." },
          { title: "Inscripci\xF3n", description: "El socio se inscribe desde su acceso." },
          { title: "Cupo completo", description: "Si no hay lugar, ingresa a la lista de espera." },
          { title: "Asistencia", description: "Se registra la participaci\xF3n y se libera el cupo cuando corresponde." }
        ]
      },
      {
        title: "Renovaci\xF3n y cobranza",
        description: "La administraci\xF3n ve qu\xE9 membres\xEDas est\xE1n por vencer y qu\xE9 cuotas siguen pendientes.",
        steps: [
          { title: "Vencimiento", description: "El sistema muestra las membres\xEDas pr\xF3ximas a vencer." },
          { title: "Cobro", description: "Se registra el pago o se env\xEDa al checkout de Mercado Pago." },
          { title: "Comprobante", description: "Se revisa el comprobante cuando la operaci\xF3n lo requiere." },
          { title: "Renovaci\xF3n", description: "Se actualiza la vigencia y el historial del socio." }
        ]
      }
    ],
    portals: [
      {
        title: "Administraci\xF3n",
        description: "Socios, planes, clases y cobranza en una sola vista.",
        bullets: ["Socios y familias", "Membres\xEDas", "Cuotas y pagos", "Reportes"]
      },
      {
        title: "Equipo del gimnasio",
        description: "Acceso a horarios, cupos y asistencias seg\xFAn permisos.",
        bullets: ["Clases", "Inscripciones", "Asistencias", "Lista de espera"]
      },
      {
        title: "Socios",
        description: "La informaci\xF3n personal y de su membres\xEDa desde el celular.",
        bullets: ["Membres\xEDa", "Horarios", "Asistencias", "Pagos"]
      }
    ],
    screenshotIds: [],
    desktopScreenshotId: "fitness",
    captureNote: "Captura real de la plataforma en un entorno local con datos sint\xE9ticos. Los indicadores y nombres no corresponden a una instituci\xF3n real.",
    faqs: [
      {
        question: "\xBFPuedo gestionar distintos tipos de membres\xEDa?",
        answer: "S\xED. La instituci\xF3n define planes, vigencias y condiciones. El alcance de cada plan y sus m\xF3dulos se confirma durante la prueba."
      },
      {
        question: "\xBFC\xF3mo se controlan los cupos de las clases?",
        answer: "Cada horario tiene capacidad y una lista de espera. Las inscripciones y asistencias quedan registradas para consultar ocupaci\xF3n y participaci\xF3n."
      },
      {
        question: "\xBFEl socio puede pagar desde la plataforma?",
        answer: "S\xED. La instituci\xF3n conecta su cuenta de Mercado Pago y habilita el cobro online de las membres\xEDas y cuotas que correspondan."
      },
      {
        question: "\xBFIncluye control de acceso?",
        answer: "S\xED, con validaci\xF3n de credencial QR desde la plataforma. La modalidad y el equipamiento se definen con la instituci\xF3n."
      },
      {
        question: "\xBFEn qu\xE9 plataformas est\xE1 disponible ClassClick?",
        answer: "ClassClick est\xE1 disponible en Web, como PWA instalable y mediante su aplicaci\xF3n Android para alumnos y socios. La administraci\xF3n completa se usa desde la Web."
      }
    ],
    relatedFeatures: [
      "gestion-de-cuotas",
      "control-de-asistencia",
      "mercado-pago",
      "carnet-digital",
      "inscripciones-y-cupos",
      "control-de-acceso",
      "reportes",
      "comunicaciones"
    ],
    docsSlug: "guia-fitness",
    ctaTitle: "Tu gimnasio puede funcionar con m\xE1s orden.",
    ctaDescription: "Solicit\xE1 una prueba guiada y revisamos juntos socios, planes, horarios, cupos y cobranza.",
    homeDescription: "Gimnasios, estudios y centros de entrenamiento."
  },
  natatorios: {
    slug: "natatorios",
    name: "ClassClick Natatorios",
    shortName: "Natatorios",
    tagline: "Natatorios, escuelas de nataci\xF3n y centros acu\xE1ticos",
    seoTitle: "Software para natatorios y escuelas de nataci\xF3n | ClassClick",
    seoDescription: "Software para natatorios y escuelas de nataci\xF3n. Gestion\xE1 socios, familias, piletas, niveles, cupos, recuperaciones, cuotas y acceso QR/NFC.",
    eyebrow: "Natatorios",
    heroTitleLead: "Piletas, niveles y cupos",
    heroTitleAccent: "en una sola plataforma",
    heroDescription: "Gestion\xE1 socios y grupos familiares, piletas, actividades, niveles, profesores, horarios, cupos, inscripciones, asistencias, recuperaciones, clases de prueba, cuotas y control de acceso.",
    heroFeatures: [
      { icon: Waves, label: "Piletas" },
      { icon: UsersRound, label: "Familias" },
      { icon: Medal, label: "Niveles" },
      { icon: CalendarDays, label: "Horarios" },
      { icon: LifeBuoy, label: "Recuperaciones" },
      { icon: QrCode, label: "Acceso QR/NFC" }
    ],
    maturityLabel: "Implementaci\xF3n guiada",
    maturityNote: "M\xF3dulos implementados para la operaci\xF3n del natatorio. El control de acceso se implementa seg\xFAn el equipamiento disponible; las pol\xEDticas de auditor\xEDa y retenci\xF3n se definen con la instituci\xF3n.",
    problems: [
      {
        title: "Cupos que cambian todo el tiempo",
        description: "Inscripciones, cambios de nivel y recuperaciones modifican la ocupaci\xF3n de cada clase."
      },
      {
        title: "Familias con varios socios",
        description: "Hermanos, responsables y pagos compartidos requieren una vista familiar y no solo individual."
      },
      {
        title: "Recuperaciones dif\xEDciles de seguir",
        description: "Sin un registro claro, las clases perdidas y sus recuperaciones se vuelven un reclamo constante."
      },
      {
        title: "Niveles y evaluaciones sin historial",
        description: "El progreso de cada alumno depende de la memoria del profesor o de planillas aisladas."
      },
      {
        title: "Acceso al natatorio sin control",
        description: "Validar qui\xE9n puede ingresar y con qu\xE9 credencial es complejo cuando hay varias actividades."
      },
      {
        title: "Clases de prueba sin seguimiento",
        description: "Las consultas de nuevos alumnos se pierden si no hay un circuito de prueba y conversi\xF3n."
      }
    ],
    benefits: [
      {
        icon: Waves,
        title: "Operaci\xF3n acu\xE1tica ordenada",
        description: "Piletas, actividades, niveles, horarios y cupos comparten la misma estructura."
      },
      {
        icon: LifeBuoy,
        title: "Recuperaciones trazables",
        description: "Cada clase perdida y su recuperaci\xF3n quedan registradas para el equipo y la familia."
      },
      {
        icon: ShieldCheck,
        title: "Acceso con credencial",
        description: "La validaci\xF3n de ingresos por QR/NFC se integra seg\xFAn el equipamiento disponible."
      }
    ],
    features: [
      {
        title: "Socios y grupos familiares",
        description: "Gestion\xE1 socios individuales y grupos familiares con sus v\xEDnculos y responsables.",
        icon: UsersRound,
        tags: ["Socios", "Familias", "Responsables"]
      },
      {
        title: "Piletas y espacios",
        description: "Defin\xED piletas, sectores y espacios f\xEDsicos para organizar la operaci\xF3n.",
        icon: Waves,
        tags: ["Piletas", "Sectores", "Capacidad"]
      },
      {
        title: "Actividades y niveles",
        description: "Organiz\xE1 actividades, niveles y criterios de progresi\xF3n de cada alumno.",
        icon: Medal,
        tags: ["Actividades", "Niveles", "Progresi\xF3n"]
      },
      {
        title: "Profesores e instructores",
        description: "Asign\xE1 instructores a horarios y actividades, con acceso a su espacio de trabajo.",
        icon: UserCheck,
        tags: ["Instructores", "Asignaci\xF3n", "Portal"]
      },
      {
        title: "Horarios y calendario",
        description: "Public\xE1 horarios y un calendario operativo para el equipo y las familias.",
        icon: CalendarDays,
        tags: ["Horarios", "Calendario", "Clases"]
      },
      {
        title: "Cupos y sobrecupos",
        description: "Control\xE1 la capacidad de cada clase y los ajustes puntuales de ocupaci\xF3n.",
        icon: ListChecks,
        tags: ["Cupos", "Capacidad", "Ajustes"]
      },
      {
        title: "Inscripciones y contratos",
        description: "Gestion\xE1 inscripciones y contratos con su vigencia y condiciones.",
        icon: ClipboardList,
        tags: ["Inscripciones", "Contratos", "Vigencia"]
      },
      {
        title: "Planes y facturaci\xF3n",
        description: "Defin\xED planes, cuotas y condiciones de facturaci\xF3n para cada actividad.",
        icon: CreditCard,
        tags: ["Planes", "Cuotas", "Facturaci\xF3n"]
      },
      {
        title: "Cuotas, descuentos y saldos",
        description: "Administr\xE1 cuotas, descuentos, saldos y deuda con una vista financiera clara.",
        icon: WalletCards,
        tags: ["Cuotas", "Descuentos", "Saldos"]
      },
      {
        title: "Pagos y comprobantes",
        description: "Registr\xE1 pagos, revis\xE1 comprobantes y concili\xE1 la cobranza de cada familia.",
        icon: Receipt,
        tags: ["Pagos", "Comprobantes", "Conciliaci\xF3n"]
      },
      {
        title: "Mercado Pago",
        description: "La instituci\xF3n conecta su cuenta de Mercado Pago para cobrar cuotas y contratos desde la plataforma.",
        icon: CreditCard,
        tags: ["Checkout", "Conciliaci\xF3n", "Cuenta propia"]
      },
      {
        title: "Asistencias",
        description: "Registr\xE1 asistencias por clase y consult\xE1 el historial de cada socio.",
        icon: ClipboardCheck,
        tags: ["Clases", "Historial", "Reportes"]
      },
      {
        title: "Recuperaciones",
        description: "Gestion\xE1 clases perdidas y recuperaciones con sus reglas y estados.",
        icon: LifeBuoy,
        tags: ["Recuperaciones", "Reglas", "Estados"]
      },
      {
        title: "Clases de prueba",
        description: "Recib\xED solicitudes de clase de prueba y segu\xED el circuito de conversi\xF3n.",
        icon: Target,
        tags: ["Prueba", "Solicitudes", "Seguimiento"]
      },
      {
        title: "Evaluaciones y niveles",
        description: "Registr\xE1 evaluaciones y cambios de nivel con el historial del alumno.",
        icon: Award,
        tags: ["Evaluaciones", "Niveles", "Historial"]
      },
      {
        title: "Control QR/NFC",
        description: "Valid\xE1 credenciales QR y, con el hardware compatible, NFC. El registro de ingresos queda asociado a cada socio.",
        icon: QrCode,
        tags: ["QR", "NFC", "Ingresos"]
      },
      {
        title: "Nataci\xF3n libre",
        description: "Gestion\xE1 disponibilidad, reservas y pol\xEDticas de capacidad para nataci\xF3n libre.",
        icon: Waves,
        tags: ["Disponibilidad", "Reservas", "Pol\xEDticas"]
      },
      {
        title: "Reportes y auditor\xEDa",
        description: "Consult\xE1 reportes operativos y el historial de acciones administrativas.",
        icon: ChartNoAxesCombined,
        tags: ["Reportes", "Auditor\xEDa", "Exportaci\xF3n"]
      },
      {
        title: "Portales de socio e instructor",
        description: "Cada rol accede a su informaci\xF3n, clases y credencial desde su propio espacio.",
        icon: Smartphone,
        tags: ["Socio", "Instructor", "Credencial"]
      }
    ],
    flows: [
      {
        title: "Inscripci\xF3n con cupo controlado",
        description: "La familia elige actividad y horario; la instituci\xF3n conserva el control de capacidad.",
        steps: [
          { title: "Consulta", description: "La familia conoce actividades, niveles y horarios." },
          { title: "Inscripci\xF3n", description: "Se registra el socio y se asigna al horario." },
          { title: "Contrato", description: "Se define el plan y las condiciones de la actividad." },
          { title: "Cobro", description: "Se genera la cuota y se registra el medio de pago." }
        ]
      },
      {
        title: "Clase de prueba, evaluaci\xF3n y nivel",
        description: "El nuevo alumno tiene un circuito claro desde la primera clase hasta su nivel asignado.",
        steps: [
          { title: "Solicitud", description: "La familia solicita una clase de prueba desde la p\xE1gina p\xFAblica." },
          { title: "Prueba", description: "El instructor registra la participaci\xF3n y su observaci\xF3n." },
          { title: "Evaluaci\xF3n", description: "Se eval\xFAa el nivel inicial y se define la ubicaci\xF3n." },
          { title: "Inscripci\xF3n", description: "Si decide continuar, se crea la inscripci\xF3n y la cuota." }
        ]
      },
      {
        title: "Acceso y recuperaciones",
        description: "El ingreso y las clases recuperadas quedan registrados para evitar reclamos sin respaldo.",
        steps: [
          { title: "Credencial", description: "El socio presenta su credencial QR/NFC." },
          { title: "Validaci\xF3n", description: "El operador valida el ingreso y el estado de la membres\xEDa." },
          { title: "Recuperaci\xF3n", description: "Se registra la clase perdida y se asigna una recuperaci\xF3n." },
          { title: "Historial", description: "Familia e instituci\xF3n consultan el registro actualizado." }
        ]
      }
    ],
    portals: [
      {
        title: "Administraci\xF3n",
        description: "La operaci\xF3n completa del natatorio en una sola vista.",
        bullets: ["Socios y familias", "Piletas y horarios", "Cuotas y pagos", "Reportes"]
      },
      {
        title: "Profesores e instructores",
        description: "El espacio de trabajo para clases, asistencias y evaluaciones.",
        bullets: ["Mis clases", "Asistencias", "Evaluaciones", "Recuperaciones"]
      },
      {
        title: "Socios y familias",
        description: "La informaci\xF3n de cada socio y su grupo familiar.",
        bullets: ["Inscripciones", "Horarios", "Cuotas", "Credencial"]
      },
      {
        title: "Recepci\xF3n y acceso",
        description: "Validaci\xF3n de ingresos y consulta de credenciales.",
        bullets: ["Validar QR/NFC", "Estado del socio", "Registro de ingresos"]
      }
    ],
    screenshotIds: [],
    desktopScreenshotId: "natatorios",
    captureNote: "Captura real de la plataforma en un entorno local con datos sint\xE9ticos. Los indicadores y nombres no corresponden a una instituci\xF3n real.",
    faqs: [
      {
        question: "\xBFPuedo gestionar familias con varios socios?",
        answer: "S\xED. La plataforma contempla grupos familiares, v\xEDnculos y responsables, adem\xE1s de la administraci\xF3n individual de cada socio."
      },
      {
        question: "\xBFC\xF3mo funcionan las recuperaciones?",
        answer: "La instituci\xF3n define sus reglas. ClassClick permite registrar clases perdidas, asignar recuperaciones y consultar el historial del socio."
      },
      {
        question: "\xBFEl control de acceso QR/NFC est\xE1 incluido?",
        answer: "S\xED. La validaci\xF3n de credenciales QR est\xE1 disponible; NFC requiere hardware compatible. La modalidad se define con la instituci\xF3n durante la implementaci\xF3n."
      },
      {
        question: "\xBFSe pueden recibir clases de prueba?",
        answer: "S\xED. Existe un circuito de clases de prueba con solicitud y seguimiento. La p\xE1gina p\xFAblica de prueba se habilita por instituci\xF3n."
      },
      {
        question: "\xBFMercado Pago est\xE1 operativo?",
        answer: "S\xED. La instituci\xF3n conecta su cuenta de Mercado Pago para cobrar cuotas y contratos desde la plataforma."
      },
      {
        question: "\xBFEn qu\xE9 plataformas est\xE1 disponible ClassClick?",
        answer: "ClassClick est\xE1 disponible en Web, como PWA instalable y mediante su aplicaci\xF3n Android para alumnos y socios. La administraci\xF3n completa y la operaci\xF3n del natatorio se usan desde la Web."
      }
    ],
    relatedFeatures: [
      "gestion-de-cuotas",
      "control-de-asistencia",
      "control-de-acceso",
      "carnet-digital",
      "inscripciones-y-cupos",
      "mercado-pago",
      "gestion-documental",
      "reportes"
    ],
    docsSlug: "guia-natatorios",
    ctaTitle: "Tu natatorio puede operar con m\xE1s claridad.",
    ctaDescription: "Solicit\xE1 una prueba guiada y revisamos juntos socios, familias, piletas, niveles, cupos y cobranza.",
    homeDescription: "Natatorios, escuelas de nataci\xF3n y centros acu\xE1ticos."
  }
};
var verticalList = [
  verticals.deportiva,
  verticals.educativa,
  verticals.fitness,
  verticals.natatorios
];
function getVertical(slug) {
  return verticalList.find((vertical) => vertical.slug === slug);
}
var comparisonRows = [
  {
    capability: "Alumnos y socios",
    deportiva: "S\xED",
    educativa: "S\xED",
    fitness: "S\xED",
    natatorios: "S\xED"
  },
  {
    capability: "Familias y responsables",
    deportiva: "S\xED",
    educativa: "S\xED",
    fitness: "Grupos familiares",
    natatorios: "Grupos familiares"
  },
  {
    capability: "Cursos, comisiones o actividades",
    deportiva: "Cursos y categor\xEDas",
    educativa: "Formaciones y comisiones",
    fitness: "Actividades y modalidades",
    natatorios: "Actividades y niveles"
  },
  {
    capability: "Asistencias",
    deportiva: "S\xED, con QR",
    educativa: "S\xED",
    fitness: "S\xED",
    natatorios: "S\xED"
  },
  {
    capability: "Calificaciones y evaluaciones",
    deportiva: "\u2014",
    educativa: "S\xED",
    fitness: "\u2014",
    natatorios: "Evaluaciones de nivel"
  },
  {
    capability: "Cuotas y pagos",
    deportiva: "S\xED",
    educativa: "S\xED",
    fitness: "S\xED",
    natatorios: "S\xED"
  },
  {
    capability: "Mercado Pago",
    deportiva: "S\xED, cuenta de la instituci\xF3n",
    educativa: "S\xED, cuenta de la instituci\xF3n",
    fitness: "S\xED, cuenta de la instituci\xF3n",
    natatorios: "S\xED, cuenta de la instituci\xF3n"
  },
  {
    capability: "Documentaci\xF3n",
    deportiva: "S\xED",
    educativa: "S\xED",
    fitness: "S\xED",
    natatorios: "S\xED"
  },
  {
    capability: "Carnet o credencial digital",
    deportiva: "Credencial del alumno",
    educativa: "Credencial y certificados",
    fitness: "Credencial del socio",
    natatorios: "Credencial QR/NFC"
  },
  {
    capability: "Control de acceso",
    deportiva: "Consultar (eventos)",
    educativa: "Consultar",
    fitness: "QR",
    natatorios: "QR/NFC"
  },
  {
    capability: "Indumentaria",
    deportiva: "S\xED",
    educativa: "\u2014",
    fitness: "\u2014",
    natatorios: "\u2014"
  },
  {
    capability: "Partidos y torneos",
    deportiva: "S\xED",
    educativa: "\u2014",
    fitness: "\u2014",
    natatorios: "\u2014"
  },
  {
    capability: "Biblioteca y materiales",
    deportiva: "Materiales de curso",
    educativa: "S\xED",
    fitness: "\u2014",
    natatorios: "\u2014"
  },
  {
    capability: "Recuperaciones",
    deportiva: "Clases y actividades",
    educativa: "\u2014",
    fitness: "\u2014",
    natatorios: "S\xED"
  },
  {
    capability: "Clases de prueba",
    deportiva: "Eventos y actividades",
    educativa: "Inscripciones",
    fitness: "\u2014",
    natatorios: "S\xED"
  },
  {
    capability: "Comunicaciones",
    deportiva: "S\xED",
    educativa: "S\xED",
    fitness: "S\xED",
    natatorios: "S\xED"
  },
  {
    capability: "Inscripciones y cupos",
    deportiva: "Cursos y eventos",
    educativa: "Inscripciones y comisiones",
    fitness: "Clases y cupos",
    natatorios: "Inscripciones y cupos"
  },
  {
    capability: "Plataformas",
    deportiva: "Web, PWA y Android",
    educativa: "Web, PWA y Android",
    fitness: "Web, PWA y Android",
    natatorios: "Web y PWA"
  },
  {
    capability: "Reportes",
    deportiva: "S\xED",
    educativa: "S\xED",
    fitness: "S\xED",
    natatorios: "S\xED"
  }
];
export {
  comparisonRows,
  getVertical,
  verticalList,
  verticals
};
