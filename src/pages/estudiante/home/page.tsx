import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { apiService } from '@/lib/api'
import { educativaFormsApi } from '@/lib/educativa-forms-api'
import { useAuth } from '@/stores/auth'
import { Card } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Spinner } from '@/components/ui/spinner'
import { EmptyState } from '@/components/ui/empty-state'
import { fmtMoney, fmtDate, EstudianteEnrollment } from '../types'

interface StudentDashboard {
  summary: {
    pendingAssignments: number
    pendingDocuments: number
    unreadNotifications: number
    unreadMessages: number
    pendingTotal: number
  }
  nextClasses: Array<{ title: string; startsAtUtc: string; location?: string | null }>
}

function accessBadge(e: EstudianteEnrollment) {
  if (e.hasAccess) return <Badge variant="success">Acceso habilitado</Badge>
  if (e.blockReason === 'Cancelled') return <Badge variant="default">Cancelada</Badge>
  return <Badge variant="danger">Acceso bloqueado</Badge>
}

export function EstudianteHomePage() {
  const slug = useAuth((s) => s.activeCompanySlug ?? '')
  const user = useAuth((s) => s.user)

  const profileQuery = useQuery({
    queryKey: ['student-profile', slug],
    queryFn: () => apiService.get<{ fullName?: string; firstName?: string }>(`/api/student/${slug}/me`),
    enabled: !!slug,
    retry: false,
  })

  const enrollmentsQuery = useQuery({
    queryKey: ['estudiante-enrollments', slug],
    queryFn: () => apiService.get<EstudianteEnrollment[]>(`/api/educativa/student/${slug}/enrollments`),
    enabled: !!slug,
    retry: false,
  })

  const enrollments = enrollmentsQuery.data ?? []
  const active = enrollments.filter((e) => e.status === 'Active')
  const displayName = profileQuery.data?.fullName || profileQuery.data?.firstName || user?.name || user?.email || 'Alumno'

  const dashboardQuery = useQuery({
    queryKey: ['student-dashboard', slug],
    queryFn: () => apiService.get<StudentDashboard>(`/api/educativa/student/${slug}/dashboard`),
    enabled: !!slug,
    retry: false,
  })

  const formsQuery = useQuery({
    queryKey: ['estudiante-formularios', slug],
    queryFn: () => educativaFormsApi.student.list(slug),
    enabled: !!slug,
    retry: false,
  })

  const pendingForms = formsQuery.data?.filter((form) => {
    const status = (form.status ?? '').toLowerCase()
    const submitted = status === 'submitted' || status === 'respondido' || Boolean(form.submissionId)
    return !submitted && (form.canSubmit ?? true)
  }).length

  return (
    <div className="w-full max-w-none space-y-5 sm:space-y-6">
      <section className="relative overflow-hidden rounded-2xl rounded-2xl border border-slate-200 bg-white text-slate-900 shadow-sm dark:border-slate-700 dark:bg-slate-900 dark:text-white px-5 py-6 sm:px-8 sm:py-8">
        <div className="absolute -right-12 -top-12 h-48 w-48 rounded-full bg-white/5 blur-3xl" />
        <div className="relative">
          <p className="text-xs uppercase tracking-[0.3em] text-violet-600 dark:text-violet-400">Portal del alumno</p>
          <h1 className="mt-1 text-2xl font-black tracking-tight sm:text-3xl">Hola, {displayName}</h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Tus formaciones y tu situación económica.</p>
        </div>
      </section>

      {dashboardQuery.data && (
        <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <Link to="/estudiante/tareas"><Card className="p-4"><p className="text-xs font-semibold text-slate-500 dark:text-slate-400">Tareas pendientes</p><p className="mt-1 text-2xl font-black text-slate-900 dark:text-white">{dashboardQuery.data.summary.pendingAssignments}</p></Card></Link>
          <Link to="/estudiante/documentos"><Card className="p-4"><p className="text-xs font-semibold text-slate-500 dark:text-slate-400">Documentos pendientes</p><p className="mt-1 text-2xl font-black text-slate-900 dark:text-white">{dashboardQuery.data.summary.pendingDocuments}</p></Card></Link>
          <Link to="/estudiante/formularios"><Card className="p-4"><p className="text-xs font-semibold text-slate-500 dark:text-slate-400">Formularios pendientes</p><p className="mt-1 text-2xl font-black text-slate-900 dark:text-white">{formsQuery.data ? pendingForms : '—'}</p></Card></Link>
          <Link to="/estudiante/mensajes"><Card className="p-4"><p className="text-xs font-semibold text-slate-500 dark:text-slate-400">Mensajes sin leer</p><p className="mt-1 text-2xl font-black text-slate-900 dark:text-white">{dashboardQuery.data.summary.unreadMessages}</p></Card></Link>
          <Link to="/estudiante/pagos"><Card className="p-4"><p className="text-xs font-semibold text-slate-500 dark:text-slate-400">Saldo pendiente</p><p className="mt-1 text-2xl font-black text-slate-900 dark:text-white">{fmtMoney(dashboardQuery.data.summary.pendingTotal, 'ARS')}</p></Card></Link>
        </section>
      )}

      {dashboardQuery.data?.nextClasses?.length ? (
        <section>
          <h2 className="mb-2 text-xs font-bold uppercase tracking-widest text-slate-500 dark:text-slate-400">Próximas clases</h2>
          <Card className="divide-y divide-slate-100 dark:divide-slate-800">
            {dashboardQuery.data.nextClasses.map((item, index) => (
              <div key={`${item.startsAtUtc}-${index}`} className="flex items-center justify-between gap-2 px-4 py-3">
                <p className="font-semibold text-slate-800 dark:text-slate-100">{item.title}</p>
                <p className="text-xs text-slate-500 dark:text-slate-400">{new Date(item.startsAtUtc).toLocaleString('es-AR')}{item.location ? ` · ${item.location}` : ''}</p>
              </div>
            ))}
          </Card>
        </section>
      ) : null}

      {enrollmentsQuery.isLoading && <div className="flex justify-center py-12 text-slate-500 dark:text-slate-400"><Spinner /></div>}

      {!enrollmentsQuery.isLoading && enrollments.length === 0 && (
        <Card><EmptyState icon="🎓" title="Sin formaciones" description="Todavía no estás inscripto en ninguna comisión." /></Card>
      )}

      {enrollments.length > 0 && (
        <section>
          <h2 className="mb-2 text-xs font-bold uppercase tracking-widest text-slate-500 dark:text-slate-400">Mis formaciones</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            {active.map((e) => (
              <Link key={e.id} to={`/estudiante/formaciones/${e.id}`} className="group">
                <Card className="h-full transition hover:border-violet-300 hover:shadow-md dark:hover:border-violet-700">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h3 className="truncate text-base font-bold text-slate-900 dark:text-white">{e.trainingName}</h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400">{e.commissionName}</p>
                    </div>
                    {accessBadge(e)}
                  </div>
                  <div className="mt-3 grid grid-cols-3 gap-2 text-center">
                    <div>
                      <p className="text-[10px] uppercase tracking-widest text-slate-500 dark:text-slate-400">Saldo</p>
                      <p className="text-sm font-bold text-red-600 dark:text-red-400">{fmtMoney(e.balanceDue, e.snapshotCurrency)}</p>
                    </div>
                    <div>
                      <p className="text-[10px] uppercase tracking-widest text-slate-500 dark:text-slate-400">Cuotas</p>
                      <p className="text-sm font-bold text-slate-700 dark:text-slate-300">{e.paidInstallments}/{e.installmentCount}</p>
                    </div>
                    <div>
                      <p className="text-[10px] uppercase tracking-widest text-slate-500 dark:text-slate-400">Próx. vto.</p>
                      <p className="text-sm font-bold text-slate-700 dark:text-slate-300">{fmtDate(e.nextDueDateUtc)}</p>
                    </div>
                  </div>
                </Card>
              </Link>
            ))}
          </div>
        </section>
      )}

      {enrollments.length > 0 && (
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Ver todas en <Link to="/estudiante/formaciones" className="font-semibold text-violet-600 dark:text-violet-400">Mis formaciones</Link> · Pagos en <Link to="/estudiante/pagos" className="font-semibold text-violet-600 dark:text-violet-400">Pagos</Link>.
        </p>
      )}
    </div>
  )
}