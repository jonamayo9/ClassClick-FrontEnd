import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'
import { Button } from './button'

interface EmptyStateProps {
  icon?: ReactNode
  title: string
  description?: string
  action?: { label: string; onClick: () => void }
  actionClassName?: string
  className?: string
}

export function EmptyState({ icon = '📋', title, description, action, actionClassName, className }: EmptyStateProps) {
  return (
    <div className={cn('flex flex-col items-center justify-center py-16 text-center', className)}>
      <span className="text-4xl [&>svg]:h-10 [&>svg]:w-10">{icon}</span>
      <p className="mt-3 text-sm font-semibold text-slate-700 dark:text-slate-300">{title}</p>
      {description && <p className="mt-1 text-xs text-slate-400 dark:text-slate-500">{description}</p>}
      {action && (
        <Button size="sm" className={cn('mt-4 bg-violet-600 text-white hover:bg-violet-700', actionClassName)} onClick={action.onClick}>
          {action.label}
        </Button>
      )}
    </div>
  )
}
