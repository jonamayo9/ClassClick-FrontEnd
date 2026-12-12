import { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Bell,
  CalendarCheck,
  ChartNoAxesCombined,
  CreditCard,
  FileText,
  GraduationCap,
  Dumbbell,
  Flame,
  Lock,
  MonitorSmartphone,
  ShieldCheck,
  Smartphone,
  Sparkles,
  WalletCards,
  Waves,
  type LucideIcon,
} from 'lucide-react'
import { generalFaqs } from '@/content/site'
import { verticals as verticalContent } from '@/content/verticals'
import type { VerticalSlug } from '@/content/site'
import {
  ArrowLink,
  Capabilities,
  DemoButton,
  FaqList,
  Kicker,
  LeadForm,
  PlanCards,
  SectionHead,
  WaLink,
} from './ui'

const ORDER: VerticalSlug[] = ['deportiva', 'educativa', 'fitness', 'natatorios']

const verticalIcons: Record<VerticalSlug, LucideIcon> = {
  deportiva: Dumbbell,
  educativa: GraduationCap,
  fitness: Flame,
  natatorios: Waves,
}

const moduleItems: { icon: LucideIcon; title: string; text: string }[] = [
  { icon: CreditCard, title: 'Cuotas y pagos', text: 'Vencimientos, cobros y comprobantes' },
  { icon: CalendarCheck, title: 'Asistencias', text: 'Por clase, con historial por persona' },
  { icon: Lock, title: 'Control de acceso', text: 'Credencial, lector o QR en puerta' },
  { icon: ShieldCheck, title: 'Carnet digital', text: 'Credencial con identidad institucional' },
  { icon: FileText, title: 'Documentación', text: 'Legajos y archivos con visor propio' },
  { icon: Bell, title: 'Comunicaciones', text: 'Avisos y notificaciones segmentadas' },
  { icon: ChartNoAxesCombined, title: 'Reportes', text: 'Cobranza, asistencia y ocupación' },
  { icon: Sparkles, title: 'Clicky', text: 'Asistente dentro de la plataforma' },
]

export function CommercialHome() {
  const [presetPlan, setPresetPlan] = useState('Pro')

  return (
    <>
      <section className="c-hero">
        <div className="container c-hero__grid">
          <div className="c-hero__copy">
            <span className="c-tag">Gestión para instituciones · Argentina</span>
            <h1>
              Elegí tu vertical.
              <br />
              <span>Probá el sistema.</span>
              <br />
              Decidí con el producto delante.
            </h1>
            <p>
              ClassClick administra clubes, instituciones educativas, gimnasios y natatorios con una misma base:
              personas, cuotas, asistencias y accesos. La demo es pública y no pide datos.
            </p>
            <div className="c-hero__ctas">
              <DemoButton />
              <Link className="c-btn c-btn--outline c-btn--lg" to="/contacto">
                Solicitar demo personalizada
              </Link>
            </div>
            <p className="c-hero__note">Sin registro · Sin instalar nada · Datos ficticios</p>
          </div>

          <div className="c-picker" aria-label="Elegí tu vertical">
            <div className="c-picker__head">
              <span>Elegí tu operación</span>
              <b>4 verticales</b>
            </div>
            {ORDER.map((slug) => {
              const vertical = verticalContent[slug]
              return (
                <Link key={slug} className="c-pick" to={`/demo/#/${slug}/admin/desktop`} style={{ ['--vc' as string]: `var(--v-${slug})` }}>
                  <span className="c-pick__dot" />
                  <span className="c-pick__txt">
                    <b>{vertical.shortName}</b>
                    <small>{vertical.tagline}</small>
                  </span>
                  <span className="c-pick__go">Probar →</span>
                </Link>
              )
            })}
            <a className="c-picker__all" href="#demo">
              Ver cómo funciona la demo ↓
            </a>
          </div>
        </div>

        <Capabilities />
      </section>

      <section className="c-section" id="verticales">
        <div className="container">
          <SectionHead
            eyebrow="01 · Verticales"
            title="No adaptamos un sistema genérico. Cada vertical tiene su operación."
            description="Los módulos, el vocabulario y los circuitos cambian. La identidad, los permisos y la cobranza son los mismos."
          />
          <div className="c-vcards">
            {ORDER.map((slug) => {
              const vertical = verticalContent[slug]
              const Icon = verticalIcons[slug]
              return (
                <article className="c-vcard" key={slug} style={{ ['--vc' as string]: `var(--v-${slug})` }}>
                  <div className="c-vcard__top">
                    <span className="c-vcard__icon">
                      <Icon aria-hidden="true" />
                    </span>
                    <b>{vertical.shortName}</b>
                    <span className="c-vcard__pill">{slug === 'natatorios' || slug === 'fitness' ? 'Socio' : 'Alumno'}</span>
                  </div>
                  <h3>{vertical.tagline}</h3>
                  <p>{vertical.homeDescription}</p>
                  <ul>
                    {vertical.features.slice(0, 3).map((feature) => (
                      <li key={feature.title}>{feature.title}</li>
                    ))}
                  </ul>
                  <div className="c-vcard__actions">
                    <Link className="c-btn c-btn--soft c-btn--sm" to={`/demo/#/${slug}/admin/desktop`}>
                      Probar demo
                    </Link>
                    <ArrowLink to={slug === 'natatorios' ? '/natatorios' : `/demo/#/${slug}/member/desktop`}>
                      Ver portal
                    </ArrowLink>
                  </div>
                </article>
              )
            })}
          </div>
        </div>
      </section>

      <section className="c-demo" id="demo">
        <div className="container">
          <div className="c-demo__head">
            <Kicker light>02 · Demo interactiva</Kicker>
            <h2>El producto, no un video del producto.</h2>
            <p>
              Abrí el panel administrativo real con datos ficticios, cambiá de rol y mirá el portal del alumno o la app
              desde el mismo lugar. Sin formularios ni credenciales.
            </p>
          </div>
          <div className="c-demo__layout">
            <div className="c-demo__steps">
              {[
                ['Entrás como administrador', 'Inicio, personas, cuotas, asistencias y acceso, según la vertical.'],
                ['Cambiás de rol en la barra', 'El mismo botón te lleva al portal del alumno o socio.'],
                ['Probás la app móvil', 'La experiencia Android real dentro de un marco de teléfono.'],
                ['Reiniciás cuando quieras', 'Los datos vuelven al estado inicial en un clic.'],
              ].map(([title, text], index) => (
                <div className="c-dstep" key={title}>
                  <span>{index + 1}</span>
                  <div>
                    <b>{title}</b>
                    <p>{text}</p>
                  </div>
                </div>
              ))}
            </div>
            <div className="c-demo__frame">
              <div className="c-frame-bar">
                <span />
                <span />
                <span />
                <i>classclick.com.ar/demo</i>
                <b>Datos ficticios</b>
              </div>
              <img
                src="/landing/commercial/product-admin-natatorios.webp"
                alt="Panel administrativo de ClassClick Natatorios en la demo interactiva."
                width={1400}
                height={745}
                loading="lazy"
              />
              <div className="c-demo__ctas">
                <Link className="c-btn c-btn--light c-btn--sm" to="/demo/">
                  Abrir demo
                </Link>
                <WaLink className="c-btn c-btn--ghost-light c-btn--sm" intent="Demo personalizada">
                  Hablar con el equipo
                </WaLink>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="c-section" id="producto">
        <div className="container">
          <SectionHead
            eyebrow="03 · Producto"
            title="Tres superficies, una sola verdad."
            aside={
              <p>Lo que se registra en administración es lo que ve el alumno, lo que se cobra y lo que se controla en la puerta.</p>
            }
          />
          <div className="c-surfaces">
            <article className="c-surface">
              <div className="c-surface__shot">
                <img
                  src="/landing/commercial/product-admin-deportiva.webp"
                  alt="Panel administrativo de ClassClick Deportiva con alumnos, cuotas y asistencias."
                  width={1400}
                  height={745}
                  loading="lazy"
                />
              </div>
              <div className="c-surface__body">
                <span className="c-surface__k">
                  <MonitorSmartphone aria-hidden="true" /> Administración · Web y PWA
                </span>
                <h3>El centro de operaciones</h3>
                <p>Tableros por vertical, ABM de personas, planificación, cobranza, reportes y auditoría.</p>
                <ArrowLink to="/demo/#/deportiva/admin/desktop">Recorrer el panel</ArrowLink>
              </div>
            </article>
            <article className="c-surface">
              <div className="c-surface__shot c-surface__shot--phone">
                <img
                  src="/landing/commercial/product-mobile-natatorios.webp"
                  alt="App móvil de ClassClick para socios de natatorios."
                  width={390}
                  height={801}
                  loading="lazy"
                />
              </div>
              <div className="c-surface__body">
                <span className="c-surface__k">
                  <Smartphone aria-hidden="true" /> Alumnos y socios · Android
                </span>
                <h3>La institución en el bolsillo</h3>
                <p>Carnet, cuotas, horarios, novedades y documentación. Sin llamar a la oficina.</p>
                <ArrowLink to="/demo/#/natatorios/member/mobile">Probar la app</ArrowLink>
              </div>
            </article>
            <article className="c-surface">
              <div className="c-surface__shot">
                <img
                  src="/landing/commercial/product-portal-educativa.webp"
                  alt="Portal web del alumno de ClassClick Educativa."
                  width={1400}
                  height={745}
                  loading="lazy"
                />
              </div>
              <div className="c-surface__body">
                <span className="c-surface__k">
                  <WalletCards aria-hidden="true" /> Portal · Web
                </span>
                <h3>Lo que cada persona necesita</h3>
                <p>Cuotas, comprobantes, actividades, certificados y comunicaciones con acceso propio.</p>
                <ArrowLink to="/demo/#/educativa/member/desktop">Ver el portal</ArrowLink>
              </div>
            </article>
          </div>

          <div className="c-modstrip">
            <div className="c-modstrip__head">
              <b>Módulos que ya están resueltos</b>
              <span>Se activan según el alcance contratado. Comparten permisos, historial y reportes.</span>
            </div>
            <div className="c-mods">
              {moduleItems.map(({ icon: Icon, title, text }) => (
                <div className="c-mod" key={title}>
                  <span className="c-mod__i">
                    <Icon aria-hidden="true" />
                  </span>
                  <div>
                    <b>{title}</b>
                    <span>{text}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="c-section c-section--tint">
        <div className="container">
          <SectionHead
            eyebrow="04 · Por qué ClassClick"
            title="Menos sistemas sueltos. Menos datos duplicados."
            aside={
              <p>
                No hace falta cambiar todo de golpe: el producto se implementa por módulos, con el alcance definido antes
                de empezar.
              </p>
            }
          />
          <div className="c-compare">
            <div className="c-compare__col">
              <h3>Planillas + sistemas separados</h3>
              <ul>
                <li>El alumno existe en tres archivos distintos.</li>
                <li>La cuota se cobra por un canal y se controla por otro.</li>
                <li>La asistencia se pierde cuando termina el mes.</li>
                <li>Cada sede arma su propia versión de la verdad.</li>
              </ul>
            </div>
            <div className="c-compare__col c-compare__col--win">
              <h3>ClassClick</h3>
              <ul>
                <li>Una ficha por persona, con legajo, cursos y cuotas.</li>
                <li>La cobranza y el acceso miran la misma cuenta.</li>
                <li>La asistencia queda en el historial y en los reportes.</li>
                <li>Roles y permisos definen qué ve cada sede.</li>
              </ul>
            </div>
          </div>
          <p className="c-disclaimer">
            Comparación cualitativa de procesos, no una medición de resultados. ClassClick no publica métricas de
            clientes sin autorización.
          </p>
        </div>
      </section>

      <section className="c-section" id="planes">
        <div className="container">
          <SectionHead
            eyebrow="05 · Planes"
            title="El valor primero. El número, cuando corresponde."
            description="El precio depende de personas administradas, sedes y módulos. Te mostramos el producto y después armamos la propuesta con tu alcance real."
          />
          <PlanCards showDemoHint onSelectPlan={setPresetPlan} />
          <div className="c-value">
            <div>
              <b>Qué define el precio</b>
              <span>Cantidad de personas</span>
              <span>Sedes</span>
              <span>Módulos contratados</span>
            </div>
            <div>
              <b>Qué pasa después de la demo</b>
              <span>Relevamiento del circuito actual</span>
              <span>Propuesta con alcance</span>
              <span>Puesta en marcha acompañada</span>
            </div>
          </div>
        </div>
      </section>

      <FaqList faqs={generalFaqs} title="Lo que conviene saber antes." />

      <section className="c-final" id="contacto">
        <div className="container c-final__inner">
          <div className="c-final__copy">
            <Kicker light>Empezamos cuando quieras</Kicker>
            <h2>
              Probá tu vertical.
              <br />
              Después hablamos de tu operación.
            </h2>
            <p>Demo abierta, sin registro. Propuesta con alcance concreto, sin promesas genéricas.</p>
            <div className="c-final__ctas">
              <Link className="c-btn c-btn--light c-btn--lg" to="/demo/">
                Probar demo interactiva
              </Link>
            </div>
          </div>
          <LeadForm key={presetPlan} presetPlan={presetPlan} />
        </div>
      </section>
    </>
  )
}
