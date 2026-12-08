import { Link } from 'react-router-dom'
import { ArrowRight, BookOpen, FileText } from 'lucide-react'
import { Seo } from '@/components/seo'
import { faqJsonLd, organizationJsonLd, softwareApplicationJsonLd, webPageJsonLd } from '@/lib/seo-jsonld'
import { LandingLayout } from '@/components/landing/site/landing-layout'
import { DivisionHero, type HeroVisual } from '@/components/landing/site/division-hero'
import { BenefitsGrid, DetailsSection, PlansSection } from '@/components/landing/site/division-sections'
import { Container } from '@/components/landing/site/primitives'
import { BrowserScreenshotShowcase, ScreenshotShowcase } from '@/components/landing/site/product-shot'
import { CtaBand, FaqList, FlowSection, PortalSection, ProblemSection, RelatedFeatures, ScopeNote } from '@/components/landing/site/content-sections'
import { divisionStyles } from '@/components/landing/site/theme'
import { scopeNote, type VerticalSlug } from '@/content/site'
import { getVertical } from '@/content/verticals'

function heroVisual(slug: VerticalSlug): HeroVisual {
  switch (slug) {
    case 'deportiva':
      return { kind: 'screenshot', screenshotId: 'docente' }
    case 'educativa':
      return {
        kind: 'abstract',
        src: '/landing/educativa-visual.svg',
        alt: 'Ilustración abstracta de formación educativa con líneas y formas geométricas',
      }
    case 'fitness':
      return { kind: 'browser', screenshotId: 'fitness' }
    case 'natatorios':
      return { kind: 'browser', screenshotId: 'natatorios' }
  }
}

export function VerticalLandingPage({ slug }: { slug: VerticalSlug }) {
  const vertical = getVertical(slug)
  if (!vertical) return null

  const styles = divisionStyles[vertical.slug]
  const canonical = `/${vertical.slug}`

  return (
    <LandingLayout variant="division" division={vertical.slug}>
      <Seo
        title={vertical.seoTitle}
        description={vertical.seoDescription}
        path={canonical}
        image="https://classclick.com.ar/landing/og-classclick.png"
        imageAlt={`ClassClick ${vertical.shortName}`}
        breadcrumbs={[
          { label: 'Soluciones', to: '/comparar' },
          { label: vertical.shortName },
        ]}
        jsonLd={[
          organizationJsonLd(),
          softwareApplicationJsonLd({
            description: vertical.seoDescription,
            featureList: vertical.features.map((feature) => feature.title),
          }),
          webPageJsonLd({
            name: vertical.seoTitle,
            description: vertical.seoDescription,
            url: `https://classclick.com.ar${canonical}`,
          }),
          faqJsonLd(vertical.faqs),
        ]}
      />

      <DivisionHero
        theme={vertical.slug}
        eyebrow={vertical.eyebrow}
        title={
          <>
            {vertical.heroTitleLead}
            <br />
            <span className={styles.gradientText}>{vertical.heroTitleAccent}</span>
          </>
        }
        description={vertical.heroDescription}
        features={vertical.heroFeatures}
        visual={heroVisual(vertical.slug)}
        maturityLabel={vertical.maturityLabel}
        maturityNote={vertical.maturityNote}
        breadcrumbs={[
          { label: 'Soluciones', to: '/comparar' },
          { label: vertical.shortName },
        ]}
      />

      <ProblemSection
        theme={vertical.slug}
        eyebrow="El problema"
        title={`Gestionar ${vertical.shortName.toLowerCase()} no debería depender de diez herramientas distintas`}
        description="Estos son los puntos que más tiempo y energía consumen cuando la información está repartida."
        problems={vertical.problems}
      />

      <BenefitsGrid
        theme={vertical.slug}
        eyebrow="Beneficios"
        title={`Una gestión más simple para ${vertical.tagline.toLowerCase()}`}
        description="Menos tareas sueltas y más tiempo para acompañar a tu comunidad."
        benefits={vertical.benefits}
      />

      <DetailsSection
        theme={vertical.slug}
        eyebrow="Módulos"
        title={
          {
            deportiva: 'Funcionalidades para clubes y escuelas deportivas',
            educativa: 'Funcionalidades para instituciones educativas',
            fitness: 'Funcionalidades para gimnasios y centros de fitness',
            natatorios: 'Funcionalidades para natatorios y escuelas de natación',
          }[vertical.slug]
        }
        description="Las capacidades reales de ClassClick para esta solución. La disponibilidad se indica cuando conviene definirla con la institución."
        items={vertical.features.map((feature) => ({
          icon: feature.icon,
          title: feature.title,
          description: feature.description,
          tags: feature.tags ?? [],
          status: feature.status,
        }))}
      />

      <section className="border-b border-white/[0.06] py-6">
        <Container>
          <ScopeNote>{scopeNote}</ScopeNote>
        </Container>
      </section>

      <FlowSection
        theme={vertical.slug}
        eyebrow="Flujos"
        title="Circuitos que se entienden de punta a punta"
        description="Así se conectan las personas, la operación y la administración en ClassClick."
        flows={vertical.flows}
      />

      <PortalSection theme={vertical.slug} portals={vertical.portals} />

      {vertical.desktopScreenshotId ? (
        <BrowserScreenshotShowcase id={vertical.desktopScreenshotId} note={vertical.captureNote} />
      ) : (
        <ScreenshotShowcase
          ids={vertical.screenshotIds}
          title={`ClassClick ${vertical.shortName} en pantalla`}
          description={
            vertical.screenshotIds.length > 0
              ? 'Capturas reales de la plataforma. Las pantallas pueden variar según módulos, permisos y configuración.'
              : 'Prefiero mostrarte la solución en contexto antes que publicar una interfaz que no refleje tu operación.'
          }
          note={vertical.captureNote}
        />
      )}

      <RelatedFeatures slugs={vertical.relatedFeatures} />

      <section className="border-b border-white/[0.06] py-12 sm:py-14">
        <Container>
          <div className="grid gap-4 sm:grid-cols-2">
            <Link
              to={`/recursos/${vertical.docsSlug}`}
              className={`group flex items-start gap-4 rounded-[16px] border border-cc-border bg-cc-card/55 p-5 transition hover:-translate-y-0.5 hover:bg-cc-card/85 ${styles.cardHover}`}
            >
              <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border ${styles.iconTile}`}>
                <BookOpen className="h-5 w-5" aria-hidden="true" />
              </span>
              <span>
                <span className="block text-[15px] font-bold text-white">{`Guía funcional de ${vertical.shortName}`}</span>
                <span className="mt-1.5 block text-[12.5px] leading-5 text-cc-muted">
                  Recorrido completo por los módulos, el alcance y la disponibilidad de esta solución.
                </span>
                <span className={`mt-3 inline-flex items-center gap-1.5 text-[12.5px] font-semibold ${styles.accentLightText}`}>
                  Leer la guía
                  <ArrowRight className="h-3.5 w-3.5 transition group-hover:translate-x-0.5" aria-hidden="true" />
                </span>
              </span>
            </Link>

            <Link
              to="/comparar"
              className={`group flex items-start gap-4 rounded-[16px] border border-cc-border bg-cc-card/55 p-5 transition hover:-translate-y-0.5 hover:bg-cc-card/85 ${styles.cardHover}`}
            >
              <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border ${styles.iconTile}`}>
                <FileText className="h-5 w-5" aria-hidden="true" />
              </span>
              <span>
                <span className="block text-[15px] font-bold text-white">Comparar con otras soluciones</span>
                <span className="mt-1.5 block text-[12.5px] leading-5 text-cc-muted">
                  Revisá qué capacidades comparten Deportiva, Educativa, Fitness y Natatorios.
                </span>
                <span className={`mt-3 inline-flex items-center gap-1.5 text-[12.5px] font-semibold ${styles.accentLightText}`}>
                  Ver comparación
                  <ArrowRight className="h-3.5 w-3.5 transition group-hover:translate-x-0.5" aria-hidden="true" />
                </span>
              </span>
            </Link>
          </div>
        </Container>
      </section>

      <PlansSection theme={vertical.slug} />

      <FaqList faqs={vertical.faqs} theme={vertical.slug} title={`Preguntas frecuentes sobre ${vertical.shortName}`} />

      <CtaBand
        theme={vertical.slug}
        title={vertical.ctaTitle}
        description={vertical.ctaDescription}
        primaryTo="/prueba-gratis"
        primaryLabel="Probar gratis"
        secondaryTo="/contacto"
        secondaryLabel="Solicitar demo"
      />
    </LandingLayout>
  )
}
