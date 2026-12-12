import { Link } from 'react-router-dom'
import { ArrowRight, ShieldCheck } from 'lucide-react'
import { Seo } from '@/components/seo'
import { organizationJsonLd, webPageJsonLd } from '@/lib/seo-jsonld'
import { CommercialLayout } from '@/components/commercial/shell'
import { Kicker } from '@/components/commercial/ui'
import { features } from '@/content/features'
import { verticalList } from '@/content/verticals'
import { scopeNote, statusLabels } from '@/content/site'

export function FeaturesCatalogPage() {
  return (
    <CommercialLayout>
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

      <section className="c-pagehero">
        <div className="container">
          <nav className="c-crumb" aria-label="Migas de pan">
            <Link to="/">Inicio</Link>
            <span>/</span>
            <span>Funcionalidades</span>
          </nav>
          <div className="c-pagehero__row">
            <div>
              <Kicker>Catálogo público</Kicker>
              <h1>Funcionalidades que resuelven el día a día.</h1>
              <p>
                Cada página explica el problema, cómo funciona en ClassClick, en qué soluciones está disponible y cómo se
                implementa.
              </p>
            </div>
            <div className="c-aside" style={{ maxWidth: 420 }}>
              <p className="c-aside__title">
                <ShieldCheck size={14} aria-hidden="true" />{' Criterio de transparencia'}
              </p>
              <p style={{ fontSize: 11.5 }}>{scopeNote}</p>
            </div>
          </div>
        </div>
      </section>

      <section className="c-section">
        <div className="container">
          <div className="c-cat-grid">
            {features.map((feature) => {
              const Icon = feature.icon
              const hasConsult = feature.availability.some((item) => item.status === 'consultar')
              return (
                <Link key={feature.slug} to={`/funcionalidades/${feature.slug}`} className="c-cat-card">
                  <span className="c-cat-card__icon">
                    <Icon aria-hidden="true" />
                  </span>
                  <h2>{feature.name}</h2>
                  <p>{feature.summary}</p>
                  <div className="c-tags">
                    {feature.verticals.map((vertical) => (
                      <span key={vertical}>{verticalList.find((item) => item.slug === vertical)?.shortName ?? vertical}</span>
                    ))}
                    <span>{hasConsult ? statusLabels.consultar : statusLabels.disponible}</span>
                  </div>
                  <span className="c-vlink" style={{ marginTop: 8 }}>
                    Ver funcionalidad<ArrowRight size={13} aria-hidden="true" style={{ marginLeft: 6 }} />
                  </span>
                </Link>
              )
            })}
          </div>
        </div>
      </section>

      <section className="c-final" id="contacto">
        <div className="container c-final__inner">
          <div>
            <Kicker light>Demo interactiva</Kicker>
            <h2>¿Querés verlo con tus propios circuitos?</h2>
            <p>Recorré la demo pública o coordiná una demo personalizada con tu vertical.</p>
          </div>
          <div className="c-final__ctas">
            <Link className="c-btn c-btn--light c-btn--lg" to="/demo/">
              Probar demo
            </Link>
            <Link className="c-btn c-btn--ghost-light c-btn--lg" to="/contacto">
              Solicitar demo personalizada
            </Link>
          </div>
        </div>
      </section>
    </CommercialLayout>
  )
}
