import type { ReactNode } from 'react'

export type FitnessKpiTone = 'violet' | 'green' | 'blue' | 'amber' | 'rose'

const tones: Record<FitnessKpiTone, { icon: string; text: string }> = {
  violet: { icon: 'bg-violet-100 text-violet-600 dark:bg-violet-500/15 dark:text-violet-400', text: 'text-violet-600 dark:text-violet-400' },
  green: { icon: 'bg-emerald-100 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-400', text: 'text-emerald-600 dark:text-emerald-400' },
  blue: { icon: 'bg-blue-100 text-blue-600 dark:bg-blue-500/15 dark:text-blue-400', text: 'text-blue-600 dark:text-blue-400' },
  amber: { icon: 'bg-amber-100 text-amber-600 dark:bg-amber-500/15 dark:text-amber-400', text: 'text-amber-600 dark:text-amber-400' },
  rose: { icon: 'bg-rose-100 text-rose-600 dark:bg-rose-500/15 dark:text-rose-400', text: 'text-rose-600 dark:text-rose-400' },
}

interface FitnessKpiCardProps {
  icon: ReactNode
  tone: FitnessKpiTone
  value: string | number
  label: string
  hint?: string
}

export function FitnessKpiCard({ icon, tone, value, label, hint }: FitnessKpiCardProps) {
  const t = tones[tone]
  return (
    <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-3.5 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-4">
      <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full sm:h-[42px] sm:w-[42px] ${t.icon}`}>
        {icon}
      </div>
      <div className="min-w-0">
        <p className="text-xl font-bold leading-tight text-slate-900 tabular-nums dark:text-white sm:text-2xl">{value}</p>
        <p className="text-[11px] font-medium leading-tight text-slate-500 dark:text-slate-400 sm:text-xs">{label}</p>
        {hint && <p className={`mt-0.5 text-[11px] font-semibold leading-tight ${t.text}`}>{hint}</p>}
      </div>
    </div>
  )
}
