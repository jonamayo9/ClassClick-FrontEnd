import { Link } from 'react-router-dom'
import { ArrowRight, BookOpen, Clock } from 'lucide-react'
import { Seo } from '@/components/seo'
import { organizationJsonLd, webPageJsonLd } from '@/lib/seo-jsonld'
import { CommercialLayout } from '@/components/commercial/shell'
import { Kicker } from '@/components/commercial/ui'
import { resourceCategories, resources } from '@/content/resources'

export function ResourcesIndexPage() {
  return (
    <CommercialLayout>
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

      <section className="c-pagehero">
        <div className="container">
          <nav className="c-crumb" aria-label="Migas de pan">
            <Link to="/">Inicio</Link>
            <span>/</span>
            <span>Recursos</span>
          </nav>
          <Kicker>Centro de recursos</Kicker>
          <h1>Documentación para decidir con información.</h1>
          <p>
            Guías por solución, comparación, implementación, prueba y disponibilidad de las funcionalidades. Contenido
            original basado en lo que la plataforma puede hacer y en cómo se implementa con cada institución.
          </p>
        </div>
      </section>

      <section className="c-section">
        <div className="container" style={{ display: 'grid', gap: 36 }}>
          {resourceCategories.map((category) => {
            const items = resources.filter((resource) => resource.category === category)
            if (!items.length) return null
            return (
              <div key={category}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 9, marginBottom: 14 }}>
                  <span className="c-cat-card__icon" style={{ marginBottom: 0 }}>
                    <BookOpen aria-hidden="true" />
                  </span>
                  <h2 style={{ fontSize: 20, letterSpacing: '-0.02em', fontWeight: 680 }}>{category}</h2>
                </div>
                <div className="c-cat-grid">
                  {items.map((resource) => (
                    <Link key={resource.slug} to={`/recursos/${resource.slug}`} className="c-cat-card">
                      <span className="c-tags" style={{ marginTop: 0 }}>
                        <span>{resource.category}</span>
                      </span>
                      <h3>{resource.title}</h3>
                      <p>{resource.summary}</p>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginTop: 8 }}>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 10.5, color: '#5f7288' }}>
                          <Clock size={12} aria-hidden="true" />{` ${resource.readingTime}`}
                        </span>
                        <span className="c-vlink" style={{ marginLeft: 'auto' }}>
                          Leer<ArrowRight size={13} aria-hidden="true" style={{ marginLeft: 6 }} />
                        </span>
                      </div>
                    </Link>
                  ))}
                </div>
              </div>
            )
          })}
        </div>
      </section>

      <section className="c-final">
        <div className="container c-final__inner">
          <div>
            <Kicker light>¿Seguís con dudas?</Kicker>
            <h2>La demo responde más que un documento.</h2>
            <p>Recorré el producto con datos ficticios o coordiná una demo con tu operación.</p>
          </div>
          <div className="c-final__ctas">
            <Link className="c-btn c-btn--light c-btn--lg" to="/demo/">
              Probar demo
            </Link>
            <Link className="c-btn c-btn--ghost-light c-btn--lg" to="/contacto">
              Contacto
            </Link>
          </div>
        </div>
      </section>
    </CommercialLayout>
  )
}
