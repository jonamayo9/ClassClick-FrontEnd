import { useEffect, useState } from 'react'
import { Button } from '@/components/ui/button'

interface UpdateDetail {
  registration?: ServiceWorkerRegistration
}

/**
 * Aviso no bloqueante de nueva versión.
 *
 * La actualización no se aplica automáticamente: si el usuario está completando
 * un formulario o un pago, la recarga no interrumpe el trabajo en curso. Al
 * confirmar, se activa el Service Worker en espera y la app se recarga una sola vez.
 */
export function PwaUpdateNotice() {
  const [open, setOpen] = useState(false)
  const [applying, setApplying] = useState(false)
  const [registration, setRegistration] = useState<ServiceWorkerRegistration | null>(null)

  useEffect(() => {
    function onAvailable(event: Event) {
      const detail = (event as CustomEvent<UpdateDetail>).detail
      setRegistration(detail?.registration ?? null)
      setOpen(true)
    }
    window.addEventListener('classclick-update-available', onAvailable)
    return () => window.removeEventListener('classclick-update-available', onAvailable)
  }, [])

  if (!open) return null

  const applyUpdate = () => {
    setApplying(true)
    try {
      if (registration?.waiting) {
        window.dispatchEvent(new Event('classclick-update-apply'))
        registration.waiting.postMessage({ type: 'SKIP_WAITING' })
        // Respaldo por si el navegador no emite controllerchange.
        window.setTimeout(() => window.location.reload(), 4000)
      } else {
        window.location.reload()
      }
    } catch {
      window.location.reload()
    }
  }

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-[calc(env(safe-area-inset-bottom)+88px)] left-3 right-3 z-[80] rounded-2xl border border-slate-200 bg-white p-4 shadow-2xl dark:border-slate-700 dark:bg-slate-900 sm:left-auto sm:right-4 sm:w-[22rem] lg:bottom-6 lg:left-6 lg:right-auto"
    >
      <div className="flex items-start gap-3">
        <img src="/icons/icon-192.png" alt="" className="h-9 w-9 shrink-0 rounded-xl" />
        <div className="min-w-0 flex-1">
          <p className="text-sm font-bold text-slate-900 dark:text-white">Nueva versión disponible</p>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            Actualizá cuando termines lo que estás haciendo. No se perderán tus datos.
          </p>
        </div>
      </div>
      <div className="mt-3 flex gap-2">
        <Button variant="primary" size="sm" className="flex-1" loading={applying} onClick={applyUpdate}>
          Actualizar ahora
        </Button>
        {!applying && (
          <Button variant="ghost" size="sm" onClick={() => setOpen(false)}>
            Más tarde
          </Button>
        )}
      </div>
    </div>
  )
}
