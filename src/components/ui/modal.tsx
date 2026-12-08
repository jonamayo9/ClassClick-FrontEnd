import { cn } from '@/lib/utils'
import { useRef } from 'react'
import { createPortal } from 'react-dom'
import { X } from 'lucide-react'
import { useDialogBehavior } from '@/hooks/useDialogBehavior'

interface ModalProps {
  open: boolean
  onClose: () => void
  title?: React.ReactNode
  description?: React.ReactNode
  footer?: React.ReactNode
  ariaLabel?: string
  children: React.ReactNode
  className?: string
  /** Monta el diálogo en document.body para escapar de ancestros con transform/overflow. */
  portal?: boolean
}

export function Modal({ open, onClose, title, description, footer, ariaLabel, children, className, portal = false }: ModalProps) {
  const panelRef = useRef<HTMLDivElement>(null)
  useDialogBehavior(open, onClose, panelRef)

  if (!open) return null

  const hasHeader = Boolean(title || description)

  const dialog = (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-2 sm:p-4">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} aria-hidden="true" />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label={ariaLabel ?? (typeof title === 'string' ? title : undefined) ?? 'Diálogo'}
        tabIndex={-1}
        className={cn(
          'relative z-10 flex max-h-[85vh] w-full flex-col overflow-hidden rounded-2xl bg-white shadow-2xl sm:max-w-2xl dark:bg-slate-900',
          'supports-[height:100dvh]:max-h-[85dvh]',
          className
        )}
      >
        {hasHeader ? (
          <div className="flex items-start justify-between gap-4 border-b border-slate-200 px-5 py-4 sm:px-6 dark:border-slate-700">
            <div className="min-w-0">
              {title && <h2 className="text-base font-bold text-slate-900 sm:text-lg dark:text-white">{title}</h2>}
              {description && <p className="mt-0.5 text-xs text-slate-500 sm:text-sm dark:text-slate-400">{description}</p>}
            </div>
            <button
              onClick={onClose}
              aria-label="Cerrar"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-200 text-slate-400 transition hover:bg-slate-50 dark:border-slate-600 dark:text-slate-500 dark:hover:bg-slate-800"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        ) : (
          <button
            onClick={onClose}
            aria-label="Cerrar"
            className="absolute right-3 top-3 z-20 flex h-9 w-9 items-center justify-center rounded-full bg-slate-100/90 text-slate-500 shadow-sm transition hover:bg-slate-200 dark:bg-slate-800/90 dark:text-slate-300 dark:hover:bg-slate-700"
          >
            <X className="h-4 w-4" />
          </button>
        )}
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">{children}</div>
        {footer && (
          <div className="border-t border-slate-200 px-5 pt-4 pb-[max(1rem,env(safe-area-inset-bottom))] sm:px-6 dark:border-slate-700">
            {footer}
          </div>
        )}
      </div>
    </div>
  )

  return portal && typeof document !== 'undefined' ? createPortal(dialog, document.body) : dialog
}
