import { Seo } from '@/components/seo'
import { organizationJsonLd, softwareApplicationJsonLd, webPageJsonLd } from '@/lib/seo-jsonld'
import { LandingLayout } from '@/components/landing/site/landing-layout'
import { PlansSection } from '@/components/landing/site/division-sections'
import { ScreenshotShowcase } from '@/components/landing/site/product-shot'
import {
  BenefitsSection,
  ContactSection,
  HomeFaqSection,
  HomeFinalCta,
  HomeHero,
  HowToStartSection,
  MobileExperienceSection,
  PaymentsAdminSection,
  SolutionsSection,
  TransversalFeaturesSection,
} from '@/components/landing/site/home-sections'

export function LandingPage() {
  return (
    <LandingLayout variant="home">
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

      <HomeHero />
      <SolutionsSection />
      <BenefitsSection />
      <ScreenshotShowcase
        ids={['cobranza', 'docente', 'alumno']}
        title="Así se ve ClassClick por dentro"
        description="Capturas reales de la plataforma en uso. Sin mockups genéricos ni interfaces inventadas."
        note="Las pantallas pueden variar según los módulos, permisos y datos de cada institución. No se muestran datos personales de alumnos reales."
      />
      <TransversalFeaturesSection />
      <MobileExperienceSection />
      <PaymentsAdminSection />
      <HowToStartSection />
      <PlansSection theme="educativa" />
      <HomeFaqSection />
      <ContactSection />
      <HomeFinalCta />
    </LandingLayout>
  )
}
