import { useParams } from 'react-router-dom'
import { ArrowRight, Check, CircleAlert, Sparkles } from 'lucide-react'
import { Seo } from '@/components/seo'
import { faqJsonLd, organizationJsonLd, softwareApplicationJsonLd, webPageJsonLd } from '@/lib/seo-jsonld'
import { LandingLayout } from '@/components/landing/site/landing-layout'
import { Container, Eyebrow } from '@/components/landing/site/primitives'
import { Breadcrumbs } from '@/components/landing/site/breadcrumbs'
import {
  AvailabilityTable,
  CtaBand,
  FaqList,
  RelatedFeatures,
  ScopeNote,
} from '@/components/landing/site/content-sections'
import { ScreenshotShowcase } from '@/components/landing/site/product-shot'
import { getFeature } from '@/content/features'
import { verticalList } from '@/content/verticals'
import { scopeNote } from '@/content/site'
import { PublicNotFoundPage } from '@/pages/landing/not-found'

export function FeatureDetailPage() {
  const { slug } = useParams<{ slug: string }>()
  const feature = slug ? getFeature(slug) : undefined

  if (!feature) return <PublicNotFoundPage />

  const path = `/funcionalidades/${feature.slug}`

  return (
    <LandingLayout variant="home">
      <Seo
        title={feature.seoTitle}
        description={feature.seoDescription}
        path={path}
        breadcrumbs={[{ label: 'Funcionalidades', to: '/funcionalidades' }, { label: feature.name }]}
        jsonLd={[
          organizationJsonLd(),
          softwareApplicationJsonLd({
            description: feature.seoDescription,
            featureList: [feature.name, ...feature.includes],
          }),
          webPageJsonLd({
            name: feature.seoTitle,
            description: feature.seoDescription,
            url: `https://classclick.com.ar${path}`,
            mainEntity: {
              '@type': 'FAQPage',
              mainEntity: feature.faqs.map((faq) => ({
                '@type': 'Question',
                name: faq.question,
                acceptedAnswer: { '@type': 'Answer', text: faq.answer },
              })),
            },
          }),
          faqJsonLd(feature.faqs),
        ]}
      />

      <section className="relative overflow-hidden border-b border-white/[0.06] py-10 sm:py-14">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_18%_0%,rgba(0,140,255,0.16),transparent_40%),radial-gradient(circle_at_82%_30%,rgba(0,207,165,0.07),transparent_34%)]" aria-hidden="true" />
        <Container className="relative">
          <Breadcrumbs items={[{ label: 'Funcionalidades', to: '/funcionalidades' }, { label: feature.name }]} />
          <div className="grid gap-8 lg:grid-cols-[1fr_0.6fr] lg:items-start lg:gap-14">
            <div className="max-w-3xl">
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-cc-blue/25 bg-cc-blue/10 text-cc-blue-light">
                  <feature.icon className="h-5 w-5" strokeWidth={1.8} aria-hidden="true" />
                </span>
                <Eyebrow>Funcionalidad</Eyebrow>
              </div>
              <h1 className="mt-4 text-[34px] font-extrabold leading-[1.05] tracking-[-0.045em] text-white sm:text-[46px] lg:text-[52px]">
                {feature.name}
              </h1>
              <p className="mt-5 max-w-2xl text-[15px] leading-7 text-cc-muted sm:text-[16px] sm:leading-8">{feature.summary}</p>
              <div className="mt-5 flex flex-wrap gap-1.5">
                {feature.verticals.map((vertical) => (
                  <span key={vertical} className="rounded-full border border-white/[0.07] bg-white/[0.025] px-2.5 py-1 text-[10.5px] font-medium text-slate-300">
                    {verticalList.find((item) => item.slug === vertical)?.shortName ?? vertical}
                  </span>
                ))}
              </div>
              <div className="mt-7 flex flex-col gap-3 sm:flex-row">
                <a href="#como-funciona" className="inline-flex min-h-11 items-center justify-center gap-2 rounded-[9px] bg-[linear-gradient(135deg,#0069D9_0%,#00A8FF_100%)] px-5 text-sm font-semibold text-white shadow-[0_14px_38px_-16px_rgba(0,140,255,0.8)] transition hover:brightness-110">
                  Cómo funciona
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </a>
                <a href="/contacto" className="inline-flex min-h-11 items-center justify-center gap-2 rounded-[9px] border border-cc-border bg-white/[0.02] px-5 text-sm font-semibold text-white transition hover:border-cc-blue/50 hover:bg-white/[0.06]">
                  Solicitar demo
                </a>
              </div>
            </div>

            <div className="rounded-[16px] border border-cc-border bg-cc-card/50 p-5">
              <p className="flex items-center gap-2 text-[12px] font-semibold uppercase tracking-[0.14em] text-slate-300">
                <Sparkles className="h-4 w-4 text-cc-blue-light" aria-hidden="true" />
                En resumen
              </p>
              <ul className="mt-4 space-y-3">
                {feature.includes.slice(0, 5).map((item) => (
                  <li key={item} className="flex items-start gap-2.5 text-[12.5px] leading-5 text-slate-300">
                    <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-cc-green-bright" aria-hidden="true" />
                    {item}
                  </li>
                ))}
              </ul>
              <div className="mt-5 border-t border-white/[0.07] pt-4">
                <ScopeNote>{scopeNote}</ScopeNote>
              </div>
            </div>
          </div>
        </Container>
      </section>

      <section className="border-b border-white/[0.06] py-14 sm:py-16">
        <Container>
          <div className="grid gap-8 lg:grid-cols-[0.8fr_1.2fr] lg:items-start lg:gap-14">
            <div>
              <Eyebrow>El problema</Eyebrow>
              <h2 className="mt-3 text-[28px] font-bold leading-[1.12] tracking-[-0.035em] text-white sm:text-[34px]">
                {feature.problem.title}
              </h2>
              <p className="mt-4 text-[14px] leading-7 text-cc-muted">{feature.problem.description}</p>
            </div>
            <ul className="grid gap-3 sm:grid-cols-2">
              {feature.problem.bullets.map((bullet) => (
                <li key={bullet} className="rounded-[13px] border border-white/[0.07] bg-cc-card/45 p-4">
                  <CircleAlert className="h-4 w-4 text-amber-300/80" aria-hidden="true" />
                  <p className="mt-2 text-[12.5px] leading-5 text-slate-300">{bullet}</p>
                </li>
              ))}
            </ul>
          </div>
        </Container>
      </section>

      <section id="como-funciona" className="scroll-mt-24 border-b border-white/[0.06] py-14 sm:py-16">
        <Container>
          <div className="max-w-2xl">
            <Eyebrow>Cómo funciona</Eyebrow>
            <h2 className="mt-3 text-[28px] font-bold leading-[1.12] tracking-[-0.035em] text-white sm:text-[34px]">
              El circuito en ClassClick
            </h2>
            <p className="mt-4 text-[14px] leading-7 text-cc-muted">
              Un recorrido simple, con la información registrada en cada paso para que la institución conserve contexto.
            </p>
          </div>
          <ol className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {feature.howItWorks.map((step, index) => (
              <li key={step.title} className="rounded-[14px] border border-cc-border bg-cc-card/55 p-5">
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-cc-blue/15 text-[11px] font-bold text-cc-blue-light">
                  {index + 1}
                </span>
                <h3 className="mt-4 text-[15px] font-bold text-white">{step.title}</h3>
                <p className="mt-2 text-[12px] leading-5 text-cc-muted">{step.description}</p>
              </li>
            ))}
          </ol>
        </Container>
      </section>

      <section className="border-b border-white/[0.06] py-14 sm:py-16">
        <Container>
          <div className="grid gap-10 lg:grid-cols-[1fr_0.85fr] lg:items-start lg:gap-14">
            <div>
              <Eyebrow>Qué incluye</Eyebrow>
              <h2 className="mt-3 text-[28px] font-bold leading-[1.12] tracking-[-0.035em] text-white sm:text-[34px]">
                Las piezas que forman parte del módulo
              </h2>
              <ul className="mt-6 grid gap-2.5 sm:grid-cols-2">
                {feature.includes.map((item) => (
                  <li key={item} className="flex items-start gap-2.5 rounded-[11px] border border-white/[0.06] bg-white/[0.02] px-3.5 py-3 text-[12.5px] leading-5 text-slate-300">
                    <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-cc-green-bright" aria-hidden="true" />
                    {item}
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <Eyebrow>Beneficios</Eyebrow>
              <h2 className="mt-3 text-[24px] font-bold leading-[1.15] tracking-[-0.03em] text-white sm:text-[28px]">
                Por qué conviene ordenarlo
              </h2>
              <div className="mt-5 space-y-3">
                {feature.benefits.map((benefit) => (
                  <div key={benefit.title} className="rounded-[13px] border border-white/[0.07] bg-cc-card/45 p-4">
                    <p className="text-[13.5px] font-semibold text-white">{benefit.title}</p>
                    <p className="mt-1 text-[12px] leading-5 text-cc-muted">{benefit.description}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </Container>
      </section>

      <section className="border-b border-white/[0.06] py-14 sm:py-16">
        <Container>
          <div className="max-w-2xl">
            <Eyebrow>Disponibilidad</Eyebrow>
            <h2 className="mt-3 text-[28px] font-bold leading-[1.12] tracking-[-0.035em] text-white sm:text-[34px]">
              En qué soluciones está disponible
            </h2>
            <p className="mt-4 text-[14px] leading-7 text-cc-muted">
              El estado indica si la función está disponible o si su alcance se define con la institución.
            </p>
          </div>
          <div className="mt-7">
            <AvailabilityTable availability={feature.availability} />
          </div>
        </Container>
      </section>

      <ScreenshotShowcase
        ids={feature.screenshotId ? [feature.screenshotId] : []}
        title={`${feature.name} en la plataforma`}
        description={feature.screenshotId ? 'Una captura real del producto, sin reconstrucciones.' : 'La pantalla de este módulo se muestra durante la demo guiada, con datos sintéticos.'}
        note={feature.screenshotCaption}
      />

      <FaqList
        faqs={feature.faqs}
        title={`Preguntas sobre ${feature.shortName.toLowerCase()}`}
        description="Lo que conviene saber antes de implementarlo."
      />

      <RelatedFeatures slugs={feature.related} />

      <CtaBand
        title={`¿Querés ver ${feature.shortName.toLowerCase()} en tu institución?`}
        description="Solicitá una demo y revisamos cómo se adapta a tu operación, tus permisos y tus datos."
        primaryTo="/contacto"
        primaryLabel="Solicitar demo"
        secondaryTo="/prueba-gratis"
        secondaryLabel="Probar gratis"
      />
    </LandingLayout>
  )
}
