import { Link } from 'react-router-dom'
import { ArrowRight, Compass, Home, Search } from 'lucide-react'
import { Seo } from '@/components/seo'
import { CommercialLayout } from '@/components/commercial/shell'
import { verticalList } from '@/content/verticals'

export function PublicNotFoundPage() {
  return (
    <CommercialLayout>
      <Seo title="Página no encontrada" description="La página que buscás no existe o cambió de dirección." path="/404" noindex />
      <section className="c-pagehero">
        <div className="container" style={{ textAlign: 'center' }}>
          <span className="c-tag">
            <Search size={13} aria-hidden="true" />{' Error 404'}
          </span>
          <p style={{ fontSize: 'clamp(4rem, 12vw, 8rem)', fontWeight: 700, letterSpacing: '-0.06em', lineHeight: 1, marginTop: 18 }}>
            404
          </p>
          <h1 style={{ marginInline: 'auto', maxWidth: '16ch' }}>La página que buscás no está acá.</h1>
          <p style={{ marginInline: 'auto' }}>
            Puede haber cambiado de dirección o no existir. Probá desde el inicio o elegí una de las soluciones.
          </p>
          <div className="c-hero__ctas" style={{ justifyContent: 'center' }}>
            <Link className="c-btn c-btn--primary c-btn--lg" to="/">
              <Home size={16} aria-hidden="true" />Ir al inicio
            </Link>
            <Link className="c-btn c-btn--outline c-btn--lg" to="/funcionalidades">
              <Compass size={16} aria-hidden="true" />Ver funcionalidades
            </Link>
          </div>
          <div className="c-cat-grid" style={{ marginTop: 34, textAlign: 'left' }}>
            {verticalList.map((vertical) => (
              <Link className="c-cat-card" key={vertical.slug} to={`/${vertical.slug}`}>
                <h3>{`ClassClick ${vertical.shortName}`}</h3>
                <span className="c-vlink">
                  Abrir<ArrowRight size={13} aria-hidden="true" style={{ marginLeft: 6 }} />
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>
    </CommercialLayout>
  )
}
