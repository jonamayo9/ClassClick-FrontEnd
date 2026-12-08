import { useEffect, useRef, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { ChevronDown, Menu, X } from 'lucide-react'
import { HashLink } from './primitives'
import { WHATSAPP_BASE } from './landing-utils'
import { verticalList } from '@/content/verticals'
import type { DivisionTheme } from './theme'

type HeaderVariant = 'home' | 'division'

const generalNav = [
  { to: '/funcionalidades', label: 'Funcionalidades' },
  { to: '/#precios', label: 'Precios' },
  { to: '/recursos', label: 'Recursos' },
  { to: '/contacto', label: 'Contacto' },
]

const contactHref = `${WHATSAPP_BASE}?text=${encodeURIComponent('Hola, quiero hablar con el equipo de ClassClick.')}`

const navLinkClass =
  'rounded-lg px-3 py-2 text-[13px] font-medium text-slate-300 transition hover:bg-white/[0.04] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cc-blue-light focus-visible:ring-offset-2 focus-visible:ring-offset-cc-bg'

const mobileLinkClass =
  'rounded-xl px-4 py-3 text-[15px] font-medium text-slate-200 transition hover:bg-white/[0.05] hover:text-white'

const loginLinkClass =
  'inline-flex min-h-10 items-center justify-center rounded-[9px] border border-cc-border bg-white/[0.02] px-4 text-[13px] font-semibold text-white transition hover:border-cc-blue/50 hover:bg-white/[0.06] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cc-blue-light focus-visible:ring-offset-2 focus-visible:ring-offset-cc-bg'

const trialLinkClass =
  'inline-flex min-h-10 items-center justify-center rounded-[9px] bg-[linear-gradient(135deg,#0069D9_0%,#00A8FF_100%)] px-4 text-[13px] font-semibold text-white shadow-[0_10px_30px_-14px_rgba(0,140,255,0.8)] transition hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cc-blue-light focus-visible:ring-offset-2 focus-visible:ring-offset-cc-bg'

const divisionAccent: Record<DivisionTheme, string> = {
  educativa: 'text-cc-blue-light',
  deportiva: 'text-cc-green-bright',
  fitness: 'text-cc-violet-bright',
  natatorios: 'text-cc-cyan-bright',
}

function BrandLogo() {
  return (
    <Link
      to="/"
      className="flex min-w-0 items-center gap-2.5 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cc-blue-light focus-visible:ring-offset-2 focus-visible:ring-offset-cc-bg"
    >
      <img
        src="/icons/icon-192.png"
        width="36"
        height="36"
        alt=""
        className="h-9 w-9 shrink-0 rounded-[10px] bg-white object-contain p-1 shadow-lg sm:h-10 sm:w-10"
        decoding="async"
      />
      <span className="hidden min-w-0 sm:block">
        <span className="block truncate text-[16px] font-semibold tracking-[-0.02em] text-white">ClassClick</span>
        <span className="block truncate text-[10.5px] font-medium text-slate-400">Tu institución, más simple</span>
      </span>
      <span className="truncate text-[16px] font-semibold tracking-[-0.02em] text-white sm:hidden">ClassClick</span>
      <span className="sr-only">Ir al inicio</span>
    </Link>
  )
}

export function LandingHeader({
  activeDivision,
}: {
  variant?: HeaderVariant
  activeDivision?: DivisionTheme
}) {
  const [open, setOpen] = useState(false)
  const [solutionsOpen, setSolutionsOpen] = useState(false)
  const location = useLocation()
  const menuRef = useRef<HTMLDivElement | null>(null)
  const buttonRef = useRef<HTMLButtonElement | null>(null)
  const solutionsRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    setOpen(false)
    setSolutionsOpen(false)
  }, [location.pathname])

  useEffect(() => {
    if (!open) return

    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const focusTimer = window.setTimeout(() => {
      menuRef.current?.querySelector<HTMLAnchorElement>('a')?.focus()
    }, 30)

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setOpen(false)
        buttonRef.current?.focus()
      }
    }

    function onPointerDown(event: MouseEvent | TouchEvent) {
      const target = event.target as Node
      if (menuRef.current?.contains(target) || buttonRef.current?.contains(target)) return
      setOpen(false)
    }

    document.addEventListener('keydown', onKeyDown)
    document.addEventListener('mousedown', onPointerDown)
    document.addEventListener('touchstart', onPointerDown)

    return () => {
      window.clearTimeout(focusTimer)
      document.body.style.overflow = previousOverflow
      document.removeEventListener('keydown', onKeyDown)
      document.removeEventListener('mousedown', onPointerDown)
      document.removeEventListener('touchstart', onPointerDown)
    }
  }, [open])

  useEffect(() => {
    if (!solutionsOpen) return

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') setSolutionsOpen(false)
    }

    function onPointerDown(event: MouseEvent | TouchEvent) {
      const target = event.target as Node
      if (solutionsRef.current?.contains(target)) return
      setSolutionsOpen(false)
    }

    document.addEventListener('keydown', onKeyDown)
    document.addEventListener('mousedown', onPointerDown)
    document.addEventListener('touchstart', onPointerDown)

    return () => {
      document.removeEventListener('keydown', onKeyDown)
      document.removeEventListener('mousedown', onPointerDown)
      document.removeEventListener('touchstart', onPointerDown)
    }
  }, [solutionsOpen])

  return (
    <header className="sticky top-0 z-50 border-b border-white/[0.06] bg-cc-bg/90 backdrop-blur-xl">
      <div className="mx-auto flex h-[60px] w-full max-w-[1200px] items-center justify-between gap-3 px-4 sm:h-16 sm:px-6 lg:px-8">
        <BrandLogo />

        <nav className="hidden items-center gap-0.5 lg:flex" aria-label="Navegación principal">
          <div className="relative" ref={solutionsRef}>
            <button
              type="button"
              onClick={() => setSolutionsOpen((value) => !value)}
              aria-expanded={solutionsOpen}
              aria-controls="solutions-menu"
              className={`${navLinkClass} inline-flex items-center gap-1.5`}
            >
              Soluciones
              <ChevronDown className={`h-3.5 w-3.5 transition ${solutionsOpen ? 'rotate-180' : ''}`} aria-hidden="true" />
            </button>
            {solutionsOpen ? (
              <div
                id="solutions-menu"
                className="absolute left-0 top-full mt-2 w-[330px] rounded-[14px] border border-cc-border bg-cc-surface p-2 shadow-[0_28px_70px_-30px_rgba(0,0,0,0.9)]"
              >
                {verticalList.map((vertical) => (
                  <Link
                    key={vertical.slug}
                    to={`/${vertical.slug}`}
                    onClick={() => setSolutionsOpen(false)}
                    className="flex items-start gap-3 rounded-[10px] px-3 py-2.5 transition hover:bg-white/[0.04] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cc-blue-light"
                  >
                    <span className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-white/[0.03] ${divisionAccent[vertical.slug]}`}>
                      <span className="text-[13px] font-bold">{vertical.shortName.charAt(0)}</span>
                    </span>
                    <span>
                      <span className={`block text-[13px] font-semibold ${activeDivision === vertical.slug ? divisionAccent[vertical.slug] : 'text-white'}`}>
                        {`ClassClick ${vertical.shortName}`}
                      </span>
                      <span className="mt-0.5 block text-[11px] leading-5 text-slate-400">{vertical.tagline}</span>
                    </span>
                  </Link>
                ))}
                <div className="mt-1 border-t border-white/[0.07] pt-1">
                  <Link
                    to="/comparar"
                    onClick={() => setSolutionsOpen(false)}
                    className="flex items-center justify-between rounded-[10px] px-3 py-2.5 text-[12px] font-semibold text-cc-blue-light transition hover:bg-white/[0.04]"
                  >
                    Comparar soluciones
                    <span aria-hidden="true">→</span>
                  </Link>
                </div>
              </div>
            ) : null}
          </div>

          {generalNav.map((item) =>
            item.to.startsWith('/#') ? (
              <HashLink key={item.to} id={item.to.slice(2)} path="/" className={navLinkClass}>
                {item.label}
              </HashLink>
            ) : (
              <Link key={item.to} to={item.to} className={navLinkClass}>
                {item.label}
              </Link>
            ),
          )}
        </nav>

        <div className="hidden items-center gap-2 lg:flex lg:gap-3">
          <Link to="/login" className={loginLinkClass}>
            Ingresar
          </Link>
          <Link to="/prueba-gratis" className={trialLinkClass}>
            Probar gratis
          </Link>
        </div>

        <button
          ref={buttonRef}
          type="button"
          onClick={() => setOpen((value) => !value)}
          aria-expanded={open}
          aria-controls="landing-mobile-menu"
          aria-label={open ? 'Cerrar menú' : 'Abrir menú'}
          className="flex h-10 w-10 items-center justify-center rounded-[9px] border border-cc-border bg-white/[0.03] text-white transition hover:border-cc-blue/50 hover:bg-white/[0.06] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cc-blue-light focus-visible:ring-offset-2 focus-visible:ring-offset-cc-bg lg:hidden"
        >
          {open ? <X className="h-5 w-5" aria-hidden="true" /> : <Menu className="h-5 w-5" aria-hidden="true" />}
        </button>
      </div>

      {open ? (
        <div
          id="landing-mobile-menu"
          ref={menuRef}
          className="max-h-[calc(100dvh-60px)] overflow-y-auto border-t border-white/[0.06] bg-cc-bg px-4 pb-6 pt-3 lg:hidden"
        >
          <nav className="mx-auto flex max-w-[1200px] flex-col gap-1" aria-label="Navegación móvil">
            <Link to="/" onClick={() => setOpen(false)} className={mobileLinkClass}>
              Inicio
            </Link>

            <p className="px-4 pb-1 pt-3 text-[10px] font-bold uppercase tracking-[0.16em] text-slate-400">Soluciones</p>
            {verticalList.map((vertical) => (
              <Link
                key={vertical.slug}
                to={`/${vertical.slug}`}
                onClick={() => setOpen(false)}
                className={`rounded-xl px-4 py-3 text-[15px] font-medium transition hover:bg-white/[0.05] ${
                  activeDivision === vertical.slug ? divisionAccent[vertical.slug] : 'text-slate-200 hover:text-white'
                }`}
              >
                {`ClassClick ${vertical.shortName}`}
                <span className="mt-0.5 block text-[11px] font-normal text-slate-400">{vertical.tagline}</span>
              </Link>
            ))}
            <Link to="/comparar" onClick={() => setOpen(false)} className={mobileLinkClass}>
              Comparar soluciones
            </Link>

            <div className="my-2 border-t border-white/[0.07]" />

            {generalNav.map((item) =>
              item.to.startsWith('/#') ? (
                <HashLink key={item.to} id={item.to.slice(2)} path="/" onNavigate={() => setOpen(false)} className={mobileLinkClass}>
                  {item.label}
                </HashLink>
              ) : (
                <Link key={item.to} to={item.to} onClick={() => setOpen(false)} className={mobileLinkClass}>
                  {item.label}
                </Link>
              ),
            )}
            <a
              href={contactHref}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => setOpen(false)}
              className={mobileLinkClass}
            >
              WhatsApp
            </a>
          </nav>

          <div className="mx-auto mt-4 flex max-w-[1200px] flex-col gap-2 border-t border-white/[0.07] pt-4">
            <Link
              to="/login"
              onClick={() => setOpen(false)}
              className="inline-flex min-h-12 items-center justify-center rounded-[10px] border border-cc-border bg-white/[0.03] px-5 text-sm font-semibold text-white transition hover:bg-white/[0.06]"
            >
              Ingresar
            </Link>
            <Link
              to="/prueba-gratis"
              onClick={() => setOpen(false)}
              className="inline-flex min-h-12 items-center justify-center rounded-[10px] bg-[linear-gradient(135deg,#0069D9_0%,#00A8FF_100%)] px-5 text-sm font-semibold text-white shadow-[0_12px_32px_-16px_rgba(0,140,255,0.8)] transition hover:brightness-110"
            >
              Probar gratis
            </Link>
          </div>
        </div>
      ) : null}
    </header>
  )
}
