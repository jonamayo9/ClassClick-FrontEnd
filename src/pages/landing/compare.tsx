import { Link } from 'react-router-dom'
import { Seo } from '@/components/seo'
import { faqJsonLd, organizationJsonLd, webPageJsonLd } from '@/lib/seo-jsonld'
import { CommercialLayout } from '@/components/commercial/shell'
import { FaqList, Kicker } from '@/components/commercial/ui'
import { comparisonRows } from '@/content/verticals'
import { verticalList } from '@/content/verticals'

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
    <CommercialLayout>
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

      <section className="c-pagehero">
        <div className="container">
          <nav className="c-crumb" aria-label="Migas de pan">
            <Link to="/">Inicio</Link>
            <span>/</span>
            <span>Comparar soluciones</span>
          </nav>
          <Kicker>Comparación</Kicker>
          <h1>Cuatro soluciones. Una misma base de gestión.</h1>
          <p>
            Las cuatro comparten personas, cuotas, documentación, comunicaciones, accesos y reportes. Cambian los módulos
            propios de cada operación y el vocabulario con el que se administra.
          </p>
        </div>
      </section>

      <section className="c-section">
        <div className="container">
          <div className="c-table-wrap">
            <table className="c-table" style={{ minWidth: 760 }}>
              <caption className="sr-only">Comparación de capacidades por solución</caption>
              <thead>
                <tr>
                  <th scope="col">Capacidad</th>
                  {verticalList.map((vertical) => (
                    <th key={vertical.slug} scope="col">
                      <Link to={`/${vertical.slug}`}>{vertical.shortName}</Link>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {comparisonRows.map((row) => (
                  <tr key={row.capability}>
                    <th scope="row" style={{ textAlign: 'left', color: '#0a1522', fontWeight: 650 }}>
                      {row.capability}
                    </th>
                    {verticalList.map((vertical) => (
                      <td key={vertical.slug}>{row[vertical.slug]}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="c-note">
            La disponibilidad de cada módulo se confirma durante la implementación. No todas las soluciones incluyen el
            mismo alcance ni los mismos permisos.
          </p>
        </div>
      </section>

      <FaqList faqs={comparisonFaqs} title="Preguntas sobre las soluciones" />

      <section className="c-final">
        <div className="container c-final__inner">
          <div>
            <Kicker light>Demo por vertical</Kicker>
            <h2>Elegí tu operación y recorré el panel.</h2>
            <p>La demo abre el administrador de cada vertical con datos ficticios.</p>
          </div>
          <div className="c-final__ctas">
            <Link className="c-btn c-btn--light c-btn--lg" to="/demo/">
              Probar demo
            </Link>
            <Link className="c-btn c-btn--ghost-light c-btn--lg" to="/contacto">
              Solicitar demo
            </Link>
          </div>
        </div>
      </section>
    </CommercialLayout>
  )
}
