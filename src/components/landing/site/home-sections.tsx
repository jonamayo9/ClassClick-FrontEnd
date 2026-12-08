import { Link } from 'react-router-dom'
import {
  ArrowRight,
  BadgeCheck,
  ChartNoAxesCombined,
  Check,
  Cloud,
  CreditCard,
  FileText,
  GraduationCap,
  LayoutDashboard,
  Mail,
  MessageCircle,
  MessagesSquare,
  MonitorSmartphone,
  Receipt,
  ShieldCheck,
  Smartphone,
  UsersRound,
  WalletCards,
  Waves,
  type LucideIcon,
} from 'lucide-react'
import { Container, SectionHeading } from './primitives'
import { divisionStyles, type DivisionTheme } from './theme'
import { CtaBand, FaqList, TrustStrip } from './content-sections'
import { PhoneFrame } from './product-shot'
import { DemoRequestForm } from './demo-request-form'
import { CONTACT_EMAIL, generalFaqs, howToStart, productScreenshots, trustPoints, whatsappLink } from '@/content/site'
import { verticalList } from '@/content/verticals'
import { featureHighlights } from '@/content/features'

const solutionIcons: Record<DivisionTheme, LucideIcon> = {
  educativa: GraduationCap,
  deportiva: UsersRound,
  fitness: CreditCard,
  natatorios: Waves,
}

function SolutionCard({ theme }: { theme: DivisionTheme }) {
  const vertical = verticalList.find((item) => item.slug === theme)
  if (!vertical) return null
  const styles = divisionStyles[theme]
  const Icon = solutionIcons[theme]

  return (
    <Link
      to={`/${vertical.slug}`}
      className={`group relative flex h-full flex-col overflow-hidden rounded-[16px] border bg-cc-card/60 p-5 transition duration-200 hover:-translate-y-1 hover:bg-cc-card/85 ${styles.cardBorder} ${styles.cardHover} ${styles.cardGlow}`}
    >
      <div className={`pointer-events-none absolute -right-12 -top-12 h-40 w-40 rounded-full blur-[60px] ${styles.glow}`} aria-hidden="true" />
      <div className="relative flex items-start justify-between gap-3">
        <span className={`flex h-11 w-11 items-center justify-center rounded-xl border ${styles.iconTile}`}>
          <Icon className="h-5 w-5" strokeWidth={1.8} aria-hidden="true" />
        </span>
        <span className={`flex h-9 w-9 items-center justify-center rounded-full border border-white/10 bg-white/[0.03] text-slate-300 transition group-hover:translate-x-0.5 group-hover:text-white`}>
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </span>
      </div>
      <h3 className="relative mt-5 text-[21px] font-bold tracking-[-0.025em] text-white">{`ClassClick ${vertical.shortName}`}</h3>
      <p className="relative mt-1.5 text-[12px] font-medium text-slate-400">{vertical.tagline}</p>
      <p className="relative mt-3 text-[13px] leading-6 text-cc-muted">{vertical.homeDescription}</p>
      <ul className="relative mt-4 flex flex-wrap gap-1.5">
        {vertical.features.slice(0, 4).map((feature) => (
          <li key={feature.title} className="rounded-full border border-white/[0.07] bg-white/[0.025] px-2.5 py-1 text-[10.5px] font-medium text-slate-300">
            {feature.title}
          </li>
        ))}
      </ul>
      <span className={`relative mt-5 inline-flex items-center gap-1.5 text-[12.5px] font-semibold ${styles.accentLightText}`}>
        Ver solución
        <ArrowRight className="h-3.5 w-3.5 transition group-hover:translate-x-0.5" aria-hidden="true" />
      </span>
    </Link>
  )
}

export function HomeHero() {
  return (
    <section className="relative overflow-hidden border-b border-white/[0.06]">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_16%_16%,rgba(0,140,255,0.18),transparent_34%),radial-gradient(circle_at_80%_24%,rgba(0,207,165,0.09),transparent_30%),radial-gradient(circle_at_54%_96%,rgba(139,92,246,0.08),transparent_34%)]" aria-hidden="true" />
      <div className="landing-grid pointer-events-none absolute inset-0 opacity-40" aria-hidden="true" />
      <div className="pointer-events-none absolute -left-40 top-12 h-80 w-80 rounded-full bg-cc-blue/10 blur-[120px]" aria-hidden="true" />
      <div className="pointer-events-none absolute -right-32 top-1/3 h-72 w-72 rounded-full bg-cc-cyan/10 blur-[120px]" aria-hidden="true" />

      <Container className="relative pb-14 pt-12 sm:pb-16 sm:pt-16 lg:pb-20 lg:pt-20">
        <div className="grid items-center gap-10 lg:grid-cols-[1.08fr_0.92fr] lg:gap-14">
          <div className="max-w-[660px]">
            <span className="inline-flex items-center gap-2 rounded-full border border-cc-blue/25 bg-cc-blue/10 px-3 py-1.5 text-[10.5px] font-semibold uppercase tracking-[0.18em] text-cc-blue-light">
              Plataforma de gestión institucional
            </span>
            <h1 className="mt-5 text-[36px] font-extrabold leading-[1.03] tracking-[-0.05em] text-white sm:text-[48px] lg:text-[58px]">
              La gestión de tu institución,
              <br />
              <span className="bg-[linear-gradient(92deg,#32B9FF_0%,#00CFA5_55%,#C4B5FD_100%)] bg-clip-text text-transparent">
                en un solo lugar
              </span>
            </h1>
            <p className="mt-5 max-w-[600px] text-[15px] leading-7 text-cc-muted sm:text-[17px] sm:leading-8">
              Deportiva, Educativa, Fitness y Natatorios. Personas, actividades, cuotas, documentación, comunicaciones y
              accesos en una plataforma Web, PWA y con app Android para alumnos y socios.
            </p>

            <div className="mt-7 flex flex-col gap-3 sm:flex-row">
              <Link to="/contacto" className={divisionStyles.educativa.primaryButton}>
                Solicitar demo
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <a href="#soluciones" className={divisionStyles.educativa.secondaryButton}>
                Ver soluciones
              </a>
            </div>

            <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-6">
              <TrustStrip items={trustPoints} />
              <span className="hidden h-4 w-px bg-white/10 sm:block" aria-hidden="true" />
              <span className="text-[11px] text-slate-400">7 días de prueba · Sin tarjeta para solicitarla</span>
            </div>
          </div>

          <div className="relative mx-auto w-full max-w-[340px]">
            <div className="absolute -inset-10 rounded-[4rem] bg-[radial-gradient(circle,rgba(0,140,255,0.18),transparent_68%)] blur-2xl" aria-hidden="true" />
            <div className="relative">
              <PhoneFrame screenshot={productScreenshots.cobranza} priority />
              <div className="absolute -left-5 bottom-24 hidden rounded-xl border border-cc-border bg-cc-bg/95 px-3.5 py-2.5 shadow-[0_18px_50px_-24px_rgba(0,0,0,0.9)] backdrop-blur sm:block">
                <span className="flex items-center gap-2 text-[11px] font-semibold text-white">
                  <WalletCards className="h-3.5 w-3.5 text-cc-blue-light" aria-hidden="true" />
                  Cobranza
                </span>
              </div>
              <div className="absolute -right-4 top-24 hidden rounded-xl border border-cc-border bg-cc-bg/95 px-3.5 py-2.5 shadow-[0_18px_50px_-24px_rgba(0,0,0,0.9)] backdrop-blur sm:block">
                <span className="flex items-center gap-2 text-[11px] font-semibold text-white">
                  <WalletCards className="h-3.5 w-3.5 text-cc-blue-light" aria-hidden="true" />
                  Cuotas y pagos
                </span>
              </div>
            </div>
          </div>
        </div>
      </Container>
    </section>
  )
}

export function SolutionsSection() {
  return (
    <section id="soluciones" className="scroll-mt-24 border-b border-white/[0.06] py-14 sm:py-16 lg:py-20">
      <Container>
        <SectionHeading
          align="center"
          eyebrow="Soluciones"
          title="Elegí por dónde ordenar tu institución"
          description="Cuatro soluciones con el mismo cuidado por la gestión diaria, adaptadas al lenguaje y los circuitos de cada tipo de institución."
        />
        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {verticalList.map((vertical) => (
            <SolutionCard key={vertical.slug} theme={vertical.slug} />
          ))}
        </div>
      </Container>
    </section>
  )
}

const benefits = [
  {
    icon: LayoutDashboard,
    title: 'Todo centralizado',
    description: 'Personas, actividades, cuotas, documentación y comunicaciones en una sola estructura.',
  },
  {
    icon: ShieldCheck,
    title: 'Cada rol en su lugar',
    description: 'Administración, docentes, familias, socios o instructores acceden solo a lo que les corresponde.',
  },
  {
    icon: Receipt,
    title: 'Cobranza con contexto',
    description: 'Las cuotas se conectan con cada alumno o socio, su estado y su historial.',
  },
  {
    icon: FileText,
    title: 'Documentación ordenada',
    description: 'Legajos, solicitudes y archivos dejan de estar dispersos en correos o carpetas.',
  },
  {
    icon: MessagesSquare,
    title: 'Menos canales sueltos',
    description: 'Novedades y notificaciones dentro de la plataforma, con historial consultable.',
  },
  {
    icon: Cloud,
    title: 'Web, PWA y Android',
    description: 'Accedé desde el navegador, instalá la PWA o usá la app Android para alumnos y socios.',
  },
]

export function BenefitsSection() {
  return (
    <section id="beneficios" className="scroll-mt-24 border-b border-white/[0.06] py-14 sm:py-16 lg:py-20">
      <Container>
        <SectionHeading
          align="center"
          eyebrow="Por qué ClassClick"
          title="Menos tareas sueltas. Más claridad para tu equipo."
          description="Una plataforma pensada para que la información deje de depender de planillas, mensajes y memoria."
        />
        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {benefits.map(({ icon: Icon, title, description }) => (
            <article
              key={title}
              className="group rounded-[14px] border border-cc-border bg-cc-card/55 p-6 transition duration-200 hover:-translate-y-0.5 hover:border-cc-blue/50 hover:bg-cc-card/85"
            >
              <span className={`flex h-11 w-11 items-center justify-center rounded-xl border ${divisionStyles.educativa.iconTile}`}>
                <Icon className="h-5 w-5" strokeWidth={1.8} aria-hidden="true" />
              </span>
              <h3 className="mt-5 text-[19px] font-bold tracking-[-0.02em] text-white">{title}</h3>
              <p className="mt-2.5 text-[13.5px] leading-6 text-cc-muted">{description}</p>
            </article>
          ))}
        </div>
      </Container>
    </section>
  )
}

const transversalLinks = [
  { ...featureHighlights[0], to: '/funcionalidades/gestion-de-cuotas', description: 'Cuotas, vencimientos, pagos y comprobantes.' },
  { ...featureHighlights[1], to: '/funcionalidades/control-de-asistencia', description: 'Registro por clase, curso o actividad.' },
  { ...featureHighlights[2], to: '/funcionalidades/carnet-digital', description: 'Credencial desde el celular con QR.' },
  { ...featureHighlights[3], to: '/funcionalidades/gestion-documental', description: 'Legajos, solicitudes y archivos.' },
  { ...featureHighlights[4], to: '/funcionalidades/comunicaciones', description: 'Novedades y notificaciones por rol.' },
  { ...featureHighlights[5], to: '/funcionalidades/control-de-acceso', description: 'Ingresos y credenciales digitales.' },
  { ...featureHighlights[6], to: '/funcionalidades/inscripciones-y-cupos', description: 'Inscripciones, capacidad y espera.' },
  { ...featureHighlights[7], to: '/funcionalidades', description: 'Permisos por módulo y por institución.' },
  { ...featureHighlights[8], to: '/funcionalidades/carnet-digital', description: 'Experiencia Web, PWA y Android.' },
  { ...featureHighlights[9], to: '/funcionalidades/gestion-de-cuotas', description: 'Registro y revisión de operaciones.' },
  { ...featureHighlights[10], to: '/funcionalidades/mercado-pago', description: 'Conexión con la cuenta de la institución.' },
  { ...featureHighlights[11], to: '/funcionalidades/reportes', description: 'Indicadores y exportaciones.' },
]

export function TransversalFeaturesSection() {
  return (
    <section id="funcionalidades" className="scroll-mt-24 border-b border-white/[0.06] py-14 sm:py-16 lg:py-20">
      <Container>
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <SectionHeading
            eyebrow="Funcionalidades transversales"
            title="La base que comparten las cuatro soluciones"
            description="Cada vertical tiene sus módulos propios. Estas capacidades aparecen en todas o en la mayoría de las soluciones."
          />
          <Link
            to="/funcionalidades"
            className="inline-flex shrink-0 items-center gap-2 text-sm font-semibold text-cc-blue-light transition hover:text-white"
          >
            Ver catálogo completo
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
        <div className="mt-9 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {transversalLinks.map(({ icon: Icon, label, to, description }) => (
            <Link
              key={`${label}-${to}`}
              to={to}
              className="group flex items-start gap-3 rounded-[13px] border border-cc-border bg-cc-card/45 p-4 transition hover:-translate-y-0.5 hover:border-cc-blue/45 hover:bg-cc-card/80"
            >
              <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border ${divisionStyles.educativa.iconTile}`}>
                <Icon className="h-4 w-4" strokeWidth={1.8} aria-hidden="true" />
              </span>
              <span className="min-w-0">
                <span className="block text-[13.5px] font-semibold text-white">{label}</span>
                <span className="mt-1 block text-[11.5px] leading-5 text-cc-muted">{description}</span>
              </span>
            </Link>
          ))}
        </div>
      </Container>
    </section>
  )
}

export function MobileExperienceSection() {
  return (
    <section id="tecnologia" className="scroll-mt-24 overflow-hidden border-b border-white/[0.06] bg-cc-surface/35 py-14 sm:py-16 lg:py-20">
      <Container>
        <div className="grid items-center gap-10 lg:grid-cols-[0.9fr_1.1fr] lg:gap-16">
          <div className="relative order-2 lg:order-1">
            <div className="absolute -inset-8 rounded-[3rem] bg-[radial-gradient(circle,rgba(0,140,255,0.16),transparent_70%)] blur-2xl" aria-hidden="true" />
            <PhoneFrame screenshot={productScreenshots.docente} />
          </div>

          <div className="order-1 lg:order-2">
            <SectionHeading
              eyebrow="Experiencia Web, PWA y Android"
              title="Tu institución, desde cualquier dispositivo"
              description="ClassClick funciona en el navegador y se adapta a computadoras, tablets y celulares. En dispositivos compatibles puede instalarse como PWA. La app Android acompaña a alumnos y socios."
            />
            <div className="mt-7 grid gap-3 sm:grid-cols-2">
              {[
                { icon: MonitorSmartphone, title: 'Web', text: 'Para la administración, los listados, la recepción y los reportes.' },
                { icon: Smartphone, title: 'App Android', text: 'Para alumnos y socios: cuotas, asistencias, documentos y credencial.' },
                { icon: BadgeCheck, title: 'PWA instalable', text: 'Se agrega a la pantalla de inicio desde el navegador compatible.' },
                { icon: MessageCircle, title: 'Notificaciones', text: 'Push y correo según los canales que habilite la institución.' },
              ].map(({ icon: Icon, title, text }) => (
                <div key={title} className="rounded-[12px] border border-white/[0.07] bg-cc-card/45 p-4">
                  <Icon className={`h-4 w-4 ${divisionStyles.educativa.accentLightText}`} aria-hidden="true" />
                  <p className="mt-2 text-[13px] font-semibold text-white">{title}</p>
                  <p className="mt-1 text-[11.5px] leading-5 text-cc-muted">{text}</p>
                </div>
              ))}
            </div>
            <p className="mt-4 text-[11px] leading-5 text-slate-400">
              La administración completa y la operación de Natatorios se realizan desde Web y PWA. La app Android está
              orientada a alumnos y socios. Consultá con el equipo por el acceso a la app.
            </p>
          </div>
        </div>
      </Container>
    </section>
  )
}

export function PaymentsAdminSection() {
  return (
    <section id="pagos" className="scroll-mt-24 border-b border-white/[0.06] py-14 sm:py-16 lg:py-20">
      <Container>
        <div className="grid items-center gap-10 lg:grid-cols-[1.1fr_0.9fr] lg:gap-16">
          <div>
            <SectionHeading
              eyebrow="Pagos y administración"
              title="La cobranza conectada con la operación"
              description="Las cuotas no viven en una planilla aparte: se vinculan con cada alumno o socio, su actividad y su historial."
            />
            <div className="mt-7 space-y-3">
              {[
                { icon: WalletCards, title: 'Cuotas y vencimientos', text: 'Definí conceptos, becas, descuentos y fechas según la institución.' },
                { icon: Receipt, title: 'Pagos y comprobantes', text: 'Registrá operaciones y revisá los comprobantes con su estado.' },
                { icon: CreditCard, title: 'Mercado Pago', text: 'Cada institución conecta su cuenta para cobrar cuotas online desde la plataforma.' },
                { icon: ChartNoAxesCombined, title: 'Reportes de cobranza', text: 'Consultá la situación y exportá la información para el cierre.' },
              ].map(({ icon: Icon, title, text }) => (
                <div key={title} className="flex items-start gap-3 rounded-[12px] border border-white/[0.07] bg-cc-card/40 p-4">
                  <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border ${divisionStyles.deportiva.iconTile}`}>
                    <Icon className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <div>
                    <p className="text-[13.5px] font-semibold text-white">{title}</p>
                    <p className="mt-1 text-[12px] leading-5 text-cc-muted">{text}</p>
                  </div>
                </div>
              ))}
            </div>
            <Link to="/funcionalidades/gestion-de-cuotas" className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-cc-green-bright transition hover:text-white">
              Ver gestión de cuotas
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>

          <div className="relative mx-auto w-full max-w-[300px]">
            <div className="absolute -inset-8 rounded-[3rem] bg-[radial-gradient(circle,rgba(0,207,165,0.14),transparent_70%)] blur-2xl" aria-hidden="true" />
            <PhoneFrame screenshot={productScreenshots.cobranza} />
          </div>
        </div>
      </Container>
    </section>
  )
}

export function HowToStartSection() {
  return (
    <section id="como-empezar" className="scroll-mt-24 border-b border-white/[0.06] py-14 sm:py-16 lg:py-20">
      <Container>
        <SectionHeading
          align="center"
          eyebrow="Cómo comenzar"
          title="De la conversación a la operación"
          description="Un recorrido acompañado para que la plataforma se adapte a tu institución y no al revés."
        />
        <ol className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {howToStart.map((step, index) => (
            <li key={step.title} className="relative rounded-[14px] border border-cc-border bg-cc-card/55 p-5">
              <span className={`flex h-9 w-9 items-center justify-center rounded-xl border text-[12px] font-bold ${divisionStyles.educativa.iconTile}`}>
                {index + 1}
              </span>
              <h3 className="mt-4 text-[16px] font-bold text-white">{step.title}</h3>
              <p className="mt-2 text-[12.5px] leading-5 text-cc-muted">{step.description}</p>
            </li>
          ))}
        </ol>
        <div className="mt-8 text-center">
          <Link to="/contacto" className={divisionStyles.educativa.primaryButton}>
            Empezar por una conversación
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </Container>
    </section>
  )
}

export function ContactSection() {
  return (
    <section id="contacto" className="scroll-mt-24 border-b border-white/[0.06] py-14 sm:py-16 lg:py-20">
      <Container>
        <div className="grid gap-10 lg:grid-cols-[0.8fr_1.2fr] lg:items-start lg:gap-14">
          <div className="lg:sticky lg:top-24">
            <SectionHeading
              eyebrow="Demo y contacto"
              title="Contanos qué necesitás ordenar"
              description="Completá el formulario y el equipo te contacta para coordinar una demo o la prueba guiada de 7 días."
            />
            <div className="mt-7 space-y-3">
              <a
                href={whatsappLink('Hola, quiero solicitar una demo de ClassClick.')}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-3 rounded-[12px] border border-white/[0.07] bg-cc-card/40 p-4 text-sm text-slate-200 transition hover:border-emerald-400/40 hover:bg-cc-card/70"
              >
                <MessageCircle className="h-4 w-4 text-emerald-300" aria-hidden="true" />
                Hablar por WhatsApp
              </a>
              <a
                href={`mailto:${CONTACT_EMAIL}`}
                className="flex items-center gap-3 rounded-[12px] border border-white/[0.07] bg-cc-card/40 p-4 text-sm text-slate-200 transition hover:border-cc-blue/40 hover:bg-cc-card/70"
              >
                <Mail className="h-4 w-4 text-cc-blue-light" aria-hidden="true" />
                {CONTACT_EMAIL}
              </a>
            </div>
            <ul className="mt-6 space-y-2.5">
              {[
                'Prueba de 7 días con alta guiada.',
                'Sin tarjeta para solicitar la prueba.',
                'La suscripción comienza cuando confirmás el plan.',
              ].map((item) => (
                <li key={item} className="flex items-start gap-2 text-[12px] leading-5 text-cc-muted">
                  <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-cc-green-bright" aria-hidden="true" />
                  {item}
                </li>
              ))}
            </ul>
          </div>
          <DemoRequestForm source="home" />
        </div>
      </Container>
    </section>
  )
}

export function HomeFaqSection() {
  return <FaqList faqs={generalFaqs} theme="educativa" />
}

export function HomeFinalCta() {
  return (
    <CtaBand
      title="¿Listo para simplificar la gestión de tu institución?"
      description="Elegí tu solución, solicitá una demo y revisemos juntos el alcance para tu operación."
      primaryTo="/contacto"
      primaryLabel="Solicitar demo"
      secondaryTo="/prueba-gratis"
      secondaryLabel="Probar gratis"
      anchorId="demo-final"
    />
  )
}
