import { useQuery } from '@tanstack/react-query'
import { Link, useParams } from 'react-router-dom'
import { apiService } from '@/lib/api'
import { Card } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Spinner } from '@/components/ui/spinner'
import { EmptyState } from '@/components/ui/empty-state'

interface FamilyChild {
  studentUserId: string
  fullName: string
  email: string
  relationshipType: string
  activeEnrollments: number
  balanceDue: number
  pendingAuthorizations: number
  canViewAcademic: boolean
  canViewPayments: boolean
}

function relationshipLabel(value: string) {
  switch (value) {
    case 'Mother': return 'Madre'
    case 'Father': return 'Padre'
    case 'Guardian': return 'Tutor/a'
    default: return 'Responsable'
  }
}

const currency = new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'ARS', maximumFractionDigits: 0 })

export function FamiliaHomePage() {
  const { companySlug } = useParams<{ companySlug: string }>()
  const slug = companySlug ?? ''

  const childrenQuery = useQuery({
    queryKey: ['familia-children', slug],
    queryFn: () => apiService.get<FamilyChild[]>(`/api/educativa/family/${slug}/children`),
    enabled: !!slug,
  })

  const children = childrenQuery.data ?? []

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-violet-600 dark:text-violet-300">Portal de familias</p>
        <h1 className="mt-1 text-2xl font-black text-slate-900 dark:text-white">Mis alumnos</h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Elegí un alumno para consultar su información académica, asistencias, calificaciones, pagos y documentación.
        </p>
      </div>

      {childrenQuery.isLoading ? (
        <div className="flex justify-center p-12"><Spinner /></div>
      ) : childrenQuery.isError ? (
        <Card className="p-6 text-sm text-red-600">No se pudo cargar la información de tus alumnos.</Card>
      ) : children.length === 0 ? (
        <Card>
          <EmptyState icon="👨‍👩‍👧" title="Sin alumnos vinculados" description="La institución todavía no vinculó alumnos a tu cuenta." />
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {children.map((child) => (
            <Link key={child.studentUserId} to={`/familia/${slug}/alumno/${child.studentUserId}`} className="block">
              <Card className="h-full p-5 transition hover:-translate-y-0.5 hover:shadow-lg">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate text-lg font-black text-slate-900 dark:text-white">{child.fullName}</p>
                    <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{relationshipLabel(child.relationshipType)}</p>
                  </div>
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-violet-100 text-lg dark:bg-violet-950">
                    🎓
                  </span>
                </div>

                <div className="mt-4 grid grid-cols-2 gap-2 text-xs">
                  <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800/70">
                    <p className="text-slate-500 dark:text-slate-400">Formaciones activas</p>
                    <p className="mt-1 text-lg font-black text-slate-900 dark:text-white">{child.activeEnrollments}</p>
                  </div>
                  <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800/70">
                    <p className="text-slate-500 dark:text-slate-400">Saldo pendiente</p>
                    <p className={`mt-1 text-lg font-black ${child.balanceDue > 0 ? 'text-rose-600 dark:text-rose-400' : 'text-emerald-600 dark:text-emerald-400'}`}>
                      {child.canViewPayments ? currency.format(child.balanceDue) : '—'}
                    </p>
                  </div>
                </div>

                {child.pendingAuthorizations > 0 && (
                  <div className="mt-3">
                    <Badge variant="warning">{child.pendingAuthorizations} autorización(es) pendiente(s)</Badge>
                  </div>
                )}
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}
