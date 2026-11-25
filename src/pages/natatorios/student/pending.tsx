import { useEffect, useMemo, useState } from 'react'
import { useParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { getApiError } from '@/lib/api'
import { natatoriosApi } from '@/lib/natatorios-api'
import { useToast } from '@/components/ui/toast'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Select } from '@/components/ui/select'
import { Modal } from '@/components/ui/modal'
import { Spinner } from '@/components/ui/spinner'
import { EmptyState } from '@/components/ui/empty-state'
import { Badge } from '@/components/ui/badge'
import { Pagination } from '@/components/ui/pagination'
import { NatatoriosPageHeader } from '../components/page-header'
import { localTodayIso } from '../lib'
import {
  FieldLabel,
  FormError,
  NatatoriosKpiCard,
  SectionTabs,
  StatusBadge,
  chargeStatusLabel,
  dateTime,
  money,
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
  KeyRound,
  RotateCcw,
  Upload,
  Waves,
} from 'lucide-react'

type PortalTab = 'home' | 'activities' | 'schedules' | 'free-swim' | 'charges' | 'payments' | 'attendance' | 'recoveries' | 'credential' | 'profile'

const TABS: { value: PortalTab; label: string }[] = [
  { value: 'home', label: 'Inicio' },
  { value: 'activities', label: 'Actividades' },
  { value: 'schedules', label: 'Horarios' },
  { value: 'free-swim', label: 'Natación libre' },
  { value: 'charges', label: 'Cuotas' },
  { value: 'payments', label: 'Pagos' },
  { value: 'attendance', label: 'Asistencias' },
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

  const [tab, setTab] = useState<PortalTab>('home')
  const [selectedMemberId, setSelectedMemberId] = useState('')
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
  const [credentialToken, setCredentialToken] = useState('')
  const [issuingCredential, setIssuingCredential] = useState(false)
  const [recoveryOpen, setRecoveryOpen] = useState(false)
  const [recoveryEnrollmentId, setRecoveryEnrollmentId] = useState('')
  const [recoveryScheduleId, setRecoveryScheduleId] = useState('')
  const [recoveryDate, setRecoveryDate] = useState(localTodayIso())
  const [recoveryReason, setRecoveryReason] = useState('')
  const [recoveryNotes, setRecoveryNotes] = useState('')
  const [recoveryBusy, setRecoveryBusy] = useState(false)
  const [recoveryError, setRecoveryError] = useState('')
  const [freeSwimDate, setFreeSwimDate] = useState(localTodayIso())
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
    setCredentialToken('')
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

  const paymentsQuery = useQuery({
    queryKey: ['natatorios-portal-payments', slug, selectedMemberId, paymentPage, pageSize],
    queryFn: () => natatoriosApi.portal.payments(slug, selectedMemberId, { page: paymentPage, pageSize }),
    enabled: !!slug && !!selectedMemberId && tab === 'payments',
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

  const submissionsQuery = useQuery({
    queryKey: ['natatorios-portal-submissions', slug, submissionPage, pageSize],
    queryFn: () => natatoriosApi.portal.submissions(slug, { page: submissionPage, pageSize }),
    enabled: !!slug && (tab === 'charges' || tab === 'payments'),
    retry: false,
  })

  const credentialQuery = useQuery({
    queryKey: ['natatorios-portal-credential', slug, selectedMemberId],
    queryFn: () => natatoriosApi.portal.credential(slug, selectedMemberId),
    enabled: !!slug && !!selectedMemberId && tab === 'credential',
    retry: false,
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

  async function issueCredential() {
    setIssuingCredential(true)
    try {
      const result = await natatoriosApi.portal.issueCredential(slug, selectedMemberId, { type: 'Qr' })
      setCredentialToken(result.token)
      toast('Credencial generada. Guardá el código, no volverá a mostrarse.')
      await credentialQuery.refetch()
    } catch (error) {
      toast(getApiError(error) || 'No se pudo generar la credencial.', 'error')
    } finally {
      setIssuingCredential(false)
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
    <div className="flex flex-col gap-4 sm:gap-5">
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
        <Card className="divide-y divide-slate-100 dark:divide-slate-800">
          {!dashboard || dashboard.upcomingClasses.length === 0 ? (
            <div className="p-6"><EmptyState icon={<CalendarDays className="h-10 w-10 text-slate-400" />} title="Sin próximas clases" description="No hay horarios próximos." /></div>
          ) : dashboard.upcomingClasses.map((schedule) => <ScheduleRow key={`${schedule.scheduleId}-${schedule.nextDate}`} schedule={schedule} />)}
        </Card>
      )}

      {tab === 'free-swim' && (
        <div className="flex flex-col gap-4">
          <Card className="p-4">
            <div className="max-w-xs">
              <FieldLabel>Fecha</FieldLabel>
              <Input type="date" value={freeSwimDate} min={localTodayIso()} onChange={(event) => setFreeSwimDate(event.target.value)} />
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
                       <p className="text-xs text-slate-500">{slot.poolName || 'Pileta'} · {slot.spaceName || 'Sin espacio'} · {slot.available} lugar(es)</p>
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

      {tab === 'charges' && (
        <div className="flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100">Cuotas</h3>
              <p className="text-xs text-slate-500">Total pendiente: {money(chargesQuery.data?.totalOutstanding ?? 0)}</p>
            </div>
            <Button className="bg-[#3478FF] text-white hover:bg-[#2563EB]" size="sm" onClick={openSubmission} disabled={!selectedMemberId}>
              <Upload className="h-4 w-4" /> Presentar comprobante
            </Button>
          </div>

          <Card className="p-0">
            {chargesQuery.isLoading ? <div className="flex justify-center py-12"><Spinner /></div> :
             chargesQuery.isError ? <div className="p-6"><FormError message={getApiError(chargesQuery.error)} /></div> :
             !chargesQuery.data || chargesQuery.data.items.length === 0 ? <div className="p-6"><EmptyState icon={<FileText className="h-10 w-10 text-slate-400" />} title="Sin cuotas" description="No hay cuotas registradas." /></div> : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {chargesQuery.data.items.map((charge) => (
                  <div key={charge.id} className="flex flex-col gap-2 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">{charge.planName} · {charge.periodMonth}/{charge.periodYear}</p>
                      <p className="text-xs text-slate-500">Vence {shortDate(charge.dueDate)} · {chargeStatusLabel[charge.status]}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-bold text-slate-800 dark:text-slate-100">{money(charge.outstandingAmount)}</p>
                      <p className="text-[11px] text-slate-400">Total {money(charge.totalAmount)} · Pagado {money(charge.paidAmount)}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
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
        <div className="flex flex-col gap-4">
          <Card className="p-0">
            {paymentsQuery.isLoading ? <div className="flex justify-center py-12"><Spinner /></div> :
             paymentsQuery.isError ? <div className="p-6"><FormError message={getApiError(paymentsQuery.error)} /></div> :
             !paymentsQuery.data || paymentsQuery.data.items.length === 0 ? <div className="p-6"><EmptyState icon={<CreditCard className="h-10 w-10 text-slate-400" />} title="Sin pagos" description="No hay pagos registrados." /></div> : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {paymentsQuery.data.items.map((payment) => (
                  <div key={payment.id} className="flex items-center justify-between gap-3 px-4 py-3">
                    <div>
                      <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">{money(payment.amount)}</p>
                      <p className="text-xs text-slate-500">{paymentStatusLabel[payment.status]} · {payment.provider || payment.paymentMethod}</p>
                    </div>
                    <p className="text-xs text-slate-400">{dateTime(payment.paidAtUtc || payment.createdAtUtc)}</p>
                  </div>
                ))}
              </div>
            )}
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

      {tab === 'attendance' && (
        <Card className="p-0">
          {attendanceQuery.isLoading ? <div className="flex justify-center py-12"><Spinner /></div> :
           attendanceQuery.isError ? <div className="p-6"><FormError message={getApiError(attendanceQuery.error)} /></div> :
           !attendanceQuery.data || attendanceQuery.data.items.length === 0 ? <div className="p-6"><EmptyState icon={<ClipboardList className="h-10 w-10 text-slate-400" />} title="Sin asistencias" description="No hay registros de asistencia." /></div> : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {attendanceQuery.data.items.map((attendance) => <AttendanceRow key={attendance.id} attendance={attendance} />)}
            </div>
          )}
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
        </Card>
      )}

      {tab === 'recoveries' && (
        <Card className="p-0">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-4 py-3 dark:border-slate-800">
            <div>
              <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">Recuperaciones</p>
              <p className="text-xs text-slate-500">Solicitá una recuperación si la institución tiene las reglas habilitadas.</p>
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
        </Card>
      )}

      <Modal
        open={recoveryOpen}
        onClose={() => { if (!recoveryBusy) setRecoveryOpen(false) }}
        title="Solicitar recuperación"
        description="La solicitud queda pendiente de aprobación administrativa."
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
                  {schedule.dayOfWeek} · {schedule.startTime.slice(0, 5)}–{schedule.endTime.slice(0, 5)}
                </option>
              ))}
            </Select>
          </div>

          <div>
            <FieldLabel required>Fecha de la clase perdida</FieldLabel>
            <Input type="date" value={recoveryDate} onChange={(event) => setRecoveryDate(event.target.value)} />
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
        <Card className="p-5">
          {credentialQuery.isLoading ? <div className="flex justify-center py-8"><Spinner /></div> :
           credentialQuery.isError ? <FormError message={getApiError(credentialQuery.error)} /> : (
            <div className="space-y-4">
              <div className="flex items-center gap-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-cyan-100 text-cyan-600 dark:bg-cyan-500/15 dark:text-cyan-400">
                  <KeyRound className="h-6 w-6" />
                </div>
                <div>
                  <p className="text-sm font-bold text-slate-800 dark:text-slate-100">
                    {credentialQuery.data?.hasActiveCredential ? 'Credencial activa' : 'Sin credencial activa'}
                  </p>
                  <p className="text-xs text-slate-500">
                    {credentialQuery.data?.issuedAtUtc ? `Emitida ${dateTime(credentialQuery.data.issuedAtUtc)}` : 'Generá una credencial QR para acceder.'}
                  </p>
                </div>
              </div>

              {credentialToken && (
                <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800 dark:border-amber-900 dark:bg-amber-950/30 dark:text-amber-200">
                  <p className="font-semibold">Guardá este código. No se volverá a mostrar.</p>
                  <p className="mt-1 break-all font-mono">{credentialToken}</p>
                </div>
              )}

              <Button className="bg-[#3478FF] text-white hover:bg-[#2563EB]" loading={issuingCredential} onClick={issueCredential}>
                <KeyRound className="h-4 w-4" /> Generar nueva credencial QR
              </Button>
              <p className="text-xs text-slate-500">La credencial anterior se revoca al generar una nueva.</p>
            </div>
          )}
        </Card>
      )}

      {tab === 'profile' && (
        <Card className="p-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-sm font-bold text-slate-800 dark:text-slate-100">{selectedMember?.fullName}</p>
              <p className="text-xs text-slate-500">DNI {selectedMember?.dni} · {selectedMember?.status}</p>
            </div>
            <Badge variant={profile.isResponsible ? 'info' : 'default'}>
              {profile.isResponsible ? 'Responsable familiar' : 'Socio'}
            </Badge>
          </div>

          {profile.members.length > 1 && (
            <div className="mt-5 space-y-2">
              <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100">Integrantes autorizados</h3>
              {profile.members.map((member) => (
                <button key={member.memberId} type="button" onClick={() => setSelectedMemberId(member.memberId)} className="flex w-full items-center justify-between rounded-xl border border-slate-200 px-3 py-2 text-left text-sm dark:border-slate-800">
                  <span>{member.fullName} {member.isOwn ? '(yo)' : ''}</span>
                  <span className="text-xs text-slate-500">DNI {member.dni}</span>
                </button>
              ))}
            </div>
          )}
        </Card>
      )}

      <Modal
        open={submissionOpen}
        onClose={() => setSubmissionOpen(false)}
        title="Presentar comprobante de transferencia"
        description="La presentación no confirma el pago. Queda pendiente de revisión administrativa."
        className="sm:max-w-2xl"
        footer={<div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end"><Button variant="outline" onClick={() => setSubmissionOpen(false)} disabled={submitting}>Cancelar</Button><Button className="bg-[#3478FF] text-white hover:bg-[#2563EB]" loading={submitting} onClick={submitProof}>Enviar solicitud</Button></div>}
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
             eligibleCharges.length === 0 ? <p className="text-sm text-slate-500">No hay cuotas pendientes.</p> : (
              <div className="max-h-64 space-y-2 overflow-y-auto">
                {eligibleCharges.map((charge) => {
                  const selected = selectedCharges.includes(charge.chargeId)
                  return (
                    <button key={charge.chargeId} type="button" onClick={() => toggleCharge(charge.chargeId)} className={`w-full rounded-xl border p-3 text-left text-sm ${selected ? 'border-[#3478FF] bg-blue-50 dark:bg-blue-950/30' : 'border-slate-200 dark:border-slate-800'}`}>
                      <div className="flex items-center justify-between gap-2">
                        <span>{charge.memberFullName} · {charge.periodMonth}/{charge.periodYear} · {charge.planName}</span>
                        <span className="font-semibold">{money(charge.outstandingAmount)}</span>
                      </div>
                      <p className="text-[11px] text-slate-500">Vence {shortDate(charge.dueDate)}</p>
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
            <p className="mt-1 text-[11px] text-slate-500">JPG, PNG, WEBP o PDF hasta 10 MB.</p>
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
          <p className="text-xs text-slate-500">DNI {dashboard.member.dni}</p>
        </div>
        <Badge variant={dashboard.member.status === 'Active' ? 'success' : dashboard.member.status === 'Inactive' ? 'default' : 'warning'}>
          {statusLabel}
        </Badge>
      </Card>

      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 sm:gap-3.5">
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
          {dashboard.upcomingClasses.length === 0 ? <p className="text-sm text-slate-500">No hay clases próximas.</p> : (
            <div className="space-y-2">
              {dashboard.upcomingClasses.map((schedule) => <ScheduleRow key={`${schedule.scheduleId}-${schedule.nextDate}`} schedule={schedule} />)}
            </div>
          )}
        </Card>

        <Card className="p-5">
          <h3 className="mb-3 text-sm font-bold text-slate-800 dark:text-slate-100">Situación de cuotas</h3>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between"><span className="text-slate-500">Total pendiente</span><span className="font-semibold">{money(dashboard.totalOutstanding)}</span></div>
            <div className="flex justify-between"><span className="text-slate-500">Vencido</span><span className="font-semibold text-rose-600">{money(dashboard.totalOverdue)}</span></div>
            <div className="flex justify-between"><span className="text-slate-500">Próximo vencimiento</span><span className="font-semibold">{dashboard.nextDueDate ? shortDate(dashboard.nextDueDate) : '-'}</span></div>
            <div className="flex justify-between"><span className="text-slate-500">Importe próximo</span><span className="font-semibold">{dashboard.nextDueAmount != null ? money(dashboard.nextDueAmount) : '-'}</span></div>
          </div>
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="p-5">
          <h3 className="mb-3 text-sm font-bold text-slate-800 dark:text-slate-100">Pagos recientes</h3>
          {dashboard.recentPayments.length === 0 ? <p className="text-sm text-slate-500">Sin pagos recientes.</p> : (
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
          {dashboard.recentAttendances.length === 0 ? <p className="text-sm text-slate-500">Sin asistencias recientes.</p> : (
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
      <p className="text-xs text-slate-500">Desde {shortDate(activity.startDate)}{activity.endDate ? ` hasta ${shortDate(activity.endDate)}` : ''}</p>
      <div className="mt-2 flex flex-wrap gap-2">
        {activity.schedules.map((schedule) => (
          <span key={schedule.scheduleId} className="rounded-full bg-slate-100 px-2 py-1 text-[11px] text-slate-600 dark:bg-slate-800 dark:text-slate-300">
            {schedule.dayOfWeek} {schedule.startTime}-{schedule.endTime}
          </span>
        ))}
      </div>
    </div>
  )
}

function ScheduleRow({ schedule, compact }: { schedule: NatatoriosPortalSchedule; compact?: boolean }) {
  return (
    <div className={`flex items-center justify-between gap-3 ${compact ? '' : 'rounded-xl border border-slate-200 px-3 py-2 dark:border-slate-800'}`}>
      <div>
        <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">{schedule.activityName}</p>
        <p className="text-xs text-slate-500">{schedule.dayOfWeek} {schedule.startTime}-{schedule.endTime} · {shortDate(schedule.nextDate)}</p>
      </div>
      <div className="text-right text-xs text-slate-500">
        {schedule.levelName && <p>{schedule.levelName}</p>}
        {schedule.instructorName && <p>{schedule.instructorName}</p>}
        {schedule.poolName && <p>{schedule.poolName}</p>}
      </div>
    </div>
  )
}

function AttendanceRow({ attendance, compact }: { attendance: NatatoriosPortalAttendance; compact?: boolean }) {
  return (
    <div className={`flex items-center justify-between gap-3 ${compact ? '' : 'px-4 py-3'}`}>
      <div>
        <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">{attendance.activityName || 'Asistencia'}</p>
        <p className="text-xs text-slate-500">{shortDate(attendance.occurrenceDate)} {attendance.scheduleLabel ? `· ${attendance.scheduleLabel}` : ''}</p>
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
        <p className="text-xs text-slate-500">Original {shortDate(recovery.originalDate)} · Recuperación {recovery.recoveryDate ? shortDate(recovery.recoveryDate) : 'sin fecha'}</p>
        {recovery.reviewReason && <p className="text-[11px] text-slate-400">{recovery.reviewReason}</p>}
      </div>
      <StatusBadge
        status={recovery.status}
        label={recovery.status === 'Pending' ? 'Pendiente' : recovery.status === 'Approved' ? 'Aprobada' : recovery.status === 'Rejected' ? 'Rechazada' : recovery.status === 'Used' ? 'Usada' : recovery.status === 'Expired' ? 'Vencida' : 'Cancelada'}
      />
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
                <p className="text-xs text-slate-500">{submission.items.length} cuota(s) · Total {money(submission.totalAmount)} · {dateTime(submission.createdAtUtc)}</p>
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
      <Pagination
        page={page}
        pageSize={pageSize}
        totalCount={totalCount}
        onPageChange={onPageChange}
        pageSizeOptions={[10, 20, 50]}
        onPageSizeChange={onPageSizeChange}
        showPageNumbers
      />
    </Card>
  )
}
