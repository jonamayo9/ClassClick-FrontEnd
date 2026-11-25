import { useEffect, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { useAuth } from '@/stores/auth'
import { ClickyGate } from './clicky-gate'
import type { ClickyVerticalHint } from './assistant-chat-view'

const MARKETING_ROUTES = [
  '/deportiva',
  '/educativa',
  '/fitness',
  '/natatorios',
  '/comparar',
  '/funcionalidades',
  '/recursos',
  '/contacto',
  '/prueba-gratis',
] as const

function normalizedPath(pathname: string) {
  return pathname.replace(/\/+$/, '') || '/'
}

function isMarketingRoute(pathname: string) {
  return pathname === '/' || MARKETING_ROUTES.some(
    (route) => pathname === route || pathname.startsWith(`${route}/`),
  )
}

function verticalHintFor(pathname: string): ClickyVerticalHint | undefined {
  const segment = pathname.split('/').filter(Boolean)[0]
  return segment === 'deportiva' || segment === 'educativa' || segment === 'fitness' || segment === 'natatorios'
    ? segment
    : undefined
}

/**
 * Una sola instancia pública de Clicky para todo el sitio de marketing.
 *
 * Vive fuera de <Routes> para conservar la conversación y el estado abierto al
 * navegar entre landings. Se monta después del contenido para no competir con
 * el render inicial, el LCP ni el HTML prerenderizado.
 */
export function PublicClickyHost() {
  const { pathname } = useLocation()
  const { token, user } = useAuth()
  const path = normalizedPath(pathname)
  const [ready, setReady] = useState(false)

  useEffect(() => {
    const timer = window.setTimeout(() => setReady(true), 1200)
    return () => window.clearTimeout(timer)
  }, [])

  if (token && user) return null
  if (!isMarketingRoute(path)) return null
  if (!ready) return null

  return (
    <ClickyGate
      surface="landing"
      mode="public"
      verticalHint={verticalHintFor(path)}
    />
  )
}
