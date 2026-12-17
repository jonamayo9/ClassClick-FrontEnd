import { useParams } from 'react-router-dom'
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
import type { FitnessStudentMembership } from '@/types/fitness'

function money(value: number, currency = 'ARS') {
  try {
    return new Intl.NumberFormat('es-AR', { style: 'currency', currency }).format(value)
  } catch {
    return `$${value.toFixed(2)}`
  }
}

export function FitnessStudentMembershipsPage() {
  const { companySlug } = useParams<{ companySlug: string }>()
  const slug = companySlug ?? ''

  const query = useQuery({
    queryKey: ['fitness-student-memberships', slug],
    queryFn: () => apiService.get<FitnessStudentMembership[]>(`/api/fitness/${slug}/student/memberships`),
    enabled: !!slug,
  })

  if (query.isLoading) {
    return <div className="flex justify-center py-20"><Spinner className="h-8 w-8" /></div>
  }

  if (query.error) {
    return (
      <Card className="mx-auto mt-8 max-w-xl space-y-3 text-center">
        <p className="text-sm text-slate-500">{getApiError(query.error)}</p>
        <Button variant="outline" onClick={() => query.refetch()}>Reintentar</Button>
      </Card>
    )
  }

  const memberships = query.data ?? []

  return (
    <div className="mx-auto w-full max-w-[1000px] space-y-5 p-4 sm:p-6">
      <div>
        <p className="text-xs uppercase tracking-[0.3em] text-violet-500">ClassClick Fitness</p>
        <h1 className="mt-1 text-2xl font-black text-slate-900 sm:text-3xl dark:text-white">Mis membresías</h1>
        <p className="text-sm text-slate-500">Cada membresía se muestra de forma independiente, con sus modalidades y horarios.</p>
      </div>

      {memberships.length === 0 ? (
        <Card className="py-12 text-center text-sm text-slate-500">
          No tenés membresías registradas.
        </Card>
      ) : memberships.map((membership) => (
        <Card key={membership.id} className="space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-lg font-black text-slate-900 dark:text-white">{membership.planName}</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Desde {localDateLabel(membership.startDate)}
                {membership.endDate ? ` · Hasta ${localDateLabel(membership.endDate)}` : ' · Vigencia abierta'}
              </p>
            </div>
            <div className="text-right">
              <Badge variant={membershipStatusVariant(membership.status)}>
                {membershipStatusLabel(membership.status)}
              </Badge>
              <p className="mt-1 text-sm font-bold text-slate-700 dark:text-slate-200">
                {money(membership.contractedPrice, membership.currency)}
              </p>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            {membership.coverages.map((coverage) => (
              <div key={coverage.id} className="rounded-xl border border-slate-200 p-3 dark:border-slate-700">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-bold text-slate-800 dark:text-slate-100">{coverage.modalityName}</p>
                  <Badge variant={coverage.status === 'Active' ? 'success' : 'default'}>
                    {coverage.status === 'Active' ? 'Activa' : 'Cancelada'}
                  </Badge>
                </div>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  {coverage.isUnlimitedPass
                    ? 'Pase libre'
                    : coverage.weeklyFrequency
                      ? `${coverage.weeklyFrequency} vez/veces por semana`
                      : 'Sin frecuencia definida'}
                  {coverage.allowSameDayMultipleSlots ? ' · Permite más de un turno por día' : ''}
                </p>
                {coverage.schedules.length > 0 && (
                  <ul className="mt-2 space-y-1">
                    {coverage.schedules.map((schedule) => (
                      <li key={schedule.scheduleId} className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-300">
                        <span>
                          {dayLabel(schedule.dayOfWeek)} {scheduleTimeLabel(schedule.startTime, schedule.endTime)}
                        </span>
                        <span className="text-slate-400">{schedule.instructorName ?? ''}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            ))}
          </div>

          {membership.suspensions.length > 0 && (
            <div>
              <p className="text-xs font-black uppercase tracking-wide text-slate-400">Suspensiones</p>
              <div className="mt-2 space-y-1">
                {membership.suspensions.map((suspension) => (
                  <div key={suspension.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-slate-50 px-3 py-2 text-xs dark:bg-slate-800/50">
                    <span>{localDateLabel(suspension.startDate)} — {localDateLabel(suspension.endDate)}</span>
                    <span className="text-slate-500">{suspension.reason}</span>
                    {suspension.isCurrentlyActive && <Badge variant="warning">Vigente</Badge>}
                  </div>
                ))}
              </div>
            </div>
          )}
        </Card>
      ))}
    </div>
  )
}
