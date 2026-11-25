import { Link } from 'react-router-dom'
import { ArrowRight, BookOpen, Clock, FileText } from 'lucide-react'
import { Seo } from '@/components/seo'
import { organizationJsonLd, webPageJsonLd } from '@/lib/seo-jsonld'
import { LandingLayout } from '@/components/landing/site/landing-layout'
import { Container, Eyebrow } from '@/components/landing/site/primitives'
import { Breadcrumbs } from '@/components/landing/site/breadcrumbs'
import { CtaBand } from '@/components/landing/site/content-sections'
import { resourceCategories, resources } from '@/content/resources'

export function ResourcesIndexPage() {
  return (
    <LandingLayout variant="home">
      <Seo
        title="Centro de recursos y documentación de ClassClick"
        description="Guías funcionales por solución, comparación, implementación, prueba, contratación y disponibilidad de las funcionalidades."
        path="/recursos"
        breadcrumbs={[{ label: 'Recursos' }]}
        jsonLd={[
          organizationJsonLd(),
          webPageJsonLd({
            name: 'Centro de recursos de ClassClick',
            description: 'Documentación pública y guías de implementación de ClassClick.',
            url: 'https://classclick.com.ar/recursos',
            type: 'CollectionPage',
            mainEntity: {
              '@type': 'ItemList',
              itemListElement: resources.map((resource, index) => ({
                '@type': 'ListItem',
                position: index + 1,
                name: resource.title,
                url: `https://classclick.com.ar/recursos/${resource.slug}`,
              })),
            },
          }),
        ]}
      />

      <section className="relative overflow-hidden border-b border-white/[0.06] py-10 sm:py-14">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_20%_0%,rgba(0,140,255,0.14),transparent_40%),radial-gradient(circle_at_80%_20%,rgba(0,207,165,0.07),transparent_34%)]" aria-hidden="true" />
        <Container className="relative">
          <Breadcrumbs items={[{ label: 'Recursos' }]} />
          <div className="max-w-3xl">
            <Eyebrow>Centro de recursos</Eyebrow>
            <h1 className="mt-4 text-[34px] font-extrabold leading-[1.05] tracking-[-0.045em] text-white sm:text-[46px] lg:text-[54px]">
              Documentación para decidir con información
            </h1>
            <p className="mt-5 max-w-2xl text-[15px] leading-7 text-cc-muted sm:text-[16px] sm:leading-8">
              Guías por solución, comparación, implementación, prueba y disponibilidad de las funcionalidades. Contenido original
              basado en lo que la plataforma puede hacer y en cómo se implementa con cada institución.
            </p>
          </div>
        </Container>
      </section>

      <section className="border-b border-white/[0.06] py-12 sm:py-14">
        <Container>
          <div className="space-y-10">
            {resourceCategories.map((category) => {
              const items = resources.filter((resource) => resource.category === category)
              if (items.length === 0) return null
              return (
                <div key={category}>
                  <div className="flex items-center gap-3">
                    <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-cc-blue/25 bg-cc-blue/10 text-cc-blue-light">
                      <BookOpen className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <h2 className="text-[20px] font-bold tracking-[-0.02em] text-white sm:text-[24px]">{category}</h2>
                  </div>
                  <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    {items.map((resource) => (
                      <Link
                        key={resource.slug}
                        to={`/recursos/${resource.slug}`}
                        className="group flex h-full flex-col rounded-[16px] border border-cc-border bg-cc-card/55 p-5 transition duration-200 hover:-translate-y-0.5 hover:border-cc-blue/50 hover:bg-cc-card/85"
                      >
                        <div className="flex items-center justify-between gap-3">
                          <span className="rounded-full border border-white/[0.07] bg-white/[0.025] px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-slate-400">
                            {resource.category}
                          </span>
                          <span className="inline-flex items-center gap-1 text-[10.5px] text-slate-400">
                            <Clock className="h-3 w-3" aria-hidden="true" />
                            {resource.readingTime}
                          </span>
                        </div>
                        <h3 className="mt-4 text-[17px] font-bold leading-6 text-white">{resource.title}</h3>
                        <p className="mt-2 flex-1 text-[12.5px] leading-6 text-cc-muted">{resource.summary}</p>
                        <span className="mt-4 inline-flex items-center gap-1.5 text-[12px] font-semibold text-cc-blue-light">
                          Leer artículo
                          <ArrowRight className="h-3.5 w-3.5 transition group-hover:translate-x-0.5" aria-hidden="true" />
                        </span>
                      </Link>
                    ))}
                  </div>
                </div>
              )
            })}
          </div>

          <div className="mt-10 flex items-start gap-3 rounded-[14px] border border-white/[0.07] bg-white/[0.02] p-4 text-[12px] leading-6 text-cc-muted">
            <FileText className="mt-0.5 h-4 w-4 shrink-0 text-cc-blue-light" aria-hidden="true" />
            <p>
              La documentación pública describe el producto y su alcance. No reemplaza los Términos y Condiciones ni la
              Política de Privacidad. La disponibilidad de cada módulo se consulta con el equipo según la operación.
            </p>
          </div>
        </Container>
      </section>

      <CtaBand
        title="¿Querés convertir esta lectura en una prueba concreta?"
        description="Solicitá una demo y revisamos la solución, los módulos y el alcance para tu institución."
        primaryTo="/contacto"
        primaryLabel="Solicitar demo"
        secondaryTo="/prueba-gratis"
        secondaryLabel="Probar gratis"
      />
    </LandingLayout>
  )
}
