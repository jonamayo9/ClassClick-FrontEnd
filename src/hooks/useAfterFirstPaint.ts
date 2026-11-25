import { useEffect, useState } from 'react'

/**
 * Devuelve true después del primer pintado / primer idle.
 * Se usa para diferir consultas secundarias del dashboard (modales, banners,
 * tarjetas informativas) sin retrasar los KPI ni el contenido principal.
 */
export function useAfterFirstPaint(timeoutMs = 1200) {
  const [ready, setReady] = useState(false)

  useEffect(() => {
    if (ready) return
    let idleId: number | undefined
    let timerId: number | undefined

    const reveal = () => setReady(true)
    if (typeof window.requestIdleCallback === 'function') {
      idleId = window.requestIdleCallback(reveal, { timeout: timeoutMs })
    } else {
      timerId = window.setTimeout(reveal, 250)
    }

    return () => {
      if (idleId !== undefined && typeof window.cancelIdleCallback === 'function') {
        window.cancelIdleCallback(idleId)
      }
      if (timerId !== undefined) window.clearTimeout(timerId)
    }
  }, [ready, timeoutMs])

  return ready
}
