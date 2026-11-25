import type { ReactNode } from 'react'

interface NatatoriosPageHeaderProps {
  title: string
  description?: string
  actions?: ReactNode
}

export function NatatoriosPageHeader({ title, description, actions }: NatatoriosPageHeaderProps) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="min-w-0">
        <h1 className="text-[22px] font-bold tracking-tight text-slate-900 dark:text-white sm:text-[26px]">{title}</h1>
        {description && (
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 sm:text-[13px]">{description}</p>
        )}
      </div>
      {actions && <div className="flex shrink-0 flex-wrap items-center gap-2.5">{actions}</div>}
    </div>
  )
}
