import { useMemo } from 'react'
import { useParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { apiService, getApiError } from '@/lib/api'
import { Card } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Spinner } from '@/components/ui/spinner'
import { dayLabel, scheduleTimeLabel } from '@/lib/fitness'
import type { FitnessStudentSchedule } from '@/types/fitness'

const DAY_ORDER = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']

export function FitnessStudentSchedulesPage() {
  const { companySlug } = useParams<{ companySlug: string }>()
  const slug = companySlug ?? ''

  const query = useQuery({
    queryKey: ['fitness-student-schedules', slug],
    queryFn: () => apiService.get<FitnessStudentSchedule[]>(`/api/fitness/${slug}/student/schedules`),
    enabled: !!slug,
  })

  const grouped = useMemo(() => {
    const schedules = query.data ?? []
    return DAY_ORDER.map((day) => ({
      day,
      items: schedules
        .filter((schedule) => schedule.dayOfWeek === day)
        .sort((a, b) => a.startTime.localeCompare(b.startTime)),
    })).filter((group) => group.items.length > 0)
  }, [query.data])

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

  return (
    <div className="mx-auto w-full max-w-[1000px] space-y-5 p-4 sm:p-6">
      <div>
        <p className="text-xs uppercase tracking-[0.3em] text-violet-500">ClassClick Fitness</p>
        <h1 className="mt-1 text-2xl font-black text-slate-900 sm:text-3xl dark:text-white">Horarios</h1>
        <p className="text-sm text-slate-500">Consultá los horarios de tus modalidades y cuáles tenés asignados.</p>
      </div>

      {grouped.length === 0 ? (
        <Card className="py-12 text-center text-sm text-slate-500">
          No hay horarios disponibles para tus modalidades.
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {grouped.map((group) => (
            <Card key={group.day} className="space-y-3">
              <h2 className="text-sm font-black uppercase tracking-wide text-slate-500">{dayLabel(group.day)}</h2>
              <div className="space-y-2">
                {group.items.map((schedule) => (
                  <div
                    key={schedule.scheduleId}
                    className={`rounded-xl border p-3 ${
                      schedule.isAssigned
                        ? 'border-violet-200 bg-violet-50/60 dark:border-violet-800 dark:bg-violet-950/20'
                        : 'border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="text-sm font-bold text-slate-800 dark:text-slate-100">{schedule.modalityName}</p>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          {scheduleTimeLabel(schedule.startTime, schedule.endTime)}
                          {schedule.instructorName ? ` · ${schedule.instructorName}` : ''}
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center gap-1">
                        {schedule.kind === 'OperatingWindow' && <Badge variant="info">Horario libre</Badge>}
                        {schedule.capacity != null && <Badge variant="default">Cupo {schedule.capacity}</Badge>}
                        <Badge variant={schedule.isAssigned ? 'success' : 'default'}>
                          {schedule.isAssigned ? 'Asignado' : 'No asignado'}
                        </Badge>
                      </div>
                    </div>
                    {schedule.isAssigned && schedule.planName && (
                      <p className="mt-1 text-[11px] text-violet-600 dark:text-violet-300">{schedule.planName}</p>
                    )}
                  </div>
                ))}
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}
