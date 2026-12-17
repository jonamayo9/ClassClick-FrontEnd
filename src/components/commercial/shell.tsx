import { useEffect, useState, type ReactNode } from 'react'
import { Link, useLocation } from 'react-router-dom'
import './commercial.css'
import { Brand, WaLink, verticalLabels, verticalPaths } from './ui'
import type { VerticalSlug } from '@/content/site'

const VERTICAL_SLUGS = Object.keys(verticalPaths) as VerticalSlug[]

export function CommercialLayout({
  children,
  vertical,
}: {
  children: ReactNode
  vertical?: VerticalSlug
}) {
  const location = useLocation()
  const [open, setOpen] = useState(false)
  const isVertical = Boolean(vertical)

  useEffect(() => {
    setOpen(false)
    if (location.hash) {
      const timer = window.setTimeout(() => {
        document.getElementById(location.hash.slice(1))?.scrollIntoView({ behavior: 'smooth', block: 'start' })
      }, 40)
      return () => window.clearTimeout(timer)
    }
    window.scrollTo(0, 0)
  }, [location.pathname, location.hash])

  useEffect(() => {
    if (!open) return
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false)
    }
    document.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = previous
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  const nav = isVertical
    ? [
        { label: 'Módulos', href: '#modulos' },
        { label: 'Socios', href: '#socios' },
        { label: 'Planes', href: '#planes' },
        { label: 'Preguntas', href: '#faq' },
      ]
    : [
        { label: 'Verticales', href: '#verticales' },
        { label: 'Producto', href: '#producto' },
        { label: 'Demo', href: '/demo/' },
        { label: 'Planes', href: '#planes' },
        { label: 'Preguntas', href: '#faq' },
      ]

  return (
    <div className={`ccm${vertical ? ' v-page' : ''}`} data-vertical={vertical}>
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-lg focus:bg-white focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-slate-950"
      >
        Saltar al contenido
      </a>

      <header className="c-header">
        <div className="container c-header__inner">
          <Brand />

          <nav className="c-nav" aria-label="Navegación principal">
            {nav.map((item) =>
              item.href.startsWith('/') ? (
                <Link key={item.label} to={item.href}>
                  {item.label}
                </Link>
              ) : (
                <a key={item.label} href={item.href}>
                  {item.label}
                </a>
              ),
            )}
          </nav>

          <div className="c-header__actions">
            <Link className="c-btn c-btn--quiet c-btn--sm" to="/login">
              Iniciar sesión
            </Link>
            <Link className="c-btn c-btn--quiet c-btn--sm" to="/contacto">
              Contacto
            </Link>
            <Link className="c-btn c-btn--primary c-btn--sm v-primary" to="/demo/">
              Probar demo
            </Link>
            <button
              className="c-burger"
              type="button"
              aria-expanded={open}
              aria-controls="commercial-menu"
              aria-label="Abrir menú"
              onClick={() => setOpen((value) => !value)}
            >
              <span />
            </button>
          </div>
        </div>

        <div className="c-menu" id="commercial-menu" hidden={!open}>
          {nav.map((item) =>
            item.href.startsWith('/') ? (
              <Link key={item.label} to={item.href}>
                {item.label}
              </Link>
            ) : (
              <a key={item.label} href={item.href} onClick={() => setOpen(false)}>
                {item.label}
              </a>
            ),
          )}
          <Link to="/login" onClick={() => setOpen(false)}>Iniciar sesión</Link>
          <Link to="/contacto">Contacto</Link>
        </div>
      </header>

      <main id="main-content" tabIndex={-1} className="outline-none">
        {children}
      </main>

      <footer className="c-footer">
        <div className="container">
          <div className="c-footer__grid">
            <div>
              <Brand dark />
              <p>Plataforma de gestión para instituciones deportivas, educativas, fitness y natatorios.</p>
            </div>
            <div>
              <h3>Verticales</h3>
              <ul>
                {VERTICAL_SLUGS.map((slug) => (
                  <li key={slug}>
                    <Link to={verticalPaths[slug]}>{verticalLabels[slug]}</Link>
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <h3>Producto</h3>
              <ul>
                <li>
                  <Link to="/demo/">Demo interactiva</Link>
                </li>
                <li>
                  <Link to="/funcionalidades">Funcionalidades</Link>
                </li>
                <li>
                  <Link to="/recursos">Recursos</Link>
                </li>
                <li>
                  <Link to="/#planes">Planes</Link>
                </li>
              </ul>
            </div>
            <div>
              <h3>Contacto</h3>
              <ul>
                <li>
                  <WaLink intent="Demo personalizada">WhatsApp</WaLink>
                </li>
                <li>
                  <a href="mailto:soporte@classclick.com.ar">soporte@classclick.com.ar</a>
                </li>
                <li>
                  <Link to="/contacto">Solicitar demo</Link>
                </li>
              </ul>
            </div>
          </div>
          <div className="c-footer__bottom">
            <span>© 2026 ClassClick · Systems Dev Solutions</span>
            <span>
              <Link to="/privacidad">Privacidad</Link> · <Link to="/terminos">Términos</Link>
            </span>
          </div>
        </div>
      </footer>
    </div>
  )
}
