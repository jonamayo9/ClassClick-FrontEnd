import { Check, Mail, MessageCircle, ShieldCheck } from 'lucide-react'
import { Seo } from '@/components/seo'
import { faqJsonLd, organizationJsonLd, webPageJsonLd } from '@/lib/seo-jsonld'
import { CommercialLayout } from '@/components/commercial/shell'
import { Kicker, WaLink, FaqList } from '@/components/commercial/ui'
import { DemoRequestForm } from '@/components/landing/site/demo-request-form'
import { CONTACT_EMAIL, generalFaqs, howToStart } from '@/content/site'

export function ContactPage() {
  return (
    <CommercialLayout>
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

      <section className="c-section" style={{ paddingTop: 'clamp(40px, 6vw, 72px)' }}>
        <div className="container">
          <div style={{ maxWidth: 720 }}>
            <Kicker>Demo y contacto</Kicker>
            <h1 style={{ fontSize: 'clamp(2.1rem, 4vw, 3.2rem)', lineHeight: 1.05, letterSpacing: '-0.045em', fontWeight: 700 }}>
              Hablemos de tu institución.
            </h1>
            <p style={{ marginTop: 16, fontSize: 16, lineHeight: 1.65, color: '#455a72', maxWidth: '62ch' }}>
              Contanos qué gestionás hoy y qué necesitás ordenar. Coordinamos una demo o la prueba guiada de 7 días, sin
              tarjeta para solicitarla. Si preferís, la demo interactiva está abierta y no pide datos.
            </p>
          </div>

          <div className="c-contact">
            <div>
              <div className="c-contact__channels">
                <WaLink className="c-contact__link" intent="Demo personalizada">
                  <span className="c-contact__icon">
                    <MessageCircle aria-hidden="true" />
                  </span>
                  <span>
                    <b>WhatsApp</b>
                    <small>Respuesta del equipo comercial</small>
                  </span>
                </WaLink>
                <a className="c-contact__link" href={`mailto:${CONTACT_EMAIL}`}>
                  <span className="c-contact__icon">
                    <Mail aria-hidden="true" />
                  </span>
                  <span>
                    <b>Email</b>
                    <small>{CONTACT_EMAIL}</small>
                  </span>
                </a>
              </div>

              <div style={{ marginTop: 26 }}>
                <p className="c-contact__label">
                  <ShieldCheck size={16} aria-hidden="true" />Qué pasa después
                </p>
                <ol className="c-contact__steps">
                  {howToStart.map((step, index) => (
                    <li key={step.title}>
                      <span>{index + 1}</span>
                      <div>
                        <b>{step.title}</b>
                        <p>{step.description}</p>
                      </div>
                    </li>
                  ))}
                </ol>
              </div>

              <ul className="c-contact__notes">
                {[
                  'No se solicita tarjeta para pedir la prueba.',
                  'La suscripción comienza cuando confirmás el plan.',
                  'Los datos se usan para responder tu consulta.',
                ].map((item) => (
                  <li key={item}>
                    <Check size={14} aria-hidden="true" />{` ${item}`}
                  </li>
                ))}
              </ul>
            </div>

            <div className="ccm-form">
              <DemoRequestForm source="contacto" />
            </div>
          </div>
        </div>
      </section>

      <FaqList faqs={generalFaqs} title="Preguntas antes de escribirnos" />
    </CommercialLayout>
  )
}
