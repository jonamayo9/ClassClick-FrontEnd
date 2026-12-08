import { Check, Mail, MessageCircle, ShieldCheck } from 'lucide-react'
import { Seo } from '@/components/seo'
import { faqJsonLd, organizationJsonLd, webPageJsonLd } from '@/lib/seo-jsonld'
import { LandingLayout } from '@/components/landing/site/landing-layout'
import { Container, Eyebrow } from '@/components/landing/site/primitives'
import { Breadcrumbs } from '@/components/landing/site/breadcrumbs'
import { FaqList } from '@/components/landing/site/content-sections'
import { DemoRequestForm } from '@/components/landing/site/demo-request-form'
import { CONTACT_EMAIL, generalFaqs, howToStart, whatsappLink } from '@/content/site'

export function ContactPage() {
  return (
    <LandingLayout variant="home">
      <Seo
        title="Contacto y solicitud de demo"
        description="Solicitá una demo de ClassClick o coordina la prueba guiada de 7 días. Contacto por formulario, WhatsApp o email."
        path="/contacto"
        breadcrumbs={[{ label: 'Contacto' }]}
        jsonLd={[
          organizationJsonLd(),
          {
            '@context': 'https://schema.org',
            '@type': 'ContactPage',
            name: 'Contacto y demo de ClassClick',
            url: 'https://classclick.com.ar/contacto',
            mainEntity: {
              '@type': 'Organization',
              name: 'ClassClick',
              email: CONTACT_EMAIL,
              contactPoint: {
                '@type': 'ContactPoint',
                contactType: 'sales',
                email: CONTACT_EMAIL,
                availableLanguage: ['es-AR'],
              },
            },
          },
          webPageJsonLd({
            name: 'Contacto y solicitud de demo',
            description: 'Formulario de contacto y demo de ClassClick.',
            url: 'https://classclick.com.ar/contacto',
          }),
          faqJsonLd(generalFaqs),
        ]}
      />

      <section className="relative overflow-hidden border-b border-white/[0.06] py-10 sm:py-14">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_20%_0%,rgba(0,140,255,0.15),transparent_40%),radial-gradient(circle_at_82%_30%,rgba(0,207,165,0.07),transparent_34%)]" aria-hidden="true" />
        <Container className="relative">
          <Breadcrumbs items={[{ label: 'Contacto' }]} />
          <div className="max-w-3xl">
            <Eyebrow>Demo y contacto</Eyebrow>
            <h1 className="mt-4 text-[34px] font-extrabold leading-[1.05] tracking-[-0.045em] text-white sm:text-[46px] lg:text-[54px]">
              Hablemos de tu institución
            </h1>
            <p className="mt-5 max-w-2xl text-[15px] leading-7 text-cc-muted sm:text-[16px] sm:leading-8">
              Contanos qué gestionás hoy y qué necesitás ordenar. Coordinamos una demo o la prueba guiada de 7 días, sin
              tarjeta para solicitarla.
            </p>
          </div>
        </Container>
      </section>

      <section className="border-b border-white/[0.06] py-12 sm:py-14">
        <Container>
          <div className="grid gap-10 lg:grid-cols-[0.75fr_1.25fr] lg:items-start lg:gap-14">
            <div>
              <div className="space-y-3">
                <a
                  href={whatsappLink('Hola, quiero solicitar una demo de ClassClick.')}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-3 rounded-[12px] border border-white/[0.07] bg-cc-card/45 p-4 text-sm text-slate-200 transition hover:border-emerald-400/40 hover:bg-cc-card/80"
                >
                  <MessageCircle className="h-4 w-4 text-emerald-300" aria-hidden="true" />
                  <span>
                    <span className="block font-semibold text-white">WhatsApp</span>
                    <span className="mt-0.5 block text-[11.5px] text-slate-400">Respuesta del equipo comercial</span>
                  </span>
                </a>
                <a
                  href={`mailto:${CONTACT_EMAIL}`}
                  className="flex items-center gap-3 rounded-[12px] border border-white/[0.07] bg-cc-card/45 p-4 text-sm text-slate-200 transition hover:border-cc-blue/40 hover:bg-cc-card/80"
                >
                  <Mail className="h-4 w-4 text-cc-blue-light" aria-hidden="true" />
                  <span>
                    <span className="block font-semibold text-white">Email</span>
                    <span className="mt-0.5 block text-[11.5px] text-slate-400">{CONTACT_EMAIL}</span>
                  </span>
                </a>
              </div>

              <div className="mt-7">
                <p className="flex items-center gap-2 text-[12px] font-semibold uppercase tracking-[0.14em] text-slate-300">
                  <ShieldCheck className="h-4 w-4 text-cc-blue-light" aria-hidden="true" />
                  Qué pasa después
                </p>
                <ol className="mt-4 space-y-3">
                  {howToStart.map((step, index) => (
                    <li key={step.title} className="flex gap-3">
                      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-cc-blue/15 text-[10px] font-bold text-cc-blue-light">
                        {index + 1}
                      </span>
                      <div>
                        <p className="text-[12.5px] font-semibold text-white">{step.title}</p>
                        <p className="mt-0.5 text-[11.5px] leading-5 text-cc-muted">{step.description}</p>
                      </div>
                    </li>
                  ))}
                </ol>
              </div>

              <ul className="mt-7 space-y-2.5 border-t border-white/[0.07] pt-5">
                {[
                  'No se solicita tarjeta para pedir la prueba.',
                  'La suscripción comienza cuando confirmás el plan.',
                  'Los datos se usan para responder tu consulta.',
                ].map((item) => (
                  <li key={item} className="flex items-start gap-2 text-[11.5px] leading-5 text-cc-muted">
                    <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-cc-green-bright" aria-hidden="true" />
                    {item}
                  </li>
                ))}
              </ul>
            </div>

            <DemoRequestForm source="contacto" />
          </div>
        </Container>
      </section>

      <FaqList faqs={generalFaqs} title="Preguntas antes de escribirnos" />
    </LandingLayout>
  )
}
