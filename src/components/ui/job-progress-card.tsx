interface JobProgressCardProps {
  status: string
  total: number
  processed: number
  succeeded: number
  failed: number
  lastError?: string | null
  title?: string
}

const STATUS_LABELS: Record<string, string> = {
  Pending: 'Pendiente',
  Processing: 'Procesando',
  Retrying: 'Reintentando',
  Completed: 'Completado',
  PartiallyFailed: 'Completado con errores',
  Failed: 'Fallido',
}

export function JobProgressCard({ status, total, processed, succeeded, failed, lastError, title }: JobProgressCardProps) {
  const percent = total > 0 ? Math.min(100, Math.max(0, Math.round((processed / total) * 100))) : 0
  const statusText = STATUS_LABELS[status] ?? status
  const isRunning = status === 'Pending' || status === 'Processing' || status === 'Retrying'

  return (
    <div
      role="status"
      aria-live="polite"
      className="rounded-xl border border-blue-200 bg-blue-50/70 p-3.5 text-xs dark:border-blue-900/60 dark:bg-blue-950/20"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="font-semibold text-slate-900 dark:text-white">
          {title ?? 'Operación masiva'}: {statusText}
        </span>
        <span className="text-slate-600 dark:text-slate-300">
          {processed}/{total} procesados · {succeeded} correctos · {failed} con error
        </span>
      </div>
      <p className="mt-1 text-[11px] leading-snug text-slate-600 dark:text-slate-300">
        {isRunning
          ? 'El proceso continúa en segundo plano aunque refresques o cierres esta pantalla.'
          : 'El proceso en segundo plano finalizó.'}
      </p>
      <div
        className="mt-2 h-2 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={percent}
        aria-label="Progreso de la operación masiva"
      >
        <div className="h-full rounded-full bg-blue-600 transition-all" style={{ width: `${percent}%` }} />
      </div>
      {lastError && <p className="mt-1 break-words text-red-600 dark:text-red-400">{lastError}</p>}
    </div>
  )
}
