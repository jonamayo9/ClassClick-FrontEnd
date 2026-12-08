import { useEffect, useState } from 'react'

/** Aviso global y no bloqueante cuando el dispositivo pierde la conexión. */
export function OfflineNotice() {
  const [offline, setOffline] = useState(() => typeof navigator !== 'undefined' && !navigator.onLine)

  useEffect(() => {
    const goOffline = () => setOffline(true)
    const goOnline = () => setOffline(false)
    window.addEventListener('offline', goOffline)
    window.addEventListener('online', goOnline)
    return () => {
      window.removeEventListener('offline', goOffline)
      window.removeEventListener('online', goOnline)
    }
  }, [])

  if (!offline) return null

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed inset-x-3 top-[calc(env(safe-area-inset-top)+0.75rem)] z-[90] flex items-center justify-center gap-2 rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-center text-xs font-semibold text-amber-900 shadow-lg dark:border-amber-700 dark:bg-amber-950 dark:text-amber-100 sm:left-1/2 sm:right-auto sm:w-auto sm:-translate-x-1/2"
    >
      <span aria-hidden="true">⚠️</span>
      Sin conexión. Los cambios no se guardarán hasta que vuelvas a estar online.
    </div>
  )
}
