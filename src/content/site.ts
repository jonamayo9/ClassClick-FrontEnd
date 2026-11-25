export const SITE_URL = 'https://classclick.com.ar'
export const SITE_NAME = 'ClassClick'
export const SITE_LEGAL_NAME = 'Systems Dev Solutions'
export const CONTACT_EMAIL = 'soporte@classclick.com.ar'
export const WHATSAPP_BASE = 'https://wa.me/5491140733436'
export const DEFAULT_OG_IMAGE = `${SITE_URL}/landing/og-classclick.png`
export const DEFAULT_OG_IMAGE_ALT = 'ClassClick: tu institución, en un solo lugar'

export function whatsappLink(message: string): string {
  return `${WHATSAPP_BASE}?text=${encodeURIComponent(message)}`
}

export function absoluteUrl(path: string): string {
  if (path.startsWith('http')) return path
  return `${SITE_URL}${path.startsWith('/') ? path : `/${path}`}`
}

export type VerticalSlug = 'deportiva' | 'educativa' | 'fitness' | 'natatorios'

export type FeatureStatus = 'disponible' | 'consultar'

export const statusLabels: Record<FeatureStatus, string> = {
  disponible: 'Disponible',
  consultar: 'Consultar',
}

export const statusDescriptions: Record<FeatureStatus, string> = {
  disponible: 'Función incluida en la plataforma, según el plan y el alcance contratado.',
  consultar: 'Se define con la institución según su operación y las modalidades que utilice.',
}

export interface NavigationItem {
  label: string
  to: string
}

export const solutionNav: NavigationItem[] = [
  { label: 'Deportiva', to: '/deportiva' },
  { label: 'Educativa', to: '/educativa' },
  { label: 'Fitness y gimnasios', to: '/fitness' },
  { label: 'Natatorios', to: '/natatorios' },
]

export const primaryNav: NavigationItem[] = [
  { label: 'Funcionalidades', to: '/funcionalidades' },
  { label: 'Recursos', to: '/recursos' },
  { label: 'Precios', to: '/#precios' },
  { label: 'Contacto', to: '/contacto' },
]

export const footerNav = {
  soluciones: [
    ...solutionNav,
    { label: 'Comparar soluciones', to: '/comparar' },
  ],
  producto: [
    { label: 'Catálogo de funcionalidades', to: '/funcionalidades' },
    { label: 'Gestión de cuotas', to: '/funcionalidades/gestion-de-cuotas' },
    { label: 'Control de asistencia', to: '/funcionalidades/control-de-asistencia' },
    { label: 'Mercado Pago', to: '/funcionalidades/mercado-pago' },
    { label: 'Control de acceso', to: '/funcionalidades/control-de-acceso' },
    { label: 'Carnet digital', to: '/funcionalidades/carnet-digital' },
  ],
  recursos: [
    { label: 'Centro de recursos', to: '/recursos' },
    { label: 'Guía de implementación', to: '/recursos/guia-de-implementacion' },
    { label: 'Prueba y contratación', to: '/recursos/prueba-y-contratacion' },
    { label: 'Preguntas frecuentes', to: '/recursos/preguntas-frecuentes' },
    { label: 'Disponibilidad de las soluciones', to: '/recursos/estado-de-las-soluciones' },
  ],
  legal: [
    { label: 'Política de Privacidad', to: '/privacidad' },
    { label: 'Términos y Condiciones', to: '/terminos' },
  ],
}

export const trustPoints = [
  'Web y PWA',
  'App Android para alumnos y socios',
  'Roles y permisos',
  'Datos centralizados',
]

export const trialConditions = [
  {
    title: '7 días de prueba',
    text: 'La prueba se coordina con el equipo y se configura con la estructura inicial de tu institución.',
  },
  {
    title: 'Sin tarjeta para solicitar',
    text: 'No se solicita una tarjeta para pedir la prueba ni para conversar con el equipo.',
  },
  {
    title: 'Alta guiada',
    text: 'Creamos el acceso administrador, la identidad visual y los primeros usuarios junto a vos.',
  },
  {
    title: 'Suscripción mensual',
    text: 'La suscripción comienza únicamente cuando confirmás el plan y el alcance final.',
  },
]

export interface PlanContent {
  name: string
  envKey: 'VITE_PRICE_INITIAL' | 'VITE_PRICE_PRO' | 'VITE_PRICE_INSTITUTIONAL'
  fallback: string
  description: string
  items: string[]
  featured?: boolean
}

export const plans: PlanContent[] = [
  {
    name: 'Inicial',
    envKey: 'VITE_PRICE_INITIAL',
    fallback: 'Consultar',
    description: 'Para instituciones que quieren ordenar la gestión diaria y empezar a digitalizar.',
    items: [
      'Alumnos o socios',
      'Cuotas y comprobantes',
      'Carnet digital',
      'Soporte de arranque',
    ],
  },
  {
    name: 'Pro',
    envKey: 'VITE_PRICE_PRO',
    fallback: 'Consultar',
    description: 'Para instituciones que necesitan módulos avanzados y más automatización.',
    items: [
      'Todo lo del plan Inicial',
      'Documentación y legajos',
      'Comunicaciones y eventos',
      'Indumentaria',
    ],
    featured: true,
  },
  {
    name: 'Institucional',
    envKey: 'VITE_PRICE_INSTITUTIONAL',
    fallback: 'A medida',
    description: 'Para organizaciones con varias sedes, mayor volumen o necesidades especiales.',
    items: [
      'Multiempresa',
      'Configuración personalizada',
      'Acompañamiento prioritario',
      'Alcance a medida',
    ],
  },
]

export const scopeNote =
  'El alcance de cada módulo se confirma durante la implementación. Mercado Pago se conecta con la cuenta de cada institución. Correo, notificaciones push y almacenamiento se configuran según la operación.'

export interface ProductScreenshot {
  id: 'cobranza' | 'alumno' | 'docente'
  src: string
  alt: string
  title: string
  caption: string
  width: number
  height: number
}

export const productScreenshots: Record<ProductScreenshot['id'], ProductScreenshot> = {
  cobranza: {
    id: 'cobranza',
    src: '/landing/admin-panel.webp',
    alt: 'Panel de cobranza de ClassClick en un celular con resumen de cuotas, vencimientos y pagos.',
    title: 'Panel de cobranza',
    caption: 'Resumen de cuotas, vencimientos y medios de pago en una vista móvil real.',
    width: 391,
    height: 844,
  },
  alumno: {
    id: 'alumno',
    src: '/landing/student-panel.webp',
    alt: 'Portal del alumno en ClassClick con accesos a carnet, cuotas, novedades y sponsors.',
    title: 'Portal del alumno',
    caption: 'Novedades, sponsors y accesos del alumno desde el celular, sin datos personales.',
    width: 390,
    height: 668,
  },
  docente: {
    id: 'docente',
    src: '/landing/mobile-demo.webp',
    alt: 'Panel del docente de ClassClick con cursos, asistencias y accesos rápidos.',
    title: 'Panel del docente',
    caption: 'Cursos, asistencias y tareas del día desde el panel del docente.',
    width: 390,
    height: 780,
  },
}

export type DesktopScreenshotId = 'fitness' | 'natatorios'

export interface DesktopScreenshot {
  id: DesktopScreenshotId
  src: string
  alt: string
  title: string
  caption: string
  width: number
  height: number
}

export const desktopScreenshots: Record<DesktopScreenshotId, DesktopScreenshot> = {
  fitness: {
    id: 'fitness',
    src: '/landing/fitness-dashboard.webp',
    alt: 'Dashboard de ClassClick Fitness en escritorio con indicadores de socios, membresías, horarios y cobranza.',
    title: 'Dashboard de Fitness',
    caption:
      'Vista de escritorio con indicadores de socios, membresías, horarios, cupos y cobranza. Datos sintéticos de demostración.',
    width: 1440,
    height: 1000,
  },
  natatorios: {
    id: 'natatorios',
    src: '/landing/natatorios-dashboard.webp',
    alt: 'Panel de ClassClick Natatorios en escritorio con socios, inscripciones, cuotas, asistencias, recuperaciones y pruebas.',
    title: 'Panel de Natatorios',
    caption:
      'Vista de escritorio con socios, inscripciones, cuotas, asistencias, recuperaciones y clases de prueba. Datos sintéticos de demostración.',
    width: 1440,
    height: 1000,
  },
}

export const generalFaqs = [
  {
    question: '¿En qué plataformas está disponible ClassClick?',
    answer:
      'ClassClick está disponible en Web, como PWA instalable y mediante su aplicación Android para alumnos y socios. La administración completa se usa desde la Web. Consultá con el equipo por el acceso a la app.',
  },
  {
    question: '¿Puedo usar ClassClick si tengo varias sedes?',
    answer:
      'Sí, la plataforma contempla estructuras con varias sedes y empresas. La configuración concreta —usuarios, permisos y alcance— se define durante la implementación.',
  },
  {
    question: '¿Cómo se gestionan los pagos?',
    answer:
      'La institución define cuotas, vencimientos y medios de pago. ClassClick permite registrar pagos y comprobantes, y conectar la cuenta de Mercado Pago de la institución para cobrar online desde la plataforma.',
  },
  {
    question: '¿Los alumnos y las familias tienen su propio acceso?',
    answer:
      'Sí. Cada institución administra sus usuarios y permisos. Alumnos, familias, docentes y equipos administrativos acceden únicamente a los módulos que les corresponden.',
  },
  {
    question: '¿Qué pasa con los datos de mi institución?',
    answer:
      'La información se administra por institución, con roles y permisos. El tratamiento de datos se describe en la Política de Privacidad y en los Términos y Condiciones publicados en el sitio.',
  },
  {
    question: '¿Necesito instalar servidores o comprar hardware?',
    answer:
      'No para la gestión general: se accede desde el navegador o la app Android. Si la institución usa lectores QR/NFC o dispositivos de acceso, la puesta en marcha se coordina según el equipamiento disponible.',
  },
]

export const howToStart = [
  {
    title: 'Conversamos sobre tu institución',
    description:
      'Nos contás qué gestionás hoy, cuántas personas participan y qué necesitás ordenar primero.',
  },
  {
    title: 'Configuramos la prueba',
    description:
      'Creamos el acceso administrador, la identidad visual y la estructura inicial de la institución.',
  },
  {
    title: 'Probás el circuito completo',
    description:
      'Cargás alumnos o socios, cursos, cuotas y usuarios, y recorrés los módulos con acompañamiento.',
  },
  {
    title: 'Elegís el plan y continuás',
    description:
      'Si la plataforma se ajusta a tu operación, confirmás el plan y el alcance. La suscripción comienza en ese momento.',
  },
]
