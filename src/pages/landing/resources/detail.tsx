import { Link, useParams } from 'react-router-dom'
import { ArrowRight, CalendarDays, Clock } from 'lucide-react'
import { Seo } from '@/components/seo'
import { faqJsonLd, organizationJsonLd, webPageJsonLd } from '@/lib/seo-jsonld'
import { CommercialLayout } from '@/components/commercial/shell'
import { FaqList, Kicker } from '@/components/commercial/ui'
import { getResource, type ResourceBlock } from '@/content/resources'
import { PublicNotFoundPage } from '@/pages/landing/not-found'

function Block({ block }: { block: ResourceBlock }) {
  switch (block.type) {
    case 'p':
      return <p>{block.text}</p>
    case 'h3':
      return <h3>{block.text}</h3>
    case 'ul':
      return (
        <ul>
          {block.items.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      )
    case 'ol':
      return (
        <ol>
          {block.items.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ol>
      )
    case 'callout':
      return (
        <div className="c-callout">
          <b>{block.title}</b>
          <p>{block.text}</p>
        </div>
      )
    case 'table':
      return (
        <div className="c-table-wrap">
          <table className="c-table">
            <thead>
              <tr>
                {block.head.map((cell) => (
                  <th key={cell} scope="col">
                    {cell}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {block.rows.map((row, rowIndex) => (
                <tr key={`${rowIndex}-${row[0]}`}>
                  {row.map((cell, cellIndex) => (
                    <td key={`${cellIndex}-${cell}`} style={cellIndex === 0 ? { fontWeight: 600 } : undefined}>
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

  return (
    <CommercialLayout>
      <Seo
        title={resource.seoTitle}
        description={resource.seoDescription}
        path={path}
        breadcrumbs={[{ label: 'Recursos', to: '/recursos' }, { label: resource.title }]}
        jsonLd={[
          organizationJsonLd(),
          webPageJsonLd({
            name: resource.seoTitle,
            description: resource.seoDescription,
            url: `https://classclick.com.ar${path}`,
            type: 'WebPage',
          }),
          ...(resource.faqs ? [faqJsonLd(resource.faqs)] : []),
        ]}
      />

      <section className="c-pagehero">
        <div className="container">
          <nav className="c-crumb" aria-label="Migas de pan">
            <Link to="/">Inicio</Link>
            <span>/</span>
            <Link to="/recursos">Recursos</Link>
            <span>/</span>
            <span>{resource.title}</span>
          </nav>
          <Kicker>{resource.category}</Kicker>
          <h1>{resource.title}</h1>
          <p>{resource.summary}</p>
          <div style={{ display: 'flex', gap: 16, marginTop: 14, fontSize: 11, color: '#5f7288', flexWrap: 'wrap' }}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
              <CalendarDays size={13} aria-hidden="true" />{` Actualizado ${resource.updated}`}
            </span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
              <Clock size={13} aria-hidden="true" />{` ${resource.readingTime} de lectura`}
            </span>
          </div>
        </div>
      </section>

      <section className="c-section">
        <div className="container c-detail__grid">
          <article className="c-prose">
            {resource.sections.map((section) => (
              <section key={section.id} id={section.id}>
                <h2>{section.title}</h2>
                {section.blocks.map((block, index) => (
                  <Block key={`${section.id}-${index}`} block={block} />
                ))}
              </section>
            ))}
          </article>
          <aside className="c-detail__cta">
            <div className="c-aside">
              <b>En esta guía</b>
              <ul>
                {resource.sections.map((section) => (
                  <li key={section.id}>
                    <a href={`#${section.id}`}>{section.title}</a>
                  </li>
                ))}
              </ul>
            </div>
            <div className="c-aside">
              <b>Probarlo vos mismo</b>
              <p>La demo pública abre el panel real con datos ficticios, sin registro.</p>
              <Link className="c-btn c-btn--primary c-btn--sm" to="/demo/">
                Abrir demo
              </Link>
              <Link className="c-btn c-btn--outline c-btn--sm" to="/contacto">
                Solicitar demo
              </Link>
            </div>
          </aside>
        </div>
      </section>

      {resource.related.length ? (
        <section className="c-section c-section--tint">
          <div className="container">
            <div className="c-head">
              <Kicker>Seguir leyendo</Kicker>
              <h2>Recursos relacionados</h2>
            </div>
            <div className="c-cat-grid">
              {resource.related.map((item) => (
                <Link key={item.to} className="c-cat-card" to={item.to}>
                  <h3>{item.label}</h3>
                  <span className="c-vlink" style={{ marginTop: 8 }}>
                    Abrir<ArrowRight size={13} aria-hidden="true" style={{ marginLeft: 6 }} />
                  </span>
                </Link>
              ))}
            </div>
          </div>
        </section>
      ) : null}

      {resource.faqs?.length ? <FaqList faqs={resource.faqs} title="Preguntas sobre esta guía" /> : null}
    </CommercialLayout>
  )
}
