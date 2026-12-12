import { Seo } from '@/components/seo'
import { faqJsonLd, organizationJsonLd, softwareApplicationJsonLd, webPageJsonLd } from '@/lib/seo-jsonld'
import { CommercialLayout } from '@/components/commercial/shell'
import { VerticalCommercial } from '@/components/commercial/vertical'
import { getVertical } from '@/content/verticals'
import type { VerticalSlug } from '@/content/site'

export function VerticalLandingPage({ slug }: { slug: VerticalSlug }) {
  const vertical = getVertical(slug)
  if (!vertical) return null

  const canonical = `/${vertical.slug}`

  return (
    <CommercialLayout vertical={vertical.slug}>
      <Seo
        title={vertical.seoTitle}
        description={vertical.seoDescription}
        path={canonical}
        image="https://classclick.com.ar/landing/og-classclick.png"
        imageAlt={`ClassClick ${vertical.shortName}`}
        breadcrumbs={[{ label: 'Soluciones', to: '/comparar' }, { label: vertical.shortName }]}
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
      <VerticalCommercial slug={vertical.slug} />
    </CommercialLayout>
  )
}
