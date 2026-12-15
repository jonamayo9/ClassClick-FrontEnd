interface JobProgressCardProps {
  status: string
  total: number
  processed: number
  succeeded: number
  failed: number
  lastError?: string | null
  title?: string
  stage?: string | null
  detail?: string | null
  stageProcessed?: number
  stageTotal?: number
}

const STATUS_LABELS: Record<string, string> = {
  Pending: 'Pendiente',
  Processing: 'Procesando',
  Retrying: 'Reintentando',
  Completed: 'Completado',
  PartiallyFailed: 'Completado con errores',
  Failed: 'Fallido',
}

export function JobProgressCard({
  status,
  total,
  processed,
  succeeded,
  failed,
  lastError,
  title,
  stage,
  detail,
  stageProcessed = 0,
  stageTotal = 0,
}: JobProgressCardProps) {
  const statusText = STATUS_LABELS[status] ?? status
  const isRunning = status === 'Pending' || status === 'Processing' || status === 'Retrying'
  const isDatabaseStage = isRunning && (stage === 'database' || stage === 'preparing')
  const isFilesStage = stage === 'files' && stageTotal > 0
  const filesPercent = isFilesStage
    ? Math.min(100, Math.max(0, Math.round((stageProcessed / stageTotal) * 100)))
    : 0
  const studentsPercent = total > 0 ? Math.min(100, Math.max(0, Math.round((processed / total) * 100))) : 0
  const isTerminal = !isRunning
  const percent = isTerminal ? 100 : isFilesStage ? filesPercent : isDatabaseStage ? 100 : studentsPercent
  const message = detail?.trim() || (isRunning
    ? 'El proceso continúa en segundo plano aunque refresques o cierres esta pantalla.'
    : 'El proceso en segundo plano finalizó.')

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
          {processed}/{total} alumnos · {succeeded} correctos · {failed} con error
        </span>
      </div>
      <p className="mt-1 text-[11px] leading-snug text-slate-700 dark:text-slate-200">{message}</p>
      {isRunning && !detail && (
        <p className="mt-0.5 text-[11px] leading-snug text-slate-600 dark:text-slate-300">
          El proceso continúa en segundo plano aunque refresques o cierres esta pantalla.
        </p>
      )}
      {isFilesStage && (
        <p className="mt-1 text-[11px] font-semibold text-blue-800 dark:text-blue-200">
          Archivos: {stageProcessed}/{stageTotal} ({filesPercent}%)
        </p>
      )}
      {isDatabaseStage && (
        <p className="mt-1 text-[11px] font-medium text-blue-800 dark:text-blue-200">
          Transacción única en curso; los alumnos se actualizarán al confirmar la base de datos.
        </p>
      )}
      <div
        className="mt-2 h-2 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={isDatabaseStage ? undefined : percent}
        aria-valuetext={isDatabaseStage ? 'Procesando transacción de base de datos' : `${percent}%`}
        aria-label="Progreso de la operación masiva"
      >
        <div
          className={`h-full rounded-full bg-blue-600 transition-all ${isDatabaseStage ? 'animate-pulse opacity-70' : ''}`}
          style={{ width: `${percent}%` }}
        />
      </div>
      {lastError && <p className="mt-1 break-words text-red-600 dark:text-red-400">{lastError}</p>}
    </div>
  )
}
