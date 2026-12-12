import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import { getVertical } from '@/content/verticals'
import { howToStart, scopeNote, type VerticalSlug } from '@/content/site'
import {
  CheckList,
  DemoButton,
  FaqList,
  Kicker,
  LeadForm,
  PlanCards,
  SectionHead,
  WaLink,
  verticalLabels,
  verticalPaths,
} from './ui'

const appSupport: Record<VerticalSlug, string> = {
  deportiva: 'La app móvil es Android. El portal Web y la PWA funcionan en cualquier navegador. No hay app nativa para iPhone.',
  educativa:
    'En la app móvil actual, pagos, documentos, eventos, notificaciones y perfil están disponibles; las secciones académicas figuran como “Próxima etapa”.',
  fitness:
    'La app móvil es Android. El portal Web y la PWA funcionan en cualquier navegador. El débito recurrente depende de la configuración acordada con la institución.',
  natatorios:
    'El portal del socio existe en la app. La operación completa del natatorio —piletas, contratos, niveles, evaluaciones docentes y reportes— se realiza en Web y PWA.',
}

const webLabel: Record<VerticalSlug, string> = {
  deportiva: 'Deportiva · Web, PWA y Android',
  educativa: 'Educativa · Web y PWA',
  fitness: 'Fitness · Web, PWA y Android',
  natatorios: 'Natatorios · Web y PWA',
}

export function VerticalCommercial({ slug }: { slug: VerticalSlug }) {
  const vertical = getVertical(slug)
  const [presetPlan, setPresetPlan] = useState('Pro')
  if (!vertical) return null

  const flow = vertical.flows[0]
  const portal = vertical.portals[0]

  return (
    <>
      <section className="c-hero v-hero">
        <div className="container v-hero__grid">
          <div className="c-hero__copy">
            <span className="c-tag v-tag">{webLabel[slug]}</span>
            <h1>
              <span>{vertical.heroTitleLead}</span>
              <span className="v-accent" style={{ marginLeft: 6 }}>
                {vertical.heroTitleAccent}
              </span>
            </h1>
            <p>{vertical.heroDescription}</p>
            <div className="c-hero__ctas">
              <DemoButton vertical={slug} className="c-btn c-btn--primary c-btn--lg v-primary" />
              <WaLink className="c-btn c-btn--outline c-btn--lg" intent="Demo personalizada" vertical={verticalLabels[slug]}>
                Solicitar demo personalizada
              </WaLink>
            </div>
            <p className="c-hero__note">{`Abrí el panel de ${vertical.shortName} sin registro. Datos ficticios.`}</p>
            <div className="v-trust">
              {vertical.heroFeatures.map(({ icon: Icon, label }) => (
                <span key={label}>
                  <Icon aria-hidden="true" />
                  {label}
                </span>
              ))}
            </div>
          </div>
          <div className="v-hero__visual">
            <div className="v-frame">
              <div className="v-frame__bar">
                <span />
                <span />
                <span />
                <i>{`classclick.com.ar/${vertical.slug}`}</i>
                <b>Datos ficticios</b>
              </div>
              <img
                src={`/landing/commercial/product-admin-${slug}.webp`}
                alt={`Panel administrativo de ClassClick ${vertical.shortName} con datos ficticios.`}
                width={1400}
                height={745}
                fetchPriority="high"
              />
            </div>
            <div className="v-float-phone">
              <img
                src={`/landing/commercial/product-mobile-${slug}.webp`}
                alt={`Portal del alumno o socio en la app móvil de ClassClick ${vertical.shortName}.`}
                width={390}
                height={801}
                loading="lazy"
              />
            </div>
          </div>
        </div>
      </section>

      <section className="c-section" id="operacion">
        <div className="container">
          <SectionHead
            eyebrow="01 · Operación"
            title={
              slug === 'natatorios'
                ? 'Un natatorio no se administra como un club ni como un gimnasio.'
                : slug === 'deportiva'
                  ? 'Un club no se administra con planillas separadas.'
                  : slug === 'educativa'
                    ? 'Un instituto no se administra con carpetas y correos.'
                    : 'Un gimnasio no se administra con una libreta de cupos.'
            }
            aside={<p>{vertical.heroDescription}</p>}
          />
          <div className="v-problems">
            {vertical.problems.map((problem) => (
              <article key={problem.title}>
                <b>{problem.title}</b>
                <p>{problem.description}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="v-flow">
        <div className="container">
          <Kicker light>02 · El ciclo completo</Kicker>
          <div className="v-flow__grid">
            {(flow?.steps ?? []).map((step, index) => (
              <div className="v-step" key={step.title}>
                <span>{`0${index + 1}`}</span>
                <h3>{step.title}</h3>
                <p>{step.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="c-section" id="modulos">
        <div className="container">
          <SectionHead
            eyebrow="03 · Módulos"
            title="Lo que la administración usa todos los días."
            description={`Todos estos módulos están implementados en el panel de ${vertical.shortName}. La demo los recorre con datos ficticios.`}
          />
          <div className="v-modules">
            {vertical.features.map((feature) => {
              const Icon = feature.icon
              return (
                <Link className="v-mod" key={feature.title} to={`/demo/#/${slug}/admin/desktop`}>
                  <span className="v-mod__i">
                    <Icon aria-hidden="true" />
                  </span>
                  <div>
                    <b>{feature.title}</b>
                    <span>{feature.description}</span>
                  </div>
                </Link>
              )
            })}
          </div>
          <div className="v-modules-more">
            {`${scopeNote} `}
            <Link className="c-vlink" to={`/demo/#/${slug}/admin/desktop`}>
              Ver todos en la demo<ArrowRight size={13} aria-hidden="true" style={{ marginLeft: 6 }} />
            </Link>
          </div>
        </div>
      </section>

      <section className="v-socios" id="socios">
        <div className="container v-socios__grid">
          <div>
            <Kicker>{`04 · ${slug === 'natatorios' ? 'El socio' : 'Alumnos y socios'}`}</Kicker>
            <h2>{portal?.title ?? 'El portal de alumnos y socios'}</h2>
            <p className="v-socios__lead">{portal?.description}</p>
            <CheckList items={portal?.bullets ?? []} />
            <div className="v-socios__ctas">
              <Link className="c-btn c-btn--primary c-btn--sm v-primary" to={`/demo/#/${slug}/member/desktop`}>
                Ver portal
              </Link>
              <Link className="c-btn c-btn--outline c-btn--sm" to={`/demo/#/${slug}/member/mobile`}>
                Ver app móvil
              </Link>
            </div>
            <p className="v-note">{appSupport[slug]}</p>
          </div>
          <div className="v-socios__shots">
            <figure className="v-laptop">
              <img src={`/landing/commercial/product-portal-${slug}.webp`} alt={`Portal web de ${vertical.shortName}.`} loading="lazy" />
            </figure>
            <figure className="v-phone2">
              <img src={`/landing/commercial/product-mobile-${slug}.webp`} alt={`App móvil de ${vertical.shortName}.`} loading="lazy" />
            </figure>
          </div>
        </div>
      </section>

      <section className="c-section c-section--tint">
        <div className="container">
          <SectionHead
            eyebrow="05 · Implementación"
            title="Primero el circuito real. Después la puesta en marcha."
            aside={<p>El alcance se confirma con la institución: sedes, roles, modalidades de cobro y permisos del equipo.</p>}
          />
          <div className="v-impl">
            {howToStart.map((step) => (
              <div key={step.title}>
                <b>{step.title}</b>
                <span>{step.description}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="c-section" id="planes">
        <div className="container">
          <SectionHead
            eyebrow="06 · Planes"
            title="Un precio que se explica con el alcance."
            aside={
              <p>
                No hay tarifa única: dependen la cantidad de personas, las sedes y los módulos. La demo te muestra el
                producto antes de la conversación comercial.
              </p>
            }
          />
          <PlanCards vertical={verticalLabels[slug]} onSelectPlan={setPresetPlan} />
        </div>
      </section>

      <FaqList faqs={vertical.faqs} title={`Preguntas frecuentes sobre ${vertical.shortName}`} />

      <section className="c-final v-final" id="contacto">
        <div className="container c-final__inner">
          <div className="c-final__copy">
            <Kicker light>{`Demo de ${vertical.shortName}`}</Kicker>
            <h2>
              Entrá al panel.
              <br />
              Cambiá de rol. Probá el flujo.
            </h2>
            <p>Sin registro, con datos ficticios y reinicio en un clic.</p>
            <div className="c-final__ctas">
              <DemoButton vertical={slug} className="c-btn c-btn--light c-btn--lg" />
            </div>
          </div>
          <LeadForm key={presetPlan} presetPlan={presetPlan} defaultVertical={verticalLabels[slug]} />
        </div>
      </section>
    </>
  )
}

export function verticalPath(slug: VerticalSlug) {
  return verticalPaths[slug]
}
