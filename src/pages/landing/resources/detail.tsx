import { Link, useParams } from 'react-router-dom'
import { ArrowRight, CalendarDays, Clock, FileText } from 'lucide-react'
import { Seo } from '@/components/seo'
import { articleJsonLd, faqJsonLd, organizationJsonLd, webPageJsonLd } from '@/lib/seo-jsonld'
import { LandingLayout } from '@/components/landing/site/landing-layout'
import { Container } from '@/components/landing/site/primitives'
import { Breadcrumbs } from '@/components/landing/site/breadcrumbs'
import { CtaBand } from '@/components/landing/site/content-sections'
import { getResource, type ResourceBlock } from '@/content/resources'
import { PublicNotFoundPage } from '@/pages/landing/not-found'

function formatDate(value: string) {
  const date = new Date(`${value}T00:00:00`)
  if (Number.isNaN(date.getTime())) return value
  return new Intl.DateTimeFormat('es-AR', { day: 'numeric', month: 'long', year: 'numeric' }).format(date)
}

function Block({ block }: { block: ResourceBlock }) {
  switch (block.type) {
    case 'p':
      return <p className="text-[14px] leading-7 text-cc-muted sm:text-[15px]">{block.text}</p>
    case 'h3':
      return <h3 className="mt-6 text-[17px] font-bold tracking-[-0.015em] text-white">{block.text}</h3>
    case 'ul':
      return (
        <ul className="space-y-2.5">
          {block.items.map((item) => (
            <li key={item} className="flex items-start gap-2.5 text-[13.5px] leading-6 text-cc-muted">
              <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-cc-blue-light" aria-hidden="true" />
              {item}
            </li>
          ))}
        </ul>
      )
    case 'ol':
      return (
        <ol className="space-y-2.5">
          {block.items.map((item, index) => (
            <li key={item} className="flex items-start gap-2.5 text-[13.5px] leading-6 text-cc-muted">
              <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-cc-blue/15 text-[10px] font-bold text-cc-blue-light">
                {index + 1}
              </span>
              {item}
            </li>
          ))}
        </ol>
      )
    case 'callout':
      return (
        <div className="rounded-[14px] border border-cc-blue/25 bg-cc-blue/[0.06] p-4">
          <p className="text-[13px] font-semibold text-white">{block.title}</p>
          <p className="mt-1.5 text-[12.5px] leading-6 text-cc-muted">{block.text}</p>
        </div>
      )
    case 'table':
      return (
        <div className="overflow-x-auto rounded-[14px] border border-cc-border">
          <table className="min-w-full border-collapse text-left">
            <thead>
              <tr className="border-b border-cc-border bg-cc-surface/70">
                {block.head.map((cell) => (
                  <th key={cell} scope="col" className="px-4 py-3 text-[11px] font-bold uppercase tracking-[0.12em] text-slate-400">
                    {cell}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {block.rows.map((row, rowIndex) => (
                <tr key={`${rowIndex}-${row[0]}`} className="border-b border-white/[0.06] last:border-0">
                  {row.map((cell, cellIndex) => (
                    <td key={`${cellIndex}-${cell}`} className={`px-4 py-3 text-[12px] leading-5 ${cellIndex === 0 ? 'font-semibold text-slate-200' : 'text-cc-muted'}`}>
                      {cell}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )
  }
}

export function ResourceDetailPage() {
  const { slug } = useParams<{ slug: string }>()
  const resource = slug ? getResource(slug) : undefined

  if (!resource) return <PublicNotFoundPage />

  const path = `/recursos/${resource.slug}`
  const published = `${resource.updated}T12:00:00-03:00`
  const description = resource.seoDescription

  return (
    <LandingLayout variant="home">
      <Seo
        title={resource.seoTitle}
        description={description}
        path={path}
        type="article"
        publishedTime={published}
        modifiedTime={published}
        breadcrumbs={[{ label: 'Recursos', to: '/recursos' }, { label: resource.title }]}
        jsonLd={[
          organizationJsonLd(),
          articleJsonLd({
            headline: resource.title,
            description,
            url: `https://classclick.com.ar${path}`,
            datePublished: published,
            dateModified: published,
          }),
          webPageJsonLd({
            name: resource.title,
            description,
            url: `https://classclick.com.ar${path}`,
            mainEntity: resource.faqs
              ? {
                  '@type': 'FAQPage',
                  mainEntity: resource.faqs.map((faq) => ({
                    '@type': 'Question',
                    name: faq.question,
                    acceptedAnswer: { '@type': 'Answer', text: faq.answer },
                  })),
                }
              : undefined,
          }),
          ...(resource.faqs ? [faqJsonLd(resource.faqs)] : []),
        ]}
      />

      <section className="relative overflow-hidden border-b border-white/[0.06] py-10 sm:py-14">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_18%_0%,rgba(0,140,255,0.13),transparent_40%)]" aria-hidden="true" />
        <Container className="relative">
          <Breadcrumbs items={[{ label: 'Recursos', to: '/recursos' }, { label: resource.title }]} />
          <div className="max-w-3xl">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="rounded-full border border-cc-blue/25 bg-cc-blue/10 px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-cc-blue-light">
                {resource.category}
              </span>
              <span className="inline-flex items-center gap-1.5 text-[11px] text-slate-400">
                <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                {resource.readingTime}
              </span>
              <span className="inline-flex items-center gap-1.5 text-[11px] text-slate-400">
                <CalendarDays className="h-3.5 w-3.5" aria-hidden="true" />
                {`Actualizado el ${formatDate(resource.updated)}`}
              </span>
            </div>
            <h1 className="mt-4 text-[32px] font-extrabold leading-[1.06] tracking-[-0.045em] text-white sm:text-[42px] lg:text-[50px]">
              {resource.title}
            </h1>
            <p className="mt-5 max-w-2xl text-[15px] leading-7 text-cc-muted sm:text-[16px] sm:leading-8">{resource.summary}</p>
          </div>
        </Container>
      </section>

      <section className="border-b border-white/[0.06] py-12 sm:py-14">
        <Container>
          <div className="grid gap-10 lg:grid-cols-[0.32fr_1fr] lg:items-start lg:gap-14">
            <aside className="lg:sticky lg:top-24">
              <div className="rounded-[14px] border border-cc-border bg-cc-card/45 p-4">
                <p className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.14em] text-slate-300">
                  <FileText className="h-3.5 w-3.5 text-cc-blue-light" aria-hidden="true" />
                  En este artículo
                </p>
                <nav aria-label="Contenido del artículo" className="mt-3 space-y-1.5">
                  {resource.sections.map((section) => (
                    <a
                      key={section.id}
                      href={`#${section.id}`}
                      className="block rounded px-2 py-1 text-[12px] leading-5 text-slate-400 transition hover:bg-white/[0.04] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cc-blue-light"
                    >
                      {section.title}
                    </a>
                  ))}
                </nav>
              </div>
              <Link to="/recursos" className="mt-4 inline-flex items-center gap-1.5 text-[12px] font-semibold text-cc-blue-light transition hover:text-white">
                Volver al centro de recursos
              </Link>
            </aside>

            <article className="min-w-0">
              <div className="space-y-10">
                {resource.sections.map((section) => (
                  <section key={section.id} id={section.id} className="scroll-mt-28">
                    <h2 className="text-[23px] font-bold tracking-[-0.025em] text-white sm:text-[27px]">{section.title}</h2>
                    <div className="mt-4 space-y-4">
                      {section.blocks.map((block, index) => (
                        <Block key={`${section.id}-${index}`} block={block} />
                      ))}
                    </div>
                  </section>
                ))}
              </div>

              {resource.faqs ? (
                <div className="mt-10">
                  <h2 className="text-[23px] font-bold tracking-[-0.025em] text-white sm:text-[27px]">Preguntas frecuentes</h2>
                  <div className="mt-4 divide-y divide-white/[0.07] border-y border-white/[0.07]">
                    {resource.faqs.map((faq) => (
                      <details key={faq.question} className="group">
                        <summary className="flex cursor-pointer list-none items-center justify-between gap-5 py-4 text-left [&::-webkit-details-marker]:hidden">
                          <span className="text-[14px] font-semibold leading-6 text-white">{faq.question}</span>
                          <span className="text-slate-400 transition group-open:rotate-45" aria-hidden="true">+</span>
                        </summary>
                        <p className="pb-4 pr-8 text-[13px] leading-6 text-cc-muted">{faq.answer}</p>
                      </details>
                    ))}
                  </div>
                </div>
              ) : null}

              <div className="mt-10 rounded-[14px] border border-white/[0.07] bg-white/[0.02] p-4">
                <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-400">Seguir leyendo</p>
                <div className="mt-3 space-y-2">
                  {resource.related.map((link) => (
                    <Link key={link.to} to={link.to} className="group flex items-center justify-between gap-4 rounded-[9px] px-2 py-2 text-[13px] font-semibold text-slate-200 transition hover:bg-white/[0.04] hover:text-white">
                      {link.label}
                      <ArrowRight className="h-4 w-4 text-slate-400 transition group-hover:translate-x-0.5 group-hover:text-white" aria-hidden="true" />
                    </Link>
                  ))}
                </div>
              </div>
            </article>
          </div>
        </Container>
      </section>

      <CtaBand
        title="¿Querés revisar esto con el equipo?"
        description="Solicitá una demo y conversamos sobre tu institución, tus datos y el alcance real de la implementación."
        primaryTo="/contacto"
        primaryLabel="Solicitar demo"
        secondaryTo="/prueba-gratis"
        secondaryLabel="Probar gratis"
      />
    </LandingLayout>
  )
}
