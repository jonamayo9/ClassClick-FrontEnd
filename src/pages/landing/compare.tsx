import { Link } from 'react-router-dom'
import { ArrowRight, Check, Scale } from 'lucide-react'
import { Seo } from '@/components/seo'
import { faqJsonLd, organizationJsonLd, webPageJsonLd } from '@/lib/seo-jsonld'
import { LandingLayout } from '@/components/landing/site/landing-layout'
import { Container, Eyebrow } from '@/components/landing/site/primitives'
import { Breadcrumbs } from '@/components/landing/site/breadcrumbs'
import { ComparisonTable, CtaBand, FaqList, ScopeNote } from '@/components/landing/site/content-sections'
import { divisionStyles } from '@/components/landing/site/theme'
import { verticalList } from '@/content/verticals'
import { scopeNote } from '@/content/site'

const comparisonFaqs = [
  {
    question: '¿Puedo usar más de una solución en la misma institución?',
    answer:
      'ClassClick contempla estructuras multiempresa y permisos por contexto. Si tu institución combina, por ejemplo, un club y un natatorio, la configuración se evalúa durante la implementación.',
  },
  {
    question: '¿La solución se elige por cantidad de alumnos?',
    answer:
      'No. La diferencia principal es el tipo de operación: cursos deportivos, comisiones académicas, membresías de gimnasio o clases y niveles de natatorio. El volumen influye en el plan, no en la vertical.',
  },
  {
    question: '¿Todas las soluciones tienen las mismas funcionalidades?',
    answer:
      'Comparten una base de personas, cuotas, documentación, comunicaciones, inscripciones, carnet digital y reportes. Cada solución suma módulos propios, como indumentaria y partidos en Deportiva, calificaciones en Educativa, o recuperaciones y niveles en Natatorios.',
  },
  {
    question: '¿Qué solución tiene mayor recorrido?',
    answer:
      'Deportiva es la solución con mayor recorrido. Educativa, Fitness y Natatorios se implementan con acompañamiento y configuración específica según la operación.',
  },
  {
    question: '¿En qué plataformas puedo usar ClassClick?',
    answer:
      'ClassClick está disponible en Web, como PWA instalable y mediante su aplicación Android para alumnos y socios. La administración completa y la operación de Natatorios se realizan desde Web y PWA.',
  },
]

export function CompareSolutionsPage() {
  return (
    <LandingLayout variant="home">
      <Seo
        title="Comparar soluciones de gestión | ClassClick"
        description="Compará las cuatro soluciones de ClassClick por personas, actividades, asistencias, finanzas, documentación, accesos y reportes. Disponible en Web, PWA y Android."
        path="/comparar"
        breadcrumbs={[{ label: 'Comparar soluciones' }]}
        jsonLd={[
          organizationJsonLd(),
          webPageJsonLd({
            name: 'Comparación de soluciones ClassClick',
            description: 'Comparación de capacidades entre Deportiva, Educativa, Fitness y Natatorios.',
            url: 'https://classclick.com.ar/comparar',
          }),
          faqJsonLd(comparisonFaqs),
        ]}
      />

      <section className="relative overflow-hidden border-b border-white/[0.06] py-10 sm:py-14">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_20%_0%,rgba(0,140,255,0.14),transparent_40%),radial-gradient(circle_at_80%_20%,rgba(139,92,246,0.08),transparent_34%)]" aria-hidden="true" />
        <Container className="relative">
          <Breadcrumbs items={[{ label: 'Comparar soluciones' }]} />
          <div className="grid gap-8 lg:grid-cols-[1fr_0.65fr] lg:items-end">
            <div className="max-w-3xl">
              <Eyebrow>Comparación</Eyebrow>
              <h1 className="mt-4 text-[34px] font-extrabold leading-[1.05] tracking-[-0.045em] text-white sm:text-[46px] lg:text-[54px]">
                Cuatro soluciones. Una misma base de gestión.
              </h1>
              <p className="mt-5 max-w-2xl text-[15px] leading-7 text-cc-muted sm:text-[16px] sm:leading-8">
                La diferencia está en el tipo de operación. Compará capacidades y elegí la solución que mejor se adapta a
                las personas, actividades y pagos de tu institución.
              </p>
            </div>
            <div className="rounded-[16px] border border-cc-border bg-cc-card/50 p-5">
              <p className="flex items-center gap-2 text-[12px] font-semibold uppercase tracking-[0.14em] text-slate-300">
                <Scale className="h-4 w-4 text-cc-blue-light" aria-hidden="true" />
                Criterio de elección
              </p>
              <p className="mt-2 text-[12px] leading-6 text-cc-muted">
                No elijas por el nombre de la institución. Elegí por la operación que necesitás ordenar primero.
              </p>
            </div>
          </div>
        </Container>
      </section>

      <section className="border-b border-white/[0.06] py-12 sm:py-14">
        <Container>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {verticalList.map((vertical) => {
              const styles = divisionStyles[vertical.slug]
              return (
                <Link
                  key={vertical.slug}
                  to={`/${vertical.slug}`}
                  className={`group flex h-full flex-col rounded-[16px] border border-cc-border bg-cc-card/55 p-5 transition duration-200 hover:-translate-y-0.5 hover:bg-cc-card/85 ${styles.cardHover}`}
                >
                  <h2 className="text-[18px] font-bold text-white">{`ClassClick ${vertical.shortName}`}</h2>
                  <p className="mt-1 text-[11.5px] font-medium text-slate-400">{vertical.tagline}</p>
                  <p className="mt-3 flex-1 text-[12.5px] leading-6 text-cc-muted">
                    {vertical.features.slice(0, 5).map((feature) => feature.title).join(' · ')}
                  </p>
                  <span className={`mt-4 inline-flex items-center gap-1.5 text-[12px] font-semibold ${styles.accentLightText}`}>
                    Ver solución
                    <ArrowRight className="h-3.5 w-3.5 transition group-hover:translate-x-0.5" aria-hidden="true" />
                  </span>
                </Link>
              )
            })}
          </div>
        </Container>
      </section>

      <section className="border-b border-white/[0.06] py-12 sm:py-14">
        <Container>
          <div className="max-w-2xl">
            <Eyebrow>Matriz comparativa</Eyebrow>
            <h2 className="mt-3 text-[28px] font-bold leading-[1.12] tracking-[-0.035em] text-white sm:text-[34px]">
              Capacidades por solución
            </h2>
            <p className="mt-4 text-[14px] leading-7 text-cc-muted">
              Una referencia rápida. El alcance final de cada capacidad se confirma durante la implementación.
            </p>
          </div>
          <div className="mt-7">
            <ComparisonTable />
          </div>
          <div className="mt-6">
            <ScopeNote>{scopeNote}</ScopeNote>
          </div>
        </Container>
      </section>

      <section className="border-b border-white/[0.06] py-12 sm:py-14">
        <Container>
          <div className="max-w-2xl">
            <Eyebrow>Plataformas</Eyebrow>
            <h2 className="mt-3 text-[28px] font-bold leading-[1.12] tracking-[-0.035em] text-white sm:text-[34px]">
              Web, PWA y aplicación Android
            </h2>
            <p className="mt-4 text-[14px] leading-7 text-cc-muted">
              La gestión administrativa se realiza desde la Web. La PWA permite instalar la plataforma en el dispositivo.
              La app Android está pensada para que alumnos y socios consulten su información desde el celular.
            </p>
          </div>
          <div className="mt-7 grid gap-4 sm:grid-cols-3">
            {[
              {
                title: 'Web',
                text: 'La vista completa para administración, docentes, profesores, recepción y equipos de gestión.',
              },
              {
                title: 'PWA',
                text: 'La plataforma instalable desde el navegador, con acceso directo y experiencia de pantalla completa.',
              },
              {
                title: 'App Android',
                text: 'Pensada para alumnos y socios: cuotas, asistencias, documentos, novedades y credencial digital.',
              },
            ].map((platform) => (
              <div key={platform.title} className="rounded-[14px] border border-cc-border bg-cc-card/45 p-5">
                <Check className="h-4 w-4 text-cc-green-bright" aria-hidden="true" />
                <h3 className="mt-3 text-[16px] font-bold text-white">{platform.title}</h3>
                <p className="mt-2 text-[12.5px] leading-6 text-cc-muted">{platform.text}</p>
              </div>
            ))}
          </div>
          <p className="mt-5 text-[11.5px] leading-5 text-slate-400">
            La app Android está orientada a alumnos y socios. La administración completa y la operación de Natatorios se
            realizan desde Web y PWA. Consultá con el equipo por el acceso a la app.
          </p>
        </Container>
      </section>

      <section className="border-b border-white/[0.06] py-12 sm:py-14">
        <Container>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { title: 'Clubes y escuelas deportivas', text: 'Cursos, cuotas, asistencias, indumentaria, eventos y partidos.', to: '/deportiva' },
              { title: 'Colegios e institutos', text: 'Comisiones, materias, asistencias, calificaciones, certificados y finanzas.', to: '/educativa' },
              { title: 'Gimnasios y estudios', text: 'Socios, membresías, horarios, cupos, asistencias y cobranza.', to: '/fitness' },
              { title: 'Natatorios y escuelas de natación', text: 'Piletas, niveles, cupos, recuperaciones, evaluaciones y acceso.', to: '/natatorios' },
            ].map((item) => (
              <div key={item.title} className="rounded-[14px] border border-cc-border bg-cc-card/45 p-5">
                <Check className="h-4 w-4 text-cc-green-bright" aria-hidden="true" />
                <h3 className="mt-3 text-[15px] font-bold text-white">{item.title}</h3>
                <p className="mt-2 text-[12px] leading-5 text-cc-muted">{item.text}</p>
                <Link to={item.to} className="mt-3 inline-flex items-center gap-1 text-[12px] font-semibold text-cc-blue-light transition hover:text-white">
                  Explorar
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>
            ))}
          </div>
        </Container>
      </section>

      <FaqList faqs={comparisonFaqs} title="Preguntas sobre la elección" />

      <CtaBand
        title="¿No estás seguro de cuál elegir?"
        description="Contanos cómo funciona tu institución y te ayudamos a identificar la solución y el alcance."
        primaryTo="/contacto"
        primaryLabel="Hablar con el equipo"
        secondaryTo="/funcionalidades"
        secondaryLabel="Ver funcionalidades"
      />
    </LandingLayout>
  )
}
