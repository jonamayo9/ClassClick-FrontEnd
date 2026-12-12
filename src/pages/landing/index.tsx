import { Seo } from '@/components/seo'
import { organizationJsonLd, softwareApplicationJsonLd, webPageJsonLd } from '@/lib/seo-jsonld'
import { CommercialLayout } from '@/components/commercial/shell'
import { CommercialHome } from '@/components/commercial/home'

export function LandingPage() {
  return (
    <CommercialLayout>
      <Seo
        title="Software de gestión para instituciones | ClassClick"
        description="Software de gestión para clubes, colegios, gimnasios y natatorios. Alumnos, socios, cuotas, asistencias, documentación y accesos. Web, PWA y Android."
        path="/"
        image="https://classclick.com.ar/landing/og-classclick.png"
        imageAlt="ClassClick, gestión para instituciones deportivas, educativas, fitness y natatorios"
        jsonLd={[
          organizationJsonLd(),
          softwareApplicationJsonLd(),
          webPageJsonLd({
            name: 'ClassClick | Gestión para instituciones',
            description:
              'Plataforma de gestión Web, PWA y Android para instituciones deportivas, educativas, gimnasios y natatorios.',
            url: 'https://classclick.com.ar/',
          }),
        ]}
      />
      <CommercialHome />
    </CommercialLayout>
  )
}
