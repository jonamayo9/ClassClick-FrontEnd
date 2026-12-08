import {
  Award,
  BadgeCheck,
  CalendarCheck,
  CalendarDays,
  ChartNoAxesCombined,
  ClipboardCheck,
  ClipboardList,
  CreditCard,
  Dumbbell,
  FileCheck2,
  FileText,
  GraduationCap,
  Landmark,
  Layers,
  LifeBuoy,
  ListChecks,
  Medal,
  MessagesSquare,
  QrCode,
  Receipt,
  ShieldCheck,
  Shirt,
  Smartphone,
  Sparkles,
  Target,
  Ticket,
  Trophy,
  UserCheck,
  Users,
  UsersRound,
  WalletCards,
  Waves,
  type LucideIcon,
} from 'lucide-react'
import type { DesktopScreenshotId, FeatureStatus, ProductScreenshot, VerticalSlug } from './site'

export interface VerticalFeature {
  title: string
  description: string
  icon: LucideIcon
  tags?: string[]
  status?: FeatureStatus
}

export interface VerticalFlow {
  title: string
  description: string
  steps: { title: string; description: string }[]
}

export interface VerticalPortal {
  title: string
  description: string
  bullets: string[]
}

export interface VerticalContent {
  slug: VerticalSlug
  name: string
  shortName: string
  tagline: string
  seoTitle: string
  seoDescription: string
  eyebrow: string
  heroTitleLead: string
  heroTitleAccent: string
  heroDescription: string
  heroFeatures: { icon: LucideIcon; label: string }[]
  maturityLabel: string
  maturityNote: string
  problems: { title: string; description: string }[]
  benefits: { icon: LucideIcon; title: string; description: string }[]
  features: VerticalFeature[]
  flows: VerticalFlow[]
  portals: VerticalPortal[]
  screenshotIds: ProductScreenshot['id'][]
  desktopScreenshotId?: DesktopScreenshotId
  captureNote?: string
  faqs: { question: string; answer: string }[]
  relatedFeatures: string[]
  docsSlug: string
  ctaTitle: string
  ctaDescription: string
  homeDescription: string
}

export const verticals: Record<VerticalSlug, VerticalContent> = {
  deportiva: {
    slug: 'deportiva',
    name: 'ClassClick Deportiva',
    shortName: 'Deportiva',
    tagline: 'Clubes, escuelas y academias deportivas',
    seoTitle: 'Software para clubes y escuelas deportivas | ClassClick',
    seoDescription:
      'Software para clubes y escuelas deportivas. Gestioná alumnos, cursos, asistencias, cuotas, documentación, carnet, indumentaria y partidos en una sola plataforma.',
    eyebrow: 'Deportiva',
    heroTitleLead: 'La gestión de tu club,',
    heroTitleAccent: 'ordenada de punta a punta',
    heroDescription:
      'Alumnos, cursos, cuotas, asistencias, documentación, indumentaria, eventos y partidos en una plataforma pensada para el día a día de clubes, escuelas y academias deportivas.',
    heroFeatures: [
      { icon: UsersRound, label: 'Alumnos' },
      { icon: Dumbbell, label: 'Cursos' },
      { icon: WalletCards, label: 'Cuotas' },
      { icon: ClipboardCheck, label: 'Asistencias' },
      { icon: Shirt, label: 'Indumentaria' },
      { icon: Trophy, label: 'Partidos' },
    ],
    maturityLabel: 'Base de gestión deportiva',
    maturityNote:
      'Es la solución con mayor recorrido dentro de ClassClick. El alcance final de módulos, permisos y medios de pago se ajusta a cada institución durante la implementación.',
    problems: [
      {
        title: 'Planillas separadas para cada cosa',
        description:
          'Alumnos en un archivo, cuotas en otro y asistencias en papel. La información se duplica y cuesta encontrar respuestas.',
      },
      {
        title: 'Cobranza difícil de seguir',
        description:
          'Vencimientos, pagos parciales, comprobantes y deudas conviven sin una vista clara para administración.',
      },
      {
        title: 'Familias que preguntan todo por WhatsApp',
        description:
          'Sin un canal ordenado, cada novedad, cuota o evento genera mensajes repetidos al equipo.',
      },
      {
        title: 'Documentación dispersa',
        description:
          'Fichas, autorizaciones y documentación de alumnos quedan en carpetas o correos difíciles de auditar.',
      },
      {
        title: 'Indumentaria sin trazabilidad',
        description:
          'Pedidos, talles, pagos y entregas se gestionan de memoria o en conversaciones sueltas.',
      },
      {
        title: 'Partidos y convocatorias sin historial',
        description:
          'La información del equipo se pierde entre mensajes y no queda disponible para la siguiente fecha.',
      },
    ],
    benefits: [
      {
        icon: Layers,
        title: 'Una sola fuente de información',
        description:
          'Alumnos, familias, cursos, cuotas y documentación comparten la misma estructura de datos.',
      },
      {
        icon: Receipt,
        title: 'Cobranza con contexto',
        description:
          'Cada cuota se conecta con el alumno, su curso y su historial de pagos y comprobantes.',
      },
      {
        icon: MessagesSquare,
        title: 'Comunidad conectada',
        description:
          'Novedades, notificaciones y accesos para que alumnos y familias encuentren lo importante sin depender del boca a boca.',
      },
    ],
    features: [
      {
        title: 'Alumnos y socios',
        description:
          'Centralizá datos personales, contacto, documentación y situación de cada alumno o socio.',
        icon: UsersRound,
        tags: ['Legajos', 'Contacto', 'Estado'],
      },
      {
        title: 'Familias y hermanos',
        description:
          'Vinculá responsables, hermanos y descuentos familiares para evitar cargas duplicadas.',
        icon: Users,
        tags: ['Responsables', 'Hermanos', 'Descuentos'],
      },
      {
        title: 'Cursos y profesores',
        description:
          'Organizá cursos, categorías, horarios, cupos y responsables de cada actividad.',
        icon: Dumbbell,
        tags: ['Categorías', 'Horarios', 'Profesores'],
      },
      {
        title: 'Asistencias y QR',
        description:
          'Registrá asistencias desde la plataforma o mediante QR y consultá el historial por curso.',
        icon: ClipboardCheck,
        tags: ['Manual', 'QR', 'Historial'],
      },
      {
        title: 'Cuotas y cobranza',
        description:
          'Definí cuotas, vencimientos, becas y descuentos. Revisá pagos, deudas y comprobantes.',
        icon: WalletCards,
        tags: ['Cuotas', 'Becas', 'Comprobantes'],
      },
      {
        title: 'Mercado Pago',
        description:
          'La institución conecta su cuenta de Mercado Pago para que los alumnos paguen sus cuotas desde la plataforma.',
        icon: CreditCard,
        tags: ['Checkout', 'Conciliación', 'Cuenta propia'],
      },
      {
        title: 'Documentación y legajos',
        description:
          'Gestioná tipos de documento, solicitudes, revisiones y archivos asociados a cada alumno.',
        icon: FileText,
        tags: ['Solicitudes', 'Revisión', 'Archivos'],
      },
      {
        title: 'Carnet digital',
        description:
          'El alumno accede a su credencial desde el celular, con los datos y el código de identificación.',
        icon: BadgeCheck,
        tags: ['Credencial', 'QR', 'Móvil'],
      },
      {
        title: 'Indumentaria',
        description:
          'Publicá el catálogo, controlá stock y seguí pedidos, comprobantes y entregas.',
        icon: Shirt,
        tags: ['Catálogo', 'Stock', 'Pedidos'],
      },
      {
        title: 'Eventos y accesos',
        description:
          'Publicá eventos, gestioná inscripciones y validá el ingreso con QR.',
        icon: Ticket,
        tags: ['Inscripciones', 'Check-in', 'Operadores'],
      },
      {
        title: 'Partidos y torneos',
        description:
          'Organizá convocatorias, alineaciones, resultados, posiciones y estadísticas.',
        icon: Trophy,
        tags: ['Convocatorias', 'Resultados', 'Estadísticas'],
      },
      {
        title: 'Comunicaciones',
        description:
          'Publicá novedades y enviá notificaciones a los usuarios de la institución.',
        icon: MessagesSquare,
        tags: ['Novedades', 'Push', 'Historial'],
      },
      {
        title: 'Sponsors y página pública',
        description:
          'Mostrá sponsors y una página institucional con actividades, galería y contacto.',
        icon: Sparkles,
        tags: ['Sponsors', 'Landing', 'Contacto'],
      },
      {
        title: 'Reportes',
        description:
          'Consultá reportes de cobranza y gestión, con exportaciones para el equipo administrativo.',
        icon: ChartNoAxesCombined,
        tags: ['Cobranza', 'Exportación', 'Indicadores'],
      },
    ],
    flows: [
      {
        title: 'De la inscripción al carnet digital',
        description:
          'Un circuito único para dar de alta al alumno, ubicarlo en su curso y dejarlo operativo.',
        steps: [
          { title: 'Alta del alumno', description: 'Se cargan datos, responsable y documentación inicial.' },
          { title: 'Asignación al curso', description: 'Se define categoría, horario y profesor responsable.' },
          { title: 'Cuota y estado', description: 'Se generan las cuotas y se registra el medio de pago.' },
          { title: 'Credencial', description: 'El alumno accede a su carnet digital desde el celular.' },
        ],
      },
      {
        title: 'Cobranza sin perseguir comprobantes',
        description:
          'La administración ve qué se cobró, qué está pendiente y qué necesita revisión.',
        steps: [
          { title: 'Definición de cuotas', description: 'Precios, vencimientos, becas y descuentos por institución.' },
          { title: 'Registro de pagos', description: 'Pagos manuales, comprobantes o checkout de Mercado Pago.' },
          { title: 'Revisión', description: 'El equipo aprueba o rechaza comprobantes con trazabilidad.' },
          { title: 'Reporte', description: 'Se consulta la cobranza y se exporta la información necesaria.' },
        ],
      },
      {
        title: 'Día de partido',
        description:
          'La información del equipo queda disponible antes, durante y después del encuentro.',
        steps: [
          { title: 'Convocatoria', description: 'Se seleccionan jugadores y se comunica la citación.' },
          { title: 'Alineación', description: 'Se define la formación y se registra el plantel.' },
          { title: 'Resultado', description: 'Se cargan goles, tarjetas y observaciones del partido.' },
          { title: 'Historial', description: 'El cuerpo técnico consulta resultados y estadísticas.' },
        ],
      },
    ],
    portals: [
      {
        title: 'Administración',
        description: 'La vista completa de la institución para ordenar la operación diaria.',
        bullets: ['Alumnos y familias', 'Cuotas y comprobantes', 'Documentación', 'Reportes'],
      },
      {
        title: 'Profesores y entrenadores',
        description: 'Acceso a los cursos asignados y a las tareas del día.',
        bullets: ['Mis cursos', 'Tomar asistencia', 'Escanear QR', 'Materiales'],
      },
      {
        title: 'Alumnos y familias',
        description: 'La información personal y las novedades desde el celular.',
        bullets: ['Carnet digital', 'Cuotas y pagos', 'Novedades', 'Documentos'],
      },
      {
        title: 'Operadores de acceso',
        description: 'Herramientas para eventos y validación de ingresos.',
        bullets: ['Eventos asignados', 'Check-in QR', 'Reporte de ingresos'],
      },
    ],
    screenshotIds: ['cobranza', 'docente', 'alumno'],
    faqs: [
      {
        question: '¿Cómo organizo alumnos, cursos y profesores?',
        answer:
          'Solicitás la prueba y coordinamos el alta de la institución. Después definís cursos, categorías, alumnos, profesores y usuarios iniciales con acompañamiento del equipo.',
      },
      {
        question: '¿Puedo gestionar cuotas, eventos e indumentaria?',
        answer:
          'Sí. ClassClick permite administrar cuotas y comprobantes, publicar eventos con control de acceso por QR y organizar el catálogo de indumentaria con pedidos y entregas. El alcance se confirma según el plan.',
      },
      {
        question: '¿Cómo funciona la asistencia por QR?',
        answer:
          'La institución define las actividades y sus responsables. Las asistencias se registran desde la plataforma y pueden validarse mediante QR, dejando el historial disponible.',
      },
      {
        question: '¿Mercado Pago está incluido?',
        answer:
          'Sí. La institución conecta su cuenta de Mercado Pago y habilita el checkout para las cuotas que correspondan.',
      },
      {
        question: '¿En qué plataformas está disponible ClassClick?',
        answer:
          'ClassClick está disponible en Web, como PWA instalable y mediante su aplicación Android para alumnos y socios. La administración completa se usa desde la Web.',
      },
    ],
    relatedFeatures: [
      'gestion-de-cuotas',
      'control-de-asistencia',
      'gestion-documental',
      'carnet-digital',
      'control-de-acceso',
      'comunicaciones',
      'reportes',
      'mercado-pago',
    ],
    docsSlug: 'guia-deportiva',
    ctaTitle: 'Tu club puede estar más ordenado.',
    ctaDescription:
      'Solicitá una prueba guiada y te acompañamos en la configuración inicial de tu institución, cursos, cuotas y usuarios.',
    homeDescription: 'Clubes, escuelas y academias deportivas.',
  },

  educativa: {
    slug: 'educativa',
    name: 'ClassClick Educativa',
    shortName: 'Educativa',
    tagline: 'Colegios, institutos y centros de formación',
    seoTitle: 'Software de gestión educativa | ClassClick',
    seoDescription:
      'Software de gestión educativa para colegios e institutos. Organizá alumnos, comisiones, asistencias, calificaciones, documentación, certificados y finanzas.',
    eyebrow: 'Educativa',
    heroTitleLead: 'Toda la gestión académica,',
    heroTitleAccent: 'en un solo lugar',
    heroDescription:
      'Instituciones y sedes, alumnos y familias, docentes, comisiones, asistencias, calificaciones, documentación, certificados y finanzas en una plataforma pensada para la vida académica.',
    heroFeatures: [
      { icon: UsersRound, label: 'Alumnos' },
      { icon: GraduationCap, label: 'Comisiones' },
      { icon: ClipboardCheck, label: 'Asistencias' },
      { icon: Award, label: 'Calificaciones' },
      { icon: FileText, label: 'Documentación' },
      { icon: ChartNoAxesCombined, label: 'Reportes' },
    ],
    maturityLabel: 'Implementación guiada',
    maturityNote:
      'Solución preparada para implementación acompañada. La puesta en marcha, las migraciones y los permisos se coordinan con la institución. No se presenta como un despliegue automático.',
    problems: [
      {
        title: 'Información académica repartida',
        description:
          'Planes, comisiones, notas y asistencias viven en planillas distintas y no siempre coinciden.',
      },
      {
        title: 'Familias sin visibilidad',
        description:
          'Las consultas sobre asistencia, notas, cuotas o documentación terminan en el equipo administrativo.',
      },
      {
        title: 'Documentación y trámites manuales',
        description:
          'Solicitudes, autorizaciones y certificados requieren seguimiento uno por uno.',
      },
      {
        title: 'Cierre de cursada complejo',
        description:
          'La trayectoria, las promociones y los certificados se reconstruyen al final del ciclo.',
      },
      {
        title: 'Finanzas desconectadas de lo académico',
        description:
          'Las cuotas no siempre reflejan la situación real de cada alumno y su comisión.',
      },
      {
        title: 'Demasiados canales de comunicación',
        description:
          'Novedades, mensajes y documentos se dispersan entre correo, grupos y papeles.',
      },
    ],
    benefits: [
      {
        icon: GraduationCap,
        title: 'Trayectoria visible',
        description:
          'La información académica de cada alumno se organiza por ciclo, comisión y estado.',
      },
      {
        icon: FileCheck2,
        title: 'Menos trámites repetidos',
        description:
          'Documentación, solicitudes y certificados se gestionan con un flujo identificable.',
      },
      {
        icon: MessagesSquare,
        title: 'Familias y docentes informados',
        description:
          'Cada rol accede a lo que necesita sin depender del mismo canal de mensajes.',
      },
    ],
    features: [
      {
        title: 'Instituciones y sedes',
        description:
          'Configurá la estructura de la institución, sus sedes y los permisos de cada equipo.',
        icon: Landmark,
        tags: ['Sedes', 'Permisos', 'Estructura'],
      },
      {
        title: 'Alumnos y responsables',
        description:
          'Centralizá legajos, datos de contacto, responsables, autorizaciones y vínculos familiares.',
        icon: UsersRound,
        tags: ['Legajos', 'Familias', 'Autorizaciones'],
      },
      {
        title: 'Docentes y staff',
        description:
          'Administrá docentes, equipos de gestión y el acceso de cada rol a sus módulos.',
        icon: UserCheck,
        tags: ['Docentes', 'Staff', 'Roles'],
      },
      {
        title: 'Formaciones y comisiones',
        description:
          'Organizá formaciones, comisiones, horarios, cupos y responsables académicos.',
        icon: GraduationCap,
        tags: ['Comisiones', 'Horarios', 'Cupos'],
      },
      {
        title: 'Materias y planes de estudio',
        description:
          'Definí estructuras académicas, materias, planes y ciclos de cursada.',
        icon: Layers,
        tags: ['Materias', 'Planes', 'Ciclos'],
      },
      {
        title: 'Calendario académico',
        description:
          'Publicá fechas, eventos y calendarios para la institución, docentes y estudiantes.',
        icon: CalendarDays,
        tags: ['Calendario', 'Eventos', 'Fechas'],
      },
      {
        title: 'Asistencias',
        description:
          'Registrá asistencias por comisión y consultá reportes por alumno o curso.',
        icon: ClipboardCheck,
        tags: ['Comisiones', 'Reportes', 'Docentes'],
      },
      {
        title: 'Calificaciones y evaluaciones',
        description:
          'Cargá evaluaciones y calificaciones, con seguimiento académico por estudiante.',
        icon: Award,
        tags: ['Notas', 'Evaluaciones', 'Seguimiento'],
      },
      {
        title: 'Exámenes',
        description:
          'Organizá mesas, exámenes y resultados dentro del ciclo académico.',
        icon: ListChecks,
        tags: ['Mesas', 'Resultados', 'Ciclo'],
      },
      {
        title: 'Biblioteca y materiales',
        description:
          'Compartí materiales y recursos de estudio con docentes y estudiantes.',
        icon: FileText,
        tags: ['Materiales', 'Biblioteca', 'Recursos'],
      },
      {
        title: 'Tareas y entregas',
        description:
          'Publicá tareas y permití que los estudiantes registren sus entregas.',
        icon: ClipboardList,
        tags: ['Tareas', 'Entregas', 'Seguimiento'],
      },
      {
        title: 'Documentación y trámites',
        description:
          'Gestioná solicitudes, documentación y trámites con estados y responsables.',
        icon: FileCheck2,
        tags: ['Trámites', 'Solicitudes', 'Estados'],
      },
      {
        title: 'Certificados con QR',
        description:
          'Emití certificados y verificá su autenticidad mediante un código público.',
        icon: QrCode,
        tags: ['Certificados', 'QR', 'Validación'],
      },
      {
        title: 'Comunicaciones',
        description:
          'Enviá mensajes y novedades a los distintos roles de la institución.',
        icon: MessagesSquare,
        tags: ['Mensajes', 'Novedades', 'Roles'],
      },
      {
        title: 'Finanzas y pagos',
        description:
          'Definí cuotas, becas y medios de pago, y revisá pagos y comprobantes.',
        icon: WalletCards,
        tags: ['Cuotas', 'Becas', 'Pagos'],
      },
      {
        title: 'Trayectoria académica',
        description:
          'Consultá el recorrido del alumno, sus promociones y su situación de graduación.',
        icon: ChartNoAxesCombined,
        tags: ['Trayectoria', 'Graduados', 'Historial'],
      },
    ],
    flows: [
      {
        title: 'De la admisión al legajo',
        description:
          'La institución incorpora al alumno con su familia, documentación y situación inicial.',
        steps: [
          { title: 'Inscripción', description: 'Se registran los datos del alumno y sus responsables.' },
          { title: 'Documentación', description: 'Se solicitan y revisan los documentos requeridos.' },
          { title: 'Asignación', description: 'Se ubica al alumno en la formación y comisión correspondiente.' },
          { title: 'Legajo', description: 'La información queda disponible para el equipo autorizado.' },
        ],
      },
      {
        title: 'Ciclo académico completo',
        description:
          'Asistencia, evaluación y certificación comparten la misma estructura académica.',
        steps: [
          { title: 'Comisión', description: 'Docentes, horarios y materias quedan definidos.' },
          { title: 'Asistencias', description: 'Se registran por clase y se consultan reportes.' },
          { title: 'Evaluaciones', description: 'Se cargan notas y se sigue la situación de cada alumno.' },
          { title: 'Certificado', description: 'Se emite el certificado con verificación por QR.' },
        ],
      },
      {
        title: 'Familia informada y al día',
        description:
          'El portal de familias reúne lo académico y lo administrativo sin mezclar canales.',
        steps: [
          { title: 'Acceso', description: 'Cada familia ingresa con sus credenciales.' },
          { title: 'Consulta', description: 'Ve la situación de sus hijos, novedades y documentación.' },
          { title: 'Pago', description: 'Consulta cuotas y paga online o registra el pago según el medio habilitado.' },
          { title: 'Seguimiento', description: 'El equipo administrativo ve el estado de cada cuenta.' },
        ],
      },
    ],
    portals: [
      {
        title: 'Administración y gestión',
        description: 'La vista completa para coordinar la institución y sus sedes.',
        bullets: ['Alumnos y familias', 'Comisiones y materias', 'Finanzas', 'Auditoría'],
      },
      {
        title: 'Docentes',
        description: 'El espacio de trabajo para la cursada y el seguimiento.',
        bullets: ['Mis comisiones', 'Asistencias', 'Calificaciones', 'Materiales'],
      },
      {
        title: 'Estudiantes',
        description: 'La información académica y administrativa del estudiante.',
        bullets: ['Formaciones', 'Calificaciones', 'Tareas', 'Certificados'],
      },
      {
        title: 'Familias',
        description: 'El acceso de responsables a la información de sus hijos.',
        bullets: ['Situación académica', 'Documentación', 'Pagos', 'Autorizaciones'],
      },
    ],
    screenshotIds: [],
    captureNote:
      'Las capturas de Educativa se muestran durante la demo guiada para reflejar la configuración real de cada institución. No publicamos pantallas con datos de alumnos ni interfaces simuladas.',
    faqs: [
      {
        question: '¿Cómo empiezo a ordenar alumnos y comisiones?',
        answer:
          'Solicitás la prueba y coordinamos el alta de la institución. Después definimos la estructura inicial de formaciones, comisiones, alumnos y usuarios, con acompañamiento del equipo.',
      },
      {
        question: '¿Puedo gestionar cuotas, becas y comprobantes?',
        answer:
          'Sí. La institución define precios, vencimientos, becas y medios de pago. ClassClick permite registrar pagos, revisar comprobantes y consultar el estado de la cobranza. El alcance se define con la institución.',
      },
      {
        question: '¿Cómo acceden docentes, alumnos y familias?',
        answer:
          'Cada institución administra sus usuarios y permisos. Las personas ingresan desde la pantalla de inicio de sesión y acceden únicamente a los módulos que les corresponden.',
      },
      {
        question: '¿Los certificados se pueden verificar?',
        answer:
          'Sí. ClassClick contempla certificados con código de verificación pública. La emisión y las plantillas se configuran con la institución.',
      },
      {
        question: '¿Cómo se implementa Educativa?',
        answer:
          'La implementación es acompañada: se configura la estructura académica, los usuarios y los circuitos de cobranza junto a la institución. No es un despliegue automático.',
      },
      {
        question: '¿En qué plataformas está disponible ClassClick?',
        answer:
          'ClassClick está disponible en Web, como PWA instalable y mediante su aplicación Android para alumnos y socios. La administración completa se usa desde la Web.',
      },
    ],
    relatedFeatures: [
      'gestion-de-cuotas',
      'control-de-asistencia',
      'gestion-documental',
      'comunicaciones',
      'reportes',
      'mercado-pago',
      'inscripciones-y-cupos',
      'carnet-digital',
    ],
    docsSlug: 'guia-educativa',
    ctaTitle: 'Tu institución educativa puede estar más ordenada.',
    ctaDescription:
      'Solicitá una prueba guiada y te acompañamos en la configuración inicial de la institución, comisiones, cuotas y usuarios.',
    homeDescription: 'Colegios, institutos, academias y centros de formación.',
  },

  fitness: {
    slug: 'fitness',
    name: 'ClassClick Fitness',
    shortName: 'Fitness',
    tagline: 'Gimnasios, estudios y centros de entrenamiento',
    seoTitle: 'Software para gimnasios y gestión de socios | ClassClick',
    seoDescription:
      'Software para gimnasios y gestión de socios. Administrá membresías, actividades, horarios, cupos, asistencias, cuotas y pagos en una sola plataforma.',
    eyebrow: 'Fitness y gimnasios',
    heroTitleLead: 'Socios, membresías y clases',
    heroTitleAccent: 'bajo control',
    heroDescription:
      'Gestioná socios, planes, actividades, horarios, cupos, asistencias, cuotas y pagos desde una sola plataforma. Pensada para gimnasios, estudios y centros de entrenamiento que necesitan ordenar su operación diaria.',
    heroFeatures: [
      { icon: Users, label: 'Socios' },
      { icon: CreditCard, label: 'Membresías' },
      { icon: CalendarDays, label: 'Horarios' },
      { icon: ClipboardCheck, label: 'Asistencias' },
      { icon: WalletCards, label: 'Cuotas' },
      { icon: Smartphone, label: 'Portal del socio' },
    ],
    maturityLabel: 'Implementación guiada',
    maturityNote:
      'Módulos implementados para socios, membresías, horarios y cobranza. La puesta en marcha y el alcance se coordinan con la institución; el control de acceso se define según el equipamiento.',
    problems: [
      {
        title: 'Membresías vencidas sin aviso',
        description:
          'Sin un seguimiento claro, las renovaciones dependen de que alguien recuerde revisar cada caso.',
      },
      {
        title: 'Clases llenas y cupos difíciles de controlar',
        description:
          'Las inscripciones se mezclan entre mensajes, planillas y decisiones de último momento.',
      },
      {
        title: 'Cobranza con poca visibilidad',
        description:
          'Cuotas, pagos y comprobantes no siempre reflejan el estado real de cada socio.',
      },
      {
        title: 'Asistencias sin historial',
        description:
          'No hay una forma simple de saber quién vino, qué clase tomó y cómo evoluciona su participación.',
      },
      {
        title: 'Socios que no encuentran su información',
        description:
          'Consultar una membresía o un pago requiere escribirle al equipo administrativo.',
      },
      {
        title: 'Demasiadas herramientas para poco tiempo',
        description:
          'El equipo dedica más energía a ordenar planillas que a acompañar a los socios.',
      },
    ],
    benefits: [
      {
        icon: CalendarCheck,
        title: 'Renovaciones a la vista',
        description:
          'Cada membresía tiene estado, vigencia y cuotas asociadas para que el equipo se anticipe.',
      },
      {
        icon: Target,
        title: 'Cupos y listas de espera',
        description:
          'Las clases tienen capacidad y una lista de espera para ordenar la demanda.',
      },
      {
        icon: Smartphone,
        title: 'Autonomía del socio',
        description:
          'El socio consulta su membresía, horarios, asistencias y pagos desde su propio acceso.',
      },
    ],
    features: [
      {
        title: 'Socios',
        description:
          'Centralizá datos, contacto, estado y vínculos de cada socio del establecimiento.',
        icon: Users,
        tags: ['Legajos', 'Estado', 'Contacto'],
      },
      {
        title: 'Grupos familiares',
        description:
          'Vinculá socios de una misma familia para ordenar la administración y los descuentos.',
        icon: UsersRound,
        tags: ['Familias', 'Vínculos', 'Descuentos'],
      },
      {
        title: 'Planes y membresías',
        description:
          'Definí planes, vigencias y condiciones. Gestioná altas, renovaciones y cambios.',
        icon: CreditCard,
        tags: ['Planes', 'Vigencia', 'Renovaciones'],
      },
      {
        title: 'Modalidades y actividades',
        description:
          'Organizá las actividades del gimnasio y las modalidades que ofrece cada una.',
        icon: Dumbbell,
        tags: ['Actividades', 'Modalidades', 'Catálogo'],
      },
      {
        title: 'Horarios y calendario',
        description:
          'Publicá horarios, clases y calendario para el equipo y los socios.',
        icon: CalendarDays,
        tags: ['Clases', 'Calendario', 'Agenda'],
      },
      {
        title: 'Inscripciones y cupos',
        description:
          'Gestioná inscripciones a clases y controlá la capacidad de cada horario.',
        icon: ListChecks,
        tags: ['Inscripciones', 'Cupos', 'Capacidad'],
      },
      {
        title: 'Lista de espera',
        description:
          'Cuando una clase se completa, la lista de espera mantiene el orden de la demanda.',
        icon: ClipboardList,
        tags: ['Espera', 'Cupos', 'Prioridad'],
      },
      {
        title: 'Asistencias',
        description:
          'Registrá asistencias y consultá el historial por socio, actividad o período.',
        icon: ClipboardCheck,
        tags: ['Clases', 'Historial', 'Reportes'],
      },
      {
        title: 'Cuotas y cargos',
        description:
          'Generá cuotas y cargos asociados a cada membresía con su estado de pago.',
        icon: WalletCards,
        tags: ['Cuotas', 'Cargos', 'Estado'],
      },
      {
        title: 'Pagos y comprobantes',
        description:
          'Registrá pagos, revisá comprobantes y consultá la situación de cada socio.',
        icon: Receipt,
        tags: ['Pagos', 'Comprobantes', 'Cobranza'],
      },
      {
        title: 'Mercado Pago',
        description:
          'La institución conecta su cuenta de Mercado Pago para cobrar membresías y cuotas desde la plataforma.',
        icon: CreditCard,
        tags: ['Checkout', 'Conciliación', 'Cuenta propia'],
      },
      {
        title: 'Documentación',
        description:
          'Gestioná documentos y fichas asociadas a la administración de socios.',
        icon: FileText,
        tags: ['Documentos', 'Fichas', 'Archivos'],
      },
      {
        title: 'Portal del socio',
        description:
          'El socio consulta su membresía, horarios, asistencias, pagos y credencial.',
        icon: Smartphone,
        tags: ['Membresía', 'Pagos', 'Credencial'],
      },
      {
        title: 'Reportes y administración',
        description:
          'Consultá indicadores de socios, membresías y cobranza para tomar decisiones.',
        icon: ChartNoAxesCombined,
        tags: ['Indicadores', 'Cobranza', 'Gestión'],
      },
      {
        title: 'Control de acceso',
        description:
          'Validá el ingreso de los socios con credencial QR desde la plataforma, según la modalidad que defina la institución.',
        icon: QrCode,
        tags: ['QR', 'Ingresos', 'Credencial'],
      },
    ],
    flows: [
      {
        title: 'Alta de socio y membresía',
        description:
          'El socio queda registrado con su plan, vigencia y situación de cobranza.',
        steps: [
          { title: 'Alta', description: 'Se cargan los datos personales y de contacto.' },
          { title: 'Plan', description: 'Se selecciona el plan y la modalidad contratada.' },
          { title: 'Cuota', description: 'Se genera el cargo inicial y se registra el pago.' },
          { title: 'Acceso', description: 'El socio ya puede consultar su información y credencial.' },
        ],
      },
      {
        title: 'Clase, cupo y lista de espera',
        description:
          'La capacidad de cada clase queda bajo control sin depender de mensajes manuales.',
        steps: [
          { title: 'Horario', description: 'Se publica la clase con su capacidad y responsable.' },
          { title: 'Inscripción', description: 'El socio se inscribe desde su acceso.' },
          { title: 'Cupo completo', description: 'Si no hay lugar, ingresa a la lista de espera.' },
          { title: 'Asistencia', description: 'Se registra la participación y se libera el cupo cuando corresponde.' },
        ],
      },
      {
        title: 'Renovación y cobranza',
        description:
          'La administración ve qué membresías están por vencer y qué cuotas siguen pendientes.',
        steps: [
          { title: 'Vencimiento', description: 'El sistema muestra las membresías próximas a vencer.' },
          { title: 'Cobro', description: 'Se registra el pago o se envía al checkout de Mercado Pago.' },
          { title: 'Comprobante', description: 'Se revisa el comprobante cuando la operación lo requiere.' },
          { title: 'Renovación', description: 'Se actualiza la vigencia y el historial del socio.' },
        ],
      },
    ],
    portals: [
      {
        title: 'Administración',
        description: 'Socios, planes, clases y cobranza en una sola vista.',
        bullets: ['Socios y familias', 'Membresías', 'Cuotas y pagos', 'Reportes'],
      },
      {
        title: 'Equipo del gimnasio',
        description: 'Acceso a horarios, cupos y asistencias según permisos.',
        bullets: ['Clases', 'Inscripciones', 'Asistencias', 'Lista de espera'],
      },
      {
        title: 'Socios',
        description: 'La información personal y de su membresía desde el celular.',
        bullets: ['Membresía', 'Horarios', 'Asistencias', 'Pagos'],
      },
    ],
    screenshotIds: [],
    desktopScreenshotId: 'fitness',
    captureNote:
      'Captura real de la plataforma en un entorno local con datos sintéticos. Los indicadores y nombres no corresponden a una institución real.',
    faqs: [
      {
        question: '¿Puedo gestionar distintos tipos de membresía?',
        answer:
          'Sí. La institución define planes, vigencias y condiciones. El alcance de cada plan y sus módulos se confirma durante la prueba.',
      },
      {
        question: '¿Cómo se controlan los cupos de las clases?',
        answer:
          'Cada horario tiene capacidad y una lista de espera. Las inscripciones y asistencias quedan registradas para consultar ocupación y participación.',
      },
      {
        question: '¿El socio puede pagar desde la plataforma?',
        answer:
          'Sí. La institución conecta su cuenta de Mercado Pago y habilita el cobro online de las membresías y cuotas que correspondan.',
      },
      {
        question: '¿Incluye control de acceso?',
        answer:
          'Sí, con validación de credencial QR desde la plataforma. La modalidad y el equipamiento se definen con la institución.',
      },
      {
        question: '¿En qué plataformas está disponible ClassClick?',
        answer:
          'ClassClick está disponible en Web, como PWA instalable y mediante su aplicación Android para alumnos y socios. La administración completa se usa desde la Web.',
      },
    ],
    relatedFeatures: [
      'gestion-de-cuotas',
      'control-de-asistencia',
      'mercado-pago',
      'carnet-digital',
      'inscripciones-y-cupos',
      'control-de-acceso',
      'reportes',
      'comunicaciones',
    ],
    docsSlug: 'guia-fitness',
    ctaTitle: 'Tu gimnasio puede funcionar con más orden.',
    ctaDescription:
      'Solicitá una prueba guiada y revisamos juntos socios, planes, horarios, cupos y cobranza.',
    homeDescription: 'Gimnasios, estudios y centros de entrenamiento.',
  },

  natatorios: {
    slug: 'natatorios',
    name: 'ClassClick Natatorios',
    shortName: 'Natatorios',
    tagline: 'Natatorios, escuelas de natación y centros acuáticos',
    seoTitle: 'Software para natatorios y escuelas de natación | ClassClick',
    seoDescription:
      'Software para natatorios y escuelas de natación. Gestioná socios, familias, piletas, niveles, cupos, recuperaciones, cuotas y acceso QR/NFC.',
    eyebrow: 'Natatorios',
    heroTitleLead: 'Piletas, niveles y cupos',
    heroTitleAccent: 'en una sola plataforma',
    heroDescription:
      'Gestioná socios y grupos familiares, piletas, actividades, niveles, profesores, horarios, cupos, inscripciones, asistencias, recuperaciones, clases de prueba, cuotas y control de acceso.',
    heroFeatures: [
      { icon: Waves, label: 'Piletas' },
      { icon: UsersRound, label: 'Familias' },
      { icon: Medal, label: 'Niveles' },
      { icon: CalendarDays, label: 'Horarios' },
      { icon: LifeBuoy, label: 'Recuperaciones' },
      { icon: QrCode, label: 'Acceso QR/NFC' },
    ],
    maturityLabel: 'Implementación guiada',
    maturityNote:
      'Módulos implementados para la operación del natatorio. El control de acceso se implementa según el equipamiento disponible; las políticas de auditoría y retención se definen con la institución.',
    problems: [
      {
        title: 'Cupos que cambian todo el tiempo',
        description:
          'Inscripciones, cambios de nivel y recuperaciones modifican la ocupación de cada clase.',
      },
      {
        title: 'Familias con varios socios',
        description:
          'Hermanos, responsables y pagos compartidos requieren una vista familiar y no solo individual.',
      },
      {
        title: 'Recuperaciones difíciles de seguir',
        description:
          'Sin un registro claro, las clases perdidas y sus recuperaciones se vuelven un reclamo constante.',
      },
      {
        title: 'Niveles y evaluaciones sin historial',
        description:
          'El progreso de cada alumno depende de la memoria del profesor o de planillas aisladas.',
      },
      {
        title: 'Acceso al natatorio sin control',
        description:
          'Validar quién puede ingresar y con qué credencial es complejo cuando hay varias actividades.',
      },
      {
        title: 'Clases de prueba sin seguimiento',
        description:
          'Las consultas de nuevos alumnos se pierden si no hay un circuito de prueba y conversión.',
      },
    ],
    benefits: [
      {
        icon: Waves,
        title: 'Operación acuática ordenada',
        description:
          'Piletas, actividades, niveles, horarios y cupos comparten la misma estructura.',
      },
      {
        icon: LifeBuoy,
        title: 'Recuperaciones trazables',
        description:
          'Cada clase perdida y su recuperación quedan registradas para el equipo y la familia.',
      },
      {
        icon: ShieldCheck,
        title: 'Acceso con credencial',
        description:
          'La validación de ingresos por QR/NFC se integra según el equipamiento disponible.',
      },
    ],
    features: [
      {
        title: 'Socios y grupos familiares',
        description:
          'Gestioná socios individuales y grupos familiares con sus vínculos y responsables.',
        icon: UsersRound,
        tags: ['Socios', 'Familias', 'Responsables'],
      },
      {
        title: 'Piletas y espacios',
        description:
          'Definí piletas, sectores y espacios físicos para organizar la operación.',
        icon: Waves,
        tags: ['Piletas', 'Sectores', 'Capacidad'],
      },
      {
        title: 'Actividades y niveles',
        description:
          'Organizá actividades, niveles y criterios de progresión de cada alumno.',
        icon: Medal,
        tags: ['Actividades', 'Niveles', 'Progresión'],
      },
      {
        title: 'Profesores e instructores',
        description:
          'Asigná instructores a horarios y actividades, con acceso a su espacio de trabajo.',
        icon: UserCheck,
        tags: ['Instructores', 'Asignación', 'Portal'],
      },
      {
        title: 'Horarios y calendario',
        description:
          'Publicá horarios y un calendario operativo para el equipo y las familias.',
        icon: CalendarDays,
        tags: ['Horarios', 'Calendario', 'Clases'],
      },
      {
        title: 'Cupos y sobrecupos',
        description:
          'Controlá la capacidad de cada clase y los ajustes puntuales de ocupación.',
        icon: ListChecks,
        tags: ['Cupos', 'Capacidad', 'Ajustes'],
      },
      {
        title: 'Inscripciones y contratos',
        description:
          'Gestioná inscripciones y contratos con su vigencia y condiciones.',
        icon: ClipboardList,
        tags: ['Inscripciones', 'Contratos', 'Vigencia'],
      },
      {
        title: 'Planes y facturación',
        description:
          'Definí planes, cuotas y condiciones de facturación para cada actividad.',
        icon: CreditCard,
        tags: ['Planes', 'Cuotas', 'Facturación'],
      },
      {
        title: 'Cuotas, descuentos y saldos',
        description:
          'Administrá cuotas, descuentos, saldos y deuda con una vista financiera clara.',
        icon: WalletCards,
        tags: ['Cuotas', 'Descuentos', 'Saldos'],
      },
      {
        title: 'Pagos y comprobantes',
        description:
          'Registrá pagos, revisá comprobantes y conciliá la cobranza de cada familia.',
        icon: Receipt,
        tags: ['Pagos', 'Comprobantes', 'Conciliación'],
      },
      {
        title: 'Mercado Pago',
        description:
          'La institución conecta su cuenta de Mercado Pago para cobrar cuotas y contratos desde la plataforma.',
        icon: CreditCard,
        tags: ['Checkout', 'Conciliación', 'Cuenta propia'],
      },
      {
        title: 'Asistencias',
        description:
          'Registrá asistencias por clase y consultá el historial de cada socio.',
        icon: ClipboardCheck,
        tags: ['Clases', 'Historial', 'Reportes'],
      },
      {
        title: 'Recuperaciones',
        description:
          'Gestioná clases perdidas y recuperaciones con sus reglas y estados.',
        icon: LifeBuoy,
        tags: ['Recuperaciones', 'Reglas', 'Estados'],
      },
      {
        title: 'Clases de prueba',
        description:
          'Recibí solicitudes de clase de prueba y seguí el circuito de conversión.',
        icon: Target,
        tags: ['Prueba', 'Solicitudes', 'Seguimiento'],
      },
      {
        title: 'Evaluaciones y niveles',
        description:
          'Registrá evaluaciones y cambios de nivel con el historial del alumno.',
        icon: Award,
        tags: ['Evaluaciones', 'Niveles', 'Historial'],
      },
      {
        title: 'Control QR/NFC',
        description:
          'Validá credenciales QR y, con el hardware compatible, NFC. El registro de ingresos queda asociado a cada socio.',
        icon: QrCode,
        tags: ['QR', 'NFC', 'Ingresos'],
      },
      {
        title: 'Natación libre',
        description:
          'Gestioná disponibilidad, reservas y políticas de capacidad para natación libre.',
        icon: Waves,
        tags: ['Disponibilidad', 'Reservas', 'Políticas'],
      },
      {
        title: 'Reportes y auditoría',
        description:
          'Consultá reportes operativos y el historial de acciones administrativas.',
        icon: ChartNoAxesCombined,
        tags: ['Reportes', 'Auditoría', 'Exportación'],
      },
      {
        title: 'Portales de socio e instructor',
        description:
          'Cada rol accede a su información, clases y credencial desde su propio espacio.',
        icon: Smartphone,
        tags: ['Socio', 'Instructor', 'Credencial'],
      },
    ],
    flows: [
      {
        title: 'Inscripción con cupo controlado',
        description:
          'La familia elige actividad y horario; la institución conserva el control de capacidad.',
        steps: [
          { title: 'Consulta', description: 'La familia conoce actividades, niveles y horarios.' },
          { title: 'Inscripción', description: 'Se registra el socio y se asigna al horario.' },
          { title: 'Contrato', description: 'Se define el plan y las condiciones de la actividad.' },
          { title: 'Cobro', description: 'Se genera la cuota y se registra el medio de pago.' },
        ],
      },
      {
        title: 'Clase de prueba, evaluación y nivel',
        description:
          'El nuevo alumno tiene un circuito claro desde la primera clase hasta su nivel asignado.',
        steps: [
          { title: 'Solicitud', description: 'La familia solicita una clase de prueba desde la página pública.' },
          { title: 'Prueba', description: 'El instructor registra la participación y su observación.' },
          { title: 'Evaluación', description: 'Se evalúa el nivel inicial y se define la ubicación.' },
          { title: 'Inscripción', description: 'Si decide continuar, se crea la inscripción y la cuota.' },
        ],
      },
      {
        title: 'Acceso y recuperaciones',
        description:
          'El ingreso y las clases recuperadas quedan registrados para evitar reclamos sin respaldo.',
        steps: [
          { title: 'Credencial', description: 'El socio presenta su credencial QR/NFC.' },
          { title: 'Validación', description: 'El operador valida el ingreso y el estado de la membresía.' },
          { title: 'Recuperación', description: 'Se registra la clase perdida y se asigna una recuperación.' },
          { title: 'Historial', description: 'Familia e institución consultan el registro actualizado.' },
        ],
      },
    ],
    portals: [
      {
        title: 'Administración',
        description: 'La operación completa del natatorio en una sola vista.',
        bullets: ['Socios y familias', 'Piletas y horarios', 'Cuotas y pagos', 'Reportes'],
      },
      {
        title: 'Profesores e instructores',
        description: 'El espacio de trabajo para clases, asistencias y evaluaciones.',
        bullets: ['Mis clases', 'Asistencias', 'Evaluaciones', 'Recuperaciones'],
      },
      {
        title: 'Socios y familias',
        description: 'La información de cada socio y su grupo familiar.',
        bullets: ['Inscripciones', 'Horarios', 'Cuotas', 'Credencial'],
      },
      {
        title: 'Recepción y acceso',
        description: 'Validación de ingresos y consulta de credenciales.',
        bullets: ['Validar QR/NFC', 'Estado del socio', 'Registro de ingresos'],
      },
    ],
    screenshotIds: [],
    desktopScreenshotId: 'natatorios',
    captureNote:
      'Captura real de la plataforma en un entorno local con datos sintéticos. Los indicadores y nombres no corresponden a una institución real.',
    faqs: [
      {
        question: '¿Puedo gestionar familias con varios socios?',
        answer:
          'Sí. La plataforma contempla grupos familiares, vínculos y responsables, además de la administración individual de cada socio.',
      },
      {
        question: '¿Cómo funcionan las recuperaciones?',
        answer:
          'La institución define sus reglas. ClassClick permite registrar clases perdidas, asignar recuperaciones y consultar el historial del socio.',
      },
      {
        question: '¿El control de acceso QR/NFC está incluido?',
        answer:
          'Sí. La validación de credenciales QR está disponible; NFC requiere hardware compatible. La modalidad se define con la institución durante la implementación.',
      },
      {
        question: '¿Se pueden recibir clases de prueba?',
        answer:
          'Sí. Existe un circuito de clases de prueba con solicitud y seguimiento. La página pública de prueba se habilita por institución.',
      },
      {
        question: '¿Mercado Pago está operativo?',
        answer:
          'Sí. La institución conecta su cuenta de Mercado Pago para cobrar cuotas y contratos desde la plataforma.',
      },
      {
        question: '¿En qué plataformas está disponible ClassClick?',
        answer:
          'ClassClick está disponible en Web, como PWA instalable y mediante su aplicación Android para alumnos y socios. La administración completa y la operación del natatorio se usan desde la Web.',
      },
    ],
    relatedFeatures: [
      'gestion-de-cuotas',
      'control-de-asistencia',
      'control-de-acceso',
      'carnet-digital',
      'inscripciones-y-cupos',
      'mercado-pago',
      'gestion-documental',
      'reportes',
    ],
    docsSlug: 'guia-natatorios',
    ctaTitle: 'Tu natatorio puede operar con más claridad.',
    ctaDescription:
      'Solicitá una prueba guiada y revisamos juntos socios, familias, piletas, niveles, cupos y cobranza.',
    homeDescription: 'Natatorios, escuelas de natación y centros acuáticos.',
  },
}

export const verticalList: VerticalContent[] = [
  verticals.deportiva,
  verticals.educativa,
  verticals.fitness,
  verticals.natatorios,
]

export function getVertical(slug: string): VerticalContent | undefined {
  return verticalList.find((vertical) => vertical.slug === slug)
}

export const comparisonRows = [
  {
    capability: 'Alumnos y socios',
    deportiva: 'Sí',
    educativa: 'Sí',
    fitness: 'Sí',
    natatorios: 'Sí',
  },
  {
    capability: 'Familias y responsables',
    deportiva: 'Sí',
    educativa: 'Sí',
    fitness: 'Grupos familiares',
    natatorios: 'Grupos familiares',
  },
  {
    capability: 'Cursos, comisiones o actividades',
    deportiva: 'Cursos y categorías',
    educativa: 'Formaciones y comisiones',
    fitness: 'Actividades y modalidades',
    natatorios: 'Actividades y niveles',
  },
  {
    capability: 'Asistencias',
    deportiva: 'Sí, con QR',
    educativa: 'Sí',
    fitness: 'Sí',
    natatorios: 'Sí',
  },
  {
    capability: 'Calificaciones y evaluaciones',
    deportiva: '—',
    educativa: 'Sí',
    fitness: '—',
    natatorios: 'Evaluaciones de nivel',
  },
  {
    capability: 'Cuotas y pagos',
    deportiva: 'Sí',
    educativa: 'Sí',
    fitness: 'Sí',
    natatorios: 'Sí',
  },
  {
    capability: 'Mercado Pago',
    deportiva: 'Sí, cuenta de la institución',
    educativa: 'Sí, cuenta de la institución',
    fitness: 'Sí, cuenta de la institución',
    natatorios: 'Sí, cuenta de la institución',
  },
  {
    capability: 'Documentación',
    deportiva: 'Sí',
    educativa: 'Sí',
    fitness: 'Sí',
    natatorios: 'Sí',
  },
  {
    capability: 'Carnet o credencial digital',
    deportiva: 'Credencial del alumno',
    educativa: 'Credencial y certificados',
    fitness: 'Credencial del socio',
    natatorios: 'Credencial QR/NFC',
  },
  {
    capability: 'Control de acceso',
    deportiva: 'Consultar (eventos)',
    educativa: 'Consultar',
    fitness: 'QR',
    natatorios: 'QR/NFC',
  },
  {
    capability: 'Indumentaria',
    deportiva: 'Sí',
    educativa: '—',
    fitness: '—',
    natatorios: '—',
  },
  {
    capability: 'Partidos y torneos',
    deportiva: 'Sí',
    educativa: '—',
    fitness: '—',
    natatorios: '—',
  },
  {
    capability: 'Biblioteca y materiales',
    deportiva: 'Materiales de curso',
    educativa: 'Sí',
    fitness: '—',
    natatorios: '—',
  },
  {
    capability: 'Recuperaciones',
    deportiva: 'Clases y actividades',
    educativa: '—',
    fitness: '—',
    natatorios: 'Sí',
  },
  {
    capability: 'Clases de prueba',
    deportiva: 'Eventos y actividades',
    educativa: 'Inscripciones',
    fitness: '—',
    natatorios: 'Sí',
  },
  {
    capability: 'Comunicaciones',
    deportiva: 'Sí',
    educativa: 'Sí',
    fitness: 'Sí',
    natatorios: 'Sí',
  },
  {
    capability: 'Inscripciones y cupos',
    deportiva: 'Cursos y eventos',
    educativa: 'Inscripciones y comisiones',
    fitness: 'Clases y cupos',
    natatorios: 'Inscripciones y cupos',
  },
  {
    capability: 'Plataformas',
    deportiva: 'Web, PWA y Android',
    educativa: 'Web, PWA y Android',
    fitness: 'Web, PWA y Android',
    natatorios: 'Web y PWA',
  },
  {
    capability: 'Reportes',
    deportiva: 'Sí',
    educativa: 'Sí',
    fitness: 'Sí',
    natatorios: 'Sí',
  },
]
