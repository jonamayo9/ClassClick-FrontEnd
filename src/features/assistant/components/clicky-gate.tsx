import { lazy, Suspense, useEffect, useState } from 'react'
import { useClickyFlags, type ClickySurface } from '../use-clicky-flags'
import type { ClickyVerticalHint } from './assistant-chat-view'

const ClickWidget = lazy(() =>
  import('./click-widget').then((module) => ({
    default: module.ClickWidget,
  })),
)

interface ClickyGateProps {
  surface: ClickySurface
  mode: 'public' | 'company'
  companySlug?: string | null
  audience?: 'student' | 'admin' | 'instructor'
  verticalHint?: ClickyVerticalHint
  userName?: string
  /** Identificador estable del usuario para persistir su posición de Clicky. */
  userId?: string
  /** Retraso opcional para no competir con el render inicial o el LCP. */
  delayMs?: number
}

/**
 * Único punto de montaje de Clicky.
 *
 * - Consulta los flags globales antes de cargar el chunk del widget.
 * - Si el flag de la sección está apagado, no monta Clicky ni inicializa la
 *   conversación.
 * - Mantiene la carga diferida de `ClickWidget`.
 * - Si la consulta de flags falla, no monta nada (fail-closed).
 */
export function ClickyGate({
  surface,
  mode,
  companySlug,
  audience,
  verticalHint,
  userName,
  userId,
  delayMs = 0,
}: ClickyGateProps) {
  const flags = useClickyFlags()
  const [ready, setReady] = useState(delayMs <= 0)

  useEffect(() => {
    if (delayMs <= 0) {
      setReady(true)
      return
    }

    setReady(false)
    const timer = window.setTimeout(() => setReady(true), delayMs)
    return () => window.clearTimeout(timer)
  }, [delayMs])

  if (!ready || !flags.isEnabledFor(surface)) {
    return null
  }

  return (
    <Suspense fallback={null}>
      <ClickWidget
        mode={mode}
        companySlug={companySlug}
        audience={audience}
        verticalHint={verticalHint}
        userName={userName}
        userId={userId}
      />
    </Suspense>
  )
}
