import { Link } from 'react-router-dom'
import { Mail, MessageCircle, Smartphone } from 'lucide-react'
import { HashLink } from './primitives'
import { whatsappLink } from './landing-utils'
import { CONTACT_EMAIL, footerNav } from '@/content/site'
import type { DivisionTheme } from './theme'

const footerLinkClass =
  'block text-[12px] leading-5 text-slate-400 transition hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cc-blue-light focus-visible:ring-offset-2 focus-visible:ring-offset-cc-bg'

const footerHeadingClass = 'text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-300'

function FooterBrand() {
  return (
    <Link
      to="/"
      className="inline-flex items-center gap-2.5 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cc-blue-light focus-visible:ring-offset-2 focus-visible:ring-offset-cc-bg"
    >
      <img
        src="/icons/icon-192.png"
        width="40"
        height="40"
        alt=""
        className="h-10 w-10 rounded-xl bg-white object-contain p-1 shadow-lg"
        decoding="async"
        loading="lazy"
      />
      <span className="min-w-0">
        <span className="block text-[16px] font-semibold tracking-[-0.02em] text-white">ClassClick</span>
        <span className="block text-[10.5px] font-medium text-slate-400">Tu institución, más simple</span>
      </span>
      <span className="sr-only">Ir al inicio</span>
    </Link>
  )
}

function FooterColumns() {
  return (
    <>
      <div className="space-y-2.5">
        <h2 className={footerHeadingClass}>Soluciones</h2>
        {footerNav.soluciones.map((item) => (
          <Link key={item.to} to={item.to} className={footerLinkClass}>
            {item.label}
          </Link>
        ))}
      </div>

      <div className="space-y-2.5">
        <h2 className={footerHeadingClass}>Producto</h2>
        {footerNav.producto.map((item) => (
          <Link key={item.to} to={item.to} className={footerLinkClass}>
            {item.label}
          </Link>
        ))}
      </div>

      <div className="space-y-2.5">
        <h2 className={footerHeadingClass}>Recursos</h2>
        {footerNav.recursos.map((item) => (
          <Link key={item.to} to={item.to} className={footerLinkClass}>
            {item.label}
          </Link>
        ))}
      </div>
    </>
  )
}

function FooterContact() {
  return (
    <div className="space-y-2.5">
      <h2 className={footerHeadingClass}>Contacto</h2>
      <a
        href={whatsappLink('Hola, quiero hablar con el equipo de ClassClick.')}
        target="_blank"
        rel="noopener noreferrer"
        className={`${footerLinkClass} inline-flex items-center gap-1.5`}
      >
        <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
        WhatsApp
      </a>
      <a href={`mailto:${CONTACT_EMAIL}`} className={`${footerLinkClass} inline-flex items-center gap-1.5`}>
        <Mail className="h-3.5 w-3.5" aria-hidden="true" />
        {CONTACT_EMAIL}
      </a>
      <Link to="/prueba-gratis" className={footerLinkClass}>Probar gratis</Link>
      <Link to="/contacto" className={footerLinkClass}>Solicitar demo</Link>
      <Link to="/login" className={footerLinkClass}>Ingresar</Link>
      {footerNav.legal.map((item) => (
        <Link key={item.to} to={item.to} className={footerLinkClass}>
          {item.label}
        </Link>
      ))}
    </div>
  )
}

function FooterBottom() {
  return (
    <div className="mt-10 flex flex-col gap-3 border-t border-white/[0.06] pt-6 text-[11px] text-slate-400 sm:flex-row sm:items-center sm:justify-between">
      <p>{`© ${new Date().getFullYear()} ClassClick — Una solución de Systems Dev Solutions. Todos los derechos reservados.`}</p>
      <p>Web, PWA y app Android.</p>
    </div>
  )
}

function HomeFooter() {
  return (
    <footer className="border-t border-white/[0.06] bg-cc-bg">
      <div className="mx-auto w-full max-w-[1200px] px-4 py-12 sm:px-6 sm:py-14 lg:px-8">
        <div className="grid grid-cols-2 gap-x-6 gap-y-9 sm:grid-cols-2 lg:grid-cols-6">
          <div className="col-span-2 sm:col-span-2 lg:col-span-2">
            <FooterBrand />
            <p className="mt-4 max-w-xs text-[12px] leading-5 text-slate-400">
              ClassClick reúne la gestión deportiva, educativa, de gimnasios y natatorios en una plataforma simple, moderna y segura.
            </p>
            <div className="mt-4 flex items-start gap-2 text-[11px] leading-5 text-slate-400">
              <Smartphone className="mt-0.5 h-3.5 w-3.5 shrink-0 text-cc-blue-light" aria-hidden="true" />
              <span>ClassClick está disponible en Web, como PWA instalable y mediante su app Android para alumnos y socios.</span>
            </div>
          </div>

          <FooterColumns />
          <FooterContact />
        </div>
        <FooterBottom />
      </div>
    </footer>
  )
}

function DivisionFooter({ division }: { division: DivisionTheme }) {
  return (
    <footer className="border-t border-white/[0.06] bg-cc-bg">
      <div className="mx-auto w-full max-w-[1200px] px-4 py-10 sm:px-6 sm:py-12 lg:px-8">
        <div className="grid grid-cols-2 gap-x-6 gap-y-8 sm:grid-cols-3 lg:grid-cols-6">
          <div className="col-span-2 sm:col-span-3 lg:col-span-2">
            <FooterBrand />
            <p className="mt-4 max-w-xs text-[12px] leading-5 text-slate-400">
              Gestión para instituciones deportivas, educativas, gimnasios y natatorios. Una plataforma simple para ordenar el día a día.
            </p>
            <div className="mt-4 flex items-start gap-2 text-[11px] leading-5 text-slate-400">
              <Smartphone className="mt-0.5 h-3.5 w-3.5 shrink-0 text-cc-blue-light" aria-hidden="true" />
              <span>ClassClick está disponible en Web, como PWA instalable y mediante su app Android para alumnos y socios.</span>
            </div>
          </div>

          <FooterColumns />
          <FooterContact />
        </div>

        <div className="mt-8 flex flex-wrap gap-4 border-t border-white/[0.06] pt-5 text-[11px] text-slate-400">
          <span>En esta solución:</span>
          <HashLink id="funcionalidades" path={`/${division}`} className="transition hover:text-white">
            Funcionalidades
          </HashLink>
          <HashLink id="precios" path={`/${division}`} className="transition hover:text-white">
            Precios
          </HashLink>
          <HashLink id="recursos" path={`/${division}`} className="transition hover:text-white">
            Recursos
          </HashLink>
        </div>
        <FooterBottom />
      </div>
    </footer>
  )
}

export function LandingFooter({ division }: { division?: DivisionTheme }) {
  if (division) return <DivisionFooter division={division} />
  return <HomeFooter />
}
