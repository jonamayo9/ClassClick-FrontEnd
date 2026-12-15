import type { ReactNode } from 'react'
import { Card } from '@/components/ui/card'

interface FilterBarProps {
  children: ReactNode
  actions?: ReactNode
  advanced?: ReactNode
}

export function FilterBar({ children, actions, advanced }: FilterBarProps) {
  return (
    <Card className="space-y-3 p-4">
      <div className="flex flex-wrap items-end gap-3">
        <div className="flex flex-1 flex-wrap items-end gap-3">{children}</div>
        {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
      </div>
      {advanced && (
        <div className="border-t border-slate-100 pt-3 dark:border-slate-800">{advanced}</div>
      )}
    </Card>
  )
}
