import { Link } from 'react-router-dom'
import { ArrowRight, Compass, Home, Search } from 'lucide-react'
import { Seo } from '@/components/seo'
import { LandingLayout } from '@/components/landing/site/landing-layout'
import { Container } from '@/components/landing/site/primitives'
import { verticalList } from '@/content/verticals'

export function PublicNotFoundPage() {
  return (
    <LandingLayout variant="home">
      <Seo
        title="Página no encontrada"
        description="La página que buscás no existe o cambió de dirección."
        path="/404"
        noindex
      />
      <section className="relative overflow-hidden py-16 sm:py-24">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_0%,rgba(0,140,255,0.18),transparent_46%)]" aria-hidden="true" />
        <div className="landing-grid pointer-events-none absolute inset-0 opacity-30" aria-hidden="true" />
        <Container className="relative">
          <div className="mx-auto max-w-2xl text-center">
            <span className="inline-flex items-center gap-2 rounded-full border border-cc-blue/25 bg-cc-blue/10 px-3 py-1.5 text-[10.5px] font-semibold uppercase tracking-[0.18em] text-cc-blue-light">
              <Search className="h-3.5 w-3.5" aria-hidden="true" />
              Error 404
            </span>
            <p className="mt-6 text-[72px] font-black leading-none tracking-[-0.06em] text-white sm:text-[104px]">404</p>
            <h1 className="mt-3 text-[28px] font-bold tracking-[-0.035em] text-white sm:text-[38px]">
              La página que buscás no está acá
            </h1>
            <p className="mx-auto mt-4 max-w-lg text-[14px] leading-7 text-cc-muted">
              Puede haber cambiado de dirección o no existir. Probá desde el inicio o elegí una de las soluciones.
            </p>

            <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
              <Link to="/" className="inline-flex min-h-11 items-center justify-center gap-2 rounded-[9px] bg-[linear-gradient(135deg,#0069D9_0%,#00A8FF_100%)] px-5 text-sm font-semibold text-white shadow-[0_14px_38px_-16px_rgba(0,140,255,0.8)] transition hover:brightness-110">
                <Home className="h-4 w-4" aria-hidden="true" />
                Ir al inicio
              </Link>
              <Link to="/funcionalidades" className="inline-flex min-h-11 items-center justify-center gap-2 rounded-[9px] border border-cc-border bg-white/[0.02] px-5 text-sm font-semibold text-white transition hover:border-cc-blue/50 hover:bg-white/[0.06]">
                <Compass className="h-4 w-4" aria-hidden="true" />
                Ver funcionalidades
              </Link>
            </div>

            <div className="mt-10 grid gap-2 sm:grid-cols-2">
              {verticalList.map((vertical) => (
                <Link
                  key={vertical.slug}
                  to={`/${vertical.slug}`}
                  className="group flex items-center justify-between rounded-[12px] border border-cc-border bg-cc-card/45 px-4 py-3 text-sm font-semibold text-white transition hover:border-cc-blue/45 hover:bg-cc-card/80"
                >
                  {`ClassClick ${vertical.shortName}`}
                  <ArrowRight className="h-4 w-4 text-slate-400 transition group-hover:translate-x-0.5 group-hover:text-white" aria-hidden="true" />
                </Link>
              ))}
            </div>
          </div>
        </Container>
      </section>
    </LandingLayout>
  )
}
