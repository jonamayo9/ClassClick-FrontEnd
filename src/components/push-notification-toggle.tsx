import { useCallback, useEffect, useState } from 'react'
import { useAuth } from '@/stores/auth'
import { Button } from '@/components/ui/button'
import { getPushState, subscribeToPush, unsubscribeFromPush } from '@/lib/push'

export function PushNotificationToggle({ compact = false }: { compact?: boolean }) {
  const token = useAuth((s) => s.token)
  const [state, setState] = useState<{ supported: boolean; permission: string; subscribed: boolean } | null>(null)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState<string | null>(null)

  const refresh = useCallback(async () => {
    setState(await getPushState())
  }, [])

  useEffect(() => {
    void refresh()
    const onVisible = () => { void refresh() }
    document.addEventListener('visibilitychange', onVisible)
    return () => document.removeEventListener('visibilitychange', onVisible)
  }, [refresh])

  async function enable() {
    if (!token) return
    setBusy(true)
    setMessage(null)
    const ok = await subscribeToPush(token)
    setBusy(false)
    setMessage(ok ? 'Notificaciones activadas.' : 'No se pudo activar. Revisá el permiso del navegador.')
    await refresh()
  }

  async function disable() {
    if (!token) return
    setBusy(true)
    setMessage(null)
    const ok = await unsubscribeFromPush(token)
    setBusy(false)
    setMessage(ok ? 'Notificaciones desactivadas.' : 'No se pudieron desactivar las notificaciones.')
    await refresh()
  }

  if (!state) return null

  if (!state.supported) {
    return (
      <div className={compact ? 'text-xs text-slate-500' : 'rounded-xl bg-slate-50 p-3 text-xs text-slate-600 dark:bg-slate-800/60 dark:text-slate-300'}>
        Este navegador no soporta notificaciones push.
      </div>
    )
  }

  return (
    <div className={compact ? 'space-y-1' : 'rounded-xl bg-slate-50 p-3 dark:bg-slate-800/60'}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-xs font-bold text-slate-700 dark:text-slate-200">Notificaciones push</p>
          <p className="text-[11px] text-slate-500">
            {state.permission === 'denied'
              ? 'Bloqueadas por el navegador. Habilitalas en la configuración del sitio.'
              : state.subscribed
                ? 'Activadas en este dispositivo.'
                : 'Desactivadas en este dispositivo.'}
          </p>
        </div>
        {state.permission !== 'denied' && (
          <Button size="sm" variant={state.subscribed ? 'outline' : 'primary'} loading={busy} onClick={state.subscribed ? disable : enable}>
            {state.subscribed ? 'Desactivar' : 'Activar'}
          </Button>
        )}
      </div>
      {message && <p className="text-[11px] text-violet-600 dark:text-violet-300">{message}</p>}
    </div>
  )
}
