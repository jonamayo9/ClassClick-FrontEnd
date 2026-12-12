import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { CommercialLayout } from '@/components/commercial/shell'
import { Seo } from '@/components/seo'
import privacyPolicyHtml from '@/content/privacy-policy.html?raw'
import privacyPolicyMeta from '@/content/privacy-policy-meta.json'
import termsOfUseHtml from '@/content/terms-of-use.html?raw'
import termsOfUseMeta from '@/content/terms-of-use-meta.json'
import type { LegalDocument } from '@/types/legal'

const privacyIntro =
  'Cómo ClassClick trata la información necesaria para operar la plataforma y qué derechos tenés sobre tus datos.'
const termsIntro =
  'Condiciones generales para usar ClassClick, las responsabilidades de cada rol y el alcance de los servicios.'

const privacyPolicyDocument: LegalDocument = {
  id: 'privacy-policy-static',
  type: 'PrivacyPolicy',
  version: privacyPolicyMeta.version,
  title: privacyPolicyMeta.title,
  contentHtml: privacyPolicyHtml,
  contentHash: 'static',
  publishedAtUtc: privacyPolicyMeta.updatedAt,
  requiresAcceptance: true,
}

const termsOfUseDocument: LegalDocument = {
  id: 'terms-of-use-static',
  type: 'TermsOfUse',
  version: termsOfUseMeta.version,
  title: termsOfUseMeta.title,
  contentHtml: termsOfUseHtml,
  contentHash: 'static',
  publishedAtUtc: termsOfUseMeta.updatedAt,
  requiresAcceptance: true,
}

function formatLegalDate(value?: string | null) {
  if (!value) return ''
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''
  return new Intl.DateTimeFormat('es-AR', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(date)
}

export function PrivacyPage() {
  return (
    <LegalPage
      document={privacyPolicyDocument}
      intro={privacyIntro}
      canonical="https://classclick.com.ar/privacidad"
      otherPath="/terminos"
      otherLabel="Términos y Condiciones"
    />
  )
}

export function TermsPage() {
  return (
    <LegalPage
      document={termsOfUseDocument}
      intro={termsIntro}
      canonical="https://classclick.com.ar/terminos"
      otherPath="/privacidad"
      otherLabel="Política de Privacidad"
    />
  )
}

function LegalPage({
  document,
  intro,
  canonical,
  otherPath,
  otherLabel,
}: {
  document: LegalDocument
  intro: string
  canonical: string
  otherPath: string
  otherLabel: string
}) {
  const toc = useMemo(() => {
    const parsed = new DOMParser().parseFromString(document.contentHtml, 'text/html')

    return Array.from(parsed.querySelectorAll('h2[id]')).map((heading) => ({
      id: heading.id,
      title: (heading.textContent ?? '').replace(/^\d+\.\s*/, '').trim(),
    }))
  }, [document])

  const titleParts = document.title.split(' ')
  const highlightedTitle = titleParts.pop()

  return (
    <CommercialLayout>
      <Seo
        title={document.title}
        description={intro}
        canonical={canonical}
        image="https://classclick.com.ar/landing/og-classclick.png"
      />

      <section className="c-pagehero">
        <div className="container">
          <nav className="c-crumb" aria-label="Migas de pan">
            <Link to="/">Inicio</Link>
            <span>/</span>
            <span>{document.title}</span>
          </nav>
          <span className="c-tag">Documentos legales</span>
          <h1>{document.title}</h1>
          <p>{intro}</p>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 16, alignItems: 'center' }}>
            <span className="c-tag">{`Versión ${document.version}`}</span>
            <span style={{ fontSize: 11, color: '#5f7288' }}>
              {`Última actualización: ${formatLegalDate(document.publishedAtUtc)}`}
            </span>
          </div>
          <div className="c-hero__ctas" style={{ marginTop: 20 }}>
            <Link className="c-btn c-btn--outline c-btn--sm" to={otherPath}>
              {`Ver ${otherLabel}`}
            </Link>
            <Link className="c-btn c-btn--outline c-btn--sm" to="/prueba-gratis">
              Probar gratis
            </Link>
            <Link className="c-btn c-btn--quiet c-btn--sm" to="/">
              Volver al inicio
            </Link>
          </div>
        </div>
      </section>

      <section className="c-section">
        <div className="container c-legal__grid">
          <aside className="c-detail__cta">
            <div className="c-aside">
              <b>Contenido</b>
              <ul>
                {toc.map((item) => (
                  <li key={item.id}>
                    <a href={`#${item.id}`}>{item.title}</a>
                  </li>
                ))}
              </ul>
            </div>
          </aside>
          <article className="c-prose legal-html" dangerouslySetInnerHTML={{ __html: document.contentHtml }} />
        </div>
      </section>
    </CommercialLayout>
  )
}
