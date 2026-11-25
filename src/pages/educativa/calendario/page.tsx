import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useParams } from 'react-router-dom'
import { apiService } from '@/lib/api'
import { Card } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Spinner } from '@/components/ui/spinner'
import { EducativaCalendarView, type CalendarItem } from '@/components/educativa/calendar-view'

import { useAuth } from '@/stores/auth'

type Mode = 'admin' | 'teacher' | 'student' | 'family'

export function EducativaCalendarPage({
  mode = 'admin',
  studentId,
  title = 'Calendario unificado',
}: {
  mode?: Mode
  studentId?: string
  title?: string
}) {
  const { companySlug, studentId: routeStudentId } = useParams<{ companySlug: string; studentId?: string }>()
  const authSlug = useAuth((s) => s.activeCompanySlug ?? '')
  const slug = companySlug ?? authSlug
  const effectiveStudentId = studentId ?? routeStudentId
  const [from, setFrom] = useState(new Date(Date.now() - 7 * 86400000).toISOString().slice(0, 10))
  const [to, setTo] = useState(new Date(Date.now() + 60 * 86400000).toISOString().slice(0, 10))

  const base =
    mode === 'teacher' ? `/api/educativa/teacher/${slug}/calendar`
      : mode === 'student' ? `/api/educativa/student/${slug}/calendar`
        : mode === 'family' ? `/api/educativa/family/${slug}/children/${effectiveStudentId}/calendar`
          : `/api/educativa/${slug}/calendar`

  const query = useQuery({
    queryKey: ['educativa-calendar', mode, slug, effectiveStudentId, from, to],
    queryFn: () => apiService.get<{ from: string; to: string; items: CalendarItem[] }>(
      `${base}?from=${from}T00:00:00Z&to=${to}T23:59:59Z`),
    enabled: !!slug && (mode !== 'family' || !!effectiveStudentId),
  })

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-black text-slate-900 dark:text-white">{title}</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">Clases, exámenes, tareas, eventos y fechas institucionales.</p>
      </div>
      <Card className="flex flex-wrap items-center gap-2 p-4">
        <label className="text-xs font-semibold text-slate-500">Desde</label>
        <Input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className="max-w-[170px]" />
        <label className="text-xs font-semibold text-slate-500">Hasta</label>
        <Input type="date" value={to} onChange={(e) => setTo(e.target.value)} className="max-w-[170px]" />
      </Card>
      {query.isLoading ? <div className="flex justify-center p-10"><Spinner /></div> : query.isError ? (
        <Card className="p-4 text-sm text-rose-600">No se pudo cargar el calendario.</Card>
      ) : (
        <EducativaCalendarView items={query.data?.items ?? []} />
      )}
    </div>
  )
}
