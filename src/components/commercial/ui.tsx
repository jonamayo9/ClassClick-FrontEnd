import type { ReactNode } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import {
  ArrowRight,
  Check,
  MonitorSmartphone,
  ShieldCheck,
  Smartphone,
  Wallet,
  type LucideIcon,
} from 'lucide-react'
import { plans, whatsappLink, type PlanContent, type VerticalSlug } from '@/content/site'

export const verticalPaths: Record<VerticalSlug, string> = {
  deportiva: '/deportiva',
  educativa: '/educativa',
  fitness: '/fitness',
  natatorios: '/natatorios',
}

export const verticalLabels: Record<VerticalSlug, string> = {
  deportiva: 'Deportiva',
  educativa: 'Educativa',
  fitness: 'Fitness y gimnasios',
  natatorios: 'Natatorios',
}

export const planLabel = (plan: string) => plan
export const intentLabel = (intent: string) => intent.toLowerCase()

export function commercialWhatsApp({
  vertical,
  plan,
  intent = 'Demo personalizada',
}: {
  vertical?: string
  plan?: string
  intent?: string
}) {
  const parts = [`Hola, quiero una ${intentLabel(intent)} de ClassClick.`]
  if (vertical) parts.push(`Vertical: ${vertical}.`)
  if (plan) parts.push(`Plan de interés: ${plan}.`)
  return whatsappLink(parts.join(' '))
}

export function WaLink({
  vertical,
  plan,
  intent,
  className,
  children,
}: {
  vertical?: string
  plan?: string
  intent?: string
  className?: string
  children: ReactNode
}) {
  return (
    <a
      href={commercialWhatsApp({ vertical, plan, intent })}
      target="_blank"
      rel="noopener noreferrer"
      className={className}
    >
      {children}
    </a>
  )
}

export function Brand({ dark = false }: { dark?: boolean }) {
  return (
    <Link to="/" className="c-brand" aria-label="ClassClick, ir al inicio">
      <img src="/icons/icon-192.png" alt="" width={30} height={30} />
      <span style={dark ? { color: '#fff' } : undefined}>ClassClick</span>
    </Link>
  )
}

export function Kicker({ children, light = false }: { children: ReactNode; light?: boolean }) {
  return <span className={`c-kicker${light ? ' c-kicker--light' : ''}`}>{children}</span>
}

export function SectionHead({
  eyebrow,
  title,
  description,
  aside,
  id,
}: {
  eyebrow: string
  title: ReactNode
  description?: ReactNode
  aside?: ReactNode
  id?: string
}) {
  return (
    <div className={`c-head${aside ? ' c-head--split' : ''}`} id={id}>
      <div>
        <Kicker>{eyebrow}</Kicker>
        <h2>{title}</h2>
      </div>
      {aside ?? (description ? <p>{description}</p> : null)}
    </div>
  )
}

export function Capabilities() {
  const items: { icon: LucideIcon; title: string; text: string }[] = [
    { icon: MonitorSmartphone, title: 'Web + PWA', text: 'Administración y operación desde el navegador' },
    { icon: Smartphone, title: 'App Android', text: 'Portal del alumno y del socio en el teléfono' },
    { icon: Wallet, title: 'Mercado Pago', text: 'Cobros con la cuenta de cada institución' },
    { icon: ShieldCheck, title: 'Roles y permisos', text: 'Qué ve y qué puede hacer cada persona' },
  ]

  return (
    <div className="container c-caps" aria-label="Capacidades de la plataforma">
      {items.map(({ icon: Icon, title, text }) => (
        <div className="c-cap" key={title}>
          <span className="c-cap__icon">
            <Icon aria-hidden="true" />
          </span>
          <div>
            <b>{title}</b>
            <span>{text}</span>
          </div>
        </div>
      ))}
    </div>
  )
}

export function PlanCards({
  vertical,
  onSelectPlan,
  showDemoHint = false,
}: {
  vertical?: string
  onSelectPlan?: (plan: string) => void
  showDemoHint?: boolean
}) {
  return (
    <div className="c-plans">
      {plans.map((plan: PlanContent) => {
        const envPrice = import.meta.env[plan.envKey] as string | undefined
        const displayPrice = envPrice?.trim() ? `${envPrice.trim()} / mes` : plan.fallback
        return (
          <article className={`c-plan${plan.featured ? ' c-plan--featured' : ''}`} key={plan.name}>
            {plan.featured ? <span className="c-plan__flag">Recomendado</span> : null}
            <h3>{plan.name}</h3>
            <p className="c-plan__desc">{plan.description}</p>
            <p className="c-plan__price">{displayPrice}</p>
            <ul>
              {plan.items.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
            <a
              className={`c-btn ${plan.featured ? 'c-btn--primary' : 'c-btn--outline'} c-btn--sm`}
              href="#contacto"
              onClick={() => onSelectPlan?.(plan.name)}
            >
              {plan.name === 'Institucional' ? 'Hablar con el equipo' : 'Solicitar propuesta'}
            </a>
            {showDemoHint && plan.featured ? (
              <Link className="c-vlink" to="/demo/" style={{ marginTop: 8 }}>
                o probar la demo primero →
              </Link>
            ) : null}
          </article>
        )
      })}
      {vertical ? (
        <span className="sr-only">{`Propuesta para ${vertical}`}</span>
      ) : null}
    </div>
  )
}

export function FaqList({
  faqs,
  title,
  id = 'faq',
}: {
  faqs: { question: string; answer: string }[]
  title: string
  id?: string
}) {
  return (
    <section className="c-section c-section--tint" id={id}>
      <div className="container c-faq">
        <div>
          <Kicker>Preguntas</Kicker>
          <h2>{title}</h2>
          <p className="c-faq__help">Si tu caso no está acá, escribinos y lo vemos con tu operación.</p>
          <WaLink className="c-btn c-btn--outline c-btn--sm" intent="Consulta">
            Preguntar por WhatsApp
          </WaLink>
        </div>
        <div className="c-acc">
          {faqs.map((faq, index) => (
            <details key={faq.question} open={index === 0}>
              <summary>{faq.question}</summary>
              <p>{faq.answer}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  )
}

export function LeadForm({
  defaultVertical,
  presetPlan,
  onPlanChange,
}: {
  defaultVertical?: string
  presetPlan?: string
  onPlanChange?: (plan: string) => void
}) {
  const [params] = useSearchParams()
  const vertical = params.get('vertical') ?? defaultVertical ?? 'Deportiva'
  const planFromQuery = params.get('plan') ?? presetPlan ?? 'Inicial'
  const intentFromQuery = params.get('intent') ?? 'Demo personalizada'

  return (
    <form
      className="c-lead"
      onSubmit={(event) => {
        event.preventDefault()
        const form = event.currentTarget
        const data = new FormData(form)
        const url = commercialWhatsApp({
          vertical: String(data.get('vertical') ?? ''),
          plan: String(data.get('plan') ?? ''),
          intent: String(data.get('intent') ?? ''),
        })
        window.open(url, '_blank', 'noopener')
      }}
    >
      <div className="c-lead__head">
        <b>Demo o propuesta</b>
        <span>Elegí tu vertical y el plan que te interesa.</span>
      </div>
      <div className="c-lead__row">
        <label>
          Vertical
          <select name="vertical" defaultValue={vertical} required>
            {Object.values(verticalLabels).map((label) => (
              <option key={label}>{label}</option>
            ))}
          </select>
        </label>
        <label>
          Plan
          <select name="plan" defaultValue={planFromQuery} onChange={(event) => onPlanChange?.(event.target.value)}>
            {plans.map((plan) => (
              <option key={plan.name}>{plan.name}</option>
            ))}
            <option>A definir con el equipo</option>
          </select>
        </label>
      </div>
      <label className="c-lead__intent">
        Quiero
        <select name="intent" defaultValue={intentFromQuery}>
          <option>Demo personalizada</option>
          <option>Propuesta comercial</option>
        </select>
      </label>
      <button className="c-btn c-btn--light c-btn--lg" type="submit">
        Continuar por WhatsApp
      </button>
      <p className="c-lead__note">Abrimos WhatsApp con tu vertical y plan ya escritos. No pedimos datos acá.</p>
    </form>
  )
}

export function DemoButton({ vertical, className = 'c-btn c-btn--primary c-btn--lg' }: { vertical?: VerticalSlug; className?: string }) {
  const to = vertical ? `/demo/#/${vertical}/admin/desktop` : '/demo/'
  return (
    <Link to={to} className={className}>
      Probar demo interactiva
    </Link>
  )
}

export function CheckList({ items }: { items: string[] }) {
  return (
    <ul className="v-list">
      {items.map((item) => (
        <li key={item}>{item}</li>
      ))}
    </ul>
  )
}

export function IconTile({ icon: Icon }: { icon: LucideIcon }) {
  return (
    <span className="v-mod__i">
      <Icon aria-hidden="true" />
    </span>
  )
}

export function ArrowLink({ to, children }: { to: string; children: ReactNode }) {
  return (
    <Link to={to} className="c-vlink">
      {children}
      <ArrowRight size={13} aria-hidden="true" style={{ marginLeft: 6 }} />
    </Link>
  )
}

export function CheckItem({ children }: { children: ReactNode }) {
  return (
    <span className="flex items-center gap-2">
      <Check size={14} aria-hidden="true" />
      {children}
    </span>
  )
}
