import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'

interface StatTile {
  label: string
  value: string | number
}

interface PageHeaderProps {
  label?: string
  title: string
  description?: string
  stats?: StatTile[]
  className?: string
  actions?: ReactNode
}

/** Cabecera homologada de página (misma línea visual que el dashboard Educativa). */
export function PageHeader({ label, title, description, stats, className, actions }: PageHeaderProps) {
  return (
    <section className={cn('flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between', className)}>
      <div className="min-w-0">
        {label && <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-violet-600 dark:text-violet-400">{label}</p>}
        <h1 className="mt-0.5 text-2xl font-black tracking-tight text-slate-900 dark:text-white sm:text-3xl">{title}</h1>
        {description && <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{description}</p>}
      </div>
      {stats && stats.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {stats.map((s) => (
            <div key={s.label} className="rounded-xl border border-slate-200 bg-white px-3 py-2 dark:border-slate-700 dark:bg-slate-900">
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">{s.label}</p>
              <p className="text-lg font-black text-slate-900 dark:text-white">{s.value}</p>
            </div>
          ))}
        </div>
      )}
      {actions}
    </section>
  )
}
