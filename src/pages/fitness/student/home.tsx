import { Link, useParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { apiService, getApiError } from '@/lib/api'
import { Card } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Spinner } from '@/components/ui/spinner'
import {
  dayLabel,
  localDateLabel,
  membershipStatusLabel,
  membershipStatusVariant,
  scheduleTimeLabel,
} from '@/lib/fitness'
import type { FitnessStudentHome } from '@/types/fitness'
import { CalendarDays, CreditCard, FileText, QrCode } from 'lucide-react'

function money(value: number, currency = 'ARS') {
  try {
    return new Intl.NumberFormat('es-AR', { style: 'currency', currency }).format(value)
  } catch {
    return `$${value.toFixed(2)}`
  }
}

export function FitnessStudentHomePage() {
  const { companySlug } = useParams<{ companySlug: string }>()
  const slug = companySlug ?? ''

  const homeQuery = useQuery({
    queryKey: ['fitness-student-home', slug],
    queryFn: () => apiService.get<FitnessStudentHome>(`/api/fitness/${slug}/student/home`),
    enabled: !!slug,
  })

  if (homeQuery.isLoading) {
    return <div className="flex justify-center py-20"><Spinner className="h-8 w-8" /></div>
  }

  if (homeQuery.error) {
    return (
      <Card className="mx-auto mt-8 max-w-xl space-y-3 text-center">
        <p className="text-sm text-slate-500">{getApiError(homeQuery.error)}</p>
        <Button variant="outline" onClick={() => homeQuery.refetch()}>Reintentar</Button>
      </Card>
    )
  }

  const home = homeQuery.data
  if (!home) return null

  const charges = home.charges

  return (
    <div className="mx-auto w-full max-w-[1100px] space-y-6 p-4 sm:p-6">
      <section className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-violet-600 via-purple-700 to-fuchsia-800 px-5 py-7 text-white shadow-lg sm:px-8">
        <div className="absolute -right-10 -top-10 h-40 w-40 rounded-full bg-white/10 blur-2xl" />
        <p className="text-xs uppercase tracking-[0.3em] text-fuchsia-200">{home.companyName}</p>
        <h1 className="mt-1 text-2xl font-black sm:text-4xl">Hola, {home.fullName.split(' ')[0]}</h1>
        <p className="mt-1 text-sm text-fuchsia-100">
          {home.memberNumber ? `Socio ${home.memberNumber}` : 'Socio Fitness'} · Tu resumen de hoy
        </p>
        <div className="mt-5 flex flex-wrap gap-2">
          <Link to={`/fitness/${slug}/student/credential`}>
            <Button variant="secondary" size="sm"><QrCode className="mr-1 h-4 w-4" /> Mi credencial</Button>
          </Link>
          <Link to={`/fitness/${slug}/student/payments`}>
            <Button variant="secondary" size="sm"><CreditCard className="mr-1 h-4 w-4" /> Cuotas y pagos</Button>
          </Link>
          <Link to={`/fitness/${slug}/student/documents`}>
            <Button variant="secondary" size="sm"><FileText className="mr-1 h-4 w-4" /> Documentos</Button>
          </Link>
        </div>
      </section>

      <div className="grid gap-4 sm:grid-cols-3">
        <Card className="space-y-1">
          <p className="text-xs uppercase tracking-wide text-slate-400">Saldo pendiente</p>
          <p className="text-2xl font-black text-slate-900 dark:text-white">
            {money(charges.outstandingAmount, charges.currency)}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {charges.overdueCount > 0
              ? `${charges.overdueCount} cuota(s) vencida(s)`
              : charges.pendingCount > 0
                ? `${charges.pendingCount} cuota(s) pendiente(s)`
                : 'Sin cuotas pendientes'}
          </p>
          {charges.nextDueDate && (
            <p className="text-xs text-slate-400">Próximo vencimiento: {localDateLabel(charges.nextDueDate)}</p>
          )}
        </Card>
        <Card className="space-y-1">
          <p className="text-xs uppercase tracking-wide text-slate-400">Documentación</p>
          <p className="text-2xl font-black text-slate-900 dark:text-white">{home.pendingDocuments}</p>
          <p className="text-xs text-slate-500 dark:text-slate-400">documento(s) pendiente(s)</p>
          {home.expiredDocuments > 0 && (
            <p className="text-xs text-amber-600">{home.expiredDocuments} documento(s) vencido(s)</p>
          )}
        </Card>
        <Card className="space-y-1">
          <p className="text-xs uppercase tracking-wide text-slate-400">Membresías activas</p>
          <p className="text-2xl font-black text-slate-900 dark:text-white">{home.activeMemberships.length}</p>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {home.activeMemberships.map((membership) => membership.planName).join(' · ') || 'Sin membresías activas'}
          </p>
        </Card>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <Card className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-black uppercase tracking-wide text-slate-500">Próximas actividades</h2>
            <Link to={`/fitness/${slug}/student/schedules`} className="text-xs font-semibold text-violet-600">
              Ver horarios
            </Link>
          </div>
          {home.upcomingSchedules.length === 0 ? (
            <p className="py-6 text-center text-sm text-slate-500">No tenés horarios asignados.</p>
          ) : (
            <div className="space-y-2">
              {home.upcomingSchedules.map((schedule) => (
                <div key={`${schedule.scheduleId}-${schedule.nextDate}`} className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 p-3 dark:border-slate-700">
                  <div className="flex items-center gap-3">
                    <CalendarDays className="h-5 w-5 text-violet-500" />
                    <div>
                      <p className="text-sm font-bold text-slate-800 dark:text-slate-100">{schedule.modalityName}</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {dayLabel(schedule.dayOfWeek)} {scheduleTimeLabel(schedule.startTime, schedule.endTime)}
                        {schedule.instructorName ? ` · ${schedule.instructorName}` : ''}
                      </p>
                    </div>
                  </div>
                  {schedule.nextDate && (
                    <span className="text-xs font-semibold text-slate-400">{localDateLabel(schedule.nextDate)}</span>
                  )}
                </div>
              ))}
            </div>
          )}
        </Card>

        <Card className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-black uppercase tracking-wide text-slate-500">Mis membresías</h2>
            <Link to={`/fitness/${slug}/student/memberships`} className="text-xs font-semibold text-violet-600">
              Ver detalle
            </Link>
          </div>
          {home.activeMemberships.length === 0 ? (
            <p className="py-6 text-center text-sm text-slate-500">No tenés una membresía activa.</p>
          ) : home.activeMemberships.map((membership) => (
            <div key={membership.id} className="rounded-xl border border-slate-200 p-3 dark:border-slate-700">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm font-bold text-slate-800 dark:text-slate-100">{membership.planName}</p>
                <Badge variant={membershipStatusVariant(membership.status)}>
                  {membershipStatusLabel(membership.status)}
                </Badge>
              </div>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Desde {localDateLabel(membership.startDate)}
                {membership.endDate ? ` hasta ${localDateLabel(membership.endDate)}` : ''}
              </p>
              <div className="mt-2 flex flex-wrap gap-1">
                {membership.coverages.map((coverage) => (
                  <span key={coverage.id} className="rounded-full bg-violet-50 px-2 py-0.5 text-[11px] font-semibold text-violet-700 dark:bg-violet-950/40 dark:text-violet-200">
                    {coverage.modalityName}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </Card>
      </div>

      {home.recentNotifications.length > 0 && (
        <Card className="space-y-3">
          <h2 className="text-sm font-black uppercase tracking-wide text-slate-500">Últimas notificaciones</h2>
          <div className="space-y-2">
            {home.recentNotifications.map((notification) => (
              <div key={notification.id} className="rounded-xl border border-slate-200 p-3 dark:border-slate-700">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-bold text-slate-800 dark:text-slate-100">{notification.title}</p>
                  {!notification.isRead && <Badge variant="info">Nueva</Badge>}
                </div>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{notification.message}</p>
              </div>
            ))}
          </div>
        </Card>
      )}
    </div>
  )
}
