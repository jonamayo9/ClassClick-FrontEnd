import { Link, useParams } from 'react-router-dom'
import { ArrowRight, Check, CircleAlert, Sparkles } from 'lucide-react'
import { Seo } from '@/components/seo'
import { faqJsonLd, organizationJsonLd, softwareApplicationJsonLd, webPageJsonLd } from '@/lib/seo-jsonld'
import { CommercialLayout } from '@/components/commercial/shell'
import { FaqList, Kicker, WaLink } from '@/components/commercial/ui'
import { getFeature } from '@/content/features'
import { verticalList } from '@/content/verticals'
import { scopeNote, statusLabels, productScreenshots } from '@/content/site'
import { PublicNotFoundPage } from '@/pages/landing/not-found'

export function FeatureDetailPage() {
  const { slug } = useParams<{ slug: string }>()
  const feature = slug ? getFeature(slug) : undefined
  if (!feature) return <PublicNotFoundPage />

  const path = `/funcionalidades/${feature.slug}`
  const Icon = feature.icon
  const screenshot = feature.screenshotId ? productScreenshots[feature.screenshotId] : undefined

  return (
    <CommercialLayout>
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

      <section className="c-pagehero">
        <div className="container">
          <nav className="c-crumb" aria-label="Migas de pan">
            <Link to="/">Inicio</Link>
            <span>/</span>
            <Link to="/funcionalidades">Funcionalidades</Link>
            <span>/</span>
            <span>{feature.name}</span>
          </nav>
          <div className="c-detail__hero">
            <div>
              <span className="c-cat-card__icon" style={{ marginBottom: 14 }}>
                <Icon aria-hidden="true" />
              </span>
              <Kicker>Funcionalidad</Kicker>
              <h1>{feature.name}</h1>
              <p>{feature.summary}</p>
              <div className="c-tags">
                {feature.verticals.map((vertical) => (
                  <span key={vertical}>{verticalList.find((item) => item.slug === vertical)?.shortName ?? vertical}</span>
                ))}
              </div>
              <div className="c-hero__ctas" style={{ marginTop: 22 }}>
                <a className="c-btn c-btn--primary c-btn--sm" href="#como-funciona">
                  Cómo funciona
                </a>
                <Link className="c-btn c-btn--outline c-btn--sm" to="/contacto">
                  Solicitar demo
                </Link>
              </div>
            </div>
            <aside className="c-aside">
              <p className="c-aside__title">
                <Sparkles size={15} aria-hidden="true" />{' En resumen'}
              </p>
              <ul>
                {feature.includes.slice(0, 5).map((item) => (
                  <li key={item}>
                    <Check size={13} aria-hidden="true" />{` ${item}`}
                  </li>
                ))}
              </ul>
              <p className="c-aside__note">{scopeNote}</p>
            </aside>
          </div>
        </div>
      </section>

      <section className="c-section">
        <div className="container c-detail__grid">
          <div className="c-prose">
            <section id="problema">
              <h2>{feature.problem.title}</h2>
              <p>{feature.problem.description}</p>
              <ul>
                {feature.problem.bullets.map((bullet) => (
                  <li key={bullet}>{bullet}</li>
                ))}
              </ul>
            </section>

            <section id="como-funciona">
              <h2>Cómo funciona</h2>
              <div className="c-steps">
                {feature.howItWorks.map((step, index) => (
                  <div key={step.title}>
                    <b>{`${index + 1}. ${step.title}`}</b>
                    <span>{step.description}</span>
                  </div>
                ))}
              </div>
            </section>

            {screenshot ? (
              <figure className="c-shot">
                <img src={screenshot.src} alt={screenshot.alt} width={screenshot.width} height={screenshot.height} loading="lazy" />
                <figcaption>{feature.screenshotCaption ?? screenshot.caption}</figcaption>
              </figure>
            ) : null}

            <section>
              <h2>Qué incluye</h2>
              <ul>
                {feature.includes.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </section>

            <section>
              <h2>Disponibilidad por solución</h2>
              <div className="c-table-wrap">
                <table className="c-table">
                  <thead>
                    <tr>
                      <th>Solución</th>
                      <th>Alcance</th>
                      <th>Estado</th>
                    </tr>
                  </thead>
                  <tbody>
                    {feature.availability.map((item) => (
                      <tr key={item.vertical}>
                        <td>{item.label}</td>
                        <td>{item.note ?? 'Se define durante la implementación.'}</td>
                        <td>{statusLabels[item.status]}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            <section>
              <h2>Beneficios</h2>
              <div className="c-benefits">
                {feature.benefits.map((benefit) => (
                  <div key={benefit.title}>
                    <b>{benefit.title}</b>
                    <span>{benefit.description}</span>
                  </div>
                ))}
              </div>
            </section>

            {feature.related.length ? (
              <section>
                <h2>Funcionalidades relacionadas</h2>
                <div className="c-tags" style={{ gap: 8 }}>
                  {feature.related.map((relatedSlug) => {
                    const related = getFeature(relatedSlug)
                    return related ? (
                      <Link key={relatedSlug} className="c-btn c-btn--outline c-btn--sm" to={`/funcionalidades/${relatedSlug}`}>
                        {related.name}<ArrowRight size={13} aria-hidden="true" style={{ marginLeft: 6 }} />
                      </Link>
                    ) : null
                  })}
                </div>
              </section>
            ) : null}

            {feature.availability.some((item) => item.status === 'consultar') ? (
              <p className="c-inline-note">
                <CircleAlert size={14} aria-hidden="true" /> Algunas capacidades se confirman con la institución según su
                operación y equipamiento.
              </p>
            ) : null}
          </div>

          <aside className="c-detail__cta">
            <div className="c-aside">
              <b>Verlo con tu operación</b>
              <p>La demo pública usa datos ficticios. La demo personalizada se arma con tu vertical y tus circuitos.</p>
              <Link className="c-btn c-btn--primary c-btn--sm" to="/demo/">
                Probar demo
              </Link>
              <WaLink className="c-btn c-btn--outline c-btn--sm" intent="Demo personalizada">
                Hablar por WhatsApp
              </WaLink>
            </div>
          </aside>
        </div>
      </section>

      <FaqList faqs={feature.faqs} title={`Preguntas sobre ${feature.name}`} />
    </CommercialLayout>
  )
}
