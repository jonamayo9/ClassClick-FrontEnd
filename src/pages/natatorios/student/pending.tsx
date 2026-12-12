import { useEffect, useMemo, useState } from 'react'
import { useParams, useSearchParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { getApiError } from '@/lib/api'
import { natatoriosApi } from '@/lib/natatorios-api'
import { useToast } from '@/components/ui/toast'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { DatePicker } from '@/components/ui/date-picker'
import { Textarea } from '@/components/ui/textarea'
import { Select } from '@/components/ui/select'
import { Modal } from '@/components/ui/modal'
import { Spinner } from '@/components/ui/spinner'
import { EmptyState } from '@/components/ui/empty-state'
import { Badge } from '@/components/ui/badge'
import { Pagination } from '@/components/ui/pagination'
import { NatatoriosPageHeader } from '../components/page-header'
import { NatatoriosCarnetCard } from '../components/carnet-card'
import { dayLabel, freeSwimReservationStatusLabel, localTodayIso, localizeDayNames, scheduleTimeLabel, timeLabel } from '../lib'
import {
  FieldLabel,
  FormError,
  NatatoriosKpiCard,
  SectionTabs,
  StatusBadge,
  chargeStatusLabel,
  dateTime,
  memberStatusLabel,
  money,
  paymentMethodLabel,
  paymentStatusLabel,
  shortDate,
} from '../components/finance-ui'
import type {
  NatatoriosPortalActivity,
  NatatoriosPortalAttendance,
  NatatoriosPortalDashboard,
  NatatoriosPortalRecovery,
  NatatoriosPortalSchedule,
  NatatoriosPaymentSubmission,
  NatatoriosPaymentSubmissionStatus,
} from '@/types/natatorios'
import {
  CalendarDays,
  ClipboardList,
  CreditCard,
  Download,
  FileText,
  RotateCcw,
  Upload,
  Waves,
} from 'lucide-react'

type PortalTab = 'home' | 'activities' | 'plan' | 'schedules' | 'grid' | 'free-swim' | 'reservations' | 'charges' | 'payments' | 'attendance' | 'levels' | 'recoveries' | 'credential' | 'profile'

const TABS: { value: PortalTab; label: string }[] = [
  { value: 'home', label: 'Inicio' },
  { value: 'plan', label: 'Mi plan' },
  { value: 'activities', label: 'Actividades' },
  { value: 'schedules', label: 'Horarios' },
  { value: 'grid', label: 'Grilla' },
  { value: 'free-swim', label: 'Natación libre' },
  { value: 'charges', label: 'Cuotas' },
  { value: 'payments', label: 'Pagos' },
  { value: 'attendance', label: 'Asistencias' },
  { value: 'levels', label: 'Niveles' },
  { value: 'recoveries', label: 'Recuperaciones' },
  { value: 'credential', label: 'Credencial' },
  { value: 'profile', label: 'Perfil' },
]

const SUBMISSION_LABEL: Record<NatatoriosPaymentSubmissionStatus, string> = {
  PendingReview: 'Pendiente de revisión',
  Approved: 'Aprobada',
  Rejected: 'Rechazada',
}

const SUBMISSION_TONE: Record<NatatoriosPaymentSubmissionStatus, 'warning' | 'success' | 'danger'> = {
  PendingReview: 'warning',
  Approved: 'success',
  Rejected: 'danger',
}

export function NatatoriosStudentPendingPage() {
  const { companySlug } = useParams<{ companySlug: string }>()
  const slug = companySlug ?? ''
  const toast = useToast()

  const [searchParams, setSearchParams] = useSearchParams()
  const requestedTab = searchParams.get('tab') as PortalTab | null
  const [tab, setTabState] = useState<PortalTab>(requestedTab ?? 'home')

  function setTab(next: PortalTab) {
    setTabState(next)
    const params = new URLSearchParams(searchParams)
    params.set('tab', next)
    setSearchParams(params, { replace: true })
  }

  useEffect(() => {
    const fromUrl = searchParams.get('tab') as PortalTab | null
    if (fromUrl && fromUrl !== tab) setTabState(fromUrl)
  }, [searchParams, tab])
  const [selectedMemberId, setSelectedMemberId] = useState('')
  const [chargeDetailId, setChargeDetailId] = useState('')
  const [paymentDetailId, setPaymentDetailId] = useState('')
  const [chargePage, setChargePage] = useState(1)
  const [paymentPage, setPaymentPage] = useState(1)
  const [attendancePage, setAttendancePage] = useState(1)
  const [recoveryPage, setRecoveryPage] = useState(1)
  const [submissionPage, setSubmissionPage] = useState(1)
  const [pageSize, setPageSize] = useState(20)

  const [submissionOpen, setSubmissionOpen] = useState(false)
  const [selectedCharges, setSelectedCharges] = useState<string[]>([])
  const [declaredAmount, setDeclaredAmount] = useState('')
  const [submissionNotes, setSubmissionNotes] = useState('')
  const [proofFile, setProofFile] = useState<File | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [submissionError, setSubmissionError] = useState('')
  const [operationKey, setOperationKey] = useState('')
  const [recoveryOpen, setRecoveryOpen] = useState(false)
  const [recoveryEnrollmentId, setRecoveryEnrollmentId] = useState('')
  const [recoveryScheduleId, setRecoveryScheduleId] = useState('')
  const [recoveryDate, setRecoveryDate] = useState(localTodayIso())
  const [recoveryReason, setRecoveryReason] = useState('')
  const [recoveryNotes, setRecoveryNotes] = useState('')
  const [recoveryBusy, setRecoveryBusy] = useState(false)
  const [recoveryError, setRecoveryError] = useState('')
  const [freeSwimDate, setFreeSwimDate] = useState(localTodayIso())
  const [gridDay, setGridDay] = useState('Tuesday')
  const [freeSwimBusyId, setFreeSwimBusyId] = useState('')

  const profileQuery = useQuery({
    queryKey: ['natatorios-portal-me', slug],
    queryFn: () => natatoriosApi.portal.me(slug),
    enabled: !!slug,
    retry: false,
  })

  const profile = profileQuery.data

  useEffect(() => {
    if (!profile) return
    if (selectedMemberId && profile.members.some((member) => member.memberId === selectedMemberId)) return
    const initial = profile.memberId ?? profile.members[0]?.memberId ?? ''
    setSelectedMemberId(initial)
  }, [profile, selectedMemberId])

  useEffect(() => {
    setOperationKey('')
  }, [selectedMemberId, tab])

  const dashboardQuery = useQuery({
    queryKey: ['natatorios-portal-dashboard', slug, selectedMemberId],
    queryFn: () => natatoriosApi.portal.dashboard(slug, selectedMemberId),
    enabled: !!slug && !!selectedMemberId,
    retry: false,
  })

  const chargesQuery = useQuery({
    queryKey: ['natatorios-portal-charges', slug, selectedMemberId, chargePage, pageSize],
    queryFn: () => natatoriosApi.portal.charges(slug, selectedMemberId, { page: chargePage, pageSize }),
    enabled: !!slug && !!selectedMemberId && tab === 'charges',
    retry: false,
  })

  const chargeDetailQuery = useQuery({
    queryKey: ['natatorios-portal-charge-detail', slug, selectedMemberId, chargeDetailId],
    queryFn: () => natatoriosApi.portal.chargeDetail(slug, selectedMemberId, chargeDetailId),
    enabled: !!slug && !!selectedMemberId && !!chargeDetailId,
    retry: false,
  })

  const paymentsQuery = useQuery({
    queryKey: ['natatorios-portal-payments', slug, selectedMemberId, paymentPage, pageSize],
    queryFn: () => natatoriosApi.portal.payments(slug, selectedMemberId, { page: paymentPage, pageSize }),
    enabled: !!slug && !!selectedMemberId && tab === 'payments',
    retry: false,
  })

  const paymentDetailQuery = useQuery({
    queryKey: ['natatorios-portal-payment-detail', slug, selectedMemberId, paymentDetailId],
    queryFn: () => natatoriosApi.portal.paymentDetail(slug, selectedMemberId, paymentDetailId),
    enabled: !!slug && !!selectedMemberId && !!paymentDetailId,
    retry: false,
  })

  const attendanceQuery = useQuery({
    queryKey: ['natatorios-portal-attendance', slug, selectedMemberId, attendancePage, pageSize],
    queryFn: () => natatoriosApi.portal.attendance(slug, selectedMemberId, { page: attendancePage, pageSize }),
    enabled: !!slug && !!selectedMemberId && tab === 'attendance',
    retry: false,
  })

  const recoveriesQuery = useQuery({
    queryKey: ['natatorios-portal-recoveries', slug, selectedMemberId, recoveryPage, pageSize],
    queryFn: () => natatoriosApi.portal.recoveries(slug, selectedMemberId, { page: recoveryPage, pageSize }),
    enabled: !!slug && !!selectedMemberId && tab === 'recoveries',
    retry: false,
  })

  const freeSwimQuery = useQuery({
    queryKey: ['natatorios-portal-free-swim', slug, selectedMemberId, freeSwimDate],
    queryFn: () => natatoriosApi.portal.freeSwimAvailability(slug, selectedMemberId, { date: freeSwimDate }),
    enabled: !!slug && !!selectedMemberId && tab === 'free-swim',
    retry: false,
  })

  const planQuery = useQuery({
    queryKey: ['natatorios-portal-plan', slug, selectedMemberId],
    queryFn: () => natatoriosApi.portal.plan(slug, selectedMemberId),
    enabled: !!slug && !!selectedMemberId && tab === 'plan',
    retry: false,
  })

  const levelsQuery = useQuery({
    queryKey: ['natatorios-portal-levels', slug, selectedMemberId],
    queryFn: () => natatoriosApi.portal.levels(slug, selectedMemberId),
    enabled: !!slug && !!selectedMemberId && tab === 'levels',
    retry: false,
  })

  const gridQuery = useQuery({
    queryKey: ['natatorios-portal-grid', slug, gridDay],
    queryFn: () => natatoriosApi.portal.grid(slug, gridDay),
    enabled: !!slug && tab === 'grid',
    retry: false,
  })

  const reservationsQuery = useQuery({
    queryKey: ['natatorios-portal-reservations', slug, selectedMemberId],
    queryFn: () => natatoriosApi.portal.reservations(slug, selectedMemberId),
    enabled: !!slug && !!selectedMemberId && tab === 'reservations',
    retry: false,
  })

  const submissionsQuery = useQuery({
    queryKey: ['natatorios-portal-submissions', slug, submissionPage, pageSize],
    queryFn: () => natatoriosApi.portal.submissions(slug, { page: submissionPage, pageSize }),
    enabled: !!slug && (tab === 'charges' || tab === 'payments'),
    retry: false,
  })

  const carnetQuery = useQuery({
    queryKey: ['natatorios-portal-carnet', slug, selectedMemberId],
    queryFn: () => natatoriosApi.portal.carnet(slug, selectedMemberId),
    enabled: !!slug && !!selectedMemberId && tab === 'credential',
    retry: false,
    refetchInterval: tab === 'credential' ? 240_000 : false,
  })

  const eligibleQuery = useQuery({
    queryKey: ['natatorios-portal-eligible', slug, profile?.members.map((member) => member.memberId).join(',')],
    queryFn: () => natatoriosApi.portal.eligibleCharges(slug, profile?.members.map((member) => member.memberId) ?? []),
    enabled: !!slug && submissionOpen,
    retry: false,
  })

  const bankQuery = useQuery({
    queryKey: ['natatorios-portal-bank', slug],
    queryFn: () => natatoriosApi.portal.bankInfo(slug),
    enabled: !!slug && submissionOpen,
    retry: false,
  })

  const dashboard = dashboardQuery.data
  const selectedMember = profile?.members.find((member) => member.memberId === selectedMemberId)
  const eligibleCharges = useMemo(() => eligibleQuery.data ?? [], [eligibleQuery.data])
  const selectedTotal = useMemo(
    () => eligibleCharges.filter((charge) => selectedCharges.includes(charge.chargeId))
      .reduce((sum, charge) => sum + charge.outstandingAmount, 0),
    [eligibleCharges, selectedCharges],
  )

  function openSubmission() {
    setSubmissionOpen(true)
    setSelectedCharges([])
    setDeclaredAmount('')
    setSubmissionNotes('')
    setProofFile(null)
    setSubmissionError('')
    setOperationKey(crypto.randomUUID())
  }

  function toggleCharge(chargeId: string) {
    setSelectedCharges((current) => {
      const next = current.includes(chargeId)
        ? current.filter((id) => id !== chargeId)
        : [...current, chargeId]

      const total = eligibleCharges
        .filter((charge) => next.includes(charge.chargeId))
        .reduce((sum, charge) => sum + charge.outstandingAmount, 0)

      setDeclaredAmount(total > 0 ? String(total) : '')
      return next
    })
  }

  async function submitProof() {
    if (selectedCharges.length === 0) return setSubmissionError('Seleccioná al menos una cuota.')
    if (!proofFile) return setSubmissionError('Adjuntá el comprobante.')
    const amount = Number(declaredAmount)
    if (!Number.isFinite(amount) || amount <= 0) return setSubmissionError('Indicá el importe transferido.')

    const formData = new FormData()
    selectedCharges.forEach((id) => formData.append('ChargeIds', id))
    formData.append('DeclaredAmount', String(amount))
    formData.append('IdempotencyKey', operationKey)
    if (submissionNotes.trim()) formData.append('Notes', submissionNotes.trim())
    formData.append('proof', proofFile)

    setSubmitting(true)
    setSubmissionError('')
    try {
      await natatoriosApi.portal.createSubmission(slug, formData)
      toast('Solicitud enviada. Queda pendiente de revisión administrativa.')
      setSubmissionOpen(false)
      await Promise.all([
        submissionsQuery.refetch(),
        chargesQuery.refetch(),
        dashboardQuery.refetch(),
      ])
    } catch (error) {
      setSubmissionError(getApiError(error) || 'No se pudo enviar el comprobante.')
    } finally {
      setSubmitting(false)
    }
  }

  const recoveryActivities = dashboard?.activities ?? []
  const selectedRecoveryActivity = recoveryActivities.find(
    (activity) => activity.enrollmentId === recoveryEnrollmentId,
  )

  function openRecovery() {
    const first = recoveryActivities[0]
    setRecoveryEnrollmentId(first?.enrollmentId ?? '')
    setRecoveryScheduleId(first?.schedules[0]?.scheduleId ?? '')
    setRecoveryDate(localTodayIso())
    setRecoveryReason('')
    setRecoveryNotes('')
    setRecoveryError('')
    setRecoveryOpen(true)
  }

  async function reserveFreeSwim(slot: import('@/types/natatorios').NatatoriosFreeSwimAvailability) {
    if (!slot.isAvailable || slot.available <= 0) return
    setFreeSwimBusyId(slot.scheduleId)
    try {
      await natatoriosApi.portal.requestFreeSwim(slug, selectedMemberId, {
        activityId: slot.activityId,
        scheduleId: slot.scheduleId,
        reservationDate: freeSwimDate,
        seats: 1,
      })
      toast('Reserva de natación libre confirmada.')
      await Promise.all([freeSwimQuery.refetch(), dashboardQuery.refetch()])
    } catch (error) {
      toast(getApiError(error) || 'No se pudo reservar natación libre.', 'error')
    } finally {
      setFreeSwimBusyId('')
    }
  }

  async function submitRecovery() {
    if (!recoveryEnrollmentId || !recoveryReason.trim()) {
      setRecoveryError('Seleccioná una actividad e indicá el motivo.')
      return
    }

    setRecoveryBusy(true)
    setRecoveryError('')
    try {
      await natatoriosApi.portal.requestRecovery(slug, selectedMemberId, {
        originalEnrollmentId: recoveryEnrollmentId,
        originalScheduleId: recoveryScheduleId || null,
        originalDate: recoveryDate,
        reason: recoveryReason.trim(),
        notes: recoveryNotes.trim() || null,
      })
      setRecoveryOpen(false)
      toast('Solicitud de recuperación enviada. Queda pendiente de aprobación.')
      await Promise.all([recoveriesQuery.refetch(), dashboardQuery.refetch()])
    } catch (error) {
      setRecoveryError(getApiError(error) || 'No se pudo solicitar la recuperación.')
    } finally {
      setRecoveryBusy(false)
    }
  }

  if (profileQuery.isLoading) {
    return <div className="flex justify-center py-20"><Spinner /></div>
  }

  if (profileQuery.isError || !profile) {
    return (
      <div className="p-4">
        <EmptyState
          icon={<Waves className="h-10 w-10 text-slate-400" />}
          title="No se pudo abrir el portal"
          description={getApiError(profileQuery.error) || 'Verificá tu acceso a esta institución.'}
        />
      </div>
    )
  }

  return (
    <div className="mx-auto flex w-full max-w-[1200px] flex-col gap-4 pb-24 sm:gap-5 lg:pb-0">
      <NatatoriosPageHeader
        title={selectedMember?.fullName ?? profile.memberFullName ?? 'Portal de socios'}
        description={profile.isResponsible ? `Grupo familiar: ${profile.familyGroupNames.join(', ') || 'Sin nombre'}` : 'Tus actividades, cuotas y credencial.'}
      />

      

      {profile.members.length > 1 && (
        <Card className="p-4">
          <FieldLabel>Integrante</FieldLabel>
          <Select value={selectedMemberId} onChange={(event) => {
            setSelectedMemberId(event.target.value)
            setChargePage(1)
            setPaymentPage(1)
            setAttendancePage(1)
            setRecoveryPage(1)
          }}>
            {profile.members.map((member) => (
              <option key={member.memberId} value={member.memberId}>
                {member.fullName} {member.isOwn ? '(yo)' : ''} — DNI {member.dni}
              </option>
            ))}
          </Select>
        </Card>
      )}

      <SectionTabs tabs={TABS} value={tab} onChange={setTab} />

      {tab === 'home' && (
        dashboardQuery.isLoading ? <div className="flex justify-center py-16"><Spinner /></div> :
        dashboardQuery.isError ? <Card className="p-6"><FormError message={getApiError(dashboardQuery.error)} /></Card> :
        !dashboard ? <EmptyState icon={<Waves className="h-10 w-10 text-slate-400" />} title="Sin información" description="No hay datos para mostrar." /> : (
          <PortalHome dashboard={dashboard} onGoCharges={() => setTab('charges')} />
        )
      )}

      {tab === 'activities' && (
        <Card className="divide-y divide-slate-100 dark:divide-slate-800">
          {!dashboard || dashboard.activities.length === 0 ? (
            <div className="p-6"><EmptyState icon={<Waves className="h-10 w-10 text-slate-400" />} title="Sin actividades" description="No tenés inscripciones activas." /></div>
          ) : dashboard.activities.map((activity) => <ActivityRow key={activity.activityId} activity={activity} />)}
        </Card>
      )}

      {tab === 'schedules' && (
        <div className="flex flex-col gap-3">
          {!dashboard || dashboard.upcomingClasses.length === 0 ? (
            <div className="p-6"><EmptyState icon={<CalendarDays className="h-10 w-10 text-slate-400" />} title="Sin próximas clases" description="No hay horarios próximos." /></div>
          ) : dashboard.upcomingClasses.map((schedule) => <ScheduleRow key={`${schedule.scheduleId}-${schedule.nextDate}`} schedule={schedule} />)}
        </div>
      )}

      {tab === 'free-swim' && (
        <div className="flex flex-col gap-4">
          <Card className="p-4">
            <div className="max-w-xs">
              <FieldLabel>Fecha</FieldLabel>
              <DatePicker
                value={freeSwimDate}
                min={localTodayIso()}
                onChange={setFreeSwimDate}
                displayFormat="dd/MM/yyyy"
                title="Elegir fecha"
              />
            </div>
          </Card>

          <Card className="p-0">
            {freeSwimQuery.isLoading ? <div className="flex justify-center py-12"><Spinner /></div> :
             freeSwimQuery.isError ? <div className="p-6"><FormError message={getApiError(freeSwimQuery.error)} /></div> :
             !freeSwimQuery.data || freeSwimQuery.data.length === 0 ? (
               <div className="p-6"><EmptyState icon={<Waves className="h-10 w-10 text-slate-400" />} title="Sin horarios de natación libre" description="Probá con otra fecha." /></div>
             ) : (
               <div className="divide-y divide-slate-100 dark:divide-slate-800">
                 {freeSwimQuery.data.map((slot) => (
                   <div key={slot.scheduleId} className="flex flex-col gap-2 p-4 sm:flex-row sm:items-center sm:justify-between">
                     <div>
                       <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">{slot.activityName} · {slot.startTime.slice(0, 5)}–{slot.endTime.slice(0, 5)}</p>
                       <p className="text-xs text-slate-500 dark:text-slate-400">{slot.poolName || 'Pileta'} · {slot.spaceName || 'Sin espacio'} · {slot.available} lugar(es)</p>
                       {slot.isBlockedByCalendar && <p className="text-xs text-rose-600">{slot.blockReason || 'Horario bloqueado.'}</p>}
                     </div>
                     <Button size="sm" loading={freeSwimBusyId === slot.scheduleId} disabled={!slot.isAvailable || slot.available <= 0} onClick={() => reserveFreeSwim(slot)}>
                       Reservar
                     </Button>
                   </div>
                 ))}
               </div>
             )}
          </Card>
        </div>
      )}

      {tab === 'plan' && (
        <Card className="p-4">
          {planQuery.isLoading ? <div className="flex justify-center py-12"><Spinner /></div> :
           planQuery.isError ? <FormError message={getApiError(planQuery.error)} /> :
           !planQuery.data ? <EmptyState icon={<FileText className="h-10 w-10 text-slate-400" />} title="Sin plan contratado" description="No encontramos un plan activo para este integrante." /> : (
            <div className="flex flex-col gap-4">
              <div>
                <p className="text-base font-bold text-slate-800 dark:text-slate-100">{planQuery.data.planName}</p>
                <p className="text-xs text-slate-500 dark:text-slate-400">{money(planQuery.data.monthlyPrice)} · vence el día {planQuery.data.billingDay ?? 10}</p>
                <p className="text-xs text-slate-500 dark:text-slate-400">Desde {shortDate(planQuery.data.startDate)}{planQuery.data.endDate ? ' · hasta ' + shortDate(planQuery.data.endDate) : ''}</p>
              </div>
              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800">
                  <p className="text-lg font-bold text-slate-800 dark:text-slate-100">{planQuery.data.unlimitedClasses ? '∞' : planQuery.data.monthlyClassLimit ?? 0}</p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">Incluidas</p>
                </div>
                <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800">
                  <p className="text-lg font-bold text-slate-800 dark:text-slate-100">{planQuery.data.classesUsed}</p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">Usadas</p>
                </div>
                <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800">
                  <p className="text-lg font-bold text-[#0069D9]">{planQuery.data.unlimitedClasses ? '∞' : planQuery.data.classesAvailable ?? 0}</p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">Disponibles</p>
                </div>
              </div>
              {planQuery.data.activities.map((activity) => (
                <div key={activity.activityId} className="rounded-xl border border-slate-200 p-3 dark:border-slate-700">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">{activity.activityName}</p>
                    {activity.levelName && <Badge variant="info">{activity.levelName}</Badge>}
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400">{activity.instructorName ?? ''}</p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {activity.schedules.map((schedule) => (
                      <div key={schedule.scheduleId} className="rounded-lg bg-slate-50 px-2.5 py-1.5 text-xs dark:bg-slate-800">
                        <p className="font-semibold text-slate-700 dark:text-slate-200">{dayLabel(schedule.dayOfWeek)}</p>
                        <p className="tabular-nums text-slate-500 dark:text-slate-400">{scheduleTimeLabel(schedule.startTime, schedule.endTime)}</p>
                        <p className="text-[11px] text-slate-400">{schedule.poolName}{schedule.siteName ? ' · ' + schedule.siteName : ''}</p>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      )}

      {tab === 'levels' && (
        <Card className="p-4">
          {levelsQuery.isLoading ? <div className="flex justify-center py-12"><Spinner /></div> :
           levelsQuery.isError ? <FormError message={getApiError(levelsQuery.error)} /> :
           !levelsQuery.data ? <EmptyState icon={<Waves className="h-10 w-10 text-slate-400" />} title="Sin información de niveles" description="La institución todavía no cargó niveles para este integrante." /> : (
            <div className="flex flex-col gap-4">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">Nivel actual</p>
                <p className="text-lg font-bold text-slate-800 dark:text-slate-100">{levelsQuery.data.activities[0]?.levelName ?? 'Sin nivel informado'}</p>
                <p className="text-xs text-slate-500 dark:text-slate-400">{levelsQuery.data.activities[0]?.activityName ?? ''}</p>
              </div>
              <div>
                <p className="mb-2 text-sm font-bold text-slate-800 dark:text-slate-100">Historial</p>
                {levelsQuery.data.history.length === 0 ? <p className="text-xs text-slate-500 dark:text-slate-400">Sin cambios registrados.</p> : (
                  <div className="flex flex-col gap-2">
                    {levelsQuery.data.history.map((item) => (
                      <div key={item.id} className="rounded-lg border border-slate-200 p-2.5 text-xs dark:border-slate-700">
                        <p className="font-semibold text-slate-700 dark:text-slate-200">{item.toLevelName}</p>
                        <p className="text-slate-500 dark:text-slate-400">{shortDate(item.date)}{item.fromLevelName ? ' · desde ' + item.fromLevelName : ''}</p>
                        <p className="text-slate-400">{item.changedByName ?? ''}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
              <div>
                <p className="mb-2 text-sm font-bold text-slate-800 dark:text-slate-100">Evaluaciones aprobadas</p>
                {levelsQuery.data.assessments.length === 0 ? <p className="text-xs text-slate-500 dark:text-slate-400">Todavía no hay evaluaciones aprobadas.</p> : (
                  <div className="flex flex-col gap-2">
                    {levelsQuery.data.assessments.map((assessment) => (
                      <div key={assessment.id} className="rounded-xl border border-slate-200 p-3 dark:border-slate-700">
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">{assessment.levelName ?? assessment.activityName}</p>
                          <Badge variant="success">Aprobada</Badge>
                        </div>
                        <p className="text-xs text-slate-500 dark:text-slate-400">{shortDate(assessment.date)}{assessment.evaluatorName ? ' · ' + assessment.evaluatorName : ''}</p>
                        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{assessment.achievedSkills}/{assessment.totalSkills} habilidades logradas</p>
                        <div className="mt-2 flex flex-wrap gap-1.5">
                          {assessment.skills.map((skill) => (
                            <span key={skill.name} className={'rounded-full px-2 py-0.5 text-[11px] font-medium ' + (skill.achieved ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300' : 'bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300')}>
                              {skill.name}{skill.score != null ? ' · ' + skill.score : ''}
                            </span>
                          ))}
                        </div>
                        {assessment.observations && <p className="mt-2 rounded-lg bg-slate-50 p-2 text-xs text-slate-600 dark:bg-slate-800 dark:text-slate-300">{assessment.observations}</p>}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </Card>
      )}

      {tab === 'grid' && (
        <div className="flex flex-col gap-3">
          <div className="flex flex-wrap gap-1.5">
            {['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'].map((day) => (
              <button key={day} type="button" onClick={() => setGridDay(day)} aria-pressed={gridDay === day} className={'rounded-full border px-3 py-1.5 text-xs font-semibold ' + (gridDay === day ? 'border-[#0069D9] bg-[#D6ECFF] text-[#0069D9] dark:border-[#008CFF] dark:bg-[#0A2A4A] dark:text-[#4EA8FF]' : 'border-slate-200 text-slate-500 dark:text-slate-400 dark:border-slate-700')}>
                {dayLabel(day).slice(0, 3)}
              </button>
            ))}
          </div>
          {gridQuery.isLoading ? <Card><div className="flex justify-center py-12"><Spinner /></div></Card> :
           gridQuery.isError ? <Card><div className="p-6"><FormError message={getApiError(gridQuery.error)} /></div></Card> :
           !gridQuery.data || gridQuery.data.length === 0 ? (
             <Card><EmptyState icon={<CalendarDays className="h-10 w-10 text-slate-400" />} title="Sin horarios publicados" description="Probá con otro día de la semana." /></Card>
           ) : (
            gridQuery.data.map((item) => (
              <Card key={item.scheduleId} className="flex items-stretch gap-3 p-3.5">
                <div className="flex w-14 shrink-0 flex-col">
                  <span className="text-sm font-bold tabular-nums text-slate-800 dark:text-slate-100">{timeLabel(item.startTime)}</span>
                  <span className="text-[11px] text-slate-400">{timeLabel(item.endTime)}</span>
                </div>
                <div className="w-[3px] shrink-0 rounded-full bg-[#00CFA5]" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-slate-800 dark:text-slate-100">{item.activityName}</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">{item.levelName ?? ''}</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">{[item.poolName, item.siteName, item.instructorName].filter(Boolean).join(' · ')}</p>
                </div>
              </Card>
            ))
          )}
        </div>
      )}

      {tab === 'reservations' && (
        <Card className="p-0">
          {reservationsQuery.isLoading ? <div className="flex justify-center py-12"><Spinner /></div> :
           reservationsQuery.isError ? <div className="p-6"><FormError message={getApiError(reservationsQuery.error)} /></div> :
           !reservationsQuery.data || reservationsQuery.data.length === 0 ? (
             <div className="p-6"><EmptyState icon={<CalendarDays className="h-10 w-10 text-slate-400" />} title="Sin reservas" description="No hay reservas de natación libre registradas." /></div>
           ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {reservationsQuery.data.map((reservation) => (
                <div key={reservation.id} className="flex items-center justify-between gap-3 px-4 py-3">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">{shortDate(reservation.date)} · {scheduleTimeLabel(reservation.startTime, reservation.endTime)}</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">{[reservation.poolName, reservation.spaceName, reservation.siteName].filter(Boolean).join(' · ')}</p>
                  </div>
                  <div className="shrink-0">
                    <StatusBadge status={reservation.status} label={freeSwimReservationStatusLabel[reservation.status as keyof typeof freeSwimReservationStatusLabel] ?? reservation.status} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      )}

      {tab === 'charges' && (
        <div className="flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100">Cuotas</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">Total pendiente: {money(chargesQuery.data?.totalOutstanding ?? 0)}</p>
            </div>
            <Button variant="primary" size="sm" onClick={openSubmission} disabled={!selectedMemberId}>
              <Upload className="h-4 w-4" /> Presentar comprobante
            </Button>
          </div>

          <Card className="p-0">
            {chargesQuery.isLoading ? <div className="flex justify-center py-12"><Spinner /></div> :
             chargesQuery.isError ? <div className="p-6"><FormError message={getApiError(chargesQuery.error)} /></div> :
             !chargesQuery.data || chargesQuery.data.items.length === 0 ? <div className="p-6"><EmptyState icon={<FileText className="h-10 w-10 text-slate-400" />} title="Sin cuotas" description="No hay cuotas registradas." /></div> : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {chargesQuery.data.items.map((charge) => (
                  <button
                    key={charge.id}
                    type="button"
                    onClick={() => setChargeDetailId(charge.id)}
                    className="block w-full cursor-pointer px-4 py-3.5 text-left transition hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#3478FF]/40 dark:hover:bg-slate-800/50"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-xs font-medium text-slate-500 dark:text-slate-400">{charge.periodMonth}/{charge.periodYear}</p>
                        <p className="truncate text-sm font-semibold text-slate-800 dark:text-slate-100">{charge.planName}</p>
                        <p className="text-xs text-slate-500 dark:text-slate-400">Vence {shortDate(charge.dueDate)}</p>
                      </div>
                      <StatusBadge status={charge.status} label={chargeStatusLabel[charge.status]} />
                    </div>
                    <div className="mt-2 flex flex-col gap-0.5 sm:flex-row sm:items-end sm:justify-between sm:gap-3">
                      <p className="text-[11px] leading-snug text-slate-400">Total {money(charge.totalAmount)} · Pagado {money(charge.paidAmount)}</p>
                      <p className="self-end text-base font-bold tabular-nums text-slate-800 sm:self-auto dark:text-slate-100">{money(charge.outstandingAmount)}</p>
                    </div>
                  </button>
                ))}
              </div>
            )}
            {(chargesQuery.data?.totalCount ?? 0) > pageSize && (
              <Pagination
                page={chargePage}
                pageSize={pageSize}
                totalCount={chargesQuery.data?.totalCount ?? 0}
                onPageChange={setChargePage}
                pageSizeOptions={[10, 20, 50]}
                onPageSizeChange={(size) => { setPageSize(size); setChargePage(1) }}
                showPageNumbers
                loading={chargesQuery.isFetching}
              />
            )}
          </Card>

          <SubmissionList
            submissions={submissionsQuery.data?.items ?? []}
            loading={submissionsQuery.isLoading}
            error={submissionsQuery.isError ? getApiError(submissionsQuery.error) : ''}
            page={submissionPage}
            pageSize={pageSize}
            totalCount={submissionsQuery.data?.totalCount ?? 0}
            onPageChange={setSubmissionPage}
            onPageSizeChange={(size) => { setPageSize(size); setSubmissionPage(1) }}
            onProof={async (submission, proofId) => {
              try {
                const result = await natatoriosApi.portal.proofUrl(slug, submission.id, proofId)
                window.open(result.url, '_blank', 'noopener,noreferrer')
              } catch (error) {
                toast(getApiError(error) || 'No se pudo abrir el comprobante.', 'error')
              }
            }}
          />
        </div>
      )}

      {tab === 'charges' && (
        <Modal
          open={!!chargeDetailId}
          onClose={() => setChargeDetailId('')}
          title="Detalle de cuota"
          description={chargeDetailQuery.data ? chargeDetailQuery.data.planName : undefined}
          className="sm:max-w-lg"
          footer={(
            <div className="flex justify-end">
              <Button variant="primary" size="sm" onClick={() => { setChargeDetailId(''); openSubmission() }}>
                Presentar comprobante
              </Button>
            </div>
          )}
        >
          {chargeDetailQuery.isLoading ? <div className="flex justify-center py-8"><Spinner /></div> :
           chargeDetailQuery.isError ? <div className="p-5 sm:p-6"><FormError message={getApiError(chargeDetailQuery.error)} /></div> :
           !chargeDetailQuery.data ? null : (
            <div className="flex flex-col gap-3 p-5 text-sm sm:gap-4 sm:p-6">
              <div className="flex items-center justify-between">
                <span className="text-slate-500 dark:text-slate-400">Periodo</span>
                <span className="font-semibold">{chargeDetailQuery.data.periodMonth}/{chargeDetailQuery.data.periodYear}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500 dark:text-slate-400">Vencimiento</span>
                <span className="font-semibold">{shortDate(chargeDetailQuery.data.dueDate)}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500 dark:text-slate-400">Estado</span>
                <StatusBadge status={chargeDetailQuery.data.status} label={(chargeStatusLabel as Record<string, string>)[chargeDetailQuery.data.status]} />
              </div>
              <div className="rounded-xl border border-slate-200 p-3 dark:border-slate-700">
                <div className="flex justify-between"><span className="text-slate-500 dark:text-slate-400">Importe original</span><span>{money(chargeDetailQuery.data.originalAmount)}</span></div>
                <div className="flex justify-between"><span className="text-slate-500 dark:text-slate-400">Descuento</span><span>{chargeDetailQuery.data.discountAmount ? '- ' + money(chargeDetailQuery.data.discountAmount) : '-'}</span></div>
                <div className="flex justify-between"><span className="text-slate-500 dark:text-slate-400">Recargo por mora</span><span>{chargeDetailQuery.data.lateFeeAmount ? '+ ' + money(chargeDetailQuery.data.lateFeeAmount) : '-'}</span></div>
                <div className="mt-1 flex justify-between border-t border-slate-200 pt-1 font-semibold dark:border-slate-700"><span>Importe final</span><span>{money(chargeDetailQuery.data.totalAmount)}</span></div>
                <div className="flex justify-between"><span className="text-slate-500 dark:text-slate-400">Abonado</span><span>{money(chargeDetailQuery.data.paidAmount)}</span></div>
                <div className={`flex justify-between font-semibold ${chargeDetailQuery.data.outstandingAmount > 0 ? 'text-[#DC2626]' : 'text-emerald-600 dark:text-emerald-400'}`}><span>Saldo</span><span>{money(chargeDetailQuery.data.outstandingAmount)}</span></div>
              </div>
              {chargeDetailQuery.data.payments.length > 0 && (
                <div>
                  <p className="mb-1 font-semibold">Pagos aplicados</p>
                  {chargeDetailQuery.data.payments.map((payment) => (
                    <div key={payment.id} className="flex justify-between text-xs text-slate-500 dark:text-slate-400">
                      <span>{paymentMethodLabel[payment.method as keyof typeof paymentMethodLabel] ?? payment.method} · {shortDate(payment.paidAtUtc)}</span>
                      <span>{money(payment.amount)}</span>
                    </div>
                  ))}
                </div>
              )}
              {chargeDetailQuery.data.submissions.length > 0 && (
                <div>
                  <p className="mb-1 font-semibold">Comprobantes</p>
                  {chargeDetailQuery.data.submissions.map((submission) => (
                    <div key={submission.id} className="rounded-lg border border-slate-200 p-2 text-xs dark:border-slate-700">
                      <div className="flex justify-between"><span>{money(submission.declaredAmount)}</span><span>{SUBMISSION_LABEL[submission.status as keyof typeof SUBMISSION_LABEL] ?? submission.status}</span></div>
                      <p className="text-slate-400">{dateTime(submission.createdAtUtc)}</p>
                      {submission.reviewNote && <p className="text-slate-500 dark:text-slate-400">{submission.reviewNote}</p>}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </Modal>
      )}

      {tab === 'payments' && (
        <div className="flex flex-col gap-4">
          <Card className="p-0">
            {paymentsQuery.isLoading ? <div className="flex justify-center py-12"><Spinner /></div> :
             paymentsQuery.isError ? <div className="p-6"><FormError message={getApiError(paymentsQuery.error)} /></div> :
             !paymentsQuery.data || paymentsQuery.data.items.length === 0 ? <div className="p-6"><EmptyState icon={<CreditCard className="h-10 w-10 text-slate-400" />} title="Sin pagos" description="No hay pagos registrados." /></div> : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {paymentsQuery.data.items.map((payment) => (
                  <button
                    key={payment.id}
                    type="button"
                    onClick={() => setPaymentDetailId(payment.id)}
                    className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left transition hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#3478FF]/40 dark:hover:bg-slate-800/50"
                  >
                    <div>
                      <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">{money(payment.amount)}</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">{paymentStatusLabel[payment.status]} · {paymentMethodLabel[payment.paymentMethod as keyof typeof paymentMethodLabel] ?? payment.provider ?? payment.paymentMethod}</p>
                    </div>
                    <p className="text-xs text-slate-400">{dateTime(payment.paidAtUtc || payment.createdAtUtc)}</p>
                  </button>
                ))}
              </div>
            )}
            {(paymentsQuery.data?.totalCount ?? 0) > pageSize && (
              <Pagination
                page={paymentPage}
                pageSize={pageSize}
                totalCount={paymentsQuery.data?.totalCount ?? 0}
                onPageChange={setPaymentPage}
                pageSizeOptions={[10, 20, 50]}
                onPageSizeChange={(size) => { setPageSize(size); setPaymentPage(1) }}
                showPageNumbers
                loading={paymentsQuery.isFetching}
              />
            )}
          </Card>

          <SubmissionList
            submissions={submissionsQuery.data?.items ?? []}
            loading={submissionsQuery.isLoading}
            error={submissionsQuery.isError ? getApiError(submissionsQuery.error) : ''}
            page={submissionPage}
            pageSize={pageSize}
            totalCount={submissionsQuery.data?.totalCount ?? 0}
            onPageChange={setSubmissionPage}
            onPageSizeChange={(size) => { setPageSize(size); setSubmissionPage(1) }}
            onProof={async (submission, proofId) => {
              try {
                const result = await natatoriosApi.portal.proofUrl(slug, submission.id, proofId)
                window.open(result.url, '_blank', 'noopener,noreferrer')
              } catch (error) {
                toast(getApiError(error) || 'No se pudo abrir el comprobante.', 'error')
              }
            }}
          />
        </div>
      )}

      {tab === 'payments' && (
        <Modal open={!!paymentDetailId} onClose={() => setPaymentDetailId('')} title="Detalle de pago" description={paymentDetailQuery.data ? (paymentMethodLabel[paymentDetailQuery.data.method as keyof typeof paymentMethodLabel] ?? paymentDetailQuery.data.method) : undefined} className="sm:max-w-lg">
          {paymentDetailQuery.isLoading ? <div className="flex justify-center py-8"><Spinner /></div> :
           paymentDetailQuery.isError ? <div className="p-5 sm:p-6"><FormError message={getApiError(paymentDetailQuery.error)} /></div> :
           !paymentDetailQuery.data ? null : (
            <div className="flex flex-col gap-3 p-5 text-sm sm:gap-4 sm:p-6">
              <div className="flex items-center justify-between">
                <span className="text-slate-500 dark:text-slate-400">Importe</span>
                <span className="text-base font-bold">{money(paymentDetailQuery.data.amount)}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500 dark:text-slate-400">Estado</span>
                <StatusBadge status={paymentDetailQuery.data.status} label={paymentStatusLabel[paymentDetailQuery.data.status as keyof typeof paymentStatusLabel] ?? paymentDetailQuery.data.status} />
              </div>
              <div className="flex justify-between"><span className="text-slate-500 dark:text-slate-400">Medio</span><span className="font-semibold">{paymentMethodLabel[paymentDetailQuery.data.method as keyof typeof paymentMethodLabel] ?? paymentDetailQuery.data.method}</span></div>
              <div className="flex justify-between"><span className="text-slate-500 dark:text-slate-400">Proveedor</span><span className="font-semibold">{paymentDetailQuery.data.provider}</span></div>
              <div className="flex justify-between"><span className="text-slate-500 dark:text-slate-400">Acreditado</span><span className="font-semibold">{shortDate(paymentDetailQuery.data.paidAtUtc)}</span></div>
              {paymentDetailQuery.data.reversedAmount > 0 && (
                <div className="flex justify-between text-[#DC2626]"><span>Reversado</span><span>{money(paymentDetailQuery.data.reversedAmount)}</span></div>
              )}
              <div className="rounded-xl border border-slate-200 p-3 dark:border-slate-700">
                <p className="mb-1 text-xs font-semibold text-slate-500 dark:text-slate-400">Cuotas aplicadas</p>
                {paymentDetailQuery.data.allocations.length === 0 ? <p className="text-xs text-slate-400">Sin imputaciones.</p> :
                  paymentDetailQuery.data.allocations.map((allocation) => (
                    <div key={allocation.chargeId} className="flex justify-between text-xs">
                      <span className="text-slate-500 dark:text-slate-400">{allocation.periodMonth}/{allocation.periodYear} · {allocation.planName}</span>
                      <span>{money(allocation.appliedAmount)}</span>
                    </div>
                  ))}
              </div>
              {paymentDetailQuery.data.proofs.length > 0 && (
                <div>
                  <p className="mb-1 text-xs font-semibold text-slate-500 dark:text-slate-400">Comprobantes</p>
                  {paymentDetailQuery.data.proofs.map((proof) => (
                    <p key={proof.id} className="text-xs text-slate-500 dark:text-slate-400">{proof.fileName ?? 'Archivo'}</p>
                  ))}
                </div>
              )}
            </div>
          )}
        </Modal>
      )}

      {tab === 'attendance' && (
        <div className="flex flex-col gap-3">
          {(() => {
            const items = attendanceQuery.data?.items ?? []
            const present = items.filter((row) => row.status === 'Present' || row.status === 'Recovered').length
            const absent = items.filter((row) => row.status === 'Absent').length
            const justified = items.filter((row) => row.status === 'JustifiedAbsence').length
            const rate = items.length ? Math.round((present / items.length) * 100) : 0
            return (
              <Card className="p-4">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">Asistencia</p>
                    <p className="text-2xl font-bold tabular-nums text-slate-800 dark:text-slate-100">{rate}%</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">{present} de {items.length} registros</p>
                  </div>
                  <div className="flex flex-col items-end gap-1">
                    <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300">{present} {present === 1 ? 'presente' : 'presentes'}</span>
                    <span className="rounded-full bg-rose-50 px-2 py-0.5 text-[11px] font-semibold text-rose-700 dark:bg-rose-950/40 dark:text-rose-300">{absent} {absent === 1 ? 'ausente' : 'ausentes'}</span>
                    <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-700 dark:bg-amber-950/40 dark:text-amber-300">{justified} {justified === 1 ? 'justificada' : 'justificadas'}</span>
                  </div>
                </div>
                <div className="mt-3 h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                  <div className="h-full rounded-full bg-[#00CFA5]" style={{ width: rate + '%' }} />
                </div>
              </Card>
            )
          })()}
          <Card className="p-0">
          {attendanceQuery.isLoading ? <div className="flex justify-center py-12"><Spinner /></div> :
           attendanceQuery.isError ? <div className="p-6"><FormError message={getApiError(attendanceQuery.error)} /></div> :
           !attendanceQuery.data || attendanceQuery.data.items.length === 0 ? <div className="p-6"><EmptyState icon={<ClipboardList className="h-10 w-10 text-slate-400" />} title="Sin asistencias" description="No hay registros de asistencia." /></div> : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {attendanceQuery.data.items.map((attendance) => <AttendanceRow key={attendance.id} attendance={attendance} />)}
            </div>
          )}
          {(attendanceQuery.data?.totalCount ?? 0) > pageSize && (
            <Pagination
              page={attendancePage}
              pageSize={pageSize}
              totalCount={attendanceQuery.data?.totalCount ?? 0}
              onPageChange={setAttendancePage}
              pageSizeOptions={[10, 20, 50]}
              onPageSizeChange={(size) => { setPageSize(size); setAttendancePage(1) }}
              showPageNumbers
              loading={attendanceQuery.isFetching}
            />
          )}
          </Card>
        </div>
      )}

      {tab === 'recoveries' && (
        <div className="flex flex-col gap-3">
          {(() => {
            const items = recoveriesQuery.data?.items ?? []
            const approved = items.filter((row) => row.status === 'Approved').length
            const pending = items.filter((row) => row.status === 'Pending').length
            const used = items.filter((row) => row.status === 'Used').length
            return (
              <div className="grid grid-cols-3 gap-2.5">
                <div className="rounded-xl border border-slate-200 bg-white p-3 text-center dark:border-slate-800 dark:bg-slate-900">
                  <p className="text-lg font-bold text-[#0069D9]">{approved}</p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">Aprobadas</p>
                </div>
                <div className="rounded-xl border border-slate-200 bg-white p-3 text-center dark:border-slate-800 dark:bg-slate-900">
                  <p className="text-lg font-bold text-amber-600">{pending}</p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">Pendientes</p>
                </div>
                <div className="rounded-xl border border-slate-200 bg-white p-3 text-center dark:border-slate-800 dark:bg-slate-900">
                  <p className="text-lg font-bold text-emerald-600">{used}</p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">Usadas</p>
                </div>
              </div>
            )
          })()}
          <Card className="p-0">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-4 py-3 dark:border-slate-800">
            <div>
              <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">Recuperaciones</p>
              <p className="text-xs text-slate-500 dark:text-slate-400">Solicitá una recuperación si la institución tiene las reglas habilitadas.</p>
            </div>
            <Button size="sm" onClick={openRecovery} disabled={recoveryActivities.length === 0}>
              <RotateCcw className="h-4 w-4" /> Solicitar recuperación
            </Button>
          </div>
          {recoveriesQuery.isLoading ? <div className="flex justify-center py-12"><Spinner /></div> :
           recoveriesQuery.isError ? <div className="p-6"><FormError message={getApiError(recoveriesQuery.error)} /></div> :
           !recoveriesQuery.data || recoveriesQuery.data.items.length === 0 ? <div className="p-6"><EmptyState icon={<RotateCcw className="h-10 w-10 text-slate-400" />} title="Sin recuperaciones" description="No hay recuperaciones registradas." /></div> : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {recoveriesQuery.data.items.map((recovery) => <RecoveryRow key={recovery.id} recovery={recovery} />)}
            </div>
          )}
          {(recoveriesQuery.data?.totalCount ?? 0) > pageSize && (
            <Pagination
              page={recoveryPage}
              pageSize={pageSize}
              totalCount={recoveriesQuery.data?.totalCount ?? 0}
              onPageChange={setRecoveryPage}
              pageSizeOptions={[10, 20, 50]}
              onPageSizeChange={(size) => { setPageSize(size); setRecoveryPage(1) }}
              showPageNumbers
              loading={recoveriesQuery.isFetching}
            />
          )}
          </Card>
        </div>
      )}

      <Modal
        open={recoveryOpen}
        onClose={() => { if (!recoveryBusy) setRecoveryOpen(false) }}
        title="Solicitar recuperación"
        description="La solicitud queda pendiente de aprobación administrativa."
        className="sm:max-w-lg"
      >
        <div className="space-y-4 p-5 sm:p-6">
          <div>
            <FieldLabel required>Actividad</FieldLabel>
            <Select
              value={recoveryEnrollmentId}
              onChange={(event) => {
                const activity = recoveryActivities.find((item) => item.enrollmentId === event.target.value)
                setRecoveryEnrollmentId(event.target.value)
                setRecoveryScheduleId(activity?.schedules[0]?.scheduleId ?? '')
              }}
            >
              {recoveryActivities.map((activity) => (
                <option key={activity.enrollmentId} value={activity.enrollmentId}>
                  {activity.activityName}{activity.levelName ? ` · ${activity.levelName}` : ''}
                </option>
              ))}
            </Select>
          </div>

          <div>
            <FieldLabel>Horario de origen</FieldLabel>
            <Select value={recoveryScheduleId} onChange={(event) => setRecoveryScheduleId(event.target.value)}>
              <option value="">Sin horario específico</option>
              {selectedRecoveryActivity?.schedules.map((schedule) => (
                <option key={schedule.scheduleId} value={schedule.scheduleId}>
                  {dayLabel(schedule.dayOfWeek)} · {schedule.startTime.slice(0, 5)}–{schedule.endTime.slice(0, 5)}
                </option>
              ))}
            </Select>
          </div>

          <div>
            <FieldLabel required>Fecha de la clase perdida</FieldLabel>
            <DatePicker
              value={recoveryDate}
              onChange={setRecoveryDate}
              displayFormat="dd/MM/yyyy"
              title="Elegir fecha de la clase"
              presentation="dialog"
            />
          </div>

          <div>
            <FieldLabel required>Motivo</FieldLabel>
            <Textarea rows={2} value={recoveryReason} onChange={(event) => setRecoveryReason(event.target.value)} placeholder="Ej.: ausencia por enfermedad" />
          </div>

          <div>
            <FieldLabel>Observaciones</FieldLabel>
            <Textarea rows={2} value={recoveryNotes} onChange={(event) => setRecoveryNotes(event.target.value)} />
          </div>

          {recoveryError && <FormError message={recoveryError} />}

          <div className="flex items-center justify-end gap-2 border-t border-slate-100 pt-4 dark:border-white/[0.06]">
            <Button variant="outline" onClick={() => setRecoveryOpen(false)} disabled={recoveryBusy}>Cancelar</Button>
            <Button loading={recoveryBusy} onClick={submitRecovery} disabled={!recoveryReason.trim()}>
              Enviar solicitud
            </Button>
          </div>
        </div>
      </Modal>

      {tab === 'credential' && (
        <div className="space-y-3">
          <NatatoriosCarnetCard
            carnet={carnetQuery.data}
            loading={carnetQuery.isLoading}
            error={carnetQuery.isError ? (getApiError(carnetQuery.error) || 'No se pudo cargar el carnet.') : null}
          />
          <p className="text-center text-[11px] text-slate-400">
            El método de asistencia lo configura la institución. Si necesitás cambiarlo, contactá a administración.
          </p>
        </div>
      )}

      {tab === 'profile' && (
        <div className="flex flex-col gap-4">
          <Card className="flex items-center gap-4 p-5">
            <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-[#D6ECFF] text-lg font-bold text-[#0069D9] dark:bg-[#0A2A4A] dark:text-[#4EA8FF]">
              {(selectedMember?.fullName ?? profile.memberFullName ?? 'NA').split(' ').filter(Boolean).map((part) => part[0]).join('').slice(0, 2).toUpperCase()}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-lg font-bold text-slate-800 dark:text-slate-100">{selectedMember?.fullName ?? profile.memberFullName}</p>
              <p className="text-xs text-slate-500 dark:text-slate-400">DNI {selectedMember?.dni ?? profile.memberDni}</p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                <Badge variant={profile.isResponsible ? 'info' : 'default'}>{profile.isResponsible ? 'Responsable familiar' : 'Socio'}</Badge>
                {selectedMember?.status && (
                  <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300">
                    {memberStatusLabel[selectedMember.status]}
                  </span>
                )}
              </div>
            </div>
          </Card>

          <Card className="p-5">
            <h3 className="mb-3 text-sm font-bold text-slate-800 dark:text-slate-100">Datos del socio</h3>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between gap-3"><span className="text-slate-500 dark:text-slate-400">Grupo familiar</span><span className="text-right font-semibold text-slate-700 dark:text-slate-200">{profile.familyGroupNames.join(', ') || '—'}</span></div>
              {profile.responsibleName && <div className="flex justify-between gap-3"><span className="text-slate-500 dark:text-slate-400">Responsable</span><span className="text-right font-semibold text-slate-700 dark:text-slate-200">{profile.responsibleName}</span></div>}
            </div>
          </Card>

          {profile.members.length > 1 && (
            <Card className="p-5">
              <h3 className="mb-3 text-sm font-bold text-slate-800 dark:text-slate-100">Integrantes autorizados</h3>
              <div className="space-y-2">
                {profile.members.map((member) => {
                  const isActive = selectedMemberId === member.memberId
                  return (
                    <button key={member.memberId} type="button" onClick={() => setSelectedMemberId(member.memberId)} className={'flex w-full items-center justify-between gap-3 rounded-xl border px-3 py-2.5 text-left text-sm transition ' + (isActive ? 'border-[#0069D9] bg-[#D6ECFF]/40 dark:border-[#008CFF] dark:bg-[#0A2A4A]/60' : 'border-slate-200 hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-800/50')}>
                      <div className="min-w-0">
                        <p className="truncate font-semibold text-slate-800 dark:text-slate-100">{member.fullName}{member.isOwn ? ' (yo)' : ''}</p>
                        <p className="text-xs text-slate-500 dark:text-slate-400">DNI {member.dni}</p>
                      </div>
                      <span className="shrink-0 text-[11px] font-semibold text-slate-500 dark:text-slate-400">{isActive ? 'Actual' : 'Ver'}</span>
                    </button>
                  )
                })}
              </div>
            </Card>
          )}

          <div className="grid grid-cols-2 gap-2.5">
            <button type="button" onClick={() => setTab('plan')} className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white p-3 text-left text-sm font-semibold text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200">
              <FileText className="h-4 w-4 text-[#0069D9]" /> Mi plan
            </button>
            <button type="button" onClick={() => setTab('charges')} className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white p-3 text-left text-sm font-semibold text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200">
              <CreditCard className="h-4 w-4 text-[#0069D9]" /> Cuotas
            </button>
            <button type="button" onClick={() => setTab('credential')} className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white p-3 text-left text-sm font-semibold text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200">
              <CalendarDays className="h-4 w-4 text-[#0069D9]" /> Carnet
            </button>
            <button type="button" onClick={() => setTab('attendance')} className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white p-3 text-left text-sm font-semibold text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200">
              <ClipboardList className="h-4 w-4 text-[#0069D9]" /> Asistencias
            </button>
          </div>

          <Card className="bg-slate-50 p-4 text-xs text-slate-500 dark:text-slate-400 dark:bg-slate-800/60 dark:text-slate-400">
            El portal es de consulta. Las altas, bajas y cambios de plan los gestiona la institución.
          </Card>
        </div>
      )}

      <Modal
        open={submissionOpen}
        onClose={() => setSubmissionOpen(false)}
        title="Presentar comprobante de transferencia"
        description="La presentación no confirma el pago. Queda pendiente de revisión administrativa."
        className="sm:max-w-2xl"
        footer={<div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end"><Button variant="outline" onClick={() => setSubmissionOpen(false)} disabled={submitting}>Cancelar</Button><Button variant="primary" loading={submitting} onClick={submitProof}>Enviar solicitud</Button></div>}
      >
        <div className="space-y-4 p-5 sm:p-6">
          {submissionError && <FormError message={submissionError} />}

          {bankQuery.data?.canPay ? (
            <div className="rounded-xl border border-slate-200 p-3 text-xs text-slate-600 dark:border-slate-800 dark:text-slate-300">
              <p className="font-semibold text-slate-800 dark:text-slate-100">Datos para transferir</p>
              {bankQuery.data.alias && <p>Alias: {bankQuery.data.alias}</p>}
              {bankQuery.data.cbu && <p>CBU/CVU: {bankQuery.data.cbu}</p>}
              {bankQuery.data.holder && <p>Titular: {bankQuery.data.holder}</p>}
              {bankQuery.data.bankName && <p>Banco: {bankQuery.data.bankName}</p>}
            </div>
          ) : (
            <p className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800 dark:border-amber-900 dark:bg-amber-950/30 dark:text-amber-200">
              La institución no tiene datos bancarios configurados en este momento. Consultá con administración.
            </p>
          )}

          <div>
            <FieldLabel required>Cuotas completas a pagar</FieldLabel>
            {eligibleQuery.isLoading ? <div className="flex justify-center py-6"><Spinner /></div> :
             eligibleQuery.isError ? <FormError message={getApiError(eligibleQuery.error)} /> :
             eligibleCharges.length === 0 ? <p className="text-sm text-slate-500 dark:text-slate-400">No hay cuotas pendientes.</p> : (
              <div className="max-h-64 space-y-2 overflow-y-auto">
                {eligibleCharges.map((charge) => {
                  const selected = selectedCharges.includes(charge.chargeId)
                  return (
                    <button key={charge.chargeId} type="button" onClick={() => toggleCharge(charge.chargeId)} className={`w-full rounded-xl border p-3 text-left text-sm ${selected ? 'border-[#3478FF] bg-blue-50 dark:bg-blue-950/30' : 'border-slate-200 dark:border-slate-800'}`}>
                      <div className="flex items-center justify-between gap-2">
                        <span>{charge.memberFullName} · {charge.periodMonth}/{charge.periodYear} · {charge.planName}</span>
                        <span className="font-semibold">{money(charge.outstandingAmount)}</span>
                      </div>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">Vence {shortDate(charge.dueDate)}</p>
                    </button>
                  )
                })}
              </div>
            )}
          </div>

          <div className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2 text-sm dark:bg-slate-900">
            <span className="font-semibold text-slate-700 dark:text-slate-200">Total seleccionado</span>
            <span className="font-bold text-slate-900 dark:text-white">{money(selectedTotal)}</span>
          </div>

          <div><FieldLabel required>Importe transferido</FieldLabel><Input type="number" min="0" step="0.01" value={declaredAmount} onChange={(event) => setDeclaredAmount(event.target.value)} /></div>

          <div>
            <FieldLabel required>Comprobante</FieldLabel>
            <input
              type="file"
              accept=".jpg,.jpeg,.png,.webp,.pdf,image/jpeg,image/png,image/webp,application/pdf"
              onChange={(event) => setProofFile(event.target.files?.[0] ?? null)}
              className="block w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-800 dark:bg-slate-950"
            />
            <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">JPG, PNG, WEBP o PDF hasta 10 MB.</p>
          </div>

          <div><FieldLabel>Notas</FieldLabel><Textarea rows={2} value={submissionNotes} onChange={(event) => setSubmissionNotes(event.target.value)} /></div>
        </div>
      </Modal>
    </div>
  )
}

function PortalHome({ dashboard, onGoCharges }: { dashboard: NatatoriosPortalDashboard; onGoCharges: () => void }) {
  const statusLabel = dashboard.member.status === 'Active'
    ? 'Activo'
    : dashboard.member.status === 'Inactive'
      ? 'Inactivo'
      : 'Suspendido'

  return (
    <div className="flex flex-col gap-4">
      <Card className="flex flex-col gap-2 p-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-sm font-bold text-slate-800 dark:text-slate-100">{dashboard.member.fullName}</p>
          <p className="text-xs text-slate-500 dark:text-slate-400">DNI {dashboard.member.dni}</p>
        </div>
        <Badge variant={dashboard.member.status === 'Active' ? 'success' : dashboard.member.status === 'Inactive' ? 'default' : 'warning'} className="w-fit">
          {statusLabel}
        </Badge>
      </Card>

      {dashboard.upcomingClasses[0] ? (() => {
        const next = dashboard.upcomingClasses[0]
        return (
          <div className="overflow-hidden rounded-2xl bg-gradient-to-br from-[#071E3A] to-[#0C4670] p-5 text-white shadow-lg">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-[#00CFA5]">Próxima clase</p>
            <div className="mt-1 flex items-start justify-between gap-4">
              <div className="min-w-0">
                <p className="truncate text-xl font-bold">{next.activityName}</p>
                <p className="text-sm text-[#B9D6EF]">{next.levelName}</p>
                <p className="mt-3 text-xs text-[#B9D6EF]">
                  {next.poolName ? `${next.poolName} · ` : ''}{next.instructorName ?? ''}
                </p>
                <p className="text-xs text-[#B9D6EF]">{dayLabel(next.dayOfWeek)} {shortDate(next.nextDate)}</p>
              </div>
              <div className="shrink-0 rounded-xl border border-white/20 bg-white/10 px-3 py-2 text-center">
                <p className="text-lg font-bold tabular-nums">{next.startTime.slice(0, 5)}</p>
                <p className="text-[10px] uppercase tracking-wide">hs</p>
              </div>
            </div>
          </div>
        )
      })() : null}

      <div className="grid grid-cols-2 gap-2.5 sm:gap-3.5 lg:grid-cols-4">
        <NatatoriosKpiCard icon={<CreditCard className="h-5 w-5" />} value={money(dashboard.totalOutstanding)} label="Saldo pendiente" tone="blue" />
        <NatatoriosKpiCard icon={<CalendarDays className="h-5 w-5" />} value={dashboard.overdueCharges} label="Cuotas vencidas" tone="amber" />
        <NatatoriosKpiCard icon={<ClipboardList className="h-5 w-5" />} value={dashboard.pendingCharges} label="Cuotas pendientes" tone="violet" />
        <NatatoriosKpiCard icon={<RotateCcw className="h-5 w-5" />} value={dashboard.approvedRecoveries} label="Recuperaciones" tone="green" />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="p-5">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100">Próximas clases</h3>
            <Button variant="outline" size="sm" onClick={onGoCharges}>Ver cuotas</Button>
          </div>
          {dashboard.upcomingClasses.length === 0 ? <p className="text-sm text-slate-500 dark:text-slate-400">No hay clases próximas.</p> : (
            <div className="space-y-2">
              {dashboard.upcomingClasses.map((schedule) => <ScheduleRow key={`${schedule.scheduleId}-${schedule.nextDate}`} schedule={schedule} />)}
            </div>
          )}
        </Card>

        <Card className="p-5">
          <h3 className="mb-3 text-sm font-bold text-slate-800 dark:text-slate-100">Situación de cuotas</h3>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between"><span className="text-slate-500 dark:text-slate-400">Total pendiente</span><span className="font-semibold">{money(dashboard.totalOutstanding)}</span></div>
            <div className="flex justify-between"><span className="text-slate-500 dark:text-slate-400">Vencido</span><span className="font-semibold text-rose-600">{money(dashboard.totalOverdue)}</span></div>
            <div className="flex justify-between"><span className="text-slate-500 dark:text-slate-400">Próximo vencimiento</span><span className="font-semibold">{dashboard.nextDueDate ? shortDate(dashboard.nextDueDate) : '-'}</span></div>
            <div className="flex justify-between"><span className="text-slate-500 dark:text-slate-400">Importe próximo</span><span className="font-semibold">{dashboard.nextDueAmount != null ? money(dashboard.nextDueAmount) : '-'}</span></div>
          </div>
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="p-5">
          <h3 className="mb-3 text-sm font-bold text-slate-800 dark:text-slate-100">Pagos recientes</h3>
          {dashboard.recentPayments.length === 0 ? <p className="text-sm text-slate-500 dark:text-slate-400">Sin pagos recientes.</p> : (
            <div className="space-y-2">
              {dashboard.recentPayments.map((payment) => (
                <div key={payment.id} className="flex items-center justify-between text-sm">
                  <span>{money(payment.amount)} · {paymentStatusLabel[payment.status]}</span>
                  <span className="text-xs text-slate-400">{dateTime(payment.paidAtUtc || payment.createdAtUtc)}</span>
                </div>
              ))}
            </div>
          )}
        </Card>

        <Card className="p-5">
          <h3 className="mb-3 text-sm font-bold text-slate-800 dark:text-slate-100">Asistencias recientes</h3>
          {dashboard.recentAttendances.length === 0 ? <p className="text-sm text-slate-500 dark:text-slate-400">Sin asistencias recientes.</p> : (
            <div className="space-y-2">
              {dashboard.recentAttendances.map((attendance) => <AttendanceRow key={attendance.id} attendance={attendance} compact />)}
            </div>
          )}
        </Card>
      </div>
    </div>
  )
}

function ActivityRow({ activity }: { activity: NatatoriosPortalActivity }) {
  return (
    <div className="px-4 py-3">
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">{activity.activityName}</p>
        {activity.levelName && <Badge variant="info">{activity.levelName}</Badge>}
      </div>
      <p className="text-xs text-slate-500 dark:text-slate-400">Desde {shortDate(activity.startDate)}{activity.endDate ? ` hasta ${shortDate(activity.endDate)}` : ''}</p>
      <div className="mt-2 flex flex-wrap gap-2">
        {activity.schedules.map((schedule) => (
          <span key={schedule.scheduleId} className="rounded-full bg-slate-100 px-2 py-1 text-[11px] text-slate-600 dark:bg-slate-800 dark:text-slate-300">
            {dayLabel(schedule.dayOfWeek)} {scheduleTimeLabel(schedule.startTime, schedule.endTime)}
          </span>
        ))}
      </div>
    </div>
  )
}

function ScheduleRow({ schedule }: { schedule: NatatoriosPortalSchedule }) {
  return (
    <div className="flex items-stretch gap-3 rounded-xl border border-slate-200 bg-white p-3.5 shadow-sm dark:border-slate-700 dark:bg-slate-900">
      <div className="flex w-14 shrink-0 flex-col">
        <span className="text-sm font-bold tabular-nums text-slate-800 dark:text-slate-100">{schedule.startTime.slice(0, 5)}</span>
        <span className="text-[11px] text-slate-400">{schedule.endTime.slice(0, 5)}</span>
      </div>
      <div className="w-[3px] shrink-0 rounded-full bg-[#0069D9]" />
      <div className="min-w-0 flex-1">
        <div className="flex items-center justify-between gap-2">
          <p className="truncate text-sm font-semibold text-slate-800 dark:text-slate-100">{schedule.activityName}</p>
          {schedule.nextDate === localTodayIso() && (
            <span className="rounded-full bg-[#D6ECFF] px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-[#0069D9] dark:bg-[#0A2A4A] dark:text-[#4EA8FF]">Hoy</span>
          )}
        </div>
        <p className="text-xs text-slate-500 dark:text-slate-400">{dayLabel(schedule.dayOfWeek)} {shortDate(schedule.nextDate)}</p>
        <p className="text-xs text-slate-500 dark:text-slate-400">{[schedule.poolName, schedule.instructorName].filter(Boolean).join(' · ')}</p>
      </div>
    </div>
  )
}

function AttendanceRow({ attendance, compact }: { attendance: NatatoriosPortalAttendance; compact?: boolean }) {
  return (
    <div className={`flex items-center justify-between gap-3 ${compact ? '' : 'px-4 py-3'}`}>
      <div>
        <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">{attendance.activityName || 'Asistencia'}</p>
        <p className="text-xs text-slate-500 dark:text-slate-400">{shortDate(attendance.occurrenceDate)} {attendance.scheduleLabel ? `· ${localizeDayNames(attendance.scheduleLabel)}` : ''}</p>
      </div>
      <StatusBadge status={attendance.status} label={attendance.status === 'Present' ? 'Presente' : attendance.status === 'Absent' ? 'Ausente' : attendance.status === 'JustifiedAbsence' ? 'Justificada' : attendance.status === 'Recovered' ? 'Recuperada' : 'Cancelada'} />
    </div>
  )
}

function RecoveryRow({ recovery }: { recovery: NatatoriosPortalRecovery }) {
  return (
    <div className="flex flex-col gap-2 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">{recovery.reason}</p>
        <p className="text-xs text-slate-500 dark:text-slate-400">Original {shortDate(recovery.originalDate)} · Recuperación {recovery.recoveryDate ? shortDate(recovery.recoveryDate) : 'sin fecha'}</p>
        {recovery.reviewReason && <p className="text-[11px] text-slate-400">{recovery.reviewReason}</p>}
      </div>
      <div className="self-start sm:self-center">
        <StatusBadge
          status={recovery.status}
          label={recovery.status === 'Pending' ? 'Pendiente' : recovery.status === 'Approved' ? 'Aprobada' : recovery.status === 'Rejected' ? 'Rechazada' : recovery.status === 'Used' ? 'Usada' : recovery.status === 'Expired' ? 'Vencida' : 'Cancelada'}
        />
      </div>
    </div>
  )
}

function SubmissionList({
  submissions,
  loading,
  error,
  page,
  pageSize,
  totalCount,
  onPageChange,
  onPageSizeChange,
  onProof,
}: {
  submissions: NatatoriosPaymentSubmission[]
  loading: boolean
  error: string
  page: number
  pageSize: number
  totalCount: number
  onPageChange: (page: number) => void
  onPageSizeChange: (pageSize: number) => void
  onProof: (submission: NatatoriosPaymentSubmission, proofId: string) => void
}) {
  return (
    <Card className="p-0">
      <div className="flex items-center gap-2 border-b border-slate-200 px-4 py-3 dark:border-slate-800">
        <FileText className="h-4 w-4 text-slate-400" />
        <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100">Solicitudes de comprobantes</h3>
      </div>
      {loading ? <div className="flex justify-center py-10"><Spinner /></div> :
       error ? <div className="p-6"><FormError message={error} /></div> :
       submissions.length === 0 ? <div className="p-6"><EmptyState icon={<FileText className="h-10 w-10 text-slate-400" />} title="Sin solicitudes" description="No presentaste comprobantes todavía." /></div> : (
        <div className="divide-y divide-slate-100 dark:divide-slate-800">
          {submissions.map((submission) => (
            <div key={submission.id} className="flex flex-col gap-2 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <div className="flex items-center gap-2">
                  <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">{money(submission.declaredAmount)}</p>
                  <Badge variant={SUBMISSION_TONE[submission.status]}>{SUBMISSION_LABEL[submission.status]}</Badge>
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400">{submission.items.length} cuota(s) · Total {money(submission.totalAmount)} · {dateTime(submission.createdAtUtc)}</p>
                {submission.excessAmount > 0 && <p className="text-[11px] text-amber-600">Excedente {money(submission.excessAmount)} · {submission.excessResolution}</p>}
                {submission.reviewNote && <p className="text-[11px] text-slate-400">{submission.reviewNote}</p>}
              </div>
              <div className="flex flex-wrap gap-1">
                {submission.proofs.map((proof) => (
                  <Button key={proof.id} variant="ghost" size="sm" onClick={() => onProof(submission, proof.id)}>
                    <Download className="h-4 w-4" /> {proof.fileName}
                  </Button>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
      {totalCount > pageSize && (
        <Pagination
          page={page}
          pageSize={pageSize}
          totalCount={totalCount}
          onPageChange={onPageChange}
          pageSizeOptions={[10, 20, 50]}
          onPageSizeChange={onPageSizeChange}
          showPageNumbers
        />
      )}
    </Card>
  )
}
