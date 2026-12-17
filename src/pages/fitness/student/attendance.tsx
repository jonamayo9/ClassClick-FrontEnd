import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { apiService, getApiError } from '@/lib/api'
import { Card } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Spinner } from '@/components/ui/spinner'
import { EmptyState } from '@/components/ui/empty-state'
import {
  attendanceDenialLabel,
  attendanceMethodLabel,
  attendanceResultLabel,
  localDateLabel,
  todayIsoDate,
} from '@/lib/fitness'
import type { FitnessAttendanceList } from '@/types/fitness'
import { QrCode } from 'lucide-react'

export function FitnessStudentAttendancePage() {
  const { companySlug } = useParams<{ companySlug: string }>()
  const slug = companySlug ?? ''
  const [page, setPage] = useState(1)

  const query = useQuery({
    queryKey: ['fitness-student-attendance', slug, page],
    queryFn: () => apiService.get<FitnessAttendanceList>(
      `/api/fitness/${slug}/student/attendance?page=${page}&pageSize=20&to=${todayIsoDate()}`,
    ),
    enabled: !!slug,
    placeholderData: (previous) => previous,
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

  const data = query.data
  const items = data?.items ?? []

  return (
    <div className="mx-auto w-full max-w-[900px] space-y-5 p-4 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs uppercase tracking-[0.3em] text-violet-500">ClassClick Fitness</p>
          <h1 className="mt-1 text-2xl font-black text-slate-900 sm:text-3xl dark:text-white">Mi asistencia</h1>
          <p className="text-sm text-slate-500">Historial de ingresos registrados por la institución.</p>
        </div>
        <Link to={`/fitness/${slug}/student/credential`}>
          <Button variant="outline"><QrCode className="mr-1 h-4 w-4" /> Mostrar credencial</Button>
        </Link>
      </div>

      {items.length === 0 ? (
        <Card>
          <EmptyState
            title="Sin asistencias"
            description="Todavía no tenés ingresos registrados."
          />
        </Card>
      ) : (
        <Card className="space-y-3">
          {items.map((item) => (
            <div key={item.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 p-3 dark:border-slate-700">
              <div>
                <p className="text-sm font-bold text-slate-800 dark:text-slate-100">
                  {item.modalityName ?? 'Ingreso'}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {localDateLabel(item.attendanceDate)} · {new Date(item.occurredAtUtc).toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit' })}
                  {item.scheduleLabel ? ` · ${item.scheduleLabel}` : ''}
                </p>
                <p className="text-[11px] text-slate-400">{attendanceMethodLabel(item.method)}</p>
              </div>
              <div className="text-right">
                <Badge variant={item.result === 'Granted' ? (item.isWarning ? 'warning' : 'success') : 'danger'}>
                  {attendanceResultLabel(item.result)}
                </Badge>
                {item.denialReason && (
                  <p className="mt-1 text-[11px] text-slate-400">{attendanceDenialLabel(item.denialReason)}</p>
                )}
              </div>
            </div>
          ))}
        </Card>
      )}

      {data && data.totalPages > 1 && (
        <div className="flex items-center justify-between text-sm">
          <span className="text-xs text-slate-400">Página {data.page} de {data.totalPages}</span>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage((value) => Math.max(1, value - 1))}>
              Anterior
            </Button>
            <Button variant="outline" size="sm" disabled={page >= data.totalPages} onClick={() => setPage((value) => value + 1)}>
              Siguiente
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
