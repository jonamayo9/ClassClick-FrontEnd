import { useMemo, useRef, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Link, useParams } from 'react-router-dom'
import { apiService } from '@/lib/api'
import { Card } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Spinner } from '@/components/ui/spinner'
import { EmptyState } from '@/components/ui/empty-state'

type Tab = 'resumen' | 'asistencia' | 'calificaciones' | 'academico' | 'pagos' | 'documentos' | 'comunicaciones' | 'autorizaciones'

interface FamilySummary {
  studentUserId: string
  fullName: string
  canViewAcademic: boolean
  canViewAttendance: boolean
  canViewGrades: boolean
  canViewPayments: boolean
  canPay: boolean
  canViewDocuments: boolean
  canAuthorize: boolean
  totalBalanceDue: number
  overdueCount: number
  pendingAuthorizations: number
  averageAttendance: number
  averageGrade: number | null
  enrollments: FamilyEnrollment[]
}

interface FamilyEnrollment {
  id: string
  commissionId: string
  siteName?: string | null
  trainingName: string
  commissionName: string
  startDate: string
  endDate: string
  status: string
  academicSituation: string
  totalContractual: number
  totalPaid: number
  balanceDue: number
  overdueCount: number
  nextDueDateUtc?: string | null
  currency: string
}

interface AttendanceSummary {
  commissionEnrollmentId: string
  trainingName: string
  commissionName: string
  total: number
  presente: number
  tarde: number
  ausente: number
  justificado: number
  attendancePercentage: number
  records: { id: string; date: string; status: string; observation?: string | null }[]
}

interface FamilyGrade {
  id: string
  trainingName: string
  commissionName: string
  subjectName: string
  assessmentName: string
  score: number
  maxScore: number
  observations?: string | null
  publishedAtUtc?: string | null
}

interface Obligation {
  id: string
  commissionEnrollmentId: string
  description: string
  amount: number
  currency: string
  dueDateUtc: string
  status: string
  moraAmount: number
  totalToPay: number
  periodLabel?: string | null
}

interface Payment {
  id: string
  commissionEnrollmentId: string
  obligationDescription: string
  paymentMethod: string
  status: string
  totalAmount: number
  currency: string
  createdAtUtc: string
  approvedAtUtc?: string | null
  transferAlias?: string | null
  transferCbu?: string | null
  receiptId?: string | null
}

interface FamilyDocument {
  assignmentId: string
  fileId?: string | null
  documentTypeName: string
  fileName?: string | null
  status: string
  dueDateUtc?: string | null
  expirationDateUtc?: string | null
  assignedAtUtc: string
}

interface Communication {
  id: string
  source: string
  title: string
  text?: string | null
  isRead: boolean
  readAtUtc?: string | null
  createdAtUtc: string
}

interface Authorization {
  id: string
  title: string
  description?: string | null
  status: string
  dueDateUtc?: string | null
  guardianName?: string | null
  respondedAtUtc?: string | null
  responseNote?: string | null
  createdAtUtc: string
}

interface AcademicData {
  enrollments: Array<{
    enrollmentId: string
    trainingName?: string | null
    commissionName: string
    siteName?: string | null
    status: string
    subjects: Array<{
      id: string
      name: string
      teacherName?: string | null
      weeklyHours?: number | null
      schedule: Array<{ dayOfWeek: number; startTime: string; endTime: string; roomName?: string | null; modality: string }>
    }>
  }>
}

interface RequirementRow {
  enrollmentId: string
  commissionName: string
  subjectId: string
  subjectName?: string | null
  eligible: boolean
  pending: Array<{ type: string; message: string }>
}

const money = (value: number, currencyCode = 'ARS') =>
  new Intl.NumberFormat('es-AR', { style: 'currency', currency: currencyCode || 'ARS', maximumFractionDigits: 2 }).format(value)

const date = (value?: string | null) => (value ? new Date(value).toLocaleDateString('es-AR') : '—')

function statusBadge(status: string) {
  const s = status.toLowerCase()
  if (s.includes('approved') || s.includes('paid') || s.includes('activo') || s.includes('aprob')) return <Badge variant="success">{status}</Badge>
  if (s.includes('pending') || s.includes('review') || s.includes('pend')) return <Badge variant="warning">{status}</Badge>
  if (s.includes('rejected') || s.includes('overdue') || s.includes('cancel')) return <Badge variant="danger">{status}</Badge>
  return <Badge variant="default">{status}</Badge>
}

export function FamiliaChildPage() {
  const { companySlug, studentId } = useParams<{ companySlug: string; studentId: string }>()
  const slug = companySlug ?? ''
  const childId = studentId ?? ''
  const [tab, setTab] = useState<Tab>('resumen')
  const [payFiles, setPayFiles] = useState<Record<string, File | null>>({})
  const [expandedCommunication, setExpandedCommunication] = useState<string | null>(null)
  const [unreadOnly, setUnreadOnly] = useState(false)
  const readInFlightRef = useRef<Set<string>>(new Set())
  const qc = useQueryClient()

  const summaryQuery = useQuery({
    queryKey: ['familia-summary', slug, childId],
    queryFn: () => apiService.get<FamilySummary>(`/api/educativa/family/${slug}/children/${childId}/summary`),
    enabled: !!slug && !!childId,
  })

  const summary = summaryQuery.data

  const attendanceQuery = useQuery({
    queryKey: ['familia-attendance', slug, childId],
    queryFn: () => apiService.get<AttendanceSummary[]>(`/api/educativa/family/${slug}/children/${childId}/attendance`),
    enabled: !!summary?.canViewAttendance && tab === 'asistencia',
  })

  const gradesQuery = useQuery({
    queryKey: ['familia-grades', slug, childId],
    queryFn: () => apiService.get<FamilyGrade[]>(`/api/educativa/family/${slug}/children/${childId}/grades`),
    enabled: !!summary?.canViewGrades && tab === 'calificaciones',
  })

  const academicQuery = useQuery({
    queryKey: ['familia-academic', slug, childId],
    queryFn: () => apiService.get<AcademicData>(`/api/educativa/family/${slug}/children/${childId}/academic`),
    enabled: !!summary?.canViewAcademic && tab === 'academico',
  })

  const requirementsQuery = useQuery({
    queryKey: ['familia-requirements', slug, childId],
    queryFn: () => apiService.get<RequirementRow[]>(`/api/educativa/family/${slug}/children/${childId}/requirements`),
    enabled: !!summary?.canViewAcademic && tab === 'academico',
  })

  const obligationsQuery = useQuery({    queryKey: ['familia-obligations', slug, childId],
    queryFn: () => apiService.get<Obligation[]>(`/api/educativa/family/${slug}/children/${childId}/obligations`),
    enabled: !!summary?.canViewPayments && tab === 'pagos',
  })

  const paymentsQuery = useQuery({
    queryKey: ['familia-payments', slug, childId],
    queryFn: () => apiService.get<Payment[]>(`/api/educativa/family/${slug}/children/${childId}/payments`),
    enabled: !!summary?.canViewPayments && tab === 'pagos',
  })

  const documentsQuery = useQuery({
    queryKey: ['familia-documents', slug, childId],
    queryFn: () => apiService.get<FamilyDocument[]>(`/api/educativa/family/${slug}/children/${childId}/documents`),
    enabled: !!summary?.canViewDocuments && tab === 'documentos',
  })

  const communicationsQuery = useQuery({
    queryKey: ['familia-communications', slug, childId],
    queryFn: () => apiService.get<Communication[]>(`/api/educativa/family/${slug}/children/${childId}/communications`),
    enabled: !!summary,
  })

  const markCommunicationRead = useMutation({
    mutationFn: (id: string) => apiService.post<{ read: boolean; readAtUtc?: string | null }>(
      `/api/educativa/${slug}/communications/${id}/read`,
    ),
    onMutate: async (id) => {
      const key = ['familia-communications', slug, childId]
      await qc.cancelQueries({ queryKey: key })
      const previous = qc.getQueryData<Communication[]>(key)
      qc.setQueryData<Communication[]>(key, (current) =>
        current?.map((item) =>
          item.source === 'communication' && item.id === id
            ? { ...item, isRead: true, readAtUtc: item.readAtUtc ?? new Date().toISOString() }
            : item,
        ),
      )
      return { previous }
    },
    onError: (_error, id, context) => {
      if (context?.previous) {
        qc.setQueryData(['familia-communications', slug, childId], context.previous)
      }
      readInFlightRef.current.delete(id)
    },
    onSuccess: (data, id) => {
      qc.setQueryData<Communication[]>(['familia-communications', slug, childId], (current) =>
        current?.map((item) =>
          item.source === 'communication' && item.id === id
            ? { ...item, isRead: true, readAtUtc: data?.readAtUtc ?? item.readAtUtc ?? null }
            : item,
        ),
      )
    },
  })

  const communications = Array.isArray(communicationsQuery.data) ? communicationsQuery.data : []
  const unreadCommunications = communications.filter((item) => item.source === 'communication' && !item.isRead)
  const visibleCommunications = unreadOnly ? unreadCommunications : communications

  const toggleCommunication = (item: Communication) => {
    const key = `${item.source}-${item.id}`
    const willOpen = expandedCommunication !== key
    setExpandedCommunication(willOpen ? key : null)
    if (
      willOpen &&
      item.source === 'communication' &&
      !item.isRead &&
      !readInFlightRef.current.has(item.id)
    ) {
      readInFlightRef.current.add(item.id)
      markCommunicationRead.mutate(item.id)
    }
  }

  const authorizationsQuery = useQuery({
    queryKey: ['familia-authorizations', slug, childId],
    queryFn: () => apiService.get<Authorization[]>(`/api/educativa/family/${slug}/children/${childId}/authorizations`),
    enabled: !!summary && tab === 'autorizaciones',
  })

  const respondMutation = useMutation({
    mutationFn: ({ id, approve }: { id: string; approve: boolean }) =>
      apiService.post(`/api/educativa/family/${slug}/children/${childId}/authorizations/${id}/respond`, { approve }),
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: ['familia-authorizations', slug, childId] })
      await qc.invalidateQueries({ queryKey: ['familia-summary', slug, childId] })
    },
  })

  const payMutation = useMutation({
    mutationFn: ({ obligation }: { obligation: Obligation }) => {
      const file = payFiles[obligation.id]
      if (!file) throw new Error('Adjuntá el comprobante.')
      const form = new FormData()
      form.append('enrollmentObligationId', obligation.id)
      form.append('file', file)
      return apiService.postForm(
        `/api/educativa/family/${slug}/children/${childId}/enrollments/${obligation.commissionEnrollmentId}/payments/transfer`,
        form,
      )
    },
    onSuccess: async (_data, variables) => {
      setPayFiles((prev) => ({ ...prev, [variables.obligation.id]: null }))
      await Promise.all([
        qc.invalidateQueries({ queryKey: ['familia-obligations', slug, childId] }),
        qc.invalidateQueries({ queryKey: ['familia-payments', slug, childId] }),
        qc.invalidateQueries({ queryKey: ['familia-summary', slug, childId] }),
      ])
    },
  })

  const openDocument = async (fileId?: string | null) => {
    if (!fileId) return
    const res = await apiService.get<{ url: string }>(`/api/educativa/family/${slug}/children/${childId}/documents/${fileId}/url`)
    window.open(res.url, '_blank', 'noopener,noreferrer')
  }

  const openReceipt = async (paymentId: string) => {
    const res = await apiService.get<{ receiptUrl: string }>(
      `/api/educativa/family/${slug}/children/${childId}/payments/${paymentId}/receipt`,
    )
    window.open(res.receiptUrl, '_blank', 'noopener,noreferrer')
  }

  const tabs = useMemo(() => {
    if (!summary) return [] as { id: Tab; label: string }[]
    return [
      { id: 'resumen' as Tab, label: 'Resumen' },
      ...(summary.canViewAttendance ? [{ id: 'asistencia' as Tab, label: 'Asistencia' }] : []),
      ...(summary.canViewGrades ? [{ id: 'calificaciones' as Tab, label: 'Calificaciones' }] : []),
      ...(summary.canViewAcademic ? [{ id: 'academico' as Tab, label: 'Académico' }] : []),
      ...(summary.canViewPayments ? [{ id: 'pagos' as Tab, label: 'Pagos' }] : []),
      ...(summary.canViewDocuments ? [{ id: 'documentos' as Tab, label: 'Documentos' }] : []),
      { id: 'comunicaciones' as Tab, label: unreadCommunications.length > 0 ? `Comunicaciones (${unreadCommunications.length})` : 'Comunicaciones' },
      { id: 'autorizaciones' as Tab, label: 'Autorizaciones' },
    ]
  }, [summary, unreadCommunications.length])

  if (summaryQuery.isLoading) {
    return <div className="flex justify-center p-16"><Spinner /></div>
  }

  if (summaryQuery.isError || !summary) {
    return <Card className="p-6 text-sm text-red-600">No se pudo cargar la información del alumno.</Card>
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link to={`/familia/${slug}`} className="text-xs font-bold text-violet-600 hover:underline dark:text-violet-300">
            ← Volver a mis alumnos
          </Link>
          <h1 className="mt-1 text-2xl font-black text-slate-900 dark:text-white">{summary.fullName}</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">Portal de familias</p>
          <div className="mt-2 flex gap-2">
            <Link to={`/familia/${slug}/alumno/${summary.studentUserId}/calendario`} className="rounded-lg bg-violet-50 px-3 py-1 text-xs font-bold text-violet-700 dark:bg-violet-950/40 dark:text-violet-300">Calendario</Link>
            <Link to={`/familia/${slug}/alumno/${summary.studentUserId}/trayectoria`} className="rounded-lg bg-violet-50 px-3 py-1 text-xs font-bold text-violet-700 dark:bg-violet-950/40 dark:text-violet-300">Trayectoria</Link>
          </div>
        </div>
        {summary.pendingAuthorizations > 0 && (
          <Badge variant="warning">{summary.pendingAuthorizations} autorización(es) pendiente(s)</Badge>
        )}
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Card className="p-4">
          <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">Saldo pendiente</p>
          <p className={`mt-1 text-xl font-black ${summary.totalBalanceDue > 0 ? 'text-rose-700 dark:text-rose-400' : 'text-emerald-700 dark:text-emerald-400'}`}>
            {summary.canViewPayments ? money(summary.totalBalanceDue) : '—'}
          </p>
        </Card>
        <Card className="p-4">
          <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">Cuotas vencidas</p>
          <p className="mt-1 text-xl font-black text-slate-900 dark:text-white">{summary.canViewPayments ? summary.overdueCount : '—'}</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">Asistencia promedio</p>
          <p className="mt-1 text-xl font-black text-slate-900 dark:text-white">{summary.canViewAttendance ? `${summary.averageAttendance}%` : '—'}</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">Promedio general</p>
          <p className="mt-1 text-xl font-black text-slate-900 dark:text-white">{summary.canViewGrades ? (summary.averageGrade ?? '—') : '—'}</p>
        </Card>
      </div>

      <div className="flex gap-2 overflow-x-auto pb-1">
        {tabs.map((item) => (
          <button
            key={item.id}
            onClick={() => setTab(item.id)}
            className={`whitespace-nowrap rounded-xl px-4 py-2 text-sm font-bold transition ${
              tab === item.id
                ? 'bg-violet-600 text-white shadow-lg shadow-violet-500/20'
                : 'bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-50 dark:bg-slate-900 dark:text-slate-300 dark:ring-slate-700'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {tab === 'resumen' && (
        <Card className="overflow-hidden">
          <div className="border-b border-slate-200 px-5 py-4 dark:border-slate-800">
            <h2 className="text-sm font-black text-slate-900 dark:text-white">Formaciones e inscripciones</h2>
          </div>
          {summary.enrollments.length === 0 ? (
            <EmptyState icon="📚" title="Sin formaciones" description="El alumno todavía no tiene inscripciones." />
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {summary.enrollments.map((enrollment) => (
                <div key={enrollment.id} className="p-5">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="font-black text-slate-900 dark:text-white">{enrollment.trainingName || 'Formación'}</p>
                      <p className="text-sm text-slate-500 dark:text-slate-400">
                        {enrollment.commissionName}{enrollment.siteName ? ` · ${enrollment.siteName}` : ''}
                      </p>
                      <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{date(enrollment.startDate)} → {date(enrollment.endDate)}</p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      {statusBadge(enrollment.status)}
                      <Badge variant="info">{enrollment.academicSituation}</Badge>
                    </div>
                  </div>
                  {summary.canViewPayments && (
                    <div className="mt-3 grid grid-cols-2 gap-2 text-xs sm:grid-cols-4">
                      <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800/70">
                        <p className="text-slate-500 dark:text-slate-400">Contractual</p>
                        <p className="font-bold text-slate-900 dark:text-white">{money(enrollment.totalContractual, enrollment.currency)}</p>
                      </div>
                      <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800/70">
                        <p className="text-slate-500 dark:text-slate-400">Pagado</p>
                        <p className="font-bold text-emerald-700 dark:text-emerald-400">{money(enrollment.totalPaid, enrollment.currency)}</p>
                      </div>
                      <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800/70">
                        <p className="text-slate-500 dark:text-slate-400">Saldo</p>
                        <p className={`font-bold ${enrollment.balanceDue > 0 ? 'text-rose-700 dark:text-rose-400' : 'text-emerald-700 dark:text-emerald-400'}`}>
                          {money(enrollment.balanceDue, enrollment.currency)}
                        </p>
                      </div>
                      <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800/70">
                        <p className="text-slate-500 dark:text-slate-400">Próximo vencimiento</p>
                        <p className="font-bold text-slate-900 dark:text-white">{date(enrollment.nextDueDateUtc)}</p>
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </Card>
      )}

      {tab === 'asistencia' && (
        <Card className="overflow-hidden">
          {attendanceQuery.isLoading ? <div className="flex justify-center p-10"><Spinner /></div> :
            (attendanceQuery.data ?? []).length === 0 ? (
              <EmptyState icon="✅" title="Sin asistencias" description="Todavía no hay registros de asistencia." />
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {(attendanceQuery.data ?? []).map((attendance) => (
                  <div key={attendance.commissionEnrollmentId} className="p-5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="font-black text-slate-900 dark:text-white">{attendance.trainingName}</p>
                        <p className="text-sm text-slate-500 dark:text-slate-400">{attendance.commissionName}</p>
                      </div>
                      <Badge variant={attendance.attendancePercentage >= 75 ? 'success' : 'warning'}>
                        {attendance.attendancePercentage}% ({attendance.presente + attendance.tarde}/{attendance.total})
                      </Badge>
                    </div>
                    <div className="mt-3 grid grid-cols-4 gap-2 text-center text-xs">
                      <div className="rounded-xl bg-emerald-50 p-2 dark:bg-emerald-950/40">Presente <b>{attendance.presente}</b></div>
                      <div className="rounded-xl bg-amber-50 p-2 dark:bg-amber-950/40">Tarde <b>{attendance.tarde}</b></div>
                      <div className="rounded-xl bg-rose-50 p-2 dark:bg-rose-950/40">Ausente <b>{attendance.ausente}</b></div>
                      <div className="rounded-xl bg-blue-50 p-2 dark:bg-blue-950/40">Justificado <b>{attendance.justificado}</b></div>
                    </div>
                  </div>
                ))}
              </div>
            )}
        </Card>
      )}

      {tab === 'calificaciones' && (
        <Card className="overflow-hidden">
          {gradesQuery.isLoading ? <div className="flex justify-center p-10"><Spinner /></div> :
            (gradesQuery.data ?? []).length === 0 ? (
              <EmptyState icon="📝" title="Sin calificaciones publicadas" description="La institución todavía no publicó calificaciones." />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500 dark:bg-slate-900/60 dark:text-slate-400">
                    <tr>
                      <th className="px-4 py-3">Formación / comisión</th>
                      <th className="px-4 py-3">Materia</th>
                      <th className="px-4 py-3">Evaluación</th>
                      <th className="px-4 py-3">Nota</th>
                      <th className="px-4 py-3">Publicada</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {(gradesQuery.data ?? []).map((grade) => (
                      <tr key={grade.id}>
                        <td className="px-4 py-3">
                          <p className="font-bold text-slate-800 dark:text-slate-100">{grade.trainingName}</p>
                          <p className="text-xs text-slate-500 dark:text-slate-400">{grade.commissionName}</p>
                        </td>
                        <td className="px-4 py-3 text-slate-600 dark:text-slate-300">{grade.subjectName}</td>
                        <td className="px-4 py-3 text-slate-600 dark:text-slate-300">{grade.assessmentName}</td>
                        <td className="px-4 py-3 font-black text-slate-900 dark:text-white">{grade.score}/{grade.maxScore}</td>
                        <td className="px-4 py-3 text-xs text-slate-500 dark:text-slate-400">{date(grade.publishedAtUtc)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
        </Card>
      )}

      {tab === 'academico' && (
        <div className="space-y-4">
          <Card className="overflow-hidden">
            <div className="border-b border-slate-200 p-4 dark:border-slate-800"><h2 className="font-black text-slate-900 dark:text-white">Materias y horarios</h2></div>
            {academicQuery.isLoading ? <div className="flex justify-center p-8"><Spinner /></div> : (academicQuery.data?.enrollments ?? []).length === 0 ? <EmptyState icon="📚" title="Sin materias" description="No hay formaciones activas." /> : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {(academicQuery.data?.enrollments ?? []).map((e) => (
                  <div key={e.enrollmentId} className="p-4">
                    <p className="font-black text-slate-900 dark:text-white">{e.trainingName ?? 'Formación'} · {e.commissionName}</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">{e.siteName ?? 'Sin sede'}</p>
                    <div className="mt-2 space-y-2">
                      {e.subjects.map((s) => (
                        <div key={s.id} className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800/60">
                          <div className="flex flex-wrap justify-between gap-2">
                            <p className="font-bold text-slate-800 dark:text-slate-100">{s.name}</p>
                            <span className="text-xs text-slate-500 dark:text-slate-400">{s.teacherName ?? 'Docente a asignar'}{s.weeklyHours ? ` · ${s.weeklyHours} h/sem` : ''}</span>
                          </div>
                          <div className="mt-1 flex flex-wrap gap-1 text-xs text-slate-500 dark:text-slate-400">
                            {s.schedule.map((c, i) => <span key={i} className="rounded bg-white px-2 py-0.5 dark:bg-slate-900">{c.dayOfWeek} {c.startTime}-{c.endTime}{c.roomName ? ` · ${c.roomName}` : ''}</span>)}
                            {s.schedule.length === 0 && <span>Sin horario asignado.</span>}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>

          <Card className="overflow-hidden">
            <div className="border-b border-slate-200 p-4 dark:border-slate-800"><h2 className="font-black text-slate-900 dark:text-white">Correlatividades y requisitos</h2></div>
            {(requirementsQuery.data ?? []).length === 0 ? <EmptyState icon="✅" title="Sin requisitos pendientes" description="El alumno cumple los requisitos configurados." /> : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {(requirementsQuery.data ?? []).map((r) => (
                  <div key={`${r.enrollmentId}-${r.subjectId}`} className="px-4 py-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="font-bold text-slate-800 dark:text-slate-100">{r.subjectName}</p>
                      <Badge variant={r.eligible ? 'success' : 'warning'}>{r.eligible ? 'Cumple' : 'Pendiente'}</Badge>
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400">{r.commissionName}</p>
                    {r.pending.length > 0 && <ul className="mt-1 list-disc pl-5 text-xs text-rose-700 dark:text-rose-400">{r.pending.map((p, i) => <li key={i}>{p.message}</li>)}</ul>}
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      )}

      {tab === 'pagos' && (
        <div className="space-y-4">
          <Card className="overflow-hidden">
            <div className="border-b border-slate-200 px-5 py-4 dark:border-slate-800">
              <h2 className="text-sm font-black text-slate-900 dark:text-white">Cuotas y obligaciones</h2>
            </div>
            {(obligationsQuery.data ?? []).length === 0 ? (
              <EmptyState icon="💳" title="Sin obligaciones" description="No hay cuotas pendientes." />
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {(obligationsQuery.data ?? []).map((obligation) => (
                  <div key={obligation.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
                    <div>
                      <p className="font-bold text-slate-900 dark:text-white">{obligation.description}</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {obligation.periodLabel ? `${obligation.periodLabel} · ` : ''}Vence {date(obligation.dueDateUtc)}
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      {statusBadge(obligation.status)}
                      <div className="text-right">
                        <p className="font-black text-slate-900 dark:text-white">{money(obligation.totalToPay, obligation.currency)}</p>
                        {obligation.moraAmount > 0 && <p className="text-[11px] text-rose-500">Incluye mora {money(obligation.moraAmount, obligation.currency)}</p>}
                      </div>
                    </div>
                    {obligation.status === 'Pending' && summary.canPay && (
                      <div className="flex w-full flex-wrap items-center justify-end gap-2 sm:w-auto">
                        <input
                          type="file"
                          accept=".pdf,.jpg,.jpeg,.png"
                          onChange={(e) => setPayFiles((prev) => ({ ...prev, [obligation.id]: e.target.files?.[0] ?? null }))}
                          className="max-w-[220px] text-[11px] text-slate-500 dark:text-slate-400"
                        />
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={!payFiles[obligation.id]}
                          loading={payMutation.isPending}
                          onClick={() => payMutation.mutate({ obligation })}
                        >
                          Informar transferencia
                        </Button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </Card>

          <Card className="overflow-hidden">
            <div className="border-b border-slate-200 px-5 py-4 dark:border-slate-800">
              <h2 className="text-sm font-black text-slate-900 dark:text-white">Pagos y comprobantes</h2>
            </div>
            {(paymentsQuery.data ?? []).length === 0 ? (
              <EmptyState icon="🧾" title="Sin pagos" description="Todavía no hay pagos registrados." />
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {(paymentsQuery.data ?? []).map((payment) => (
                  <div key={payment.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
                    <div>
                      <p className="font-bold text-slate-900 dark:text-white">{payment.obligationDescription}</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">{date(payment.createdAtUtc)} · {payment.paymentMethod}</p>
                    </div>
                    <div className="flex items-center gap-3">
                      {statusBadge(payment.status)}
                      <p className="font-black text-slate-900 dark:text-white">{money(payment.totalAmount, payment.currency)}</p>
                      {payment.receiptId && (
                        <Button size="sm" variant="outline" onClick={() => openReceipt(payment.id)}>Recibo</Button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      )}

      {tab === 'documentos' && (
        <Card className="overflow-hidden">
          {(documentsQuery.data ?? []).length === 0 ? (
            <EmptyState icon="📄" title="Sin documentos" description="No hay documentación solicitada o cargada." />
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {(documentsQuery.data ?? []).map((document) => (
                <div key={document.assignmentId} className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
                  <div>
                    <p className="font-bold text-slate-900 dark:text-white">{document.documentTypeName}</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {document.fileName ?? 'Sin archivo'}{document.dueDateUtc ? ` · Vence ${date(document.dueDateUtc)}` : ''}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    {statusBadge(document.status)}
                    <Button size="sm" variant="outline" disabled={!document.fileId} onClick={() => openDocument(document.fileId)}>
                      Ver
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      )}

      {tab === 'comunicaciones' && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm text-slate-500 dark:text-slate-400">
              {unreadCommunications.length === 0 ? 'Todo leído' : `${unreadCommunications.length} comunicado(s) sin leer`}
            </p>
            <Button
              size="sm"
              variant={unreadOnly ? 'primary' : 'outline'}
              onClick={() => setUnreadOnly((value) => !value)}
            >
              {unreadOnly ? 'Ver todos' : 'Solo no leídos'}
            </Button>
          </div>

          {markCommunicationRead.isError && (
            <Card className="border border-rose-200 p-4 text-sm text-rose-700 dark:border-rose-900 dark:text-rose-300">
              No se pudo marcar la lectura. Volvé a abrir el comunicado para reintentar.
            </Card>
          )}

          {communicationsQuery.isLoading ? (
            <div className="flex justify-center p-10"><Spinner /></div>
          ) : communicationsQuery.isError ? (
            <Card className="p-5 text-sm text-rose-700 dark:text-rose-300">
              <p>No se pudieron cargar las comunicaciones.</p>
              <Button size="sm" variant="outline" className="mt-2" onClick={() => communicationsQuery.refetch()}>Reintentar</Button>
            </Card>
          ) : visibleCommunications.length === 0 ? (
            <Card>
              <EmptyState
                icon="📣"
                title={unreadOnly ? 'Sin comunicados pendientes' : 'Sin comunicaciones'}
                description={unreadOnly ? 'Todos los comunicados están leídos.' : 'No hay novedades por ahora.'}
              />
            </Card>
          ) : (
            visibleCommunications.map((item) => {
              const key = `${item.source}-${item.id}`
              const isOpen = expandedCommunication === key
              const isInstitutional = item.source === 'communication'
              return (
                <Card key={key} className="overflow-hidden p-0">
                  <button
                    type="button"
                    onClick={() => toggleCommunication(item)}
                    aria-expanded={isOpen}
                    className="w-full px-5 py-4 text-left transition hover:bg-slate-50 dark:hover:bg-slate-800/40"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="break-words font-black text-slate-900 dark:text-white">{item.title}</p>
                        <span className="text-xs text-slate-500 dark:text-slate-400">{new Date(item.createdAtUtc).toLocaleString('es-AR')}</span>
                      </div>
                      {isInstitutional && (
                        <Badge variant={item.isRead ? 'success' : 'warning'}>{item.isRead ? 'Leído' : 'Sin leer'}</Badge>
                      )}
                    </div>
                    {item.text && (
                      <p className={`mt-2 whitespace-pre-line break-words text-sm text-slate-600 dark:text-slate-300 ${isOpen ? '' : 'line-clamp-2'}`}>
                        {item.text}
                      </p>
                    )}
                    <span className="mt-2 inline-block text-xs font-bold text-violet-600 dark:text-violet-300">
                      {isOpen ? 'Ocultar' : 'Abrir'}
                    </span>
                  </button>
                </Card>
              )
            })
          )}
        </div>
      )}

      {tab === 'autorizaciones' && (
        <div className="space-y-3">
          {(authorizationsQuery.data ?? []).length === 0 ? (
            <Card><EmptyState icon="✍️" title="Sin autorizaciones" description="No hay autorizaciones pendientes." /></Card>
          ) : (
            (authorizationsQuery.data ?? []).map((authorization) => (
              <Card key={authorization.id} className="p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="font-black text-slate-900 dark:text-white">{authorization.title}</p>
                    {authorization.description && <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">{authorization.description}</p>}
                    <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                      {authorization.dueDateUtc ? `Vence ${date(authorization.dueDateUtc)}` : 'Sin vencimiento'}
                      {authorization.respondedAtUtc ? ` · Respondida ${date(authorization.respondedAtUtc)}` : ''}
                    </p>
                  </div>
                  {statusBadge(authorization.status)}
                </div>

                {authorization.status === 'Pending' && summary.canAuthorize && (
                  <div className="mt-3 flex gap-2">
                    <Button
                      size="sm"
                      variant="primary"
                      loading={respondMutation.isPending}
                      onClick={() => respondMutation.mutate({ id: authorization.id, approve: true })}
                    >
                      Autorizar
                    </Button>
                    <Button
                      size="sm"
                      variant="danger"
                      loading={respondMutation.isPending}
                      onClick={() => respondMutation.mutate({ id: authorization.id, approve: false })}
                    >
                      Rechazar
                    </Button>
                  </div>
                )}
                {!summary.canAuthorize && authorization.status === 'Pending' && (
                  <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">No tenés permiso para responder esta autorización.</p>
                )}
              </Card>
            ))
          )}
        </div>
      )}
    </div>
  )
}
