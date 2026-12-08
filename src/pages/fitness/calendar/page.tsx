import { useEffect, useMemo, useRef, useState } from 'react'
import { useParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import {
  Ban,
  CalendarDays,
  CalendarX,
  ChevronLeft,
  ChevronRight,
  Pencil,
  Plus,
  RotateCcw,
  Trash2,
  UserRoundX,
} from 'lucide-react'
import { apiService, getApiError } from '@/lib/api'
import { useToast } from '@/components/ui/toast'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Select } from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { Spinner } from '@/components/ui/spinner'
import { Modal } from '@/components/ui/modal'
import { ConfirmModal } from '@/components/ui/confirm-modal'
import { Badge } from '@/components/ui/badge'
import { FitnessPageHeader } from '../components/page-header'
import { DatePicker, TimePicker } from '@/components/ui/date-picker'
import { cn } from '@/lib/utils'
import {
  dayLabel,
  exceptionTypeLabel,
  exceptionTypeVariant,
  localDateLabel,
  scheduleTimeLabel,
  timeLabel,
  todayIsoDate,
} from '@/lib/fitness'
import type {
  FitnessCalendar,
  FitnessCalendarException,
  FitnessCalendarExceptionType,
  FitnessInstructor,
  FitnessInstructorAbsence,
  FitnessModality,
  FitnessSchedule,
  FitnessScheduleAvailability,
} from '@/types/fitness'
import {
  agendaRangeLabel,
  buildOccurrences,
  dateToIso,
  endOfMonthIso,
  isoToDate,
  monthGridDates,
  monthRangeLabel,
  shiftMonthIso,
  startOfMonthIso,
  weekDates,
  weekRangeLabel,
} from './occurrences'
import { OCCURRENCE_STYLES } from './occurrences'
import type { CalendarOccurrence, OccupancyInfo } from './occurrences'
import { WeekView } from './week-view'
import { MonthView } from './month-view'
import { AgendaView } from './agenda-view'
import { MiniCalendar } from './mini-calendar'
import { DayModal, OccurrenceModal } from './occurrence-modal'

type ViewMode = 'week' | 'month' | 'agenda'

interface ExceptionForm {
  modalityId: string
  scheduleId: string
  date: string
  exceptionType: FitnessCalendarExceptionType
  startTime: string
  endTime: string
  reason: string
}

interface AbsenceForm {
  scheduleId: string
  date: string
  replacementUserId: string
  cancelClass: boolean
  reason: string
}

const EMPTY_EXCEPTION: ExceptionForm = {
  modalityId: '',
  scheduleId: '',
  date: todayIsoDate(),
  exceptionType: 'Closed',
  startTime: '',
  endTime: '',
  reason: '',
}

const EMPTY_ABSENCE: AbsenceForm = {
  scheduleId: '',
  date: todayIsoDate(),
  replacementUserId: '',
  cancelClass: false,
  reason: '',
}

const VIEW_OPTIONS: { value: ViewMode; label: string }[] = [
  { value: 'week', label: 'Semana' },
  { value: 'month', label: 'Mes' },
  { value: 'agenda', label: 'Agenda' },
]

function todayKey() {
  return dateToIso(new Date())
}

export function FitnessCalendarPage() {
  const { companySlug } = useParams<{ companySlug: string }>()
  const slug = companySlug ?? ''
  const toast = useToast()

  const today = todayKey()
  const [view, setView] = useState<ViewMode>('week')
  const [anchor, setAnchor] = useState<string>(today)
  const [miniMonth, setMiniMonth] = useState<string>(startOfMonthIso(today))
  const [selectedDay, setSelectedDay] = useState<string>(today)
  const [modalityFilter, setModalityFilter] = useState('')
  const [instructorFilter, setInstructorFilter] = useState('')

  const [exceptionOpen, setExceptionOpen] = useState(false)
  const [editingException, setEditingException] = useState<FitnessCalendarException | null>(null)
  const [exceptionForm, setExceptionForm] = useState<ExceptionForm>(EMPTY_EXCEPTION)
  const [exceptionErrors, setExceptionErrors] = useState<Record<string, string>>({})
  const [exceptionSaving, setExceptionSaving] = useState(false)
  const [deleteExceptionTarget, setDeleteExceptionTarget] = useState<FitnessCalendarException | null>(null)
  const [deletingException, setDeletingException] = useState(false)
  const [exceptionsOpen, setExceptionsOpen] = useState(false)

  const [absenceOpen, setAbsenceOpen] = useState(false)
  const [editingAbsence, setEditingAbsence] = useState<FitnessInstructorAbsence | null>(null)
  const [absenceForm, setAbsenceForm] = useState<AbsenceForm>(EMPTY_ABSENCE)
  const [absenceErrors, setAbsenceErrors] = useState<Record<string, string>>({})
  const [absenceSaving, setAbsenceSaving] = useState(false)

  const [activeOccurrence, setActiveOccurrence] = useState<CalendarOccurrence | null>(null)
  const [openDay, setOpenDay] = useState<string | null>(null)

  const range = useMemo(() => {
    if (view === 'week') {
      const days = weekDates(anchor)
      return { from: days[0], to: days[6], days }
    }
    if (view === 'month') {
      const cells = monthGridDates(anchor)
      return { from: cells[0], to: cells[cells.length - 1], days: cells }
    }
    return { from: startOfMonthIso(anchor), to: endOfMonthIso(anchor), days: [] as string[] }
  }, [view, anchor])

  useEffect(() => {
    setMiniMonth(startOfMonthIso(anchor))
  }, [anchor, view])

  const modalitiesQuery = useQuery({
    queryKey: ['fitness-calendar-modalities', slug],
    queryFn: () => apiService.get<FitnessModality[]>(`/api/admin/${slug}/fitness/modalities`),
    enabled: !!slug,
  })

  const instructorsQuery = useQuery({
    queryKey: ['fitness-calendar-instructors', slug],
    queryFn: () => apiService.get<FitnessInstructor[]>(`/api/admin/${slug}/fitness/instructors`),
    enabled: !!slug,
  })

  const schedulesQuery = useQuery({
    queryKey: ['fitness-calendar-schedules', slug],
    queryFn: () => apiService.get<FitnessSchedule[]>(`/api/admin/${slug}/fitness/schedules`),
    enabled: !!slug,
  })

  const calendarQuery = useQuery({
    queryKey: ['fitness-calendar', slug, range.from, range.to, modalityFilter],
    queryFn: () => {
      const params = new URLSearchParams({ from: range.from, to: range.to })
      if (modalityFilter) params.set('modalityId', modalityFilter)
      return apiService.get<FitnessCalendar>(`/api/admin/${slug}/fitness/calendar?${params}`)
    },
    enabled: !!slug,
    placeholderData: (previous) => previous,
  })

  const schedules = useMemo(
    () => (schedulesQuery.data ?? []).filter((schedule) => schedule.isActive),
    [schedulesQuery.data],
  )

  const visibleScheduleIds = useMemo(() => {
    if (!modalityFilter && !instructorFilter) return schedules.map((schedule) => schedule.id)
    const rangeDays = new Set(range.days)
    if (rangeDays.size === 0) {
      const cursorDate = isoToDate(range.from)
      const last = isoToDate(range.to)
      while (cursorDate <= last) {
        rangeDays.add(dateToIso(cursorDate))
        cursorDate.setDate(cursorDate.getDate() + 1)
      }
    }
    return schedules
      .filter((schedule) =>
        (!modalityFilter || schedule.modalityId === modalityFilter) &&
        (!instructorFilter || schedule.instructorUserId === instructorFilter))
      .map((schedule) => schedule.id)
  }, [schedules, modalityFilter, instructorFilter, range.days, range.from, range.to])

  const occupancyQuery = useQuery({
    queryKey: ['fitness-calendar-occupancy', slug, visibleScheduleIds.join(',')],
    queryFn: async () => {
      const results = await Promise.all(
        visibleScheduleIds.map(async (id) => {
          try {
            const data = await apiService.get<FitnessScheduleAvailability>(
              `/api/admin/${slug}/fitness/schedules/${id}/availability`,
            )
            return [id, { capacity: data.capacity, occupied: data.occupied }] as const
          } catch {
            return [id, { capacity: null, occupied: null }] as const
          }
        }),
      )
      const map: Record<string, OccupancyInfo> = {}
      for (const [id, info] of results) map[id] = info
      return map
    },
    enabled: !!slug && visibleScheduleIds.length > 0,
    staleTime: 60_000,
    placeholderData: (previous) => previous,
  })

  const occupancyMap = useMemo(() => {
    const map = new Map<string, OccupancyInfo>()
    const raw = occupancyQuery.data
    if (raw) {
      for (const [id, info] of Object.entries(raw)) map.set(id, info)
    }
    return map
  }, [occupancyQuery.data])

  const built = useMemo(
    () => buildOccurrences(range.from, range.to, schedules, calendarQuery.data, occupancyMap),
    [range.from, range.to, schedules, calendarQuery.data, occupancyMap],
  )

  const filteredOccurrences = useMemo(() => {
    return built.occurrences.filter((occurrence) =>
      (!modalityFilter || occurrence.modalityId === modalityFilter) &&
      (!instructorFilter || occurrence.instructorUserId === instructorFilter))
  }, [built.occurrences, modalityFilter, instructorFilter])

  const daysWithEvents = useMemo(
    () => new Set(filteredOccurrences.map((occurrence) => occurrence.date)),
    [filteredOccurrences],
  )

  const weekDays = useMemo(() => weekDates(anchor), [anchor])

  const periodLabel = useMemo(() => {
    if (view === 'week') return weekRangeLabel(range.from, range.to)
    if (view === 'month') return monthRangeLabel(anchor)
    return agendaRangeLabel(range.from, range.to)
  }, [view, anchor, range.from, range.to])

  const summary = useMemo(() => {
    let scheduled = 0
    let cancelled = 0
    let absences = 0
    for (const occurrence of filteredOccurrences) {
      if (occurrence.status === 'Cancelled' || occurrence.status === 'ClosedDay') cancelled += 1
      else scheduled += 1
      if (occurrence.status === 'Absence' || occurrence.absence) absences += 1
    }
    return { scheduled, cancelled, absences }
  }, [filteredOccurrences])

  const periodExceptions = useMemo(() => {
    const from = range.from
    const to = range.to
    return (calendarQuery.data?.exceptions ?? []).filter(
      (exception) => exception.date >= from && exception.date <= to,
    )
  }, [calendarQuery.data, range.from, range.to])

  const loading = modalitiesQuery.isLoading || schedulesQuery.isLoading || calendarQuery.isLoading
  const failed = modalitiesQuery.isError || schedulesQuery.isError || calendarQuery.isError

  const modalities = modalitiesQuery.data ?? []
  const instructors = instructorsQuery.data ?? []
  const absencesList = calendarQuery.data?.absences ?? []
  const exceptions = periodExceptions

  function navigate(delta: number) {
    if (view === 'week') {
      const date = isoToDate(anchor)
      date.setDate(date.getDate() + delta * 7)
      setAnchor(dateToIso(date))
      return
    }
    if (view === 'agenda') {
      setAnchor(shiftMonthIso(startOfMonthIso(anchor), delta))
      return
    }
    setAnchor(shiftMonthIso(startOfMonthIso(anchor), delta))
  }

  function goToday() {
    setAnchor(today)
    setSelectedDay(today)
    setMiniMonth(startOfMonthIso(today))
  }

  function handleMiniSelect(day: string) {
    setSelectedDay(day)
    setAnchor(day)
    if (view === 'week') {
      const days = weekDates(day)
      if (!days.includes(today)) {
        setAnchor(day)
      }
    }
  }

  function clearFilters() {
    setModalityFilter('')
    setInstructorFilter('')
  }

  function openCreateException() {
    setEditingException(null)
    setExceptionForm(EMPTY_EXCEPTION)
    setExceptionErrors({})
    setExceptionOpen(true)
  }

  function openEditException(exception: FitnessCalendarException) {
    setEditingException(exception)
    setExceptionForm({
      modalityId: exception.modalityId ?? '',
      scheduleId: exception.scheduleId ?? '',
      date: exception.date,
      exceptionType: exception.exceptionType,
      startTime: timeLabel(exception.startTime),
      endTime: timeLabel(exception.endTime),
      reason: exception.reason,
    })
    setExceptionErrors({})
    setExceptionsOpen(false)
    setActiveOccurrence(null)
    setExceptionOpen(true)
  }

  function editExceptionById(id: string) {
    const found = exceptions.find((exception) => exception.id === id)
    if (found) openEditException(found)
  }

  function editAbsenceById(id: string) {
    const found = absencesList.find((absence) => absence.id === id)
    if (found) openEditAbsence(found)
    setActiveOccurrence(null)
  }

  function createAbsenceForOccurrence(occurrence: CalendarOccurrence) {
    setActiveOccurrence(null)
    setEditingAbsence(null)
    setAbsenceForm({
      ...EMPTY_ABSENCE,
      scheduleId: occurrence.scheduleId,
      date: occurrence.date,
    })
    setAbsenceErrors({})
    setAbsenceOpen(true)
  }

  function cancelClassForOccurrence(occurrence: CalendarOccurrence) {
    setActiveOccurrence(null)
    setEditingException(null)
    setExceptionForm({
      ...EMPTY_EXCEPTION,
      modalityId: occurrence.modalityId,
      scheduleId: occurrence.scheduleId,
      date: occurrence.date,
      exceptionType: 'CancelledClass',
    })
    setExceptionErrors({})
    setExceptionOpen(true)
  }

  function validateException() {
    const next: Record<string, string> = {}
    if (!exceptionForm.date) next.date = 'Elegí una fecha.'
    if (!exceptionForm.reason.trim()) next.reason = 'El motivo es obligatorio.'
    if (exceptionForm.exceptionType === 'CancelledClass' && !exceptionForm.scheduleId) {
      next.scheduleId = 'Elegí el horario a cancelar.'
    }
    if (exceptionForm.exceptionType === 'SpecialHours') {
      if (!exceptionForm.startTime) next.startTime = 'Indicá la hora de inicio.'
      if (!exceptionForm.endTime) next.endTime = 'Indicá la hora de fin.'
      if (exceptionForm.startTime && exceptionForm.endTime && exceptionForm.endTime <= exceptionForm.startTime) {
        next.endTime = 'La hora de fin debe ser mayor.'
      }
    }
    setExceptionErrors(next)
    return Object.keys(next).length === 0
  }

  async function saveException() {
    if (!validateException()) return
    setExceptionSaving(true)
    try {
      const payload = {
        modalityId: exceptionForm.scheduleId
          ? schedules.find((schedule) => schedule.id === exceptionForm.scheduleId)?.modalityId ?? null
          : exceptionForm.modalityId || null,
        scheduleId: exceptionForm.exceptionType === 'CancelledClass' ? exceptionForm.scheduleId : null,
        date: exceptionForm.date,
        exceptionType: exceptionForm.exceptionType,
        startTime: exceptionForm.exceptionType === 'SpecialHours' ? exceptionForm.startTime : null,
        endTime: exceptionForm.exceptionType === 'SpecialHours' ? exceptionForm.endTime : null,
        reason: exceptionForm.reason.trim(),
      }

      if (editingException) {
        await apiService.put(`/api/admin/${slug}/fitness/calendar/exceptions/${editingException.id}`, {
          ...payload,
          isActive: true,
        })
        toast('Excepción actualizada.')
      } else {
        await apiService.post(`/api/admin/${slug}/fitness/calendar/exceptions`, payload)
        toast('Excepción registrada.')
      }

      setExceptionOpen(false)
      setEditingException(null)
      setExceptionForm(EMPTY_EXCEPTION)
      await calendarQuery.refetch()
    } catch (error) {
      const message = getApiError(error) || 'No se pudo guardar la excepción.'
      setExceptionErrors({ reason: message })
      toast(message, 'error')
    } finally {
      setExceptionSaving(false)
    }
  }

  async function confirmDeleteException() {
    if (!deleteExceptionTarget) return
    setDeletingException(true)
    try {
      await apiService.del(`/api/admin/${slug}/fitness/calendar/exceptions/${deleteExceptionTarget.id}`)
      toast('Excepción desactivada.')
      setDeleteExceptionTarget(null)
      await calendarQuery.refetch()
    } catch (error) {
      toast(getApiError(error) || 'No se pudo eliminar la excepción.', 'error')
    } finally {
      setDeletingException(false)
    }
  }

  function openCreateAbsence() {
    setEditingAbsence(null)
    setAbsenceForm(EMPTY_ABSENCE)
    setAbsenceErrors({})
    setAbsenceOpen(true)
  }

  function openEditAbsence(absence: FitnessInstructorAbsence) {
    setEditingAbsence(absence)
    setAbsenceForm({
      scheduleId: absence.scheduleId,
      date: absence.date,
      replacementUserId: absence.replacementUserId ?? '',
      cancelClass: absence.status === 'Cancelled',
      reason: absence.reason,
    })
    setAbsenceErrors({})
    setAbsenceOpen(true)
  }

  function validateAbsence() {
    const next: Record<string, string> = {}
    if (!editingAbsence && !absenceForm.scheduleId) next.scheduleId = 'Elegí el horario.'
    if (!editingAbsence && !absenceForm.date) next.date = 'Elegí la fecha.'
    if (!absenceForm.reason.trim()) next.reason = 'El motivo es obligatorio.'
    setAbsenceErrors(next)
    return Object.keys(next).length === 0
  }

  async function saveAbsence() {
    if (!validateAbsence()) return
    setAbsenceSaving(true)
    try {
      if (editingAbsence) {
        await apiService.put(`/api/admin/${slug}/fitness/calendar/absences/${editingAbsence.id}`, {
          replacementUserId: absenceForm.replacementUserId || null,
          cancelClass: absenceForm.cancelClass,
          reason: absenceForm.reason.trim(),
        })
        toast('Ausencia actualizada.')
      } else {
        await apiService.post(
          `/api/admin/${slug}/fitness/calendar/schedules/${absenceForm.scheduleId}/absences`,
          {
            date: absenceForm.date,
            replacementUserId: absenceForm.replacementUserId || null,
            cancelClass: absenceForm.cancelClass,
            reason: absenceForm.reason.trim(),
          },
        )
        toast('Ausencia registrada.')
      }

      setAbsenceOpen(false)
      setEditingAbsence(null)
      setAbsenceForm(EMPTY_ABSENCE)
      await calendarQuery.refetch()
    } catch (error) {
      const message = getApiError(error) || 'No se pudo guardar la ausencia.'
      setAbsenceErrors({ reason: message })
      toast(message, 'error')
    } finally {
      setAbsenceSaving(false)
    }
  }

  const selectedAbsenceSchedule = schedules.find((schedule) => schedule.id === absenceForm.scheduleId)
  const selectedAbsenceModalityId = editingAbsence
    ? schedules.find((schedule) => schedule.id === editingAbsence.scheduleId)?.modalityId ?? ''
    : selectedAbsenceSchedule?.modalityId ?? ''
  const replacementInstructors = instructors.filter(
    (instructor) =>
      instructor.isActive &&
      instructor.userId !== (editingAbsence?.instructorUserId ?? selectedAbsenceSchedule?.instructorUserId) &&
      (!selectedAbsenceModalityId || instructor.modalityIds.includes(selectedAbsenceModalityId)),
  )

  const exceptionSchedules = schedules.filter((schedule) =>
    !exceptionForm.modalityId || schedule.modalityId === exceptionForm.modalityId,
  )

  const occurrenceForDay = (day: string) => filteredOccurrences.filter((occurrence) => occurrence.date === day)
  const loadingRef = useRef<HTMLDivElement | null>(null)

  return (
    <div className="flex flex-col gap-4 sm:gap-5">
      <FitnessPageHeader
        title="Calendario de clases"
        description="Visualizá las clases programadas, excepciones y ausencias de profesores."
        actions={
          <>
            <Button variant="outline" className="h-10" onClick={openCreateAbsence}>
              <UserRoundX className="h-4 w-4" />
              Registrar ausencia
            </Button>
            <Button className="h-10 bg-[#3478FF] text-white hover:bg-[#2563EB]" onClick={openCreateException}>
              <Plus className="h-4 w-4" />
              Nueva excepción
            </Button>
          </>
        }
      />

      <Card className="p-3 sm:p-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="flex rounded-xl bg-slate-100 p-1 dark:bg-slate-800">
              {VIEW_OPTIONS.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => setView(option.value)}
                  className={cn(
                    'min-w-[68px] rounded-lg px-3 py-2 text-sm font-bold transition',
                    view === option.value
                      ? 'bg-[#3478FF] text-white shadow-sm'
                      : 'text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200',
                  )}
                >
                  {option.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1.5">
              <Button variant="outline" size="sm" onClick={() => navigate(-1)} title="Período anterior">
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <span className="min-w-[190px] px-1 text-center text-sm font-bold capitalize text-slate-800 dark:text-slate-100">
                {periodLabel}
              </span>
              <Button variant="outline" size="sm" onClick={() => navigate(1)} title="Período siguiente">
                <ChevronRight className="h-4 w-4" />
              </Button>
              <Button variant="ghost" size="sm" onClick={goToday}>
                <CalendarDays className="h-4 w-4" />
                Hoy
              </Button>
            </div>
          </div>

          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <div className="sm:w-48">
              <Select value={modalityFilter} onChange={(event) => setModalityFilter(event.target.value)}>
                <option value="">Todas las modalidades</option>
                {modalities.map((modality) => (
                  <option key={modality.id} value={modality.id}>{modality.name}</option>
                ))}
              </Select>
            </div>
            <div className="sm:w-48">
              <Select value={instructorFilter} onChange={(event) => setInstructorFilter(event.target.value)}>
                <option value="">Todos los profesores</option>
                {instructors.map((instructor) => (
                  <option key={instructor.userId} value={instructor.userId}>{instructor.fullName}</option>
                ))}
              </Select>
            </div>
            {(modalityFilter || instructorFilter) && (
              <Button variant="ghost" size="sm" onClick={clearFilters}>
                <RotateCcw className="h-4 w-4" />
                Limpiar
              </Button>
            )}
          </div>
        </div>
      </Card>

      <div className="flex flex-col gap-4 lg:flex-row lg:gap-5">
        <div className="min-w-0 flex-1">
          {loading ? (
            <div ref={loadingRef} className="flex justify-center rounded-xl border border-slate-200 bg-white py-24 dark:border-slate-700 dark:bg-slate-900/60">
              <Spinner />
            </div>
          ) : failed ? (
            <Card className="border-red-200 bg-red-50 text-sm text-red-600 dark:border-red-900 dark:bg-red-950/30 dark:text-red-400">
              <div className="flex flex-col items-start gap-3 p-4">
                <p className="font-semibold">No se pudo cargar el calendario.</p>
                <Button variant="outline" size="sm" onClick={() => {
                  void calendarQuery.refetch()
                  void schedulesQuery.refetch()
                }}>
                  <RotateCcw className="h-4 w-4" />
                  Reintentar
                </Button>
              </div>
            </Card>
          ) : view === 'week' ? (
            <WeekView
              days={weekDays}
              occurrences={filteredOccurrences}
              closedDays={built.closedDays}
              today={today}
              selectedDay={selectedDay}
              onSelectDay={(day) => { setSelectedDay(day) }}
              onSelectOccurrence={setActiveOccurrence}
            />
          ) : view === 'month' ? (
            <MonthView
              cells={range.days}
              occurrences={filteredOccurrences}
              today={today}
              selectedDay={selectedDay}
              onSelectDay={setOpenDay}
            />
          ) : (
            <AgendaView occurrences={filteredOccurrences} onSelectOccurrence={setActiveOccurrence} />
          )}

          {!loading && !failed && (
            <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-[11px] font-medium text-slate-500 dark:border-slate-700 dark:bg-slate-900/60 dark:text-slate-400">
              {(['Scheduled', 'Exception', 'Cancelled', 'Absence'] as const).map((status) => (
                <span key={status} className="inline-flex items-center gap-1.5">
                  <span className={cn('h-2.5 w-2.5 rounded-full', OCCURRENCE_STYLES[status].dot)} />
                  {status === 'Scheduled' && 'Clase programada'}
                  {status === 'Exception' && 'Excepción / Cambio'}
                  {status === 'Cancelled' && 'Cancelada'}
                  {status === 'Absence' && 'Ausencia de profesor'}
                </span>
              ))}
            </div>
          )}
        </div>

        <div className="flex w-full flex-col gap-4 lg:w-[264px] lg:shrink-0">
          <MiniCalendar
            anchor={miniMonth}
            selectedDay={selectedDay}
            today={today}
            daysWithEvents={daysWithEvents}
            onMonthChange={setMiniMonth}
            onSelectDay={handleMiniSelect}
          />

          <div className="rounded-xl border border-slate-200 bg-white p-3 dark:border-slate-700 dark:bg-slate-900/60 sm:p-4">
            <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100">
              Resumen {view === 'week' ? 'de la semana' : view === 'month' ? 'del mes' : 'del mes'}
            </h3>
            <div className="mt-3 space-y-2">
              <SummaryRow tone="blue" icon={<CalendarDays className="h-4 w-4" />} value={summary.scheduled} label="Clases programadas" />
              <SummaryRow tone="rose" icon={<Ban className="h-4 w-4" />} value={summary.cancelled} label="Clases canceladas" />
              <SummaryRow tone="amber" icon={<UserRoundX className="h-4 w-4" />} value={summary.absences} label="Ausencias de profesores" />
            </div>
            <Button
              variant="outline"
              size="sm"
              className="mt-3 w-full justify-between"
              onClick={() => setExceptionsOpen(true)}
            >
              Ver excepciones del período
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </div>

      <DayModal
        date={openDay}
        occurrences={openDay ? occurrenceForDay(openDay) : []}
        onClose={() => setOpenDay(null)}
        onSelectOccurrence={(occurrence) => {
          setOpenDay(null)
          setActiveOccurrence(occurrence)
        }}
      />

      <OccurrenceModal
        occurrence={activeOccurrence}
        onClose={() => setActiveOccurrence(null)}
        onEditException={editExceptionById}
        onEditAbsence={editAbsenceById}
        onCreateAbsenceFor={createAbsenceForOccurrence}
        onCancelClassFor={cancelClassForOccurrence}
      />

      <Modal
        open={exceptionsOpen}
        onClose={() => setExceptionsOpen(false)}
        title={`Excepciones del ${periodLabel}`}
        description="Cierres, horarios especiales y clases canceladas del período."
        className="sm:max-w-2xl"
      >
        <div className="space-y-2 px-5 py-4 sm:px-6">
          {exceptions.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-300 p-6 text-center text-sm text-slate-500 dark:border-slate-700 dark:text-slate-400">
              <CalendarX className="mx-auto mb-2 h-6 w-6 text-slate-400" />
              No hay excepciones en este período.
            </div>
          ) : (
            exceptions.map((exception) => (
              <div
                key={exception.id}
                className="flex items-start justify-between gap-3 rounded-xl border border-slate-200 p-3 dark:border-slate-700"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Badge variant={exceptionTypeVariant(exception.exceptionType)}>
                      {exceptionTypeLabel(exception.exceptionType)}
                    </Badge>
                    <Badge variant="info">{localDateLabel(exception.date)}</Badge>
                  </div>
                  <p className="mt-1.5 text-sm font-semibold text-slate-900 dark:text-white">
                    {exception.scheduleLabel || exception.modalityName || 'Toda la institución'}
                  </p>
                  {exception.exceptionType === 'SpecialHours' && (
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {scheduleTimeLabel(exception.startTime, exception.endTime)}
                    </p>
                  )}
                  <p className="mt-0.5 text-sm text-slate-600 dark:text-slate-300">{exception.reason}</p>
                </div>
                <div className="flex shrink-0 gap-1">
                  <Button variant="ghost" size="sm" onClick={() => openEditException(exception)} title="Editar">
                    <Pencil className="h-4 w-4" />
                  </Button>
                  <Button variant="ghost" size="sm" onClick={() => setDeleteExceptionTarget(exception)} title="Eliminar">
                    <Trash2 className="h-4 w-4 text-rose-600" />
                  </Button>
                </div>
              </div>
            ))
          )}
        </div>
      </Modal>

      <Modal
        open={exceptionOpen}
        onClose={() => { if (!exceptionSaving) setExceptionOpen(false) }}
        title={editingException ? 'Editar excepción' : 'Nueva excepción'}
        description="Los cierres y horarios especiales pueden aplicar a toda la institución o a una modalidad."
        className="sm:max-w-xl"
      >
        <div className="space-y-4 px-5 py-5 sm:px-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <label className="block">
              <span className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">Tipo *</span>
              <Select
                value={exceptionForm.exceptionType}
                onChange={(event) => {
                  const type = event.target.value as FitnessCalendarExceptionType
                  setExceptionForm((current) => ({
                    ...current,
                    exceptionType: type,
                    scheduleId: type === 'CancelledClass' ? current.scheduleId : '',
                    startTime: type === 'SpecialHours' ? current.startTime : '',
                    endTime: type === 'SpecialHours' ? current.endTime : '',
                  }))
                }}
              >
                <option value="Closed">Cierre</option>
                <option value="SpecialHours">Horario especial</option>
                <option value="CancelledClass">Clase cancelada</option>
              </Select>
            </label>
            <div>
              <p className="mb-1 text-xs font-semibold text-slate-600 dark:text-slate-400">Fecha *</p>
              <DatePicker
                value={exceptionForm.date}
                onChange={(value) => setExceptionForm((current) => ({ ...current, date: value }))}
              />
              {exceptionErrors.date && <p className="mt-1 text-xs text-red-500">{exceptionErrors.date}</p>}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <label className="block">
              <span className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">Modalidad</span>
              <Select
                value={exceptionForm.modalityId}
                onChange={(event) => setExceptionForm((current) => ({
                  ...current,
                  modalityId: event.target.value,
                  scheduleId: '',
                }))}
                disabled={exceptionForm.exceptionType === 'CancelledClass'}
              >
                <option value="">Toda la institución</option>
                {modalities.map((modality) => (
                  <option key={modality.id} value={modality.id}>{modality.name}</option>
                ))}
              </Select>
            </label>
            {exceptionForm.exceptionType === 'CancelledClass' && (
              <label className="block">
                <span className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">Horario *</span>
                <Select
                  value={exceptionForm.scheduleId}
                  onChange={(event) => setExceptionForm((current) => ({ ...current, scheduleId: event.target.value }))}
                >
                  <option value="">Seleccionar...</option>
                  {exceptionSchedules.map((schedule) => (
                    <option key={schedule.id} value={schedule.id}>
                      {dayLabel(schedule.dayOfWeek)} {scheduleTimeLabel(schedule.startTime, schedule.endTime)} · {schedule.modalityName}
                    </option>
                  ))}
                </Select>
                {exceptionErrors.scheduleId && <p className="mt-1 text-xs text-red-500">{exceptionErrors.scheduleId}</p>}
              </label>
            )}
          </div>

          {exceptionForm.exceptionType === 'SpecialHours' && (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <p className="mb-1 text-xs font-semibold text-slate-600 dark:text-slate-400">Inicio *</p>
                <TimePicker
                  value={exceptionForm.startTime}
                  onChange={(value) => setExceptionForm((current) => ({ ...current, startTime: value }))}
                />
                {exceptionErrors.startTime && <p className="mt-1 text-xs text-red-500">{exceptionErrors.startTime}</p>}
              </div>
              <div>
                <p className="mb-1 text-xs font-semibold text-slate-600 dark:text-slate-400">Fin *</p>
                <TimePicker
                  value={exceptionForm.endTime}
                  onChange={(value) => setExceptionForm((current) => ({ ...current, endTime: value }))}
                />
                {exceptionErrors.endTime && <p className="mt-1 text-xs text-red-500">{exceptionErrors.endTime}</p>}
              </div>
            </div>
          )}

          <label className="block">
            <span className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">Motivo *</span>
            <Textarea
              value={exceptionForm.reason}
              onChange={(event) => setExceptionForm((current) => ({ ...current, reason: event.target.value }))}
              rows={2}
              placeholder="Ej. Feriado nacional"
            />
            {exceptionErrors.reason && <p className="mt-1 text-xs text-red-500">{exceptionErrors.reason}</p>}
          </label>

          <div className="flex items-center justify-end gap-2 border-t border-slate-100 pt-4 dark:border-white/[0.06]">
            <Button variant="outline" size="sm" disabled={exceptionSaving} onClick={() => setExceptionOpen(false)}>Cancelar</Button>
            <Button size="sm" loading={exceptionSaving} onClick={saveException}>
              {editingException ? 'Guardar cambios' : 'Crear excepción'}
            </Button>
          </div>
        </div>
      </Modal>

      <Modal
        open={absenceOpen}
        onClose={() => { if (!absenceSaving) setAbsenceOpen(false) }}
        title={editingAbsence ? 'Editar ausencia' : 'Registrar ausencia'}
        description="Podés asignar un profesor reemplazante o cancelar la clase de ese día."
        className="sm:max-w-xl"
      >
        <div className="space-y-4 px-5 py-5 sm:px-6">
          {!editingAbsence && (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <label className="block">
                <span className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">Horario *</span>
                <Select
                  value={absenceForm.scheduleId}
                  onChange={(event) => setAbsenceForm((current) => ({
                    ...current,
                    scheduleId: event.target.value,
                    replacementUserId: '',
                  }))}
                >
                  <option value="">Seleccionar...</option>
                  {schedules.map((schedule) => (
                    <option key={schedule.id} value={schedule.id}>
                      {dayLabel(schedule.dayOfWeek)} {scheduleTimeLabel(schedule.startTime, schedule.endTime)} · {schedule.modalityName}
                    </option>
                  ))}
                </Select>
                {absenceErrors.scheduleId && <p className="mt-1 text-xs text-red-500">{absenceErrors.scheduleId}</p>}
              </label>
              <div>
                <p className="mb-1 text-xs font-semibold text-slate-600 dark:text-slate-400">Fecha *</p>
                <DatePicker
                  value={absenceForm.date}
                  onChange={(value) => setAbsenceForm((current) => ({ ...current, date: value }))}
                />
                {absenceErrors.date && <p className="mt-1 text-xs text-red-500">{absenceErrors.date}</p>}
              </div>
            </div>
          )}

          {editingAbsence && (
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm dark:border-slate-700 dark:bg-slate-800/50">
              <p className="font-semibold text-slate-900 dark:text-white">{editingAbsence.scheduleLabel}</p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {localDateLabel(editingAbsence.date)} · {editingAbsence.instructorName}
              </p>
            </div>
          )}

          <label className="block">
            <span className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">Profesor reemplazante</span>
            <Select
              value={absenceForm.replacementUserId}
              onChange={(event) => setAbsenceForm((current) => ({ ...current, replacementUserId: event.target.value }))}
              disabled={!selectedAbsenceModalityId && !editingAbsence}
            >
              <option value="">Sin reemplazo</option>
              {replacementInstructors.map((instructor) => (
                <option key={instructor.userId} value={instructor.userId}>{instructor.fullName}</option>
              ))}
            </Select>
          </label>

          <div className="flex items-center justify-between rounded-xl border border-slate-200 px-3 py-2.5 dark:border-slate-700">
            <div>
              <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">Cancelar la clase</p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Se registra una excepción de clase cancelada si no hay reemplazo.
              </p>
            </div>
            <Switch
              checked={absenceForm.cancelClass}
              onCheckedChange={(checked) => setAbsenceForm((current) => ({ ...current, cancelClass: checked }))}
            />
          </div>

          <label className="block">
            <span className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">Motivo *</span>
            <Textarea
              value={absenceForm.reason}
              onChange={(event) => setAbsenceForm((current) => ({ ...current, reason: event.target.value }))}
              rows={2}
              placeholder="Ej. Licencia médica"
            />
            {absenceErrors.reason && <p className="mt-1 text-xs text-red-500">{absenceErrors.reason}</p>}
          </label>

          <div className="flex items-center justify-end gap-2 border-t border-slate-100 pt-4 dark:border-white/[0.06]">
            <Button variant="outline" size="sm" disabled={absenceSaving} onClick={() => setAbsenceOpen(false)}>Cancelar</Button>
            <Button size="sm" loading={absenceSaving} onClick={saveAbsence}>
              {editingAbsence ? 'Guardar cambios' : 'Registrar ausencia'}
            </Button>
          </div>
        </div>
      </Modal>

      <ConfirmModal
        open={deleteExceptionTarget !== null}
        onClose={() => { if (!deletingException) setDeleteExceptionTarget(null) }}
        title="Eliminar excepción"
        message={deleteExceptionTarget
          ? `¿Querés desactivar la excepción del ${localDateLabel(deleteExceptionTarget.date)}?`
          : ''}
        confirmText="Eliminar"
        loading={deletingException}
        onConfirm={confirmDeleteException}
      />
    </div>
  )
}

function SummaryRow({
  tone,
  icon,
  value,
  label,
}: {
  tone: 'blue' | 'rose' | 'amber'
  icon: React.ReactNode
  value: number
  label: string
}) {
  const tones = {
    blue: 'text-[#3478FF] dark:text-[#3B9EFF]',
    rose: 'text-[#F43F5E]',
    amber: 'text-[#F59E0B]',
  }
  return (
    <div className="flex items-center justify-between gap-2">
      <span className={cn('inline-flex items-center gap-2 text-xs font-medium text-slate-600 dark:text-slate-300', tones[tone])}>
        {icon}
        <span className="text-slate-600 dark:text-slate-300">{label}</span>
      </span>
      <span className={cn('text-lg font-bold tabular-nums', tones[tone])}>{value}</span>
    </div>
  )
}

export default FitnessCalendarPage
