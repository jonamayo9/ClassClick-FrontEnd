import {
  BadgeCheck,
  CalendarClock,
  CheckCircle2,
  ClipboardCheck,
  CreditCard,
  FileSearch,
  FileText,
  ListChecks,
  MessageSquareText,
  QrCode,
  Receipt,
  ShieldCheck,
  Smartphone,
  WalletCards,
  type LucideIcon,
} from 'lucide-react'
import type { FeatureStatus, ProductScreenshot, VerticalSlug } from './site'

export interface FeatureAvailability {
  vertical: VerticalSlug
  label: string
  status: FeatureStatus
  note?: string
}

export interface FeaturePageContent {
  slug: string
  name: string
  shortName: string
  seoTitle: string
  seoDescription: string
  icon: LucideIcon
  summary: string
  problem: {
    title: string
    description: string
    bullets: string[]
  }
  howItWorks: {
    title: string
    description: string
  }[]
  includes: string[]
  availability: FeatureAvailability[]
  benefits: {
    title: string
    description: string
  }[]
  screenshotId?: ProductScreenshot['id']
  screenshotCaption?: string
  faqs: { question: string; answer: string }[]
  related: string[]
  verticals: VerticalSlug[]
}

export const features: FeaturePageContent[] = [
  {
    slug: 'gestion-de-cuotas',
    name: 'Gestión de cuotas',
    shortName: 'Cuotas',
    seoTitle: 'Software para cobro de cuotas y gestión de cobranza | ClassClick',
    seoDescription:
      'Definí cuotas y vencimientos, registrá pagos y comprobantes, y consultá la cobranza de alumnos o socios desde una sola plataforma.',
    icon: WalletCards,
    summary:
      'Cuotas conectadas con cada alumno o socio, su curso y su historial de pagos. Menos planillas paralelas y más claridad para administración.',
    problem: {
      title: 'La cobranza no debería depender de una planilla aparte',
      description:
        'Cuando las cuotas viven lejos de los alumnos, aparecen duplicaciones, vencimientos olvidados y comprobantes que nadie sabe dónde quedaron.',
      bullets: [
        'Cuotas generadas en distintos archivos o herramientas.',
        'Pagos y comprobantes sin vínculo con el alumno.',
        'Dificultad para saber quién debe y desde cuándo.',
        'Reportes armados a mano al cierre del mes.',
      ],
    },
    howItWorks: [
      { title: 'Definí la estructura', description: 'La institución configura cuotas, vencimientos, becas y descuentos según su operación.' },
      { title: 'Generá los cargos', description: 'Cada alumno o socio recibe el cargo correspondiente, vinculado a su situación.' },
      { title: 'Registrá el pago', description: 'El equipo registra pagos y comprobantes, o habilita el checkout de Mercado Pago con la cuenta de la institución.' },
      { title: 'Consultá la cobranza', description: 'Administración ve pagos, pendientes y deuda, y exporta la información necesaria.' },
    ],
    includes: [
      'Cuotas y vencimientos por institución',
      'Becas, descuentos y situaciones particulares',
      'Registro de pagos y comprobantes',
      'Estados de cuenta por alumno o socio',
      'Reportes de cobranza y exportación',
    ],
    availability: [
      { vertical: 'deportiva', label: 'Cuotas de alumnos y actividades', status: 'disponible' },
      { vertical: 'educativa', label: 'Cuotas, becas y comprobantes', status: 'disponible' },
      { vertical: 'fitness', label: 'Cuotas de membresías', status: 'disponible' },
      { vertical: 'natatorios', label: 'Cuotas, descuentos y saldos', status: 'disponible' },
    ],
    benefits: [
      { title: 'Menos preguntas repetidas', description: 'Cada consulta sobre una cuota se responde con el historial del alumno o socio.' },
      { title: 'Cierre de mes más simple', description: 'La información de cobranza queda disponible para revisar y exportar.' },
      { title: 'Trazabilidad', description: 'Pagos, comprobantes y estados conservan el contexto de la operación.' },
    ],
    screenshotId: 'cobranza',
    screenshotCaption: 'Panel de cobranza real de ClassClick: resumen de cuotas, vencimientos y pagos.',
    faqs: [
      { question: '¿Puedo definir cuotas distintas por actividad?', answer: 'Sí. La institución configura cuotas y condiciones según su estructura. El alcance se confirma durante la implementación.' },
      { question: '¿Se pueden registrar pagos parciales?', answer: 'La plataforma contempla estados de pago y saldos. Las reglas concretas se ajustan a la operación de cada institución.' },
      { question: '¿Incluye Mercado Pago?', answer: 'Sí. La institución conecta su cuenta de Mercado Pago y habilita el checkout para las cuotas que correspondan.' },
    ],
    related: ['mercado-pago', 'control-de-asistencia', 'reportes'],
    verticals: ['deportiva', 'educativa', 'fitness', 'natatorios'],
  },
  {
    slug: 'control-de-asistencia',
    name: 'Control de asistencia',
    shortName: 'Asistencias',
    seoTitle: 'Software para gestión de asistencias | ClassClick',
    seoDescription:
      'Registrá asistencias por curso, clase o actividad, con opción de QR y reportes por alumno o período.',
    icon: ClipboardCheck,
    summary:
      'Asistencias simples de tomar y fáciles de consultar. Cada registro queda asociado a la clase, el responsable y el alumno.',
    problem: {
      title: 'Tomar asistencia no debería ser un trámite aparte',
      description:
        'Las planillas de asistencia se pierden, se completan tarde o no coinciden con la información académica.',
      bullets: [
        'Planillas en papel que luego hay que transcribir.',
        'Docentes que no tienen acceso al listado actualizado.',
        'Sin historial por alumno o por curso.',
        'Dificultad para justificar ausencias o recuperaciones.',
      ],
    },
    howItWorks: [
      { title: 'La clase está definida', description: 'Cada curso, comisión o actividad tiene su listado y responsable.' },
      { title: 'El docente registra', description: 'Se marca presente o ausente desde la plataforma.' },
      { title: 'Se valida por QR', description: 'Cuando la institución lo habilita, el alumno puede validar su asistencia con QR.' },
      { title: 'Queda el historial', description: 'Administración y docentes consultan reportes por alumno, curso o período.' },
    ],
    includes: [
      'Asistencias por curso, comisión o actividad',
      'Acceso para docentes y responsables',
      'Validación por QR cuando está habilitada',
      'Historial por alumno y por clase',
      'Reportes de asistencia',
    ],
    availability: [
      { vertical: 'deportiva', label: 'Cursos y entrenamientos', status: 'disponible' },
      { vertical: 'educativa', label: 'Comisiones y materias', status: 'disponible' },
      { vertical: 'fitness', label: 'Clases y actividades', status: 'disponible' },
      { vertical: 'natatorios', label: 'Clases y recuperaciones', status: 'disponible' },
    ],
    benefits: [
      { title: 'Datos al día', description: 'El equipo administrativo consulta la asistencia sin esperar la planilla.' },
      { title: 'Menos discusiones', description: 'Cada registro conserva fecha, clase y responsable.' },
      { title: 'Seguimiento real', description: 'La asistencia se puede leer junto con la situación académica o la membresía.' },
    ],
    screenshotId: 'docente',
    screenshotCaption: 'Panel del docente de ClassClick con acceso directo a la toma de asistencia.',
    faqs: [
      { question: '¿Se puede tomar asistencia desde el celular?', answer: 'Sí. La plataforma es responsive y el panel del docente se adapta a móvil.' },
      { question: '¿El QR reemplaza al docente?', answer: 'No. El QR es una alternativa de validación. La institución define cómo se registra la asistencia.' },
      { question: '¿Sirve para educación y deporte?', answer: 'Sí. Se adapta a comisiones, cursos y actividades según la vertical.' },
    ],
    related: ['carnet-digital', 'control-de-acceso', 'reportes'],
    verticals: ['deportiva', 'educativa', 'fitness', 'natatorios'],
  },
  {
    slug: 'mercado-pago',
    name: 'Mercado Pago',
    shortName: 'Mercado Pago',
    seoTitle: 'Mercado Pago para cuotas de instituciones | ClassClick',
    seoDescription:
      'Conectá la cuenta de Mercado Pago de tu institución para que alumnos y socios paguen cuotas desde la plataforma, con conciliación de pagos y estados.',
    icon: CreditCard,
    summary:
      'La institución conecta su cuenta de Mercado Pago y habilita el checkout para que alumnos y socios paguen sus cuotas desde la plataforma. La conciliación mantiene el estado de cada operación.',
    problem: {
      title: 'Cobrar online requiere más que un botón de pago',
      description:
        'La institución necesita saber qué se cobró, qué quedó pendiente y cómo se concilia cada operación. Sin ese circuito, el checkout suma trabajo en lugar de quitarlo.',
      bullets: [
        'Pagos que no se reflejan en la cuenta del alumno.',
        'Webhooks duplicados o mal conciliados.',
        'Estados pendientes que se confunden con pagos aprobados.',
        'Cobros online separados de la gestión de cuotas.',
      ],
    },
    howItWorks: [
      { title: 'La institución conecta su cuenta', description: 'Se cargan las credenciales de la cuenta de Mercado Pago de la institución.' },
      { title: 'Se habilita el checkout', description: 'Se define qué cuotas pueden pagarse online dentro de la plataforma.' },
      { title: 'El alumno paga', description: 'Desde su acceso inicia el pago de la cuota correspondiente.' },
      { title: 'Se concilia el resultado', description: 'El pago aprobado, pendiente o rechazado actualiza el estado de la cuota.' },
    ],
    includes: [
      'Checkout para cuotas habilitadas',
      'Conexión con la cuenta de la institución',
      'Conciliación de pagos y estados',
      'Manejo de webhooks idempotentes',
      'Historial de operaciones',
    ],
    availability: [
      { vertical: 'deportiva', label: 'Cuotas de alumnos', status: 'disponible', note: 'Con la cuenta de Mercado Pago de la institución.' },
      { vertical: 'educativa', label: 'Cuotas y pagos', status: 'disponible', note: 'Con la cuenta de Mercado Pago de la institución.' },
      { vertical: 'fitness', label: 'Membresías y cuotas', status: 'disponible', note: 'Con la cuenta de Mercado Pago de la institución.' },
      { vertical: 'natatorios', label: 'Cuotas y contratos', status: 'disponible', note: 'Con la cuenta de Mercado Pago de la institución.' },
    ],
    benefits: [
      { title: 'Menos cobranza manual', description: 'El alumno puede iniciar el pago sin enviar comprobantes por mensaje.' },
      { title: 'Estados claros', description: 'La cuota refleja el resultado de la operación y no solo la intención de pago.' },
      { title: 'Control de la institución', description: 'Cada institución conecta y administra su propia cuenta receptora.' },
    ],
    faqs: [
      { question: '¿Mercado Pago está incluido?', answer: 'Sí. La integración forma parte de la plataforma y cada institución conecta su propia cuenta para cobrar las cuotas que habilite.' },
      { question: '¿Se pueden hacer cobros reales?', answer: 'Sí, con la cuenta de la institución conectada. Las pruebas pueden realizarse con el entorno de Mercado Pago antes de habilitar el cobro a los alumnos.' },
      { question: '¿Qué pasa si un pago queda pendiente?', answer: 'Queda registrado con su estado y se concilia cuando la operación se confirma o se rechaza.' },
    ],
    related: ['gestion-de-cuotas', 'carnet-digital', 'reportes'],
    verticals: ['deportiva', 'educativa', 'fitness', 'natatorios'],
  },
  {
    slug: 'gestion-documental',
    name: 'Gestión documental',
    shortName: 'Documentación',
    seoTitle: 'Gestión documental y legajos para instituciones',
    seoDescription:
      'Centralizá documentación, legajos, solicitudes y revisiones de alumnos o socios, con permisos y trazabilidad.',
    icon: FileText,
    summary:
      'La documentación de cada alumno o socio deja de estar dispersa. Se organiza por tipo, estado y responsable, con acceso controlado.',
    problem: {
      title: 'Los documentos importantes no pueden vivir en cualquier carpeta',
      description:
        'Fichas, autorizaciones y comprobantes se acumulan en correos, unidades compartidas y papeles. Encontrar uno puede llevar más tiempo que resolver el trámite.',
      bullets: [
        'Documentos duplicados o desactualizados.',
        'Solicitudes que se pierden entre mensajes.',
        'Falta de control sobre quién puede ver cada archivo.',
        'Dificultad para saber qué falta y qué ya se revisó.',
      ],
    },
    howItWorks: [
      { title: 'Se define el tipo', description: 'La institución configura los documentos que necesita solicitar.' },
      { title: 'Se solicita', description: 'El alumno, la familia o el equipo cargan la documentación.' },
      { title: 'Se revisa', description: 'Administración aprueba, observa o rechaza con un estado claro.' },
      { title: 'Se conserva', description: 'El archivo queda asociado al legajo y disponible según permisos.' },
    ],
    includes: [
      'Tipos de documento configurables',
      'Solicitudes y estados de revisión',
      'Archivos asociados al legajo',
      'Acceso por rol e institución',
      'Historial de la gestión',
    ],
    availability: [
      { vertical: 'deportiva', label: 'Legajos y solicitudes', status: 'disponible' },
      { vertical: 'educativa', label: 'Documentación y trámites', status: 'disponible' },
      { vertical: 'fitness', label: 'Documentación de socios', status: 'disponible' },
      { vertical: 'natatorios', label: 'Documentación y contratos', status: 'disponible' },
    ],
    benefits: [
      { title: 'Todo en el legajo', description: 'La documentación se encuentra junto a la información del alumno o socio.' },
      { title: 'Menos idas y vueltas', description: 'Los estados permiten saber qué falta y qué ya fue revisado.' },
      { title: 'Acceso controlado', description: 'Cada rol ve lo que le corresponde según los permisos de la institución.' },
    ],
    faqs: [
      { question: '¿Dónde se almacenan los archivos?', answer: 'La plataforma utiliza almacenamiento privado y accesos autorizados. La política de retención se define con la institución.' },
      { question: '¿Los alumnos pueden subir documentos?', answer: 'Sí, según el flujo que habilite la institución y los permisos del rol.' },
      { question: '¿Se pueden solicitar documentos por tipo?', answer: 'Sí. La institución configura los tipos y las solicitudes que necesita.' },
    ],
    related: ['comunicaciones', 'carnet-digital', 'gestion-de-cuotas'],
    verticals: ['deportiva', 'educativa', 'fitness', 'natatorios'],
  },
  {
    slug: 'comunicaciones',
    name: 'Comunicaciones',
    shortName: 'Comunicaciones',
    seoTitle: 'Comunicaciones y notificaciones para instituciones',
    seoDescription:
      'Publicá novedades y enviá notificaciones a alumnos, familias, docentes o socios desde la misma plataforma de gestión.',
    icon: MessageSquareText,
    summary:
      'Novedades y notificaciones dentro de la plataforma, con un historial consultable y sin depender de grupos informales.',
    problem: {
      title: 'Un mismo aviso en cinco canales distintos',
      description:
        'Cuando la comunicación se reparte entre grupos, correos y mensajes directos, la institución pierde control sobre qué se comunicó y a quién.',
      bullets: [
        'Avisos repetidos y versiones diferentes.',
        'Familias que no ven la información a tiempo.',
        'Equipos que no saben qué mensaje ya se envió.',
        'Sin historial para resolver dudas.',
      ],
    },
    howItWorks: [
      { title: 'Se redacta la novedad', description: 'El equipo autorizado prepara el contenido y define el alcance.' },
      { title: 'Se publica', description: 'La novedad aparece en el espacio de los usuarios correspondientes.' },
      { title: 'Se notifica', description: 'La institución envía una notificación push o por correo según los canales que habilite.' },
      { title: 'Se consulta', description: 'El historial permite revisar qué se comunicó y cuándo.' },
    ],
    includes: [
      'Novedades institucionales',
      'Notificaciones por rol',
      'Historial de comunicaciones',
      'Canales configurables',
      'Acceso desde Web, PWA y app Android',
    ],
    availability: [
      { vertical: 'deportiva', label: 'Novedades y push', status: 'disponible' },
      { vertical: 'educativa', label: 'Mensajes y comunicaciones', status: 'disponible' },
      { vertical: 'fitness', label: 'Novedades del gimnasio', status: 'disponible' },
      { vertical: 'natatorios', label: 'Comunicaciones a familias', status: 'disponible' },
    ],
    benefits: [
      { title: 'Un canal identificable', description: 'La comunidad sabe dónde encontrar las novedades de la institución.' },
      { title: 'Menos ruido', description: 'Cada rol recibe la información que le corresponde.' },
      { title: 'Historial disponible', description: 'Las comunicaciones quedan registradas para consulta.' },
    ],
    faqs: [
      { question: '¿Las notificaciones push están incluidas?', answer: 'Sí. La plataforma envía notificaciones push y correo según los canales que habilite la institución.' },
      { question: '¿Puedo enviar mensajes a un curso específico?', answer: 'Sí. La plataforma permite segmentar por curso, comisión, actividad o rol según la estructura de la institución.' },
      { question: '¿Reemplaza al correo electrónico?', answer: 'No necesariamente. Puede complementarlo. La institución define qué canales utiliza.' },
    ],
    related: ['gestion-documental', 'gestion-de-cuotas', 'reportes'],
    verticals: ['deportiva', 'educativa', 'fitness', 'natatorios'],
  },
  {
    slug: 'control-de-acceso',
    name: 'Control de acceso',
    shortName: 'Accesos',
    seoTitle: 'Control de acceso y credenciales digitales | ClassClick',
    seoDescription:
      'Registrá ingresos y validá credenciales digitales según el equipamiento de cada institución. Control de acceso para natatorios, gimnasios y eventos deportivos.',
    icon: QrCode,
    summary:
      'Control de ingreso y validación de credenciales digitales. El módulo se adapta a distintas modalidades —QR desde un dispositivo compatible, NFC con hardware específico o registro manual— según la operación de cada institución.',
    problem: {
      title: 'Saber quién entró no debería depender de una lista en papel',
      description:
        'Cuando el acceso se controla manualmente, es difícil validar credenciales, detectar membresías vencidas y conservar un registro confiable.',
      bullets: [
        'Ingresos sin registro o con planillas incompletas.',
        'Credenciales vencidas que pasan desapercibidas.',
        'Eventos con colas y validaciones manuales.',
        'Sin historial para auditar o resolver reclamos.',
      ],
    },
    howItWorks: [
      { title: 'La credencial existe', description: 'El alumno o socio tiene su carnet digital o credencial habilitada.' },
      { title: 'Se presenta en el acceso', description: 'El operador escanea el código QR o valida la credencial con el hardware disponible.' },
      { title: 'La plataforma responde', description: 'Se confirma si la credencial es válida y si el estado permite el ingreso.' },
      { title: 'Queda el registro', description: 'El ingreso se guarda con fecha, método y resultado.' },
    ],
    includes: [
      'Validación de credenciales digitales',
      'Lectura de QR desde dispositivos compatibles',
      'Validación NFC con hardware específico',
      'Registro de ingresos',
      'Estados de socio o alumno',
      'Operadores autorizados e historial',
    ],
    availability: [
      { vertical: 'deportiva', label: 'Eventos y credenciales', status: 'consultar', note: 'Acceso para eventos con QR. El alcance se define con la institución.' },
      { vertical: 'educativa', label: 'Según la operación', status: 'consultar', note: 'Se evalúa con la institución; no es un módulo central de la solución.' },
      { vertical: 'fitness', label: 'Ingreso al establecimiento', status: 'disponible', note: 'Validación por QR desde la plataforma.' },
      { vertical: 'natatorios', label: 'Ingreso al natatorio', status: 'disponible', note: 'Credenciales QR/NFC según el equipamiento disponible.' },
    ],
    benefits: [
      { title: 'Validación objetiva', description: 'La credencial y el estado del socio se verifican en el momento.' },
      { title: 'Registro confiable', description: 'Cada ingreso conserva su resultado y método de validación.' },
      { title: 'Adaptable al equipamiento', description: 'La modalidad se define según los dispositivos disponibles en cada institución.' },
    ],
    screenshotId: 'alumno',
    screenshotCaption: 'Portal del alumno con carnet digital y acceso a su credencial.',
    faqs: [
      { question: '¿Necesito un lector especial?', answer: 'Para QR alcanza con un dispositivo compatible con cámara. NFC requiere un lector o dispositivo con esa tecnología. La modalidad se define con la institución.' },
      { question: '¿Funciona sin internet?', answer: 'La operación principal es con conectividad. Cualquier modo offline se evalúa según el equipamiento y el escenario de la institución.' },
      { question: '¿Qué pasa si una membresía está vencida?', answer: 'La validación puede informar el estado y rechazar el ingreso según las reglas de la institución.' },
    ],
    related: ['carnet-digital', 'control-de-asistencia', 'gestion-de-cuotas'],
    verticals: ['deportiva', 'educativa', 'fitness', 'natatorios'],
  },
  {
    slug: 'carnet-digital',
    name: 'Carnet digital',
    shortName: 'Carnet digital',
    seoTitle: 'Carnet digital y credencial para alumnos y socios',
    seoDescription:
      'Cada alumno o socio accede a su credencial digital desde el celular, con QR y datos de identificación.',
    icon: BadgeCheck,
    summary:
      'Una credencial accesible desde el celular, conectada con el estado del alumno o socio y utilizable en accesos y eventos.',
    problem: {
      title: 'La credencial de papel se pierde, se rompe o queda desactualizada',
      description:
        'Emitir carnets físicos requiere tiempo, impresión y reposición. Además, no siempre refleja el estado actual del alumno o socio.',
      bullets: [
        'Carnets vencidos que siguen circulando.',
        'Reposiciones constantes.',
        'Sin vínculo con el estado de la cuota o la membresía.',
        'Dificultad para validar la identidad en el acceso.',
      ],
    },
    howItWorks: [
      { title: 'El alumno ingresa', description: 'Accede a su portal desde el navegador, la PWA o la app Android.' },
      { title: 'Abre su credencial', description: 'Ve su carnet digital con los datos habilitados.' },
      { title: 'Muestra el código', description: 'El QR permite validar la credencial cuando la institución lo habilita.' },
      { title: 'El estado se actualiza', description: 'La credencial refleja la situación del alumno o socio.' },
    ],
    includes: [
      'Credencial desde el celular',
      'Código QR',
      'Datos de identificación',
      'Acceso desde Web, PWA y app Android',
      'Vínculo con el estado del alumno o socio',
    ],
    availability: [
      { vertical: 'deportiva', label: 'Carnet del alumno', status: 'disponible' },
      { vertical: 'educativa', label: 'Credencial y certificados', status: 'disponible' },
      { vertical: 'fitness', label: 'Credencial del socio', status: 'disponible' },
      { vertical: 'natatorios', label: 'Credencial QR/NFC', status: 'disponible' },
    ],
    benefits: [
      { title: 'Siempre disponible', description: 'El alumno o socio lleva su credencial en el celular.' },
      { title: 'Menos impresión', description: 'Se reduce la emisión y reposición de carnets físicos.' },
      { title: 'Identidad verificable', description: 'El código permite validar la credencial en el acceso.' },
    ],
    screenshotId: 'alumno',
    screenshotCaption: 'Carnet digital del alumno en el portal móvil de ClassClick.',
    faqs: [
      { question: '¿El carnet funciona sin internet?', answer: 'El acceso a la plataforma requiere conectividad. La validación offline debe evaluarse según el escenario y el equipamiento.' },
      { question: '¿Se puede personalizar?', answer: 'La institución define su identidad visual y los datos que se muestran en la credencial.' },
      { question: '¿Incluye NFC?', answer: 'La credencial digital se basa en QR. La validación NFC depende del equipamiento y del módulo de acceso.' },
    ],
    related: ['control-de-acceso', 'control-de-asistencia', 'gestion-de-cuotas'],
    verticals: ['deportiva', 'educativa', 'fitness', 'natatorios'],
  },
  {
    slug: 'inscripciones-y-cupos',
    name: 'Inscripciones y cupos',
    shortName: 'Inscripciones',
    seoTitle: 'Inscripciones y cupos para actividades | ClassClick',
    seoDescription:
      'Gestioná inscripciones a cursos, comisiones, clases o actividades con cupos, listas de espera y seguimiento.',
    icon: ListChecks,
    summary:
      'Un circuito ordenado para inscribir alumnos o socios, controlar la capacidad y mantener una lista de espera cuando no hay lugar.',
    problem: {
      title: 'La demanda crece, pero los cupos se controlan a mano',
      description:
        'Cuando las inscripciones llegan por mensajes y planillas, la institución no sabe con certeza cuántos lugares quedan ni quién está esperando.',
      bullets: [
        'Sobrecupos accidentales.',
        'Listas de espera en conversaciones privadas.',
        'Cambios de horario que desordenan todo.',
        'Familias que no reciben confirmación.',
      ],
    },
    howItWorks: [
      { title: 'Se publica la actividad', description: 'La institución define horario, nivel y capacidad.' },
      { title: 'El alumno se inscribe', description: 'La inscripción queda registrada con su estado.' },
      { title: 'Se controla el cupo', description: 'Si la clase está completa, se habilita la lista de espera.' },
      { title: 'Se confirma', description: 'La institución y la familia conocen el resultado de la inscripción.' },
    ],
    includes: [
      'Inscripciones a cursos, comisiones o actividades',
      'Cupos por horario',
      'Listas de espera',
      'Estados de inscripción',
      'Cambios y cancelaciones según reglas',
    ],
    availability: [
      { vertical: 'deportiva', label: 'Cursos y actividades', status: 'disponible' },
      { vertical: 'educativa', label: 'Inscripciones y comisiones', status: 'disponible' },
      { vertical: 'fitness', label: 'Clases y cupos', status: 'disponible' },
      { vertical: 'natatorios', label: 'Inscripciones y cupos', status: 'disponible' },
    ],
    benefits: [
      { title: 'Capacidad bajo control', description: 'La institución sabe cuántos lugares quedan en cada horario.' },
      { title: 'Orden en la espera', description: 'La lista de espera deja de depender de mensajes sueltos.' },
      { title: 'Menos incertidumbre', description: 'Cada inscripción tiene un estado consultable.' },
    ],
    faqs: [
      { question: '¿Se puede limitar la cantidad de inscriptos?', answer: 'Sí. Cada actividad u horario puede tener una capacidad definida por la institución.' },
      { question: '¿La lista de espera es automática?', answer: 'El circuito contempla lista de espera. Las reglas de asignación y prioridad se configuran según la operación.' },
      { question: '¿Sirve para natatorios?', answer: 'Sí. Natatorios utiliza inscripciones, cupos y niveles como parte de su operación.' },
    ],
    related: ['gestion-de-cuotas', 'control-de-asistencia', 'carnet-digital'],
    verticals: ['deportiva', 'educativa', 'fitness', 'natatorios'],
  },
  {
    slug: 'reportes',
    name: 'Reportes',
    shortName: 'Reportes',
    seoTitle: 'Reportes de gestión, cobranza y asistencia',
    seoDescription:
      'Consultá indicadores de alumnos, socios, cobranza y asistencia, con exportaciones para el equipo administrativo.',
    icon: FileSearch,
    summary:
      'Información para decidir: cobranza, asistencia, ocupación y gestión en reportes consultables y exportables.',
    problem: {
      title: 'Los datos existen, pero no llegan a tiempo',
      description:
        'Cuando la información está repartida en planillas, el cierre de mes y las decisiones diarias dependen de trabajo manual.',
      bullets: [
        'Reportes armados a mano.',
        'Datos que no coinciden entre áreas.',
        'Dificultad para ver la evolución de la cobranza.',
        'Poca visibilidad sobre asistencia y ocupación.',
      ],
    },
    howItWorks: [
      { title: 'Los datos se registran', description: 'Cuotas, pagos, asistencias e inscripciones se cargan en la plataforma.' },
      { title: 'Se consulta el reporte', description: 'Administración filtra por período, curso o estado.' },
      { title: 'Se exporta', description: 'La información se descarga para análisis o respaldo.' },
      { title: 'Se decide', description: 'El equipo usa los indicadores para ajustar la operación.' },
    ],
    includes: [
      'Reportes de cobranza',
      'Reportes de asistencia',
      'Indicadores de socios o alumnos',
      'Exportación de información',
      'Filtros por período y estado',
    ],
    availability: [
      { vertical: 'deportiva', label: 'Cobranza y gestión', status: 'disponible' },
      { vertical: 'educativa', label: 'Académicos y financieros', status: 'disponible' },
      { vertical: 'fitness', label: 'Socios y cobranza', status: 'disponible' },
      { vertical: 'natatorios', label: 'Operativos y financieros', status: 'disponible' },
    ],
    benefits: [
      { title: 'Menos trabajo manual', description: 'La información se consulta y exporta sin reconstruir planillas.' },
      { title: 'Visión compartida', description: 'Las áreas trabajan con la misma base de datos.' },
      { title: 'Decisiones con contexto', description: 'Los indicadores se leen junto con la operación que los genera.' },
    ],
    faqs: [
      { question: '¿Se pueden exportar los reportes?', answer: 'Sí. La plataforma permite exportar la información para el equipo administrativo. El formato disponible depende del módulo.' },
      { question: '¿Incluye reportes académicos?', answer: 'Educativa incluye reportes académicos y financieros. El detalle se define con la institución.' },
      { question: '¿Los reportes son en tiempo real?', answer: 'Se calculan sobre la información registrada. La frecuencia y el detalle dependen del módulo.' },
    ],
    related: ['gestion-de-cuotas', 'control-de-asistencia', 'comunicaciones'],
    verticals: ['deportiva', 'educativa', 'fitness', 'natatorios'],
  },
]

export function getFeature(slug: string): FeaturePageContent | undefined {
  return features.find((feature) => feature.slug === slug)
}

export const featureHighlights = [
  { icon: WalletCards, label: 'Cuotas y cobranza' },
  { icon: ClipboardCheck, label: 'Asistencias' },
  { icon: BadgeCheck, label: 'Carnet digital' },
  { icon: FileText, label: 'Documentación' },
  { icon: MessageSquareText, label: 'Comunicaciones' },
  { icon: QrCode, label: 'Control de acceso' },
  { icon: CalendarClock, label: 'Horarios y cupos' },
  { icon: ShieldCheck, label: 'Roles y permisos' },
  { icon: Smartphone, label: 'Web, PWA y Android' },
  { icon: Receipt, label: 'Pagos y comprobantes' },
  { icon: CreditCard, label: 'Mercado Pago' },
  { icon: CheckCircle2, label: 'Reportes' },
]
