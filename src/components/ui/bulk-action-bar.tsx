import type { ReactNode } from 'react'

interface BulkActionBarProps {
  selectedCount: number
  children: ReactNode
  onClear?: () => void
}

export function BulkActionBar({ selectedCount, children, onClear }: BulkActionBarProps) {
  if (selectedCount <= 0) return null
  return (
    <div
      role="region"
      aria-label="Acciones masivas"
      className="sticky bottom-20 z-20 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-200 bg-white/95 p-3 shadow-lg backdrop-blur dark:border-slate-700 dark:bg-slate-900/95 lg:bottom-4"
    >
      <div className="flex items-center gap-2 text-xs font-semibold">
        <span>{selectedCount} seleccionado{selectedCount === 1 ? '' : 's'}</span>
        {onClear && (
          <button type="button" onClick={onClear} className="rounded-lg border border-slate-200 px-2 py-1 text-[11px] text-slate-500 hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800">
            Limpiar
          </button>
        )}
      </div>
      <div className="flex flex-wrap items-center gap-2">{children}</div>
    </div>
  )
}
