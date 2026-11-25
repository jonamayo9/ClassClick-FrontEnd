import { Link } from 'react-router-dom'
import { ArrowRight, ShieldCheck } from 'lucide-react'
import { Seo } from '@/components/seo'
import { organizationJsonLd, webPageJsonLd } from '@/lib/seo-jsonld'
import { LandingLayout } from '@/components/landing/site/landing-layout'
import { Container, Eyebrow } from '@/components/landing/site/primitives'
import { Breadcrumbs } from '@/components/landing/site/breadcrumbs'
import { ScopeNote, StatusBadge, CtaBand, RelatedFeatures } from '@/components/landing/site/content-sections'
import { features } from '@/content/features'
import { verticalList } from '@/content/verticals'
import { scopeNote, statusLabels, type FeatureStatus } from '@/content/site'

const statusShort: Record<FeatureStatus, string> = {
  disponible: 'Disponible',
  consultar: 'Consultar',
}

export function FeaturesCatalogPage() {
  return (
    <LandingLayout variant="home">
      <Seo
        title="Funcionalidades de gestión institucional | ClassClick"
        description="Explorá las funcionalidades de ClassClick: cuotas, asistencias, documentación, comunicaciones, acceso, carnet digital, inscripciones y reportes."
        path="/funcionalidades"
        breadcrumbs={[{ label: 'Funcionalidades' }]}
        jsonLd={[
          organizationJsonLd(),
          webPageJsonLd({
            name: 'Funcionalidades de ClassClick',
            description:
              'Catálogo público de funcionalidades para instituciones deportivas, educativas, gimnasios y natatorios.',
            url: 'https://classclick.com.ar/funcionalidades',
            type: 'CollectionPage',
            mainEntity: {
              '@type': 'ItemList',
              itemListElement: features.map((feature, index) => ({
                '@type': 'ListItem',
                position: index + 1,
                name: feature.name,
                url: `https://classclick.com.ar/funcionalidades/${feature.slug}`,
              })),
            },
          }),
        ]}
      />

      <section className="relative overflow-hidden border-b border-white/[0.06] py-10 sm:py-14">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_20%_0%,rgba(0,140,255,0.14),transparent_40%),radial-gradient(circle_at_80%_20%,rgba(139,92,246,0.08),transparent_34%)]" aria-hidden="true" />
        <Container className="relative">
          <Breadcrumbs items={[{ label: 'Funcionalidades' }]} />
          <div className="grid gap-8 lg:grid-cols-[1fr_0.7fr] lg:items-end">
            <div className="max-w-3xl">
              <Eyebrow>Catálogo público</Eyebrow>
              <h1 className="mt-4 text-[34px] font-extrabold leading-[1.05] tracking-[-0.045em] text-white sm:text-[46px] lg:text-[54px]">
                Funcionalidades que resuelven el día a día
              </h1>
              <p className="mt-5 max-w-2xl text-[15px] leading-7 text-cc-muted sm:text-[16px] sm:leading-8">
                Cada página explica el problema, cómo funciona en ClassClick, en qué soluciones está disponible y cómo se
                implementa.
              </p>
            </div>
            <div className="rounded-[16px] border border-cc-border bg-cc-card/50 p-5">
              <p className="flex items-center gap-2 text-[12px] font-semibold uppercase tracking-[0.14em] text-slate-300">
                <ShieldCheck className="h-4 w-4 text-cc-blue-light" aria-hidden="true" />
                Criterio de transparencia
              </p>
              <p className="mt-2 text-[12px] leading-6 text-cc-muted">
                Cada funcionalidad indica si está disponible o si su alcance se define con la institución según la
                operación y el equipamiento.
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                {(Object.keys(statusLabels) as FeatureStatus[]).map((status) => (
                  <StatusBadge key={status} status={status} />
                ))}
              </div>
            </div>
          </div>
        </Container>
      </section>

      <section className="border-b border-white/[0.06] py-12 sm:py-14">
        <Container>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {features.map((feature) => (
              <Link
                key={feature.slug}
                to={`/funcionalidades/${feature.slug}`}
                className="group flex h-full flex-col rounded-[16px] border border-cc-border bg-cc-card/55 p-5 transition duration-200 hover:-translate-y-0.5 hover:border-cc-blue/50 hover:bg-cc-card/85 hover:shadow-[0_24px_70px_-44px_rgba(0,140,255,0.55)]"
              >
                <span className="flex h-11 w-11 items-center justify-center rounded-xl border border-cc-blue/25 bg-cc-blue/10 text-cc-blue-light">
                  <feature.icon className="h-5 w-5" strokeWidth={1.8} aria-hidden="true" />
                </span>
                <h2 className="mt-5 text-[19px] font-bold tracking-[-0.02em] text-white">{feature.name}</h2>
                <p className="mt-2 flex-1 text-[13px] leading-6 text-cc-muted">{feature.summary}</p>
                <div className="mt-4 flex flex-wrap gap-1.5">
                  {feature.verticals.map((vertical) => (
                    <span key={vertical} className="rounded-full border border-white/[0.07] bg-white/[0.025] px-2.5 py-1 text-[10px] font-medium text-slate-300">
                      {verticalList.find((item) => item.slug === vertical)?.shortName ?? vertical}
                    </span>
                  ))}
                </div>
                <span className="mt-4 inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-cc-blue-light">
                  Ver funcionalidad
                  <ArrowRight className="h-3.5 w-3.5 transition group-hover:translate-x-0.5" aria-hidden="true" />
                </span>
              </Link>
            ))}
          </div>
          <div className="mt-6">
            <ScopeNote>{scopeNote}</ScopeNote>
          </div>
        </Container>
      </section>

      <section className="border-b border-white/[0.06] py-12 sm:py-14">
        <Container>
          <div className="flex items-end justify-between gap-6">
            <div>
              <Eyebrow>Disponibilidad</Eyebrow>
              <h2 className="mt-3 text-[26px] font-bold tracking-[-0.03em] text-white sm:text-[32px]">
                Funcionalidades por solución
              </h2>
              <p className="mt-2 max-w-2xl text-[13px] leading-6 text-cc-muted">
                Una vista rápida para saber qué se puede usar en cada solución y qué se define con la institución.
              </p>
            </div>
          </div>

          <div className="mt-6 overflow-x-auto rounded-[16px] border border-cc-border">
            <table className="min-w-[820px] w-full border-collapse text-left">
              <caption className="sr-only">Disponibilidad de funcionalidades por solución</caption>
              <thead>
                <tr className="border-b border-cc-border bg-cc-surface/70">
                  <th scope="col" className="px-4 py-3 text-[11px] font-bold uppercase tracking-[0.13em] text-slate-400">Funcionalidad</th>
                  {verticalList.map((vertical) => (
                    <th key={vertical.slug} scope="col" className="px-4 py-3 text-[11px] font-bold uppercase tracking-[0.13em] text-slate-400">
                      <Link to={`/${vertical.slug}`} className="transition hover:text-white">{vertical.shortName}</Link>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {features.map((feature) => (
                  <tr key={feature.slug} className="border-b border-white/[0.06] last:border-0">
                    <th scope="row" className="px-4 py-3 text-left text-[12.5px] font-semibold text-slate-200">
                      <Link to={`/funcionalidades/${feature.slug}`} className="transition hover:text-cc-blue-light">
                        {feature.shortName}
                      </Link>
                    </th>
                    {verticalList.map((vertical) => {
                      const availability = feature.availability.find((row) => row.vertical === vertical.slug)
                      return (
                        <td key={vertical.slug} className="px-4 py-3 text-[11.5px] text-cc-muted">
                          {availability ? (
                            <span className="inline-flex items-center gap-1.5">
                              <span
                                className={`h-1.5 w-1.5 rounded-full ${
                                  availability.status === 'disponible' ? 'bg-emerald-400' : 'bg-sky-400'
                                }`}
                                aria-hidden="true"
                              />
                              {statusShort[availability.status]}
                            </span>
                          ) : (
                            <span className="text-slate-600">—</span>
                          )}
                        </td>
                      )
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Container>
      </section>

      <RelatedFeatures slugs={['gestion-de-cuotas', 'control-de-asistencia', 'gestion-documental', 'comunicaciones', 'control-de-acceso', 'reportes']} />

      <CtaBand
        title="¿Querés ver estas funcionalidades con tus propios circuitos?"
        description="Solicitá una demo y revisamos juntos qué módulos necesita tu institución."
        primaryTo="/contacto"
        primaryLabel="Solicitar demo"
        secondaryTo="/prueba-gratis"
        secondaryLabel="Probar gratis"
      />
    </LandingLayout>
  )
}
