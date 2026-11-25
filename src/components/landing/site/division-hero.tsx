import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import type { LucideIcon } from 'lucide-react'
import { ArrowRight, MessageCircle, ShieldCheck } from 'lucide-react'
import { Container, HashLink } from './primitives'
import { divisionStyles, type DivisionTheme } from './theme'
import { productScreenshots, type ProductScreenshot, type DesktopScreenshotId } from '@/content/site'
import { PhoneFrame, BrowserFrame } from './product-shot'
import { desktopScreenshots } from '@/content/site'
import { Breadcrumbs, type BreadcrumbItem } from './breadcrumbs'

interface HeroFeature {
  icon: LucideIcon
  label: string
}

export type HeroVisual =
  | { kind: 'screenshot'; screenshotId: ProductScreenshot['id'] }
  | { kind: 'browser'; screenshotId: DesktopScreenshotId }
  | { kind: 'image'; desktop: string; mobile?: string; alt: string; position?: string }
  | { kind: 'abstract'; src: string; alt: string }

interface DivisionHeroProps {
  theme: DivisionTheme
  eyebrow: string
  title: ReactNode
  description: string
  features: HeroFeature[]
  visual?: HeroVisual
  maturityLabel?: string
  maturityNote?: string
  breadcrumbs?: BreadcrumbItem[]
  primaryLabel?: string
}

function HeroMedia({ visual }: { visual?: HeroVisual }) {
  if (!visual) return null

  if (visual.kind === 'screenshot') {
    return (
      <div className="relative mx-auto hidden w-full max-w-[300px] lg:block">
        <div className="absolute -inset-8 rounded-[3rem] bg-[radial-gradient(circle,rgba(0,140,255,0.18),transparent_70%)] blur-2xl" aria-hidden="true" />
        <PhoneFrame screenshot={productScreenshots[visual.screenshotId]} priority />
      </div>
    )
  }

  if (visual.kind === 'browser') {
    return (
      <div className="relative hidden lg:block">
        <div className="absolute -inset-8 rounded-[3rem] bg-[radial-gradient(circle,rgba(0,140,255,0.16),transparent_70%)] blur-2xl" aria-hidden="true" />
        <BrowserFrame screenshot={desktopScreenshots[visual.screenshotId]} priority />
      </div>
    )
  }

  const src = visual.kind === 'image' ? visual.desktop : visual.src
  const mobile = visual.kind === 'image' ? visual.mobile : undefined
  const position = visual.kind === 'image' ? visual.position ?? 'object-center' : 'object-center'

  return (
    <div className="relative mx-auto hidden w-full max-w-[520px] lg:block">
      <div className="absolute -inset-6 rounded-[2.2rem] bg-[radial-gradient(circle,rgba(0,140,255,0.16),transparent_70%)] blur-2xl" aria-hidden="true" />
      <div className="relative overflow-hidden rounded-[20px] border border-white/10 bg-cc-card shadow-[0_34px_90px_-48px_rgba(0,0,0,0.95)]">
        <picture>
          {mobile ? <source media="(min-width: 1024px)" srcSet={src} /> : null}
          <img
            src={mobile ?? src}
            alt={visual.alt}
            width="1000"
            height="760"
            className={`aspect-[4/3] h-full w-full object-cover ${position}`}
            loading="eager"
            fetchPriority="high"
            decoding="async"
          />
        </picture>
        <div className="absolute inset-0 bg-gradient-to-t from-cc-bg/70 via-transparent to-transparent" aria-hidden="true" />
        <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/30 to-transparent" aria-hidden="true" />
      </div>
    </div>
  )
}

export function DivisionHero({
  theme,
  eyebrow,
  title,
  description,
  features,
  visual,
  maturityLabel,
  maturityNote,
  breadcrumbs,
  primaryLabel = 'Probar gratis',
}: DivisionHeroProps) {
  const styles = divisionStyles[theme]
  const hasMedia = Boolean(visual)

  return (
    <section className="relative isolate overflow-hidden border-b border-white/[0.06]">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_18%_12%,rgba(0,140,255,0.12),transparent_34%),radial-gradient(circle_at_82%_26%,rgba(0,207,165,0.08),transparent_30%)]" aria-hidden="true" />
      <div className="landing-grid pointer-events-none absolute inset-0 opacity-40" aria-hidden="true" />
      <div className={`pointer-events-none absolute -left-24 top-16 h-72 w-72 rounded-full blur-[100px] ${styles.glow}`} aria-hidden="true" />

      <Container className="relative pb-12 pt-8 sm:pb-14 sm:pt-10 lg:pb-16 lg:pt-12">
        {breadcrumbs ? <Breadcrumbs items={breadcrumbs} /> : null}

        <div className={`grid gap-10 ${hasMedia ? 'lg:grid-cols-[1.1fr_0.9fr] lg:items-center lg:gap-14' : ''}`}>
          <div className="max-w-[680px]">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-[10.5px] font-semibold uppercase tracking-[0.18em] ${styles.eyebrow}`}>
                {eyebrow}
              </span>
              {maturityLabel ? (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.03] px-3 py-1.5 text-[10px] font-medium text-slate-300">
                  <ShieldCheck className="h-3 w-3 text-slate-400" aria-hidden="true" />
                  {maturityLabel}
                </span>
              ) : null}
            </div>

            <h1 className="mt-5 text-[32px] font-extrabold leading-[1.06] tracking-[-0.045em] text-white sm:text-[44px] lg:text-[54px]">
              {title}
            </h1>
            <p className="mt-5 max-w-[600px] text-[15px] leading-7 text-cc-muted sm:text-[16px] sm:leading-8">
              {description}
            </p>

            <div className="mt-7 flex flex-col gap-3 sm:flex-row">
              <Link to="/prueba-gratis" className={styles.primaryButton}>
                {primaryLabel}
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <HashLink id="funcionalidades" className={styles.secondaryButton}>
                Ver funcionalidades
              </HashLink>
            </div>

            <div className="mt-7 flex items-center gap-2 text-[11px] text-slate-400">
              <MessageCircle className="h-3.5 w-3.5 text-cc-blue-light" aria-hidden="true" />
              <Link to="/contacto" className="transition hover:text-white">
                ¿Preferís una demo guiada? Hablemos con el equipo.
              </Link>
            </div>
          </div>

          <HeroMedia visual={visual} />
        </div>

        <div id="funcionalidades" className="mt-10 scroll-mt-28 sm:mt-12 lg:mt-14">
          <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-3 lg:grid-cols-6 lg:gap-3">
            {features.map(({ icon: Icon, label }) => (
              <div
                key={label}
                className={`group flex min-h-[82px] flex-col justify-between rounded-xl border border-white/10 bg-cc-bg/60 p-3 backdrop-blur-sm transition duration-200 hover:-translate-y-0.5 hover:bg-cc-card/80 ${styles.cardHover} ${styles.cardGlow}`}
              >
                <span className={`flex h-8 w-8 items-center justify-center rounded-lg border ${styles.iconTile}`}>
                  <Icon className="h-4 w-4" strokeWidth={1.8} aria-hidden="true" />
                </span>
                <span className="mt-2 text-[11px] font-medium leading-tight text-slate-200 sm:text-[12.5px]">{label}</span>
              </div>
            ))}
          </div>
        </div>

        {maturityNote ? (
          <p className="mt-6 max-w-4xl rounded-[12px] border border-white/[0.07] bg-white/[0.02] px-4 py-3 text-[11.5px] leading-5 text-slate-400">
            <span className="font-semibold text-slate-300">Alcance: </span>
            {maturityNote}
          </p>
        ) : null}
      </Container>
    </section>
  )
}
