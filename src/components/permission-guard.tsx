import type { ReactNode } from 'react'
import { ShieldAlert } from 'lucide-react'
import { usePermission } from '@/hooks/usePermission'
import { useAuth } from '@/stores/auth'

interface PermissionGuardProps {
  code?: string
  enabled?: boolean
  onRetry?: () => void
  children: ReactNode
}

/** Bloquea el acceso a una ruta si el usuario no tiene el permiso funcional. */
export function PermissionGuard({ code, enabled, onRetry, children }: PermissionGuardProps) {
  const permitted = usePermission(code)
  const fetchCompanies = useAuth((state) => state.fetchCompanies)
  const allowed = enabled ?? permitted

  if (allowed) return <>{children}</>

  const retry = onRetry ?? (() => void fetchCompanies())

  return (
    <div className="mx-auto w-full max-w-[720px] p-4 sm:p-6">
      <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm dark:border-white/10 dark:bg-[#0D1A2E]">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-500/10">
          <ShieldAlert className="h-7 w-7 text-amber-600 dark:text-amber-400" aria-hidden="true" />
        </div>
        <h2 className="mt-4 text-base font-bold text-slate-900 dark:text-white">Sin permisos asignados</h2>
        <p className="mx-auto mt-1.5 max-w-sm text-sm text-slate-500 dark:text-slate-400">
          Todavía no tenés permisos para operar esta institución. Pedí al administrador que los asigne y luego actualizá tus permisos.
        </p>
        <button
          type="button"
          onClick={retry}
          className="mt-5 rounded-lg bg-[#3478FF] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#2563EB]"
        >
          Actualizar permisos
        </button>
      </div>
    </div>
  )
}
