import { useEffect, useMemo, useRef, useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useParams } from 'react-router-dom'
import { apiService, getApiError } from '@/lib/api'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select } from '@/components/ui/select'
import { Spinner } from '@/components/ui/spinner'
import { Modal } from '@/components/ui/modal'
import { DatePicker, TimePicker } from '@/components/ui/date-picker'
import { EducativaCalendarView, type CalendarItem } from '@/components/educativa/calendar-view'
import { isHttpsUrl, isRemoteModality, modalityLabel } from '@/components/educativa/calendar-utils'
import { normalizeDayOfWeek } from '../types'

import { useAuth } from '@/stores/auth'

type Mode = 'admin' | 'teacher' | 'student' | 'family'

interface ScheduleOccurrence {
  classId: string
  commissionId: string
  commissionName: string
  trainingId?: string | null
  siteId?: string | null
  subjectId?: string | null
  subjectName?: string | null
  roomId?: string | null
  roomName?: string | null
  teacherId?: string | null
  teacherName?: string | null
  date: string
  dayOfWeek: number | string
  startTime: string
  endTime: string
  modality: number | string
  externalUrl?: string | null
  status: string
}

interface CommissionClass {
  id: string
  commissionId: string
  dayOfWeek: number | string
  startTime: string
  endTime: string
  academicRoomId?: string | null
  teacherUserId?: string | null
  modality: number | string
  externalUrl?: string | null
  notes?: string | null
}

interface AcademicRoom {
  id: string
  siteId: string
  name: string
  code?: string | null
  isActive: boolean
}

interface CommissionTeacher {
  id?: string
  userId: string
  fullName: string
  isLead?: boolean
}

interface ClassException {
  id: string
  commissionClassId: string
  date: string
  isCancelled: boolean
  reprogrammedDate?: string | null
  reprogrammedStartTime?: string | null
  reprogrammedEndTime?: string | null
  roomId?: string | null
  roomName?: string | null
  externalUrl?: string | null
  reason?: string | null
}

interface ClassForm {
  dayOfWeek: string
  startTime: string
  endTime: string
  modality: string
  externalUrl: string
  teacherUserId: string
  roomId: string
  notes: string
}

interface ExceptionForm {
  date: string
  isCancelled: boolean
  reprogrammedDate: string
  reprogrammedStartTime: string
  reprogrammedEndTime: string
  roomId: string
  externalUrl: string
  reason: string
}

const DAYS: { value: number; label: string }[] = [
  { value: 1, label: 'Lunes' },
  { value: 2, label: 'Martes' },
  { value: 3, label: 'Miércoles' },
  { value: 4, label: 'Jueves' },
  { value: 5, label: 'Viernes' },
  { value: 6, label: 'Sábado' },
  { value: 0, label: 'Domingo' },
]

const MODALITIES: { value: number; label: string }[] = [
  { value: 1, label: 'Presencial' },
  { value: 2, label: 'Virtual' },
  { value: 3, label: 'Híbrido' },
]

const normalizeTime = (value?: string | null) => {
  if (!value) return ''
  const match = String(value).match(/^(\d{1,2}):(\d{2})/)
  if (!match) return ''
  return `${match[1].padStart(2, '0')}:${match[2]}`
}

const normalizeDate = (value?: string | null) => (value ? String(value).slice(0, 10) : '')
const todayIso = () => new Date().toISOString().slice(0, 10)

const occurrenceToCalendarItem = (item: ScheduleOccurrence): CalendarItem => {
  const date = normalizeDate(item.date)
  const start = normalizeTime(item.startTime)
  const end = normalizeTime(item.endTime)
  return {
    id: item.classId,
    classId: item.classId,
    type: 'class',
    title: item.commissionName,
    startsAtUtc: `${date}T${start || '00:00'}:00`,
    endsAtUtc: end ? `${date}T${end}:00` : null,
    subjectName: item.subjectName,
    teacherName: item.teacherName,
    roomName: item.roomName,
    location: item.roomName,
    modality: item.modality,
    externalUrl: item.externalUrl,
    status: item.status,
    commissionId: item.commissionId,
    date,
    siteId: item.siteId,
  }
}

const emptyExceptionForm = (date: string): ExceptionForm => ({
  date: date || todayIso(),
  isCancelled: false,
  reprogrammedDate: '',
  reprogrammedStartTime: '',
  reprogrammedEndTime: '',
  roomId: '',
  externalUrl: '',
  reason: '',
})

const exceptionToForm = (exception: ClassException): ExceptionForm => ({
  date: normalizeDate(exception.date) || todayIso(),
  isCancelled: exception.isCancelled,
  reprogrammedDate: normalizeDate(exception.reprogrammedDate),
  reprogrammedStartTime: normalizeTime(exception.reprogrammedStartTime),
  reprogrammedEndTime: normalizeTime(exception.reprogrammedEndTime),
  roomId: exception.roomId ?? '',
  externalUrl: exception.externalUrl ?? '',
  reason: exception.reason ?? '',
})

const detailToClassForm = (detail: CommissionClass): ClassForm => ({
  dayOfWeek: String(normalizeDayOfWeek(detail.dayOfWeek)),
  startTime: normalizeTime(detail.startTime),
  endTime: normalizeTime(detail.endTime),
  modality: String(Number(detail.modality) || 1),
  externalUrl: detail.externalUrl ?? '',
  teacherUserId: detail.teacherUserId ?? '',
  roomId: detail.academicRoomId ?? '',
  notes: detail.notes ?? '',
})

const itemToClassForm = (item: CalendarItem): ClassForm => ({
  dayOfWeek: '',
  startTime: '',
  endTime: '',
  modality: String(Number(item.modality) || 1),
  externalUrl: item.externalUrl ?? '',
  teacherUserId: '',
  roomId: '',
  notes: '',
})

const formatExceptionDate = (value?: string | null) => {
  const date = normalizeDate(value)
  if (!date) return '—'
  const parsed = new Date(`${date}T00:00:00`)
  return Number.isNaN(parsed.getTime()) ? date : parsed.toLocaleDateString('es-AR')
}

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
  const qc = useQueryClient()
  const [from, setFrom] = useState(new Date(Date.now() - 7 * 86400000).toISOString().slice(0, 10))
  const [to, setTo] = useState(new Date(Date.now() + 60 * 86400000).toISOString().slice(0, 10))

  const [managing, setManaging] = useState<CalendarItem | null>(null)
  const [classForm, setClassForm] = useState<ClassForm | null>(null)
  const [classError, setClassError] = useState('')
  const [classSuccess, setClassSuccess] = useState('')
  const [savingClass, setSavingClass] = useState(false)
  const [exceptionForm, setExceptionForm] = useState<ExceptionForm>(emptyExceptionForm(todayIso()))
  const [editingExceptionId, setEditingExceptionId] = useState<string | null>(null)
  const [exceptionError, setExceptionError] = useState('')
  const [exceptionSuccess, setExceptionSuccess] = useState('')
  const [savingException, setSavingException] = useState(false)
  const hydratedClassRef = useRef<string | null>(null)

  const base =
    mode === 'teacher' ? `/api/educativa/teacher/${slug}/calendar`
      : mode === 'student' ? `/api/educativa/student/${slug}/calendar`
        : mode === 'family' ? `/api/educativa/family/${slug}/children/${effectiveStudentId}/calendar`
          : `/api/educativa/${slug}/calendar`

  const query = useQuery({
    queryKey: ['educativa-calendar', mode, slug, effectiveStudentId, from, to],
    queryFn: async () => {
      if (mode === 'admin') {
        try {
          const data = await apiService.get<{ from: string; to: string; items: ScheduleOccurrence[] }>(
            `/api/educativa/${slug}/academic/schedule?from=${from}&to=${to}`)
          return { from: data.from, to: data.to, items: data.items.map(occurrenceToCalendarItem) }
        } catch (err) {
          const status = (err as { response?: { status?: number } })?.response?.status
          if (status !== 403 && status !== 404) throw err
          // Compatibilidad: administradores sin permisos de comisiones siguen viendo el calendario general.
          return apiService.get<{ from: string; to: string; items: CalendarItem[] }>(
            `${base}?from=${from}T00:00:00Z&to=${to}T23:59:59Z`)
        }
      }
      return apiService.get<{ from: string; to: string; items: CalendarItem[] }>(
        `${base}?from=${from}T00:00:00Z&to=${to}T23:59:59Z`)
    },
    enabled: !!slug && (mode !== 'family' || !!effectiveStudentId),
  })

  const classDetailQuery = useQuery({
    queryKey: ['calendar-class-detail', slug, managing?.commissionId],
    queryFn: () => apiService.get<CommissionClass[]>(
      `/api/educativa/${slug}/commissions/${managing?.commissionId}/classes?includeInactive=true`),
    enabled: !!slug && !!managing?.commissionId,
  })

  const teachersQuery = useQuery({
    queryKey: ['calendar-class-teachers', slug, managing?.commissionId],
    queryFn: () => apiService.get<CommissionTeacher[]>(
      `/api/educativa/${slug}/commissions/${managing?.commissionId}/teachers`),
    enabled: !!slug && !!managing?.commissionId,
  })

  const roomsQuery = useQuery({
    queryKey: ['calendar-rooms', slug],
    queryFn: () => apiService.get<AcademicRoom[]>(`/api/educativa/${slug}/academic/rooms?includeInactive=false`),
    enabled: !!slug && !!managing,
  })

  const exceptionsQuery = useQuery({
    queryKey: ['calendar-class-exceptions', slug, managing?.classId],
    queryFn: () => apiService.get<ClassException[]>(
      `/api/educativa/${slug}/academic/classes/${managing?.classId}/exceptions`),
    enabled: !!slug && !!managing?.classId,
  })

  const classDetail = useMemo(
    () => (classDetailQuery.data ?? []).find((item) => item.id === managing?.classId) ?? null,
    [classDetailQuery.data, managing?.classId],
  )

  useEffect(() => {
    if (!managing?.classId) return
    if (!classDetail || hydratedClassRef.current === managing.classId) return
    hydratedClassRef.current = managing.classId
    setClassForm(detailToClassForm(classDetail))
  }, [classDetail, managing?.classId])

  useEffect(() => {
    if (!managing) {
      setClassForm(null)
      setClassError('')
      setClassSuccess('')
      setExceptionError('')
      setExceptionSuccess('')
      setEditingExceptionId(null)
      hydratedClassRef.current = null
    }
  }, [managing])

  const rooms = useMemo(() => {
    const list = roomsQuery.data ?? []
    if (!managing?.siteId) return list
    const sameSite = list.filter((room) => room.siteId === managing.siteId)
    return sameSite.length > 0 ? sameSite : list
  }, [roomsQuery.data, managing?.siteId])

  const invalidateSchedule = () => qc.invalidateQueries({ queryKey: ['educativa-calendar', mode, slug] })

  const openManage = (item: CalendarItem) => {
    if (!item.classId) return
    hydratedClassRef.current = null
    setManaging(item)
    setClassForm(itemToClassForm(item))
    setClassError('')
    setClassSuccess('')
    setExceptionForm(emptyExceptionForm(item.date ?? todayIso()))
    setEditingExceptionId(null)
    setExceptionError('')
    setExceptionSuccess('')
  }

  const closeManage = () => setManaging(null)

  const saveClass = async () => {
    if (!managing?.classId || !classForm) return
    if (!classForm.dayOfWeek || !classForm.startTime || !classForm.endTime) {
      setClassError('Completá día, hora de inicio y hora de fin.')
      return
    }
    if (classForm.externalUrl.trim() && !isHttpsUrl(classForm.externalUrl.trim())) {
      setClassError('La URL externa debe comenzar con https://.')
      return
    }
    setSavingClass(true)
    setClassError('')
    setClassSuccess('')
    try {
      await apiService.put(`/api/educativa/${slug}/academic/schedule/classes/${managing.classId}`, {
        dayOfWeek: Number(classForm.dayOfWeek),
        startTime: classForm.startTime,
        endTime: classForm.endTime,
        modality: Number(classForm.modality),
        externalUrl: classForm.externalUrl.trim() || null,
        teacherUserId: classForm.teacherUserId || null,
        academicRoomId: classForm.roomId || null,
        notes: classForm.notes.trim() || null,
      })
      await Promise.all([
        invalidateSchedule(),
        qc.invalidateQueries({ queryKey: ['calendar-class-detail', slug, managing.commissionId] }),
      ])
      setClassSuccess('Clase recurrente actualizada.')
    } catch (err) {
      setClassError(getApiError(err))
    } finally {
      setSavingClass(false)
    }
  }

  const saveException = async () => {
    if (!managing?.classId) return
    if (!exceptionForm.date) {
      setExceptionError('Indicá la fecha de la clase afectada.')
      return
    }
    if (!exceptionForm.isCancelled && !exceptionForm.reprogrammedDate) {
      setExceptionError('Indicá cancelación o fecha de reprogramación.')
      return
    }
    if (!!exceptionForm.reprogrammedStartTime !== !!exceptionForm.reprogrammedEndTime) {
      setExceptionError('Completá ambos horarios de la reprogramación o dejá los dos vacíos.')
      return
    }
    if (exceptionForm.externalUrl.trim() && !isHttpsUrl(exceptionForm.externalUrl.trim())) {
      setExceptionError('La URL alternativa debe comenzar con https://.')
      return
    }
    setSavingException(true)
    setExceptionError('')
    setExceptionSuccess('')
    try {
      await apiService.post(`/api/educativa/${slug}/academic/classes/${managing.classId}/exceptions`, {
        date: exceptionForm.date,
        isCancelled: exceptionForm.isCancelled,
        reprogrammedDate: exceptionForm.isCancelled ? null : exceptionForm.reprogrammedDate || null,
        reprogrammedStartTime: exceptionForm.isCancelled ? null : exceptionForm.reprogrammedStartTime || null,
        reprogrammedEndTime: exceptionForm.isCancelled ? null : exceptionForm.reprogrammedEndTime || null,
        roomId: exceptionForm.roomId || null,
        externalUrl: exceptionForm.externalUrl.trim() || null,
        reason: exceptionForm.reason.trim() || null,
      })
      await Promise.all([
        qc.invalidateQueries({ queryKey: ['calendar-class-exceptions', slug, managing.classId] }),
        invalidateSchedule(),
      ])
      setExceptionSuccess('Excepción guardada.')
      setEditingExceptionId(null)
    } catch (err) {
      setExceptionError(getApiError(err))
    } finally {
      setSavingException(false)
    }
  }

  const startEditException = (exception: ClassException) => {
    setEditingExceptionId(exception.id)
    setExceptionForm(exceptionToForm(exception))
    setExceptionError('')
    setExceptionSuccess('')
  }

  const resetExceptionForm = () => {
    setEditingExceptionId(null)
    setExceptionForm(emptyExceptionForm(managing?.date ?? todayIso()))
    setExceptionError('')
    setExceptionSuccess('')
  }

  const classExternalLink = isRemoteModality(classForm?.modality) && isHttpsUrl(classForm?.externalUrl.trim())
    ? classForm?.externalUrl.trim()
    : null
  const exceptionExternalLink = isRemoteModality(classDetail?.modality) && isHttpsUrl(exceptionForm.externalUrl.trim())
    ? exceptionForm.externalUrl.trim()
    : null

  return (
    <div className="space-y-5">
      <div className="rounded-2xl border border-slate-200 bg-white text-slate-900 shadow-sm dark:border-slate-700 dark:bg-slate-900 dark:text-white p-5 sm:p-6">
        <h1 className="text-xl font-black sm:text-2xl">{title}</h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Clases, exámenes, tareas, eventos y fechas institucionales.</p>
        {mode === 'admin' && (
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Editá el horario recurrente o una fecha puntual sin alterar el historial de asistencias.
          </p>
        )}
      </div>
      <Card className="flex flex-wrap items-center gap-2 p-4">
        <label className="text-xs font-semibold text-slate-500 dark:text-slate-400">Desde</label>
        <DatePicker value={from} onChange={setFrom} className="max-w-[170px]" displayFormat="dd/MM/yyyy" />
        <label className="text-xs font-semibold text-slate-500 dark:text-slate-400">Hasta</label>
        <DatePicker value={to} onChange={setTo} className="max-w-[170px]" displayFormat="dd/MM/yyyy" />
      </Card>
      {query.isLoading ? <div className="flex justify-center p-10"><Spinner /></div> : query.isError ? (
        <Card className="p-4 text-sm text-rose-700">No se pudo cargar el calendario.</Card>
      ) : (
        <EducativaCalendarView
          items={query.data?.items ?? []}
          onManage={mode === 'admin' ? openManage : undefined}
        />
      )}

      <Modal
        open={!!managing}
        onClose={closeManage}
        title={managing ? `Gestionar clase · ${managing.title}` : 'Gestionar clase'}
        description={managing ? `${formatExceptionDate(managing.date)} · ${modalityLabel(managing.modality) ?? 'Presencial'}` : undefined}
        className="sm:max-w-3xl"
      >
        <div className="space-y-5 px-4 py-4 sm:px-5">
          <section className="space-y-3">
            <div>
              <h3 className="text-sm font-black text-slate-800 dark:text-white">Horario recurrente</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">Se aplica todas las semanas dentro del período de la comisión.</p>
            </div>

            {classDetailQuery.isLoading ? (
              <div className="flex justify-center py-6"><Spinner /></div>
            ) : classDetailQuery.isError ? (
              <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-300">
                No se pudieron cargar los datos de la clase.
              </div>
            ) : classForm ? (
              <>
                {classError && <p className="rounded-lg bg-rose-50 px-3 py-2 text-xs text-rose-700 dark:bg-rose-950/40 dark:text-rose-300">{classError}</p>}
                {classSuccess && <p className="rounded-lg bg-emerald-50 px-3 py-2 text-xs text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300">{classSuccess}</p>}
                <div className="grid gap-3 sm:grid-cols-3">
                  <label className="text-xs font-semibold text-slate-500 dark:text-slate-400">Día
                    <Select className="mt-1" value={classForm.dayOfWeek} onChange={(e) => setClassForm({ ...classForm, dayOfWeek: e.target.value })}>
                      <option value="">Seleccionar…</option>
                      {DAYS.map((day) => <option key={day.value} value={day.value}>{day.label}</option>)}
                    </Select>
                  </label>
                  <div>
                    <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400">Inicio</label>
                    <TimePicker value={classForm.startTime} onChange={(value) => setClassForm({ ...classForm, startTime: value })} />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400">Fin</label>
                    <TimePicker value={classForm.endTime} onChange={(value) => setClassForm({ ...classForm, endTime: value })} />
                  </div>
                  <label className="text-xs font-semibold text-slate-500 dark:text-slate-400">Modalidad
                    <Select className="mt-1" value={classForm.modality} onChange={(e) => setClassForm({ ...classForm, modality: e.target.value })}>
                      {MODALITIES.map((modality) => <option key={modality.value} value={modality.value}>{modality.label}</option>)}
                    </Select>
                  </label>
                  <label className="text-xs font-semibold text-slate-500 dark:text-slate-400">Docente
                    <Select className="mt-1" value={classForm.teacherUserId} onChange={(e) => setClassForm({ ...classForm, teacherUserId: e.target.value })}>
                      <option value="">Sin docente asignado</option>
                      {(teachersQuery.data ?? []).map((teacher) => (
                        <option key={teacher.userId} value={teacher.userId}>{teacher.fullName}</option>
                      ))}
                    </Select>
                  </label>
                  <label className="text-xs font-semibold text-slate-500 dark:text-slate-400">Aula
                    <Select className="mt-1" value={classForm.roomId} onChange={(e) => setClassForm({ ...classForm, roomId: e.target.value })}>
                      <option value="">Sin aula</option>
                      {rooms.map((room) => (
                        <option key={room.id} value={room.id}>{room.name}{room.code ? ` (${room.code})` : ''}</option>
                      ))}
                    </Select>
                  </label>
                </div>
                <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400">URL externa (https://)
                  <Input
                    className="mt-1"
                    type="url"
                    inputMode="url"
                    placeholder="https://meet.example.com/clase"
                    value={classForm.externalUrl}
                    onChange={(e) => setClassForm({ ...classForm, externalUrl: e.target.value })}
                    aria-invalid={!!classForm.externalUrl.trim() && !isHttpsUrl(classForm.externalUrl.trim())}
                  />
                </label>
                {classForm.externalUrl.trim() && !isHttpsUrl(classForm.externalUrl.trim()) && (
                  <p className="text-xs text-rose-700 dark:text-rose-300">La URL debe ser válida y comenzar con https://.</p>
                )}
                {classExternalLink && (
                  <a href={classExternalLink} target="_blank" rel="noopener noreferrer"
                    className="inline-block break-all text-xs font-bold text-blue-600 hover:underline dark:text-blue-400">
                    Abrir enlace de la clase
                  </a>
                )}
                <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400">Notas
                  <textarea
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
                    rows={2}
                    value={classForm.notes}
                    onChange={(e) => setClassForm({ ...classForm, notes: e.target.value })}
                  />
                </label>
                {!isRemoteModality(classForm.modality) && classForm.externalUrl.trim() && (
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">El enlace se muestra a alumnos y familias en modalidad Virtual o Híbrida.</p>
                )}
                <div className="flex justify-end">
                  <Button size="sm" variant="primary" loading={savingClass} onClick={saveClass}>Guardar clase</Button>
                </div>
              </>
            ) : (
              <p className="text-sm text-slate-500 dark:text-slate-400">No se encontró el detalle de la clase.</p>
            )}
          </section>

          <hr className="border-slate-200 dark:border-slate-700" />

          <section className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-black text-slate-800 dark:text-white">Excepciones por fecha</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">Cancelá o reprogramá una fecha puntual con su propio enlace y motivo.</p>
              </div>
              <Button size="sm" variant="outline" onClick={resetExceptionForm}>Nueva excepción</Button>
            </div>

            {exceptionError && <p className="rounded-lg bg-rose-50 px-3 py-2 text-xs text-rose-700 dark:bg-rose-950/40 dark:text-rose-300">{exceptionError}</p>}
            {exceptionSuccess && <p className="rounded-lg bg-emerald-50 px-3 py-2 text-xs text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300">{exceptionSuccess}</p>}

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400">Fecha afectada</label>
                <DatePicker value={exceptionForm.date} onChange={(value) => setExceptionForm({ ...exceptionForm, date: value })} displayFormat="dd/MM/yyyy" />
              </div>
              <label className="flex items-end gap-2 pb-2 text-sm text-slate-600 dark:text-slate-300">
                <input
                  type="checkbox"
                  checked={exceptionForm.isCancelled}
                  onChange={(e) => setExceptionForm({ ...exceptionForm, isCancelled: e.target.checked })}
                />
                Cancelar la clase de esa fecha
              </label>
            </div>

            {!exceptionForm.isCancelled && (
              <>
                <div className="grid gap-3 sm:grid-cols-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400">Nueva fecha</label>
                    <DatePicker value={exceptionForm.reprogrammedDate} onChange={(value) => setExceptionForm({ ...exceptionForm, reprogrammedDate: value })} displayFormat="dd/MM/yyyy" />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400">Inicio</label>
                    <TimePicker value={exceptionForm.reprogrammedStartTime} onChange={(value) => setExceptionForm({ ...exceptionForm, reprogrammedStartTime: value })} />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400">Fin</label>
                    <TimePicker value={exceptionForm.reprogrammedEndTime} onChange={(value) => setExceptionForm({ ...exceptionForm, reprogrammedEndTime: value })} />
                  </div>
                </div>
              </>
            )}

            <div className="grid gap-3 sm:grid-cols-2">
              <label className="text-xs font-semibold text-slate-500 dark:text-slate-400">Aula (opcional)
                <Select className="mt-1" value={exceptionForm.roomId} onChange={(e) => setExceptionForm({ ...exceptionForm, roomId: e.target.value })}>
                  <option value="">Sin cambio de aula</option>
                  {rooms.map((room) => (
                    <option key={room.id} value={room.id}>{room.name}{room.code ? ` (${room.code})` : ''}</option>
                  ))}
                </Select>
              </label>
              <label className="text-xs font-semibold text-slate-500 dark:text-slate-400">URL alternativa (https://)
                <Input
                  className="mt-1"
                  type="url"
                  inputMode="url"
                  placeholder="https://meet.example.com/clase-reprogramada"
                  value={exceptionForm.externalUrl}
                  onChange={(e) => setExceptionForm({ ...exceptionForm, externalUrl: e.target.value })}
                  aria-invalid={!!exceptionForm.externalUrl.trim() && !isHttpsUrl(exceptionForm.externalUrl.trim())}
                />
              </label>
            </div>
            {exceptionForm.externalUrl.trim() && !isHttpsUrl(exceptionForm.externalUrl.trim()) && (
              <p className="text-xs text-rose-700 dark:text-rose-300">La URL alternativa debe comenzar con https://.</p>
            )}
            {exceptionExternalLink && (
              <a href={exceptionExternalLink} target="_blank" rel="noopener noreferrer"
                className="inline-block break-all text-xs font-bold text-blue-600 hover:underline dark:text-blue-400">
                Abrir enlace alternativo
              </a>
            )}
            <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400">Motivo
              <Input
                className="mt-1"
                value={exceptionForm.reason}
                onChange={(e) => setExceptionForm({ ...exceptionForm, reason: e.target.value })}
                placeholder="Motivo de la cancelación o reprogramación"
              />
            </label>
            <div className="flex justify-end">
              <Button size="sm" variant="primary" loading={savingException} onClick={saveException}>
                {editingExceptionId ? 'Guardar excepción' : 'Registrar excepción'}
              </Button>
            </div>

            {exceptionsQuery.isLoading ? (
              <div className="flex justify-center py-4"><Spinner /></div>
            ) : exceptionsQuery.isError ? (
              <p className="text-sm text-rose-700 dark:text-rose-300">No se pudieron cargar las excepciones.</p>
            ) : (exceptionsQuery.data ?? []).length === 0 ? (
              <p className="rounded-xl border border-dashed border-slate-200 p-3 text-sm text-slate-500 dark:border-slate-700">
                Sin excepciones registradas para esta clase.
              </p>
            ) : (
              <div className="divide-y divide-slate-100 overflow-hidden rounded-xl border border-slate-200 dark:divide-slate-800 dark:border-slate-700">
                {(exceptionsQuery.data ?? []).map((exception) => (
                  <div key={exception.id} className="flex flex-wrap items-start justify-between gap-2 p-3">
                    <div className="min-w-0">
                      <p className="break-words text-sm font-bold text-slate-800 dark:text-slate-100">
                        {formatExceptionDate(exception.date)}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {exception.isCancelled
                          ? 'Clase cancelada'
                          : exception.reprogrammedDate
                            ? `Reprogramada al ${formatExceptionDate(exception.reprogrammedDate)}${exception.reprogrammedStartTime ? ` · ${normalizeTime(exception.reprogrammedStartTime)}` : ''}`
                            : 'Enlace actualizado'}
                        {exception.reason ? ` · ${exception.reason}` : ''}
                      </p>
                      {exception.externalUrl && isHttpsUrl(exception.externalUrl) && (
                        <a href={exception.externalUrl} target="_blank" rel="noopener noreferrer"
                          className="mt-1 inline-block break-all text-xs font-bold text-blue-600 hover:underline dark:text-blue-400">
                          Abrir enlace alternativo
                        </a>
                      )}
                    </div>
                    <Button size="sm" variant="outline" onClick={() => startEditException(exception)}>Editar</Button>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </Modal>
    </div>
  )
}
