import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight,
  Check,
  ChevronDown,
  CircleHelp,
  MessageCircle,
  ShieldCheck,
} from 'lucide-react'
import { Link as RouterLink } from 'react-router-dom'
import { Container, Eyebrow, SectionHeading } from './primitives'
import { divisionStyles, type DivisionTheme } from './theme'
import { statusDescriptions, statusLabels, whatsappLink, type FeatureStatus, type VerticalSlug } from '@/content/site'
import { features } from '@/content/features'
import { comparisonRows, verticals } from '@/content/verticals'

export function StatusBadge({ status, className = '' }: { status: FeatureStatus; className?: string }) {
  const styles: Record<FeatureStatus, string> = {
    disponible: 'border-emerald-400/25 bg-emerald-400/10 text-emerald-200',
    consultar: 'border-sky-400/25 bg-sky-400/10 text-sky-200',
  }

  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.12em] ${styles[status]} ${className}`}>
      {status === 'disponible' ? <Check className="h-3 w-3" aria-hidden="true" /> : <CircleHelp className="h-3 w-3" aria-hidden="true" />}
      {statusLabels[status]}
    </span>
  )
}

export function ScopeNote({ children }: { children?: ReactNode }) {
  return (
    <div className="rounded-[14px] border border-amber-300/15 bg-amber-300/[0.04] px-4 py-3.5 text-[12px] leading-6 text-amber-100/85">
      <p className="font-semibold text-amber-100">Alcance del módulo</p>
      <p className="mt-1">{children ?? 'El alcance de cada módulo se define durante la implementación. Mercado Pago se conecta con la cuenta de cada institución.'}</p>
    </div>
  )
}

export function ProblemSection({
  theme,
  eyebrow = 'El problema',
  title,
  description,
  problems,
}: {
  theme: DivisionTheme
  eyebrow?: string
  title: ReactNode
  description: string
  problems: { title: string; description: string }[]
}) {
  const styles = divisionStyles[theme]
  return (
    <section className="border-b border-white/[0.06] py-14 sm:py-16 lg:py-20">
      <Container>
        <SectionHeading theme={theme} eyebrow={eyebrow} title={title} description={description} />
        <div className="mt-9 grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
          {problems.map((problem, index) => (
            <article
              key={problem.title}
              className="relative rounded-[14px] border border-white/[0.07] bg-white/[0.02] p-5 transition duration-200 hover:-translate-y-0.5 hover:bg-white/[0.035]"
            >
              <span className="text-[10px] font-bold uppercase tracking-[0.18em] text-slate-400">
                {String(index + 1).padStart(2, '0')}
              </span>
              <h3 className="mt-3 text-[16px] font-bold tracking-[-0.015em] text-white">{problem.title}</h3>
              <p className="mt-2 text-[13px] leading-6 text-cc-muted">{problem.description}</p>
              <span className={`absolute inset-x-5 bottom-0 h-px bg-gradient-to-r from-transparent to-transparent ${styles.line}`} aria-hidden="true" />
            </article>
          ))}
        </div>
      </Container>
    </section>
  )
}

export function FlowSection({
  theme,
  flows,
  eyebrow = 'Cómo funciona',
  title,
  description,
}: {
  theme: DivisionTheme
  flows: { title: string; description: string; steps: { title: string; description: string }[] }[]
  eyebrow?: string
  title: ReactNode
  description: string
}) {
  const styles = divisionStyles[theme]
  return (
    <section className="border-b border-white/[0.06] py-14 sm:py-16 lg:py-20">
      <Container>
        <SectionHeading theme={theme} eyebrow={eyebrow} title={title} description={description} />
        <div className="mt-10 space-y-10 lg:space-y-14">
          {flows.map((flow, flowIndex) => (
            <article key={flow.title} className="grid gap-6 lg:grid-cols-[0.75fr_1.25fr] lg:items-start lg:gap-12">
              <div className={flowIndex % 2 === 1 ? 'lg:order-2' : ''}>
                <span className={`inline-flex h-9 w-9 items-center justify-center rounded-xl border text-[12px] font-bold ${styles.iconTile}`}>
                  {flowIndex + 1}
                </span>
                <h3 className="mt-4 text-[22px] font-bold tracking-[-0.025em] text-white sm:text-[25px]">{flow.title}</h3>
                <p className="mt-2.5 text-[14px] leading-6 text-cc-muted">{flow.description}</p>
              </div>
              <ol className={`grid gap-3 sm:grid-cols-2 ${flowIndex % 2 === 1 ? 'lg:order-1' : ''}`}>
                {flow.steps.map((step, stepIndex) => (
                  <li key={step.title} className="rounded-[13px] border border-white/[0.07] bg-cc-card/55 p-4">
                    <div className="flex items-center gap-2.5">
                      <span className={`flex h-6 w-6 items-center justify-center rounded-full text-[10px] font-bold ${styles.check}`}>
                        {stepIndex + 1}
                      </span>
                      <span className="text-[13.5px] font-semibold text-white">{step.title}</span>
                    </div>
                    <p className="mt-2 text-[12px] leading-5 text-cc-muted">{step.description}</p>
                  </li>
                ))}
              </ol>
            </article>
          ))}
        </div>
      </Container>
    </section>
  )
}

export function PortalSection({
  theme,
  portals,
  title = 'Un espacio para cada rol',
  description = 'La misma información, con el acceso y los permisos que corresponden a cada persona.',
}: {
  theme: DivisionTheme
  portals: { title: string; description: string; bullets: string[] }[]
  title?: string
  description?: string
}) {
  const styles = divisionStyles[theme]
  return (
    <section className="border-b border-white/[0.06] py-14 sm:py-16 lg:py-20">
      <Container>
        <SectionHeading theme={theme} eyebrow="Roles" title={title} description={description} />
        <div className="mt-9 grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
          {portals.map((portal) => (
            <article key={portal.title} className="rounded-[14px] border border-cc-border bg-cc-card/55 p-5">
              <h3 className="text-[16px] font-bold text-white">{portal.title}</h3>
              <p className="mt-2 text-[12.5px] leading-5 text-cc-muted">{portal.description}</p>
              <ul className="mt-4 space-y-2 border-t border-white/[0.07] pt-4">
                {portal.bullets.map((bullet) => (
                  <li key={bullet} className="flex items-start gap-2 text-[12px] leading-5 text-slate-300">
                    <Check className={`mt-0.5 h-3.5 w-3.5 shrink-0 ${styles.accentLightText}`} aria-hidden="true" />
                    {bullet}
                  </li>
                ))}
              </ul>
            </article>
          ))}
        </div>
      </Container>
    </section>
  )
}

export function AvailabilityTable({
  availability,
}: {
  availability: { vertical: VerticalSlug; label: string; status: FeatureStatus; note?: string }[]
}) {
  return (
    <div className="overflow-hidden rounded-[16px] border border-cc-border">
      <table className="w-full border-collapse text-left">
        <caption className="sr-only">Disponibilidad de la funcionalidad por solución</caption>
        <thead>
          <tr className="border-b border-cc-border bg-cc-surface/70">
            <th scope="col" className="px-4 py-3 text-[11px] font-bold uppercase tracking-[0.14em] text-slate-400 sm:px-5">Solución</th>
            <th scope="col" className="hidden px-4 py-3 text-[11px] font-bold uppercase tracking-[0.14em] text-slate-400 sm:table-cell sm:px-5">Alcance</th>
            <th scope="col" className="px-4 py-3 text-[11px] font-bold uppercase tracking-[0.14em] text-slate-400 sm:px-5">Estado</th>
          </tr>
        </thead>
        <tbody>
          {availability.map((row) => (
            <tr key={`${row.vertical}-${row.label}`} className="border-b border-white/[0.06] last:border-0">
              <th scope="row" className="px-4 py-3.5 text-left text-[13px] font-semibold text-white sm:px-5">
                <Link to={`/${row.vertical}`} className="transition hover:text-cc-blue-light">
                  {verticals[row.vertical].shortName}
                </Link>
                <span className="mt-1 block text-[11px] font-normal text-slate-400 sm:hidden">{row.label}</span>
              </th>
              <td className="hidden px-4 py-3.5 text-[12px] leading-5 text-cc-muted sm:table-cell sm:px-5">
                {row.label}
                {row.note ? <span className="mt-1 block text-[11px] text-slate-400">{row.note}</span> : null}
              </td>
              <td className="px-4 py-3.5 sm:px-5">
                <StatusBadge status={row.status} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="border-t border-white/[0.06] bg-cc-surface/40 px-4 py-3 text-[11px] leading-5 text-slate-400 sm:px-5">
        {Object.entries(statusDescriptions).map(([status, text]) => (
          <span key={status} className="mr-4 inline-block">
            <strong className="font-semibold text-slate-400">{`${statusLabels[status as FeatureStatus]}:`}</strong>{` ${text}`}
          </span>
        ))}
      </div>
    </div>
  )
}

export function ComparisonTable() {
  const head = [
    { key: 'capability', label: 'Capacidad' },
    { key: 'deportiva', label: 'Deportiva' },
    { key: 'educativa', label: 'Educativa' },
    { key: 'fitness', label: 'Fitness' },
    { key: 'natatorios', label: 'Natatorios' },
  ] as const

  return (
    <div className="overflow-x-auto rounded-[16px] border border-cc-border">
      <table className="min-w-[760px] w-full border-collapse text-left">
        <caption className="sr-only">Comparación de capacidades por solución</caption>
        <thead>
          <tr className="border-b border-cc-border bg-cc-surface/70">
            {head.map((column) => (
              <th key={column.key} scope="col" className="px-4 py-3 text-[11px] font-bold uppercase tracking-[0.13em] text-slate-400">
                {column.key === 'capability' ? column.label : (
                  <Link to={`/${column.key}`} className="transition hover:text-white">
                    {column.label}
                  </Link>
                )}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {comparisonRows.map((row) => (
            <tr key={row.capability} className="border-b border-white/[0.06] last:border-0">
              <th scope="row" className="px-4 py-3.5 text-left text-[12.5px] font-semibold text-slate-200">{row.capability}</th>
              {(['deportiva', 'educativa', 'fitness', 'natatorios'] as const).map((vertical) => (
                <td key={vertical} className="px-4 py-3.5 text-[12px] text-cc-muted">
                  {row[vertical]}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export function FaqList({
  faqs,
  theme,
  title = 'Preguntas frecuentes',
  description = 'Respuestas directas antes de solicitar una prueba.',
}: {
  faqs: { question: string; answer: string }[]
  theme?: DivisionTheme
  title?: string
  description?: string
}) {
  const styles = theme ? divisionStyles[theme] : divisionStyles.educativa
  return (
    <section className="border-b border-white/[0.06] py-14 sm:py-16 lg:py-20">
      <Container>
        <div className="grid gap-8 lg:grid-cols-[0.7fr_1.3fr] lg:gap-14">
          <div>
            <SectionHeading theme={theme} eyebrow="FAQ" title={title} description={description} />
            <a
              href={whatsappLink('Hola, tengo una consulta sobre ClassClick.')}
              target="_blank"
              rel="noopener noreferrer"
              className={`mt-6 inline-flex items-center gap-2 text-sm font-semibold transition hover:text-white ${styles.accentLightText}`}
            >
              <MessageCircle className="h-4 w-4" aria-hidden="true" />
              Hacer una consulta por WhatsApp
            </a>
          </div>
          <div className="divide-y divide-white/[0.07] border-y border-white/[0.07]">
            {faqs.map((faq) => (
              <details key={faq.question} className="group">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-5 py-4.5 text-left [&::-webkit-details-marker]:hidden">
                  <span className="text-[14px] font-semibold leading-6 text-white sm:text-[15px]">{faq.question}</span>
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-cc-border bg-white/[0.03] text-slate-400 transition group-open:rotate-180 group-open:border-white/20 group-open:text-white">
                    <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                  </span>
                </summary>
                <div className="pb-5 pr-10 text-[13px] leading-6 text-cc-muted">{faq.answer}</div>
              </details>
            ))}
          </div>
        </div>
      </Container>
    </section>
  )
}

export function CtaBand({
  theme,
  title,
  description,
  primaryTo = '/prueba-gratis',
  primaryLabel = 'Solicitar prueba',
  secondaryTo = '/contacto',
  secondaryLabel = 'Hablar con el equipo',
  anchorId = 'contacto',
}: {
  theme?: DivisionTheme
  title: string
  description: string
  primaryTo?: string
  primaryLabel?: string
  secondaryTo?: string
  secondaryLabel?: string
  anchorId?: string
}) {
  const styles = theme ? divisionStyles[theme] : divisionStyles.educativa
  const glow = theme ? styles.glow : 'bg-[radial-gradient(circle,rgba(0,140,255,0.22),transparent_68%)]'

  return (
    <section id={anchorId} className="relative scroll-mt-24 overflow-hidden py-16 sm:py-20">
      <div className={`pointer-events-none absolute left-1/2 top-0 h-64 w-[34rem] -translate-x-1/2 rounded-full blur-[110px] ${glow}`} aria-hidden="true" />
      <Container className="relative">
        <div className="relative overflow-hidden rounded-[20px] border border-white/10 bg-cc-surface/60 px-6 py-12 text-center sm:px-12 sm:py-14">
          <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/25 to-transparent" aria-hidden="true" />
          <span className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.17em] ${styles.softBadge}`}>
            <Check className="h-3 w-3" aria-hidden="true" />
            Empezá por una conversación
          </span>
          <h2 className="mx-auto mt-5 max-w-[760px] text-[28px] font-bold leading-[1.1] tracking-[-0.04em] text-white sm:text-[38px] lg:text-[46px]">
            {title}
          </h2>
          <p className="mx-auto mt-4 max-w-2xl text-[15px] leading-7 text-cc-muted sm:text-base">{description}</p>
          <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
            <Link to={primaryTo} className={styles.primaryButton}>
              {primaryLabel}
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link to={secondaryTo} className={styles.secondaryButton}>
              {secondaryLabel}
            </Link>
          </div>
          <p className="mt-4 text-xs text-slate-400">Sin tarjeta para solicitar la prueba. La suscripción comienza cuando confirmás el plan.</p>
        </div>
      </Container>
    </section>
  )
}

export function RelatedFeatures({ slugs }: { slugs: string[] }) {
  const items = slugs
    .map((slug) => features.find((feature) => feature.slug === slug))
    .filter((feature): feature is NonNullable<typeof feature> => Boolean(feature))

  if (items.length === 0) return null

  return (
    <section className="border-b border-white/[0.06] py-12 sm:py-14">
      <Container>
        <div className="flex items-end justify-between gap-6">
          <div>
            <Eyebrow>Funcionalidades relacionadas</Eyebrow>
            <h2 className="mt-3 text-[24px] font-bold tracking-[-0.03em] text-white sm:text-[28px]">
              Seguí explorando el producto
            </h2>
          </div>
          <RouterLink to="/funcionalidades" className="hidden shrink-0 text-sm font-semibold text-cc-blue-light transition hover:text-white sm:inline-flex sm:items-center sm:gap-1.5">
            Ver catálogo
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </RouterLink>
        </div>
        <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((feature) => (
            <Link
              key={feature.slug}
              to={`/funcionalidades/${feature.slug}`}
              className="group rounded-[13px] border border-cc-border bg-cc-card/55 p-4 transition hover:-translate-y-0.5 hover:border-cc-blue/50 hover:bg-cc-card/85"
            >
              <span className="flex h-9 w-9 items-center justify-center rounded-lg border border-cc-blue/25 bg-cc-blue/10 text-cc-blue-light">
                <feature.icon className="h-4 w-4" aria-hidden="true" />
              </span>
              <h3 className="mt-3 text-[14px] font-semibold text-white">{feature.name}</h3>
              <p className="mt-1.5 text-[12px] leading-5 text-cc-muted">{feature.summary}</p>
              <span className="mt-3 inline-flex items-center gap-1 text-[12px] font-semibold text-cc-blue-light">
                Ver funcionalidad
                <ArrowRight className="h-3.5 w-3.5 transition group-hover:translate-x-0.5" aria-hidden="true" />
              </span>
            </Link>
          ))}
        </div>
      </Container>
    </section>
  )
}

export function HelpfulNote({ title, text }: { title: string; text: string }) {
  return (
    <div className="rounded-[14px] border border-cc-blue/20 bg-cc-blue/[0.05] p-5">
      <div className="flex items-start gap-3">
        <CircleHelp className="mt-0.5 h-4 w-4 shrink-0 text-cc-blue-light" aria-hidden="true" />
        <div>
          <p className="text-[13px] font-semibold text-white">{title}</p>
          <p className="mt-1 text-[12px] leading-5 text-cc-muted">{text}</p>
        </div>
      </div>
    </div>
  )
}

export function TrustStrip({ items }: { items: string[] }) {
  return (
    <ul className="flex flex-wrap items-center gap-x-5 gap-y-2 text-[11px] font-medium text-slate-400">
      {items.map((item) => (
        <li key={item} className="inline-flex items-center gap-1.5">
          <ShieldCheck className="h-3.5 w-3.5 text-cc-blue-light" aria-hidden="true" />
          {item}
        </li>
      ))}
    </ul>
  )
}
