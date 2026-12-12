import { useEffect, useMemo, useState } from 'react'
import { useParams } from 'react-router-dom'
import { useInfiniteQuery } from '@tanstack/react-query'
import { apiService, getApiError } from '@/lib/api'
import { useToast } from '@/components/ui/toast'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Select } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { Modal } from '@/components/ui/modal'
import { ConfirmModal } from '@/components/ui/confirm-modal'
import { Spinner } from '@/components/ui/spinner'
import { DatePicker } from '@/components/ui/date-picker'
import { NatatoriosPageHeader } from '../components/page-header'
import { RemoteCombobox } from '@/components/ui/remote-combobox'
import { remoteLookups, remoteLookupKey } from '../remote-lookups'
import { usePermission } from '@/hooks/usePermission'
import {
  EXCEPTION_TYPE_LABELS,
  dayLabel,
  scheduleTimeLabel,
} from '../lib'
import {
  agendaRangeLabel,
  addDaysIso,
  endOfMonthIso,
  monthGridDates,
  monthRangeLabel,
  shiftMonthIso,
  startOfMonthIso,
  todayIso,
  weekDates,
  weekRangeLabel,
} from './calendar-utils'
import { WeekView } from './week-view'
import { MonthView } from './month-view'
import { AgendaView } from './agenda-view'
import { MiniCalendar } from './mini-calendar'
import { OccurrenceModal } from './occurrence-modal'
import { cn } from '@/lib/utils'
import { CalendarOff, ChevronLeft, ChevronRight, Plus, RefreshCw, Trash2, X } from 'lucide-react'
import type {
  NatatoriosCalendarException,
  NatatoriosCalendarExceptionType,
  NatatoriosCalendarResponse,
  NatatoriosOccurrence,
} from '@/types/natatorios'

type CalendarView = 'week' | 'month' | 'agenda'

const EXCEPTION_OPTIONS: NatatoriosCalendarExceptionType[] = [
  'Closed',
  'PoolClosed',
  'SpaceClosed',
  'CancelledClass',
  'SpecialHours',
]

export function NatatoriosCalendarPage() {
  const { companySlug } = useParams<{ companySlug: string }>()
  const slug = companySlug ?? ''
  const toast = useToast()

  const [view, setView] = useState<CalendarView>('week')
  const [anchor, setAnchor] = useState(todayIso())
  const [selectedDay, setSelectedDay] = useState(todayIso())
  const [occurrence, setOccurrence] = useState<NatatoriosOccurrence | null>(null)

  const [activityId, setActivityId] = useState('')
  const [instructorId, setInstructorId] = useState('')
  const [poolId, setPoolId] = useState('')
  const [spaceId, setSpaceId] = useState('')
  const [levelId, setLevelId] = useState('')

  const canActivities = usePermission('natatorios-activities')
  const canInstructors = usePermission('natatorios-instructors')
  const canFacilities = usePermission('natatorios-facilities')
  const canLevels = usePermission('natatorios-levels')

  const [exceptionOpen, setExceptionOpen] = useState(false)
  const [exceptionForm, setExceptionForm] = useState({
    date: todayIso(),
    exceptionType: 'Closed' as NatatoriosCalendarExceptionType,
    poolId: '',
    spaceId: '',
    scheduleId: '',
    startTime: '',
    endTime: '',
    reason: '',
  })
  const [savingException, setSavingException] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState<NatatoriosCalendarException | null>(null)
  const [deleting, setDeleting] = useState(false)

  const [absenceTarget, setAbsenceTarget] = useState<NatatoriosOccurrence | null>(null)
  const [absenceForm, setAbsenceForm] = useState({
    replacementUserId: '',
    cancelClass: false,
    reason: '',
  })
  const [savingAbsence, setSavingAbsence] = useState(false)
  const [absenceError, setAbsenceError] = useState('')

  const days = useMemo(() => weekDates(anchor), [anchor])
  const cells = useMemo(() => monthGridDates(anchor), [anchor])

  const range = useMemo(() => {
    if (view === 'week') return { from: days[0], to: days[6] }
    if (view === 'month') return { from: cells[0], to: cells[cells.length - 1] }
    return { from: startOfMonthIso(anchor), to: endOfMonthIso(anchor) }
  }, [view, days, cells, anchor])

  const occurrencesQuery = useInfiniteQuery({
    queryKey: ['natatorios-occurrences', slug, range.from, range.to, activityId, instructorId, poolId, spaceId, levelId],
    initialPageParam: 1,
    queryFn: ({ pageParam }) => {
      const params = new URLSearchParams({
        from: range.from,
        to: range.to,
        page: String(pageParam),
        pageSize: '100',
      })
      if (activityId) params.set('activityId', activityId)
      if (instructorId) params.set('instructorId', instructorId)
      if (poolId) params.set('poolId', poolId)
      if (spaceId) params.set('spaceId', spaceId)
      if (levelId) params.set('levelId', levelId)
      return apiService.get<NatatoriosCalendarResponse>(
        `/api/admin/${slug}/natatorios/calendar/occurrences?${params.toString()}`,
      )
    },
    getNextPageParam: (lastPage) => (lastPage.hasMore ? lastPage.page + 1 : undefined),
    enabled: !!slug,
    retry: false,
  })

  const occurrencePages = useMemo(() => occurrencesQuery.data?.pages ?? [], [occurrencesQuery.data?.pages])
  const occurrences = useMemo(
    () => occurrencePages.flatMap((page) => page.occurrences),
    [occurrencePages],
  )
  const exceptions = useMemo(() => {
    const unique = new Map<string, NatatoriosCalendarException>()
    for (const page of occurrencePages) {
      for (const exception of page.exceptions) unique.set(exception.id, exception)
    }
    return Array.from(unique.values())
  }, [occurrencePages])
  const totalOccurrences = occurrencePages[0]?.totalOccurrences ?? 0
  const { hasNextPage, isFetchingNextPage, fetchNextPage } = occurrencesQuery

  useEffect(() => {
    if (view === 'agenda') return
    if (!hasNextPage || isFetchingNextPage) return
    if (occurrencePages.length >= 20) return
    void fetchNextPage()
  }, [view, hasNextPage, isFetchingNextPage, fetchNextPage, occurrencePages.length])

  const countsByDate = useMemo(() => {
    const map = new Map<string, number>()
    for (const item of occurrences) map.set(item.date, (map.get(item.date) ?? 0) + 1)
    return map
  }, [occurrences])

  const selectedDayOccurrences = useMemo(
    () => occurrences.filter((item) => item.date === selectedDay),
    [occurrences, selectedDay],
  )
  const selectedDayExceptions = useMemo(
    () => exceptions.filter((item) => item.date === selectedDay),
    [exceptions, selectedDay],
  )

  const hasFilters = !!(activityId || instructorId || poolId || spaceId || levelId)

  function clearFilters() {
    setActivityId('')
    setInstructorId('')
    setPoolId('')
    setSpaceId('')
    setLevelId('')
  }

  function shift(delta: number) {
    if (view === 'month' || view === 'agenda') {
      const next = shiftMonthIso(anchor, delta)
      setAnchor(next)
      setSelectedDay(next)
      return
    }
    const next = addDaysIso(anchor, delta * 7)
    setAnchor(next)
    setSelectedDay(next)
  }

  function goToday() {
    const today = todayIso()
    setAnchor(today)
    setSelectedDay(today)
  }

  function openException() {
    setExceptionForm({
      date: selectedDay,
      exceptionType: 'Closed',
      poolId: '',
      spaceId: '',
      scheduleId: '',
      startTime: '',
      endTime: '',
      reason: '',
    })
    setExceptionOpen(true)
  }

  async function saveException() {
    if (!exceptionForm.reason.trim()) {
      toast('El motivo es obligatorio.', 'error')
      return
    }

    setSavingException(true)

    try {
      await apiService.post(`/api/admin/${slug}/natatorios/calendar/exceptions`, {
        date: exceptionForm.date,
        exceptionType: exceptionForm.exceptionType,
        poolId: exceptionForm.poolId || null,
        spaceId: exceptionForm.spaceId || null,
        scheduleId: exceptionForm.scheduleId || null,
        startTime: exceptionForm.startTime || null,
        endTime: exceptionForm.endTime || null,
        reason: exceptionForm.reason.trim(),
      })
      toast('Excepción registrada.')
      setExceptionOpen(false)
      await occurrencesQuery.refetch()
    } catch (error) {
      toast(getApiError(error) || 'No se pudo registrar la excepción.', 'error')
    } finally {
      setSavingException(false)
    }
  }

  async function confirmDeleteException() {
    if (!deleteTarget) return

    setDeleting(true)

    try {
      await apiService.del(`/api/admin/${slug}/natatorios/calendar/exceptions/${deleteTarget.id}`)
      toast('Excepción desactivada.')
      setDeleteTarget(null)
      await occurrencesQuery.refetch()
    } catch (error) {
      toast(getApiError(error) || 'No se pudo desactivar la excepción.', 'error')
    } finally {
      setDeleting(false)
    }
  }

  function openAbsence(target: NatatoriosOccurrence) {
    setOccurrence(null)
    setAbsenceTarget(target)
    setAbsenceForm({ replacementUserId: '', cancelClass: false, reason: '' })
    setAbsenceError('')
  }

  async function saveAbsence() {
    if (!absenceTarget) return

    if (!absenceForm.reason.trim()) {
      setAbsenceError('El motivo es obligatorio.')
      return
    }

    setSavingAbsence(true)
    setAbsenceError('')

    try {
      await apiService.post(
        `/api/admin/${slug}/natatorios/calendar/schedules/${absenceTarget.scheduleId}/absences`,
        {
          date: absenceTarget.date,
          replacementUserId: absenceForm.replacementUserId || null,
          cancelClass: absenceForm.cancelClass,
          reason: absenceForm.reason.trim(),
        },
      )
      toast('Ausencia registrada.')
      setAbsenceTarget(null)
      await occurrencesQuery.refetch()
    } catch (error) {
      setAbsenceError(getApiError(error) || 'No se pudo registrar la ausencia.')
    } finally {
      setSavingAbsence(false)
    }
  }

  const rangeLabel =
    view === 'week'
      ? weekRangeLabel(days[0], days[6])
      : view === 'month'
        ? monthRangeLabel(anchor)
        : agendaRangeLabel(range.from, range.to)


  return (
    <div className="flex flex-col gap-4 sm:gap-5">
      <NatatoriosPageHeader
        title="Calendario"
        description="Horarios recurrentes expandidos por fecha, con cierres, cancelaciones y ausencias."
        actions={
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" className="h-10" onClick={() => occurrencesQuery.refetch()}>
              <RefreshCw className="h-4 w-4" />
              Actualizar
            </Button>
            <Button className="h-10 bg-[#3478FF] text-white hover:bg-[#2563EB]" onClick={openException}>
              <Plus className="h-4 w-4" />
              Nueva excepción
            </Button>
          </div>
        }
      />

      <Card className="p-3 sm:p-4">
        <div className="flex flex-col gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex overflow-hidden rounded-lg border border-slate-200 dark:border-slate-700">
              {([
                { key: 'week', label: 'Semana' },
                { key: 'month', label: 'Mes' },
                { key: 'agenda', label: 'Agenda' },
              ] as { key: CalendarView; label: string }[]).map((item) => (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => setView(item.key)}
                  className={cn(
                    'px-3 py-1.5 text-xs font-semibold transition',
                    view === item.key
                      ? 'bg-[#3478FF] text-white'
                      : 'bg-white text-slate-600 hover:bg-slate-50 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800',
                  )}
                >
                  {item.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => shift(-1)}
                className="rounded-lg border border-slate-200 p-1.5 text-slate-500 transition hover:bg-slate-50 dark:border-slate-700 dark:text-slate-400 dark:hover:bg-slate-800"
                aria-label="Anterior"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={goToday}
                className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-600 transition hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                Hoy
              </button>
              <button
                type="button"
                onClick={() => shift(1)}
                className="rounded-lg border border-slate-200 p-1.5 text-slate-500 transition hover:bg-slate-50 dark:border-slate-700 dark:text-slate-400 dark:hover:bg-slate-800"
                aria-label="Siguiente"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>

            <p className="text-sm font-bold capitalize text-slate-800 dark:text-slate-100">{rangeLabel}</p>

            {hasFilters && (
              <Button variant="ghost" size="sm" className="ml-auto" onClick={clearFilters}>
                <X className="h-3.5 w-3.5" />
                Limpiar filtros
              </Button>
            )}
          </div>

          {(canActivities || canInstructors || canFacilities || canLevels) && (
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
              {canActivities && (
                <RemoteCombobox
                  value={activityId}
                  onValueChange={setActivityId}
                  remoteKey={remoteLookupKey('activities', slug)}
                  fetchPage={(search, page) => remoteLookups.activities(slug, search, page)}
                  placeholder="Todas las actividades"
                  searchPlaceholder="Buscar actividad..."
                />
              )}
              {canInstructors && (
                <RemoteCombobox
                  value={instructorId}
                  onValueChange={setInstructorId}
                  remoteKey={remoteLookupKey('instructors', slug)}
                  fetchPage={(search, page) => remoteLookups.instructors(slug, search, page)}
                  placeholder="Todos los profesores"
                  searchPlaceholder="Buscar profesor..."
                />
              )}
              {canFacilities && (
                <RemoteCombobox
                  value={poolId}
                  onValueChange={(value) => {
                    setPoolId(value)
                    setSpaceId('')
                  }}
                  remoteKey={remoteLookupKey('pools', slug)}
                  fetchPage={(search, page) => remoteLookups.pools(slug, search, page)}
                  placeholder="Todas las piletas"
                  searchPlaceholder="Buscar pileta..."
                />
              )}
              {canFacilities && poolId && (
                <RemoteCombobox
                  value={spaceId}
                  onValueChange={setSpaceId}
                  remoteKey={remoteLookupKey('spaces', slug, { poolId })}
                  fetchPage={(search, page) => remoteLookups.spaces(slug, poolId, search, page)}
                  placeholder="Todos los espacios"
                  searchPlaceholder="Buscar espacio..."
                />
              )}
              {canLevels && (
                <RemoteCombobox
                  value={levelId}
                  onValueChange={setLevelId}
                  remoteKey={remoteLookupKey('levels', slug)}
                  fetchPage={(search, page) => remoteLookups.levels(slug, search, page)}
                  placeholder="Todos los niveles"
                  searchPlaceholder="Buscar nivel..."
                />
              )}
            </div>
          )}
        </div>
      </Card>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[260px_minmax(0,1fr)]">
        <div className="hidden xl:block">
          <MiniCalendar
            anchor={anchor}
            today={todayIso()}
            selectedDay={selectedDay}
            countsByDate={countsByDate}
            onSelectDay={(day) => {
              setSelectedDay(day)
              setAnchor(day)
            }}
            onShiftMonth={(next) => setAnchor(next)}
          />
        </div>

        <div className="min-w-0">
          {occurrencesQuery.isLoading ? (
            <div className="flex justify-center py-20"><Spinner /></div>
          ) : occurrencesQuery.isError ? (
            <Card className="border-red-200 bg-red-50 text-sm text-red-600 dark:border-red-900 dark:bg-red-950/30 dark:text-red-400">
              No se pudo cargar el calendario.
            </Card>
          ) : view === 'week' ? (
            <WeekView
              days={days}
              occurrences={occurrences}
              today={todayIso()}
              selectedDay={selectedDay}
              onSelectDay={setSelectedDay}
              onSelectOccurrence={setOccurrence}
            />
          ) : view === 'month' ? (
            <div className="space-y-4">
              <MonthView
                cells={cells}
                occurrences={occurrences}
                today={todayIso()}
                selectedDay={selectedDay}
                onSelectDay={(day) => {
                  setSelectedDay(day)
                  setAnchor(day)
                }}
              />
              <div className="rounded-xl border border-slate-200 bg-white p-3 dark:border-slate-700 dark:bg-slate-900/60">
                <p className="mb-2 text-xs font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                  Clases del día seleccionado
                </p>
                <AgendaView
                  occurrences={selectedDayOccurrences}
                  exceptions={selectedDayExceptions}
                  onSelectOccurrence={setOccurrence}
                />
              </div>
            </div>
          ) : (
            <AgendaView
              occurrences={occurrences}
              exceptions={exceptions}
              onSelectOccurrence={setOccurrence}
            />
          )}

          {totalOccurrences > 0 && (
            <div className="mt-3 flex flex-col items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs text-slate-500 dark:border-slate-700 dark:bg-slate-900/60 dark:text-slate-400 sm:flex-row">
              <span>
                Mostrando {occurrences.length} de {totalOccurrences} ocurrencia(s)
                {occurrences.length < totalOccurrences ? ' — hay resultados pendientes.' : '.'}
              </span>
              {occurrencesQuery.hasNextPage ? (
                <Button
                  variant="outline"
                  size="sm"
                  loading={occurrencesQuery.isFetchingNextPage}
                  onClick={() => void occurrencesQuery.fetchNextPage()}
                >
                  Cargar más ocurrencias
                </Button>
              ) : null}
            </div>
          )}
        </div>
      </div>

      <Card className="p-4 sm:p-5">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100">
            Excepciones del período
          </h3>
          <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
            {exceptions.length} registrada(s)
          </span>
        </div>

        {exceptions.length === 0 ? (
          <div className="py-6 text-center">
            <CalendarOff className="mx-auto h-7 w-7 text-slate-300 dark:text-slate-600" />
            <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
              No hay cierres, cancelaciones ni horarios especiales en este período.
            </p>
          </div>
        ) : (
          <div className="mt-3 divide-y divide-slate-100 dark:divide-slate-800">
            {exceptions.map((exception) => (
              <div key={exception.id} className="flex flex-wrap items-center gap-2 py-2.5 text-xs">
                <span className="font-bold tabular-nums text-slate-700 dark:text-slate-200">
                  {exception.date.slice(8, 10)}/{exception.date.slice(5, 7)}
                </span>
                <span className="rounded-full bg-slate-100 px-2 py-0.5 font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                  {EXCEPTION_TYPE_LABELS[exception.exceptionType]}
                </span>
                {exception.poolName && <span className="text-slate-500 dark:text-slate-400">{exception.poolName}</span>}
                {exception.spaceName && <span className="text-slate-500 dark:text-slate-400">/ {exception.spaceName}</span>}
                {exception.scheduleLabel && <span className="text-slate-500 dark:text-slate-400">{exception.scheduleLabel}</span>}
                {exception.startTime && exception.endTime && (
                  <span className="tabular-nums text-slate-500 dark:text-slate-400">
                    {scheduleTimeLabel(exception.startTime, exception.endTime)}
                  </span>
                )}
                <span className="min-w-0 flex-1 truncate text-slate-600 dark:text-slate-300">{exception.reason}</span>
                <button
                  type="button"
                  onClick={() => setDeleteTarget(exception)}
                  className="rounded-lg p-1.5 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40"
                  aria-label="Desactivar excepción"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}
      </Card>

      <OccurrenceModal
        occurrence={occurrence}
        onClose={() => setOccurrence(null)}
        onRegisterAbsence={openAbsence}
      />

      <Modal
        open={exceptionOpen}
        onClose={() => { if (!savingException) setExceptionOpen(false) }}
        ariaLabel="Nueva excepción"
        title="Nueva excepción de calendario"
        className="sm:max-w-lg"
      >
        <div className="space-y-3 px-5 py-5 sm:px-6">
          <div className="grid grid-cols-2 gap-3">
            <div className="block">
              <span className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">Fecha *</span>
              <DatePicker
                value={exceptionForm.date}
                onChange={(value) => setExceptionForm((form) => ({ ...form, date: value }))}
              />
            </div>
            <label className="block">
              <span className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">Tipo *</span>
              <Select
                value={exceptionForm.exceptionType}
                onChange={(event) => setExceptionForm((form) => ({
                  ...form,
                  exceptionType: event.target.value as NatatoriosCalendarExceptionType,
                  poolId: '',
                  spaceId: '',
                  scheduleId: '',
                  startTime: '',
                  endTime: '',
                }))}
              >
                {EXCEPTION_OPTIONS.map((option) => (
                  <option key={option} value={option}>{EXCEPTION_TYPE_LABELS[option]}</option>
                ))}
              </Select>
            </label>
          </div>

          {exceptionForm.exceptionType === 'PoolClosed' && (
            <label className="block">
              <span className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">Pileta *</span>
              <RemoteCombobox
                value={exceptionForm.poolId}
                onValueChange={(value) => setExceptionForm((form) => ({ ...form, poolId: value }))}
                remoteKey={remoteLookupKey('pools', slug, { isActive: true })}
                fetchPage={(search, page) => remoteLookups.pools(slug, search, page, { isActive: true })}
                placeholder="Seleccionar pileta…"
                searchPlaceholder="Buscar pileta..."
              />
            </label>
          )}

          {exceptionForm.exceptionType === 'SpaceClosed' && (
            <div className="grid grid-cols-2 gap-3">
              <label className="block">
                <span className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">Pileta *</span>
                <RemoteCombobox
                  value={exceptionForm.poolId}
                  onValueChange={(value) => setExceptionForm((form) => ({
                    ...form, poolId: value, spaceId: '',
                  }))}
                  remoteKey={remoteLookupKey('pools', slug, { isActive: true })}
                  fetchPage={(search, page) => remoteLookups.pools(slug, search, page, { isActive: true })}
                  placeholder="Seleccionar…"
                  searchPlaceholder="Buscar pileta..."
                />
              </label>
              <label className="block">
                <span className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">Espacio *</span>
                <RemoteCombobox
                  value={exceptionForm.spaceId}
                  onValueChange={(value) => setExceptionForm((form) => ({ ...form, spaceId: value }))}
                  remoteKey={remoteLookupKey('spaces', slug, { poolId: exceptionForm.poolId })}
                  fetchPage={(search, page) => remoteLookups.spaces(slug, exceptionForm.poolId, search, page)}
                  enabled={!!exceptionForm.poolId}
                  placeholder="Seleccionar…"
                  searchPlaceholder="Buscar espacio..."
                />
              </label>
            </div>
          )}

          {exceptionForm.exceptionType === 'CancelledClass' && (
            <label className="block">
              <span className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">Horario *</span>
              <RemoteCombobox
                value={exceptionForm.scheduleId}
                onValueChange={(value) => setExceptionForm((form) => ({ ...form, scheduleId: value }))}
                remoteKey={remoteLookupKey('schedules', slug, { isActive: true })}
                fetchPage={(search, page) => remoteLookups.schedules(slug, search, page, { isActive: true })}
                placeholder="Seleccionar horario…"
                searchPlaceholder="Buscar horario..."
              />
            </label>
          )}

          {exceptionForm.exceptionType === 'SpecialHours' && (
            <div className="grid grid-cols-2 gap-3">
              <label className="block">
                <span className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">Desde *</span>
                <Input
                  type="time"
                  value={exceptionForm.startTime}
                  onChange={(event) => setExceptionForm((form) => ({ ...form, startTime: event.target.value }))}
                />
              </label>
              <label className="block">
                <span className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">Hasta *</span>
                <Input
                  type="time"
                  value={exceptionForm.endTime}
                  onChange={(event) => setExceptionForm((form) => ({ ...form, endTime: event.target.value }))}
                />
              </label>
            </div>
          )}

          <label className="block">
            <span className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">Motivo *</span>
            <Textarea
              rows={3}
              value={exceptionForm.reason}
              onChange={(event) => setExceptionForm((form) => ({ ...form, reason: event.target.value }))}
              placeholder="Feriado, mantenimiento de pileta, capacitación del profesor…"
            />
          </label>

          <div className="flex items-center justify-end gap-2 border-t border-slate-100 pt-3 dark:border-white/[0.06]">
            <Button variant="outline" size="sm" disabled={savingException} onClick={() => setExceptionOpen(false)}>
              Cancelar
            </Button>
            <Button
              size="sm"
              loading={savingException}
              disabled={
                !exceptionForm.reason.trim() ||
                (exceptionForm.exceptionType === 'PoolClosed' && !exceptionForm.poolId) ||
                (exceptionForm.exceptionType === 'SpaceClosed' && (!exceptionForm.poolId || !exceptionForm.spaceId)) ||
                (exceptionForm.exceptionType === 'CancelledClass' && !exceptionForm.scheduleId) ||
                (exceptionForm.exceptionType === 'SpecialHours' && (!exceptionForm.startTime || !exceptionForm.endTime))
              }
              onClick={saveException}
            >
              Registrar excepción
            </Button>
          </div>
        </div>
      </Modal>

      <Modal
        open={absenceTarget !== null}
        onClose={() => { if (!savingAbsence) setAbsenceTarget(null) }}
        ariaLabel="Registrar ausencia"
        title="Registrar ausencia"
        className="sm:max-w-lg"
      >
        <div className="space-y-3 px-5 py-5 sm:px-6">
          {absenceTarget && (
            <div className="rounded-xl border border-amber-200/70 bg-amber-500/[0.06] p-3 text-xs text-amber-700 dark:border-amber-500/20 dark:text-amber-400">
              <p className="font-bold">{absenceTarget.activityName}</p>
              <p className="mt-0.5">
                {dayLabel(absenceTarget.dayOfWeek)} {absenceTarget.date.slice(8, 10)}/{absenceTarget.date.slice(5, 7)} ·{' '}
                {scheduleTimeLabel(absenceTarget.startTime, absenceTarget.endTime)} · {absenceTarget.instructorName}
              </p>
            </div>
          )}

          {canInstructors && (
            <label className="block">
              <span className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">Profesor de reemplazo</span>
              <RemoteCombobox
                value={absenceForm.replacementUserId}
                onValueChange={(value) => setAbsenceForm((form) => ({ ...form, replacementUserId: value }))}
                remoteKey={remoteLookupKey('instructors', slug, {
                  activityId: absenceTarget?.activityId,
                  isActive: true,
                })}
                fetchPage={(search, page) =>
                  remoteLookups.instructors(slug, search, page, {
                    isActive: true,
                    activityId: absenceTarget?.activityId,
                  })
                }
                enabled={!absenceForm.cancelClass}
                placeholder="Sin reemplazo"
                searchPlaceholder="Buscar profesor..."
              />
            </label>
          )}

          <label className="flex items-center gap-2 text-xs font-medium text-slate-600 dark:text-slate-300">
            <input
              type="checkbox"
              checked={absenceForm.cancelClass}
              onChange={(event) => setAbsenceForm((form) => ({
                ...form,
                cancelClass: event.target.checked,
                replacementUserId: event.target.checked ? '' : form.replacementUserId,
              }))}
              className="rounded border-slate-300 text-slate-800 focus:ring-slate-500"
            />
            Cancelar la clase (no habrá reemplazo)
          </label>

          <label className="block">
            <span className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">Motivo *</span>
            <Textarea
              rows={3}
              value={absenceForm.reason}
              onChange={(event) => setAbsenceForm((form) => ({ ...form, reason: event.target.value }))}
              placeholder="Licencia, enfermedad, capacitación…"
            />
          </label>

          {absenceError && <p className="text-xs font-medium text-red-500">{absenceError}</p>}

          <div className="flex items-center justify-end gap-2 border-t border-slate-100 pt-3 dark:border-white/[0.06]">
            <Button variant="outline" size="sm" disabled={savingAbsence} onClick={() => setAbsenceTarget(null)}>
              Cancelar
            </Button>
            <Button size="sm" loading={savingAbsence} disabled={!absenceForm.reason.trim()} onClick={saveAbsence}>
              Registrar ausencia
            </Button>
          </div>
        </div>
      </Modal>

      <ConfirmModal
        open={deleteTarget !== null}
        onClose={() => setDeleteTarget(null)}
        title="Desactivar excepción"
        message={
          deleteTarget
            ? `Se desactivará la excepción del ${deleteTarget.date.slice(8, 10)}/${deleteTarget.date.slice(5, 7)} (${EXCEPTION_TYPE_LABELS[deleteTarget.exceptionType]}). El horario recurrente no se modifica.`
            : ''
        }
        confirmText="Desactivar"
        loading={deleting}
        onConfirm={confirmDeleteException}
      />
    </div>
  )
}




