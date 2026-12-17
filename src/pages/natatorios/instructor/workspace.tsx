import { useEffect, useMemo, useState } from 'react'
import { useParams, useSearchParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { getApiError } from '@/lib/api'
import { natatoriosApi } from '@/lib/natatorios-api'
import { useToast } from '@/components/ui/toast'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { Modal } from '@/components/ui/modal'
import { Badge } from '@/components/ui/badge'
import { Spinner } from '@/components/ui/spinner'
import { EmptyState } from '@/components/ui/empty-state'
import { Pagination } from '@/components/ui/pagination'
import { NatatoriosPageHeader } from '../components/page-header'
import { NatatoriosQueryError } from '../components/query-error'
import { FieldLabel, FormError, shortDate } from '../components/finance-ui'
import { collectAllPages, collectCalendarPages, dayLabel, EXCEPTION_TYPE_LABELS, localTodayIso, OCCURRENCE_STATUS_LABELS, scheduleTimeLabel } from '../lib'
import type {
  NatatoriosAssessment,
  NatatoriosAssessmentStatus,
  NatatoriosAttendanceRosterItem,
  NatatoriosCalendarException,
  NatatoriosOccurrence,
  NatatoriosTrialBooking,
  NatatoriosTrialBookingStatus,
} from '@/types/natatorios'
import { CalendarDays, CheckCircle2, ClipboardCheck, ClipboardList, Plus, Users, XCircle } from 'lucide-react'

type Tab = 'agenda' | 'attendance' | 'assessments' | 'trials'

const ASSESSMENT_LABELS: Record<NatatoriosAssessmentStatus, string> = {
  Draft: 'Borrador',
  Submitted: 'Enviada',
  Approved: 'Aprobada',
  Rejected: 'Rechazada',
}

const TRIAL_LABELS: Record<NatatoriosTrialBookingStatus, string> = {
  Pending: 'Pendiente',
  Confirmed: 'Confirmada',
  Attended: 'Asistió',
  NoShow: 'Ausente',
  Cancelled: 'Cancelada',
  Converted: 'Convertida',
}

export function NatatoriosInstructorWorkspacePage() {
  const { companySlug } = useParams<{ companySlug: string }>()
  const slug = companySlug ?? ''
  const toast = useToast()
  const [searchParams] = useSearchParams()
  const requestedTab = searchParams.get('tab')

  const [tab, setTab] = useState<Tab>(() =>
    requestedTab === 'attendance' || requestedTab === 'assessments' || requestedTab === 'trials'
      ? requestedTab
      : 'agenda',
  )

  useEffect(() => {
    setTab(
      requestedTab === 'attendance' || requestedTab === 'assessments' || requestedTab === 'trials'
        ? requestedTab
        : 'agenda',
    )
  }, [requestedTab])
  const [date, setDate] = useState(localTodayIso())
  const [attendanceOccurrence, setAttendanceOccurrence] = useState<NatatoriosOccurrence | null>(null)
  const [attendanceDate, setAttendanceDate] = useState(localTodayIso())
  const [rosterSearchInput, setRosterSearchInput] = useState('')
  const [rosterSearch, setRosterSearch] = useState('')
  const [rosterPage, setRosterPage] = useState(1)
  type InstructorMark = {
    memberId: string
    scheduleId?: string | null
    status: 'Present' | 'Absent'
  }
  const [marksByContext, setMarksByContext] = useState<Record<string, Record<string, InstructorMark>>>({})
  const [savingAttendance, setSavingAttendance] = useState(false)

  const [assessmentOpen, setAssessmentOpen] = useState(false)
  const [assessmentOccurrence, setAssessmentOccurrence] = useState<NatatoriosOccurrence | null>(null)
  const [assessmentMemberId, setAssessmentMemberId] = useState('')
  const [assessmentDate, setAssessmentDate] = useState(localTodayIso())
  const [assessmentResult, setAssessmentResult] = useState('')
  const [assessmentLevelId, setAssessmentLevelId] = useState('')
  const [assessmentNotes, setAssessmentNotes] = useState('')
  const [assessmentItems, setAssessmentItems] = useState<{ criterionId?: string | null; criterionName: string; score: string; achieved: boolean; notes: string }[]>([])
  const [assessmentError, setAssessmentError] = useState('')
  const [savingAssessment, setSavingAssessment] = useState(false)
  const [trialBusyId, setTrialBusyId] = useState('')

  const agendaQuery = useQuery({
    queryKey: ['natatorios-instructor-agenda', slug, date],
    queryFn: () =>
      collectCalendarPages((page, pageSize) =>
        natatoriosApi.instructor.agenda(slug, {
          from: date,
          to: new Date(new Date(`${date}T00:00:00`).getTime() + 6 * 86400000).toISOString().slice(0, 10),
          page,
          pageSize,
        }),
      ),
    enabled: !!slug,
    retry: false,
  })

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setRosterSearch(rosterSearchInput)
      setRosterPage(1)
    }, 350)
    return () => window.clearTimeout(timer)
  }, [rosterSearchInput])

  const rosterContext = attendanceOccurrence
    ? { activityId: attendanceOccurrence.activityId, scheduleId: attendanceOccurrence.scheduleId }
    : null

  const rosterQuery = useQuery({
    queryKey: ['natatorios-instructor-roster', slug, attendanceDate, rosterContext?.activityId, rosterContext?.scheduleId, rosterSearch, rosterPage],
    queryFn: () =>
      natatoriosApi.instructor.attendanceRoster(slug, {
        date: attendanceDate,
        activityId: rosterContext!.activityId,
        scheduleId: rosterContext!.scheduleId,
        search: rosterSearch || undefined,
        page: rosterPage,
        pageSize: 50,
      }),
    enabled: !!slug && !!rosterContext,
    retry: false,
  })

  const rosterItems = rosterQuery.data?.members.items
  const rosterMembers = rosterItems ?? []
  const rosterContextKey = rosterContext
    ? `${attendanceDate}|${rosterContext.activityId}|${rosterContext.scheduleId}`
    : ''
  const marks = rosterContextKey ? marksByContext[rosterContextKey] ?? {} : {}

  const levelsQuery = useQuery({
    queryKey: ['natatorios-instructor-levels', slug],
    queryFn: () => natatoriosApi.instructor.levels(slug),
    enabled: !!slug && assessmentOpen,
    retry: false,
  })

  const instructorLevels = levelsQuery.data ?? []

  useEffect(() => {
    if (!rosterItems || !rosterContextKey) return
    setMarksByContext((current) => {
      const nextForContext = { ...(current[rosterContextKey] ?? {}) }
      for (const item of rosterItems) {
        if ((item.status === 'Present' || item.status === 'Absent') &&
            !nextForContext[item.enrollmentId]) {
          nextForContext[item.enrollmentId] = {
            memberId: item.memberId,
            scheduleId: item.scheduleId,
            status: item.status,
          }
        }
      }
      return { ...current, [rosterContextKey]: nextForContext }
    })
  }, [rosterItems, rosterContextKey])

  const assessmentRosterQuery = useQuery({
    queryKey: ['natatorios-instructor-assessment-roster', slug, assessmentDate, assessmentOccurrence?.activityId, assessmentOccurrence?.scheduleId],
    queryFn: () =>
      collectAllPages((page, pageSize) =>
        natatoriosApi.instructor
          .attendanceRoster(slug, {
            date: assessmentDate,
            activityId: assessmentOccurrence!.activityId,
            scheduleId: assessmentOccurrence!.scheduleId,
            page,
            pageSize,
          })
          .then((result) => result.members),
      ),
    enabled: !!slug && !!assessmentOccurrence,
    retry: false,
  })

  const criteriaQuery = useQuery({
    queryKey: ['natatorios-instructor-criteria', slug, assessmentOccurrence?.activityId],
    queryFn: () => natatoriosApi.instructor.assessmentCriteria(slug, assessmentOccurrence?.activityId),
    enabled: !!slug && !!assessmentOccurrence,
    retry: false,
  })

  const assessmentsQuery = useQuery({
    queryKey: ['natatorios-instructor-assessments', slug],
    queryFn: () => natatoriosApi.instructor.assessments(slug, { page: 1, pageSize: 50 }),
    enabled: !!slug && tab === 'assessments',
    retry: false,
  })

  const trialsQuery = useQuery({
    queryKey: ['natatorios-instructor-trials', slug],
    queryFn: () => natatoriosApi.instructor.trialClasses(slug, { page: 1, pageSize: 50 }),
    enabled: !!slug && tab === 'trials',
    retry: false,
  })

  const agenda = agendaQuery.data
  const occurrences = useMemo(() => agenda?.occurrences ?? [], [agenda?.occurrences])
  const exceptions = useMemo(() => agenda?.exceptions ?? [], [agenda?.exceptions])
  const assessments = assessmentsQuery.data?.items ?? []
  const trials = trialsQuery.data?.items ?? []
  const assessmentRoster = assessmentRosterQuery.data ?? []

  const uniqueOccurrences = useMemo(() => {
    const map = new Map<string, NatatoriosOccurrence>()
    for (const item of occurrences) map.set(`${item.activityId}:${item.scheduleId}:${item.date}`, item)
    return Array.from(map.values())
  }, [occurrences])

  function openAttendance(occurrence: NatatoriosOccurrence) {
    setAttendanceOccurrence(occurrence)
    setAttendanceDate(occurrence.date)
    setRosterPage(1)
    setRosterSearch('')
    setRosterSearchInput('')
    setTab('attendance')
  }

  function setMark(item: NatatoriosAttendanceRosterItem, status: 'Present' | 'Absent') {
    if (!rosterContextKey) return
    setMarksByContext((current) => ({
      ...current,
      [rosterContextKey]: {
        ...(current[rosterContextKey] ?? {}),
        [item.enrollmentId]: {
          memberId: item.memberId,
          scheduleId: item.scheduleId,
          status,
        },
      },
    }))
  }

  async function saveAttendance() {
    if (!attendanceOccurrence) return
    const items = Object.entries(marks).map(([enrollmentId, mark]) => ({
      memberId: mark.memberId,
      enrollmentId,
      scheduleId: mark.scheduleId,
      status: mark.status,
    }))
    if (items.length === 0) {
      toast('Marcá al menos un socio.', 'error')
      return
    }
    setSavingAttendance(true)
    try {
      await natatoriosApi.instructor.saveAttendance(slug, {
        date: attendanceDate,
        activityId: attendanceOccurrence.activityId,
        scheduleId: attendanceOccurrence.scheduleId,
        items,
      })
      toast('Asistencias guardadas.')
      await rosterQuery.refetch()
    } catch (error) {
      toast(getApiError(error) || 'No se pudieron guardar las asistencias.', 'error')
    } finally {
      setSavingAttendance(false)
    }
  }

  function openAssessment(occurrence: NatatoriosOccurrence) {
    setAssessmentOccurrence(occurrence)
    setAssessmentDate(occurrence.date)
    setAssessmentMemberId('')
    setAssessmentResult('')
    setAssessmentLevelId('')
    setAssessmentNotes('')
    setAssessmentItems([])
    setAssessmentError('')
    setAssessmentOpen(true)
  }

  useEffect(() => {
    if (!assessmentOpen || !criteriaQuery.data) return
    setAssessmentItems(criteriaQuery.data.map((criterion) => ({
      criterionId: criterion.id,
      criterionName: criterion.name,
      score: '',
      achieved: false,
      notes: '',
    })))
  }, [assessmentOpen, criteriaQuery.data])

  async function saveAssessment(submit: boolean) {
    if (!assessmentOccurrence || !assessmentMemberId) {
      setAssessmentError('Seleccioná un socio.')
      return
    }
    setSavingAssessment(true)
    setAssessmentError('')
    try {
      await natatoriosApi.instructor.createAssessment(slug, {
        memberId: assessmentMemberId,
        activityId: assessmentOccurrence.activityId,
        enrollmentId: assessmentRoster.find((item) => item.memberId === assessmentMemberId)?.enrollmentId ?? null,
        assessmentDate,
        generalResult: assessmentResult.trim() || null,
        recommendedLevelId: assessmentLevelId || null,
        notes: assessmentNotes.trim() || null,
        submit,
        items: assessmentItems.filter((item) => item.criterionName.trim()).map((item) => ({
          criterionId: item.criterionId ?? null,
          criterionName: item.criterionName,
          score: item.score.trim() ? Number(item.score) : null,
          achieved: item.achieved,
          notes: item.notes.trim() || null,
        })),
      })
      toast(submit ? 'Evaluación enviada.' : 'Borrador guardado.')
      setAssessmentOpen(false)
      await assessmentsQuery.refetch()
    } catch (error) {
      setAssessmentError(getApiError(error) || 'No se pudo guardar la evaluación.')
    } finally {
      setSavingAssessment(false)
    }
  }

  async function trialAttendance(booking: NatatoriosTrialBooking, attended: boolean) {
    setTrialBusyId(booking.id)
    try {
      await natatoriosApi.instructor.trialAttendance(slug, booking.id, attended)
      toast(attended ? 'Asistencia registrada.' : 'Ausencia registrada.')
      await trialsQuery.refetch()
    } catch (error) {
      toast(getApiError(error) || 'No se pudo registrar la asistencia.', 'error')
    } finally {
      setTrialBusyId('')
    }
  }

  return (
    <div className="flex flex-col gap-4 sm:gap-5">
      <NatatoriosPageHeader title="Panel de profesor" description="Agenda, asistencias, evaluaciones y clases de prueba asignadas." />

      <div className="flex flex-wrap gap-2 rounded-xl border border-slate-200 bg-white p-1.5 dark:border-slate-700 dark:bg-slate-900/60">
        {([
          ['agenda', 'Mi agenda', <CalendarDays key="a" className="h-4 w-4" />],
          ['attendance', 'Asistencias', <ClipboardList key="b" className="h-4 w-4" />],
          ['assessments', 'Evaluaciones', <ClipboardCheck key="c" className="h-4 w-4" />],
          ['trials', 'Clases de prueba', <Users key="d" className="h-4 w-4" />],
        ] as const).map(([value, label, icon]) => (
          <button key={value} type="button" onClick={() => setTab(value)} className={`flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-bold transition ${tab === value ? 'bg-[#3478FF] text-white' : 'text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800'}`}>
            {icon} {label}
          </button>
        ))}
      </div>

      {tab === 'agenda' && (
        <>
          <Card className="p-4 sm:p-5">
            <div className="max-w-xs"><FieldLabel>Desde</FieldLabel><Input type="date" value={date} onChange={(event) => setDate(event.target.value)} /></div>
          </Card>
          {agendaQuery.isError ? <NatatoriosQueryError error={agendaQuery.error} fallback="No se pudo cargar la agenda." onRetry={() => void agendaQuery.refetch()} /> : agendaQuery.isLoading ? <div className="flex justify-center py-16"><Spinner /></div> : occurrences.length === 0 ? (
            <Card><EmptyState icon={<CalendarDays className="h-10 w-10 text-slate-400" />} title="Sin clases asignadas" description="No hay horarios para el rango seleccionado." /></Card>
          ) : (
            <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
              {uniqueOccurrences.map((occurrence) => (
                <Card key={`${occurrence.activityId}-${occurrence.scheduleId}-${occurrence.date}`} className="p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-bold text-slate-900 dark:text-white">{occurrence.activityName}</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">{shortDate(occurrence.date)} · {dayLabel(occurrence.dayOfWeek)} · {scheduleTimeLabel(occurrence.startTime, occurrence.endTime)}</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">{occurrence.levelName || 'Sin nivel'} · {occurrence.poolName || 'Sin pileta'}</p>
                    </div>
                    <Badge variant={occurrence.status === 'Cancelled' || occurrence.status === 'AbsentCancelled' ? 'danger' : 'success'}>
                      {OCCURRENCE_STATUS_LABELS[occurrence.status] ?? occurrence.status}
                    </Badge>
                  </div>
                  <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">{occurrence.occupied ?? 0}/{occurrence.capacity ?? 'sin cupo'} ocupados</p>
                  <div className="mt-3 flex flex-wrap justify-end gap-2">
                    <Button variant="outline" size="sm" onClick={() => openAttendance(occurrence)}><ClipboardList className="h-4 w-4" /> Asistencia</Button>
                    <Button className="bg-[#3478FF] text-white hover:bg-[#2563EB]" size="sm" onClick={() => openAssessment(occurrence)}><Plus className="h-4 w-4" /> Evaluar</Button>
                  </div>
                </Card>
              ))}
            </div>
          )}
          {exceptions.length > 0 && (
            <Card className="p-4">
              <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100">Novedades del período</h3>
              <div className="mt-2 space-y-1">
                {exceptions.map((exception: NatatoriosCalendarException) => (
                  <p key={exception.id} className="text-xs text-slate-500 dark:text-slate-400">
                    {shortDate(exception.date)} · {EXCEPTION_TYPE_LABELS[exception.exceptionType] ?? exception.exceptionType} · {exception.reason}
                  </p>
                ))}
              </div>
            </Card>
          )}
        </>
      )}

      {tab === 'attendance' && (
        <Card className="p-4 sm:p-5">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <FieldLabel>Fecha</FieldLabel>
              <Input type="date" value={attendanceDate} onChange={(event) => { setAttendanceDate(event.target.value); setRosterPage(1); setRosterSearch(''); setRosterSearchInput('') }} />
            </div>
            <div>
              <FieldLabel>Clase</FieldLabel>
              <Select value={attendanceOccurrence ? `${attendanceOccurrence.activityId}:${attendanceOccurrence.scheduleId}` : ''} onChange={(event) => {
                const [activityId, scheduleId] = event.target.value.split(':')
                const found = uniqueOccurrences.find((item) => item.activityId === activityId && item.scheduleId === scheduleId)
                if (found) {
                  setAttendanceOccurrence(found)
                  setRosterPage(1)
                  setRosterSearch('')
                  setRosterSearchInput('')
                }
              }}>
                <option value="">Seleccionar clase</option>
                {uniqueOccurrences.map((item) => <option key={`${item.activityId}:${item.scheduleId}`} value={`${item.activityId}:${item.scheduleId}`}>{item.activityName} · {scheduleTimeLabel(item.startTime, item.endTime)}</option>)}
              </Select>
            </div>
            <div><FieldLabel>Buscar socio</FieldLabel><Input value={rosterSearchInput} onChange={(event) => setRosterSearchInput(event.target.value)} /></div>
          </div>
          <div className="mt-4 flex justify-end">
            <Button className="bg-[#3478FF] text-white hover:bg-[#2563EB]" loading={savingAttendance} onClick={saveAttendance} disabled={!rosterContext}>Guardar asistencias</Button>
          </div>
          {!rosterContext ? <p className="py-8 text-center text-sm text-slate-400">Seleccioná una clase para cargar el roster.</p> : rosterQuery.isLoading ? <div className="flex justify-center py-12"><Spinner /></div> : rosterQuery.isError ? (
            <div className="py-8 text-center">
              <p className="text-sm font-medium text-red-600 dark:text-red-400">
                {getApiError(rosterQuery.error) || 'No se pudo cargar el roster.'}
              </p>
              <Button variant="outline" size="sm" className="mt-3" onClick={() => void rosterQuery.refetch()}>Reintentar</Button>
            </div>
          ) : rosterMembers.length === 0 ? <EmptyState icon={<ClipboardList className="h-10 w-10 text-slate-400" />} title="Sin socios" description="No hay inscriptos vigentes para esta clase." /> : (
            <div className="mt-3 divide-y divide-slate-100 dark:divide-slate-800">
              {rosterMembers.map((item) => (
                <div key={item.enrollmentId} className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between">
                  <div><p className="text-sm font-semibold text-slate-800 dark:text-slate-100">{item.memberFullName}</p><p className="text-xs text-slate-400">DNI {item.memberDni}</p></div>
                  <div className="flex gap-1.5">
                    <Button size="sm" variant={marks[item.enrollmentId]?.status === 'Present' ? 'default' : 'outline'} className={marks[item.enrollmentId]?.status === 'Present' ? 'bg-emerald-600 text-white' : ''} onClick={() => setMark(item, 'Present')}>Presente</Button>
                    <Button size="sm" variant={marks[item.enrollmentId]?.status === 'Absent' ? 'default' : 'outline'} className={marks[item.enrollmentId]?.status === 'Absent' ? 'bg-rose-600 text-white' : ''} onClick={() => setMark(item, 'Absent')}>Ausente</Button>
                  </div>
                </div>
              ))}
              <div className="pt-3"><Pagination page={rosterPage} pageSize={50} totalCount={rosterQuery.data?.members.totalCount ?? 0} onPageChange={setRosterPage} loading={rosterQuery.isFetching} /></div>
            </div>
          )}
        </Card>
      )}

      {tab === 'assessments' && (
        <Card className="overflow-hidden p-0">
          {assessmentsQuery.isError ? <NatatoriosQueryError error={assessmentsQuery.error} fallback="No se pudieron cargar las evaluaciones." onRetry={() => void assessmentsQuery.refetch()} /> : assessmentsQuery.isLoading ? <div className="flex justify-center py-16"><Spinner /></div> : assessments.length === 0 ? <EmptyState icon={<ClipboardCheck className="h-10 w-10 text-slate-400" />} title="Sin evaluaciones" description="Tus evaluaciones aparecerán acá." /> : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {assessments.map((assessment: NatatoriosAssessment) => (
                <div key={assessment.id} className="flex flex-col gap-2 p-4 sm:flex-row sm:items-center sm:justify-between">
                  <div><p className="font-semibold text-slate-800 dark:text-slate-100">{assessment.memberFullName}</p><p className="text-xs text-slate-500 dark:text-slate-400">{assessment.activityName} · {shortDate(assessment.assessmentDate)} · Nivel sugerido: {assessment.recommendedLevelName || '-'}</p></div>
                  <Badge variant={assessment.status === 'Approved' ? 'success' : assessment.status === 'Rejected' ? 'danger' : 'warning'}>{ASSESSMENT_LABELS[assessment.status]}</Badge>
                </div>
              ))}
            </div>
          )}
        </Card>
      )}

      {tab === 'trials' && (
        <Card className="overflow-hidden p-0">
          {trialsQuery.isError ? <NatatoriosQueryError error={trialsQuery.error} fallback="No se pudieron cargar las clases de prueba." onRetry={() => void trialsQuery.refetch()} /> : trialsQuery.isLoading ? <div className="flex justify-center py-16"><Spinner /></div> : trials.length === 0 ? <EmptyState icon={<Users className="h-10 w-10 text-slate-400" />} title="Sin clases de prueba" description="Las pruebas asignadas aparecerán acá." /> : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {trials.map((booking) => (
                <div key={booking.id} className="flex flex-col gap-2 p-4 sm:flex-row sm:items-center sm:justify-between">
                  <div><p className="font-semibold text-slate-800 dark:text-slate-100">{booking.prospectFullName}</p><p className="text-xs text-slate-500 dark:text-slate-400">{booking.activityName} · {shortDate(booking.trialDate)} · {scheduleTimeLabel(booking.startTime, booking.endTime)}</p></div>
                  <div className="flex items-center gap-2">
                    <Badge variant={booking.status === 'Confirmed' ? 'success' : 'warning'}>{TRIAL_LABELS[booking.status]}</Badge>
                    {booking.status === 'Confirmed' && (
                      <>
                        <Button variant="ghost" size="sm" loading={trialBusyId === booking.id} disabled={!!trialBusyId} onClick={() => trialAttendance(booking, true)}><CheckCircle2 className="h-4 w-4" /> Asistió</Button>
                        <Button variant="ghost" size="sm" disabled={!!trialBusyId} onClick={() => trialAttendance(booking, false)}><XCircle className="h-4 w-4" /> Ausente</Button>
                      </>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      )}

      <Modal open={assessmentOpen} onClose={() => setAssessmentOpen(false)} title="Nueva evaluación" description={assessmentOccurrence ? `${assessmentOccurrence.activityName} · ${shortDate(assessmentDate)}` : undefined} className="sm:max-w-2xl">
        <div className="space-y-3 p-5 sm:p-6">
          {assessmentError && <FormError message={assessmentError} />}
          <div>
            <FieldLabel required>Socio</FieldLabel>
            {assessmentRosterQuery.isError ? (
              <FormError message={getApiError(assessmentRosterQuery.error) || 'No se pudo cargar el roster de la clase.'} />
            ) : assessmentRosterQuery.isLoading ? (
              <div className="flex justify-center py-6"><Spinner /></div>
            ) : (
              <Select value={assessmentMemberId} onChange={(event) => setAssessmentMemberId(event.target.value)}>
                <option value="">Seleccionar socio</option>
                {assessmentRoster.map((item) => <option key={item.enrollmentId} value={item.memberId}>{item.memberFullName} · DNI {item.memberDni}</option>)}
              </Select>
            )}
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div><FieldLabel>Fecha</FieldLabel><Input type="date" value={assessmentDate} onChange={(event) => setAssessmentDate(event.target.value)} /></div>
            <div>
              <FieldLabel>Nivel recomendado</FieldLabel>
              <Select value={assessmentLevelId} onChange={(event) => setAssessmentLevelId(event.target.value)}>
                <option value="">Sin recomendación</option>
                {instructorLevels.filter((level) => level.isActive).map((level) => (
                  <option key={level.id} value={level.id}>{level.name}</option>
                ))}
              </Select>
            </div>
          </div>
          <div><FieldLabel>Resultado general</FieldLabel><Input value={assessmentResult} onChange={(event) => setAssessmentResult(event.target.value)} /></div>
          <div><FieldLabel>Observaciones</FieldLabel><Textarea rows={2} value={assessmentNotes} onChange={(event) => setAssessmentNotes(event.target.value)} /></div>
          {assessmentItems.length > 0 && (
            <div className="space-y-2">
              {assessmentItems.map((item, index) => (
                <div key={`${item.criterionId}-${index}`} className="grid grid-cols-1 gap-2 rounded-xl border border-slate-200 p-3 dark:border-slate-800 sm:grid-cols-[1fr_90px_100px]">
                  <p className="text-xs font-semibold text-slate-700 dark:text-slate-200">{item.criterionName}</p>
                  <Input type="number" min="0" max="10" placeholder="Puntaje" value={item.score} onChange={(event) => { const copy = [...assessmentItems]; copy[index] = { ...item, score: event.target.value }; setAssessmentItems(copy) }} />
                  <label className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300"><input type="checkbox" checked={item.achieved} onChange={(event) => { const copy = [...assessmentItems]; copy[index] = { ...item, achieved: event.target.checked }; setAssessmentItems(copy) }} /> Logrado</label>
                </div>
              ))}
            </div>
          )}
        </div>
        <div className="flex flex-col-reverse gap-2 border-t border-slate-200 px-5 py-4 dark:border-slate-800 sm:flex-row sm:justify-end">
          <Button variant="outline" onClick={() => setAssessmentOpen(false)}>Cancelar</Button>
          <Button variant="outline" loading={savingAssessment} onClick={() => saveAssessment(false)}>Guardar borrador</Button>
          <Button className="bg-[#3478FF] text-white hover:bg-[#2563EB]" loading={savingAssessment} onClick={() => saveAssessment(true)}>Enviar</Button>
        </div>
      </Modal>
    </div>
  )
}
