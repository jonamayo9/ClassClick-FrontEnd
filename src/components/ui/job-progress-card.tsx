interface JobProgressCardProps {
  status: string
  total: number
  processed: number
  succeeded: number
  failed: number
  lastError?: string | null
}

const STATUS_LABELS: Record<string, string> = {
  Pending: 'Pendiente',
  Processing: 'Procesando',
  Retrying: 'Reintentando',
  Completed: 'Completado',
  PartiallyFailed: 'Completado con errores',
  Failed: 'Fallido',
}

export function JobProgressCard({ status, total, processed, succeeded, failed, lastError }: JobProgressCardProps) {
  const percent = total > 0 ? Math.min(100, Math.max(0, Math.round((processed / total) * 100))) : 0
  const statusText = STATUS_LABELS[status] ?? status

  return (
    <div
      role="status"
      aria-live="polite"
      className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs dark:border-slate-700 dark:bg-slate-800/60"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="font-semibold">Operación masiva: {statusText}</span>
        <span>{processed}/{total} procesados · {succeeded} correctos · {failed} con error</span>
      </div>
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
      {lastError && <p className="mt-1 break-words text-red-600">{lastError}</p>}
    </div>
  )
}
