import { Link } from 'react-router-dom'
import { ArrowRight, Image as ImageIcon, Monitor, Smartphone } from 'lucide-react'
import {
  desktopScreenshots,
  productScreenshots,
  type DesktopScreenshot,
  type DesktopScreenshotId,
  type ProductScreenshot,
} from '@/content/site'

export function PhoneFrame({
  screenshot,
  priority = false,
  className = '',
}: {
  screenshot: ProductScreenshot
  priority?: boolean
  className?: string
}) {
  return (
    <figure className={`group relative mx-auto w-full max-w-[270px] ${className}`}>
      <div className="relative rounded-[2.1rem] border border-white/15 bg-[#050b16] p-2 shadow-[0_34px_90px_-42px_rgba(0,0,0,0.95)]">
        <div className="pointer-events-none absolute left-1/2 top-2 z-10 h-1.5 w-16 -translate-x-1/2 rounded-full bg-white/10" aria-hidden="true" />
        <div className="overflow-hidden rounded-[1.5rem] bg-[#030b1b]">
          <img
            src={screenshot.src}
            alt={screenshot.alt}
            width={screenshot.width}
            height={screenshot.height}
            className="h-auto w-full"
            loading={priority ? 'eager' : 'lazy'}
            fetchPriority={priority ? 'high' : undefined}
            decoding="async"
          />
        </div>
      </div>
      <figcaption className="mt-4 text-center">
        <span className="block text-sm font-semibold text-white">{screenshot.title}</span>
        <span className="mt-1 block text-xs leading-5 text-cc-muted">{screenshot.caption}</span>
      </figcaption>
    </figure>
  )
}

export function ScreenshotShowcase({
  ids,
  title = 'Capturas reales de la plataforma',
  description = 'Pantallas del producto, sin reconstrucciones ni interfaces inventadas.',
  note,
}: {
  ids: ProductScreenshot['id'][]
  title?: string
  description?: string
  note?: string
}) {
  const items = ids.map((id) => productScreenshots[id])

  return (
    <section className="border-b border-white/[0.06] py-14 sm:py-16 lg:py-20">
      <div className="mx-auto w-full max-w-[1200px] px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <span className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-3 py-1.5 text-[11px] font-semibold uppercase tracking-[0.18em] text-cc-blue-light">
            <ImageIcon className="h-3.5 w-3.5" aria-hidden="true" />
            Producto
          </span>
          <h2 className="mt-4 text-[28px] font-bold leading-[1.12] tracking-[-0.035em] text-white sm:text-[32px] lg:text-[38px]">
            {title}
          </h2>
          <p className="mt-4 text-[15px] leading-7 text-cc-muted sm:text-base">{description}</p>
        </div>

        {items.length > 0 ? (
          <div className={`mt-10 grid gap-8 ${items.length === 1 ? 'max-w-sm mx-auto' : items.length === 2 ? 'sm:grid-cols-2 max-w-2xl mx-auto' : 'sm:grid-cols-2 lg:grid-cols-3'}`}>
            {items.map((screenshot, index) => (
              <PhoneFrame key={screenshot.id} screenshot={screenshot} priority={index === 0} />
            ))}
          </div>
        ) : (
          <div className="mx-auto mt-10 flex max-w-2xl flex-col items-center rounded-[18px] border border-dashed border-white/15 bg-cc-card/45 px-6 py-10 text-center">
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl border border-cc-blue/25 bg-cc-blue/10 text-cc-blue-light">
              <Smartphone className="h-6 w-6" aria-hidden="true" />
            </span>
            <p className="mt-4 text-sm font-semibold text-white">Capturas disponibles en la demo</p>
            <p className="mt-2 max-w-md text-[13px] leading-6 text-cc-muted">
              Para esta solución mostramos las pantallas durante la demo guiada, con la configuración de tu institución y datos sintéticos. No publicamos interfaces simuladas.
            </p>
          </div>
        )}

        {note ? <p className="mx-auto mt-6 max-w-2xl text-center text-[11px] leading-5 text-slate-400">{note}</p> : null}
      </div>
    </section>
  )
}

export function BrowserFrame({
  screenshot,
  className = '',
  priority = false,
}: {
  screenshot: DesktopScreenshot
  className?: string
  priority?: boolean
}) {
  return (
    <figure className={`relative ${className}`}>
      <div className="overflow-hidden rounded-[14px] border border-white/12 bg-[#071326] shadow-[0_34px_100px_-48px_rgba(0,0,0,0.95)]">
        <div className="flex items-center gap-1.5 border-b border-white/[0.08] bg-[#0a1830] px-3.5 py-2.5">
          <span className="h-2 w-2 rounded-full bg-[#ff6b6b]/70" aria-hidden="true" />
          <span className="h-2 w-2 rounded-full bg-[#ffd166]/70" aria-hidden="true" />
          <span className="h-2 w-2 rounded-full bg-[#06d6a0]/70" aria-hidden="true" />
          <span className="ml-2 flex min-w-0 items-center gap-1.5 rounded-md border border-white/[0.07] bg-[#06101f] px-2.5 py-1 text-[9px] text-slate-400">
            <Monitor className="h-2.5 w-2.5" aria-hidden="true" />
            <span className="truncate">app.classclick.com.ar</span>
          </span>
        </div>
        <div
          className="overflow-x-auto bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cc-blue-light"
          role="region"
          aria-label={`Captura desplazable: ${screenshot.title}`}
          tabIndex={0}
        >
          <img
            src={screenshot.src}
            alt={screenshot.alt}
            width={screenshot.width}
            height={screenshot.height}
            className="min-w-[820px] w-full sm:min-w-0"
            loading={priority ? 'eager' : 'lazy'}
            fetchPriority={priority ? 'high' : undefined}
            decoding="async"
          />
        </div>
      </div>
      <figcaption className="mt-4 flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between">
        <span className="text-sm font-semibold text-white">{screenshot.title}</span>
        <span className="text-[11px] text-slate-400">Vista de escritorio · datos sintéticos</span>
      </figcaption>
      <p className="mt-1 text-xs leading-5 text-cc-muted">{screenshot.caption}</p>
      <p className="mt-2 text-[10px] text-slate-400 sm:hidden">Deslizá la captura para verla completa.</p>
    </figure>
  )
}

export function BrowserScreenshotShowcase({
  id,
  note,
}: {
  id: DesktopScreenshotId
  note?: string
}) {
  const screenshot = desktopScreenshots[id]

  return (
    <section className="border-b border-white/[0.06] py-14 sm:py-16 lg:py-20">
      <div className="mx-auto w-full max-w-[1200px] px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <span className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-3 py-1.5 text-[11px] font-semibold uppercase tracking-[0.18em] text-cc-blue-light">
            <ImageIcon className="h-3.5 w-3.5" aria-hidden="true" />
            Captura real
          </span>
          <h2 className="mt-4 text-[28px] font-bold leading-[1.12] tracking-[-0.035em] text-white sm:text-[32px] lg:text-[38px]">
            {`${screenshot.title} en escritorio`}
          </h2>
          <p className="mt-4 text-[15px] leading-7 text-cc-muted sm:text-base">
            Una pantalla real de la plataforma, capturada en un entorno local con datos sintéticos. No hay nombres de
            personas ni instituciones reales.
          </p>
        </div>
        <div className="mt-9">
          <BrowserFrame screenshot={screenshot} />
        </div>
        {note ? <p className="mx-auto mt-5 max-w-3xl text-center text-[11px] leading-5 text-slate-400">{note}</p> : null}
      </div>
    </section>
  )
}

export function ScreenshotTeaser() {
  return (
    <div className="relative mx-auto w-full max-w-[300px]">
      <div className="absolute -inset-6 rounded-[2.5rem] bg-[radial-gradient(circle,rgba(0,140,255,0.2),transparent_70%)] blur-2xl" aria-hidden="true" />
      <PhoneFrame screenshot={productScreenshots.alumno} priority />
    </div>
  )
}

export function ProductScreenshotLink() {
  return (
    <Link
      to="/funcionalidades/carnet-digital"
      className="group inline-flex items-center gap-2 text-sm font-semibold text-cc-blue-light transition hover:text-white"
    >
      Ver cómo funciona el carnet digital
      <ArrowRight className="h-4 w-4 transition group-hover:translate-x-0.5" aria-hidden="true" />
    </Link>
  )
}
