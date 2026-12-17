import { useMemo, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useParams } from 'react-router-dom'
import { apiService } from '@/lib/api'
import { Card } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select } from '@/components/ui/select'
import { Spinner } from '@/components/ui/spinner'
import { EmptyState } from '@/components/ui/empty-state'
import { DatePicker } from '@/components/ui/date-picker'
import { Modal } from '@/components/ui/modal'
import {
  fmtDate, paymentMethodLabel,
  EducativaFinancialPage, EducativaObligationRow, EducativaPaymentRow,
} from '../types'

type Tab = 'operations' | 'generation' | 'benefits' | 'mora' | 'refunds' | 'credits' | 'reports'

interface OperationPayment {
  id: string
  enrollmentObligationId: string
  studentUserId: string
  studentName: string
  obligationDescription: string
  capitalAmount: number
  moraAmount: number
  totalAmount: number
  refundedAmount: number
  isPartial: boolean
  status: string
}
interface Operation {
  id: string
  payerName: string
  paymentMethod: string
  receivedAmount: number
  allocatedAmount: number
  currency: string
  status: string
  source: string
  createdAtUtc: string
  approvedAtUtc?: string | null
  reviewNote?: string | null
  payments: OperationPayment[]
  proofs: Array<{ id: string; fileName: string; fileSizeBytes: number }>
}
interface GenerationRun {
  id: string
  asOfUtc: string
  trigger: string
  includeHistorical: boolean
  created: number
  skipped: number
  skippedInactive: number
  skippedInvalid: number
  createdAtUtc: string
}
interface Benefit {
  id: string
  name: string
  type: string
  scope: string
  trainingId?: string | null
  trainingName?: string | null
  studentUserId?: string | null
  studentName?: string | null
  value: number
  maxAmount?: number | null
  priority: number
  isStackable: boolean
  validFrom?: string | null
  validTo?: string | null
  isActive: boolean
}
interface Refund {
  id: string
  enrollmentPaymentId: string
  studentName: string
  amount: number
  currency: string
  type: string
  status: string
  reason: string
  requestedAtUtc: string
  processedAtUtc?: string | null
  notes?: string | null
}
interface CreditAccount {
  studentUserId: string
  studentName: string
  balance: number
  currency: string
  movements: Array<{ id: string; type: string; source: string; amount: number; balanceAfter: number; reason?: string | null; createdAtUtc: string }>
}
interface FinancialReport {
  billed: number
  collected: number
  pending: number
  overdue: number
  moraGenerated: number
  moraWaived: number
  benefits: number
  refunds: number
  chargebacks: number
  creditsBalance: number
  obligations: number
  payments: number
  bySite: ReportRow[]
  byTraining: ReportRow[]
  byPaymentMethod: ReportRow[]
  byPeriod: ReportRow[]
}
interface ReportRow { key: string; label: string; billed: number; collected: number; pending: number; overdue: number; mora: number }
interface StudentOption { userId: string; fullName: string; email: string }

const money = (value: number, currency = 'ARS') => new Intl.NumberFormat('es-AR', { style: 'currency', currency: currency || 'ARS', maximumFractionDigits: 2 }).format(value ?? 0)

const statusBadge = (status: string) => {
  const s = status.toLowerCase()
  if (s.includes('approved') || s.includes('processed') || s.includes('active')) return <Badge variant="success">{status}</Badge>
  if (s.includes('pending') || s.includes('review') || s.includes('requested')) return <Badge variant="warning">{status}</Badge>
  if (s.includes('reject') || s.includes('void') || s.includes('cancel')) return <Badge variant="danger">{status}</Badge>
  return <Badge variant="info">{status}</Badge>
}

export function EducativaFinancePage() {
  const { companySlug } = useParams<{ companySlug: string }>()
  const slug = companySlug ?? ''
  const qc = useQueryClient()
  const [tab, setTab] = useState<Tab>('operations')
  const [opPage, setOpPage] = useState(1)
  const [generationPage, setGenerationPage] = useState(1)
  const [refundPage, setRefundPage] = useState(1)

  const [method, setMethod] = useState('Cash')
  const [selectedObligations, setSelectedObligations] = useState<Record<string, number>>({})
  const [operationNotes, setOperationNotes] = useState('')
  const [idempotencyKey] = useState(() => `admin-${Date.now()}-${Math.random().toString(36).slice(2)}`)

  const [generationAsOf, setGenerationAsOf] = useState(new Date().toISOString().slice(0, 10))
  const [includeHistorical, setIncludeHistorical] = useState(false)

  const [benefitName, setBenefitName] = useState('')
  const [benefitType, setBenefitType] = useState('Percentage')
  const [benefitScope, setBenefitScope] = useState('Institutional')
  const [benefitValue, setBenefitValue] = useState('')
  const [benefitMax, setBenefitMax] = useState('')
  const [benefitPriority, setBenefitPriority] = useState('0')
  const [benefitStackable, setBenefitStackable] = useState(false)
  const [benefitTrainingId, setBenefitTrainingId] = useState('')
  const [benefitStudentId, setBenefitStudentId] = useState('')

  const [moraObligationId, setMoraObligationId] = useState('')
  const [moraWaiveAmount, setMoraWaiveAmount] = useState('')
  const [moraReason, setMoraReason] = useState('')

  const [dueObligation, setDueObligation] = useState<EducativaObligationRow | null>(null)
  const [dueTemplateId, setDueTemplateId] = useState('')
  const [dueFinalAmount, setDueFinalAmount] = useState('')
  const [dueReason, setDueReason] = useState('')
  const [dueNewDate, setDueNewDate] = useState('')
  const [dueError, setDueError] = useState<string | null>(null)

  const [refundPaymentId, setRefundPaymentId] = useState('')
  const [refundAmount, setRefundAmount] = useState('')
  const [refundType, setRefundType] = useState('Partial')
  const [refundReason, setRefundReason] = useState('')
  const [refundTarget, setRefundTarget] = useState<Refund | null>(null)
  const [refundCredit, setRefundCredit] = useState('')
  const [refundCash, setRefundCash] = useState('')
  const [refundMethod, setRefundMethod] = useState('Cash')
  const [refundNotes, setRefundNotes] = useState('')
  const [refundError, setRefundError] = useState<string | null>(null)

  const [creditStudentId, setCreditStudentId] = useState('')
  const [creditAmount, setCreditAmount] = useState('')
  const [creditReason, setCreditReason] = useState('')
  const [creditAccount, setCreditAccount] = useState<CreditAccount | null>(null)

  const operationsQuery = useQuery({ queryKey: ['finance-operations', slug, opPage], queryFn: () => apiService.get<{ total: number; items: Operation[] }>(`/api/educativa/${slug}/financial/operations?page=${opPage}&pageSize=20`), enabled: !!slug })
  const obligationsQuery = useQuery({ queryKey: ['finance-pending-obligations', slug], queryFn: () => apiService.get<EducativaFinancialPage<EducativaObligationRow>>(`/api/educativa/${slug}/financial/obligations?status=Pending&page=1&pageSize=50`), enabled: !!slug && (tab === 'operations' || tab === 'mora') })
  const generationQuery = useQuery({ queryKey: ['finance-generation', slug, generationPage], queryFn: () => apiService.get<{ total: number; items: GenerationRun[] }>(`/api/educativa/${slug}/financial/generation-runs?page=${generationPage}&pageSize=20`), enabled: !!slug && tab === 'generation' })
  const benefitsQuery = useQuery({ queryKey: ['finance-benefits', slug], queryFn: () => apiService.get<Benefit[]>(`/api/educativa/${slug}/financial/benefits`), enabled: !!slug && tab === 'benefits' })
  const refundsQuery = useQuery({ queryKey: ['finance-refunds', slug, refundPage], queryFn: () => apiService.get<{ total: number; items: Refund[] }>(`/api/educativa/${slug}/financial/refunds?page=${refundPage}&pageSize=20`), enabled: !!slug && tab === 'refunds' })
  const approvedPaymentsQuery = useQuery({ queryKey: ['finance-approved-payments', slug], queryFn: () => apiService.get<EducativaFinancialPage<EducativaPaymentRow>>(`/api/educativa/${slug}/financial/payments?status=Approved&page=1&pageSize=30`), enabled: !!slug && tab === 'refunds' })
  const studentsQuery = useQuery({ queryKey: ['finance-students', slug], queryFn: () => apiService.get<{ items: StudentOption[] }>(`/api/educativa/${slug}/students?page=1&pageSize=50`), enabled: !!slug && (tab === 'credits' || tab === 'benefits') })
  const trainingsQuery = useQuery({ queryKey: ['finance-trainings', slug], queryFn: () => apiService.get<Array<{ id: string; name: string }>>(`/api/educativa/${slug}/trainings`), enabled: !!slug && tab === 'benefits' })
  const reportQuery = useQuery({ queryKey: ['finance-report', slug], queryFn: () => apiService.get<FinancialReport>(`/api/educativa/${slug}/financial/reports`), enabled: !!slug && tab === 'reports' })

  const invalidate = (keys: string[]) => Promise.all(keys.map((key) => qc.invalidateQueries({ queryKey: [key, slug] })))

  const createOperation = useMutation({
    mutationFn: () => {
      const items = Object.entries(selectedObligations).map(([id, amount]) => ({ enrollmentObligationId: id, amount }))
      return apiService.post(`/api/educativa/${slug}/financial/operations`, {
        paymentMethod: method,
        receivedAmount: items.reduce((sum, item) => sum + item.amount, 0),
        idempotencyKey,
        notes: operationNotes || null,
        items,
      })
    },
    onSuccess: async () => {
      setSelectedObligations({})
      setOperationNotes('')
      await invalidate(['finance-operations', 'finance-pending-obligations', 'finance-report'])
    },
  })

  const approveOperation = useMutation({
    mutationFn: (id: string) => apiService.post(`/api/educativa/${slug}/financial/operations/${id}/approve`, { note: 'Aprobado por administración' }),
    onSuccess: () => invalidate(['finance-operations', 'finance-pending-obligations', 'finance-report']),
  })
  const rejectOperation = useMutation({
    mutationFn: (id: string) => apiService.post(`/api/educativa/${slug}/financial/operations/${id}/reject`, { reason: window.prompt('Motivo del rechazo') ?? 'Rechazado' }),
    onSuccess: () => invalidate(['finance-operations', 'finance-report']),
  })

  const runGeneration = useMutation({
    mutationFn: () => apiService.post(`/api/educativa/${slug}/financial/generation/run`, { asOfUtc: `${generationAsOf}T12:00:00Z`, includeHistorical }),
    onSuccess: () => invalidate(['finance-generation', 'finance-pending-obligations', 'finance-report']),
  })

  const createBenefit = useMutation({
    mutationFn: () => apiService.post(`/api/educativa/${slug}/financial/benefits`, {
      name: benefitName,
      type: benefitType,
      scope: benefitScope,
      value: Number(benefitValue),
      maxAmount: benefitMax ? Number(benefitMax) : null,
      priority: Number(benefitPriority || 0),
      isStackable: benefitStackable,
      trainingId: benefitScope === 'Training' ? benefitTrainingId || null : null,
      studentUserId: benefitScope === 'Student' ? benefitStudentId || null : null,
    }),
    onSuccess: async () => {
      setBenefitName(''); setBenefitValue(''); setBenefitMax('')
      setBenefitTrainingId(''); setBenefitStudentId('')
      await invalidate(['finance-benefits'])
    },
  })
  const toggleBenefit = useMutation({
    mutationFn: ({ benefit, active }: { benefit: Benefit; active: boolean }) => apiService.put(`/api/educativa/${slug}/financial/benefits/${benefit.id}`, {
      name: benefit.name,
      type: benefit.type,
      scope: benefit.scope,
      trainingId: benefit.trainingId ?? null,
      studentUserId: benefit.studentUserId ?? null,
      value: benefit.value,
      maxAmount: benefit.maxAmount ?? null,
      priority: benefit.priority,
      isStackable: benefit.isStackable,
      validFrom: benefit.validFrom ?? null,
      validTo: benefit.validTo ?? null,
      isActive: active,
    }),
    onSuccess: () => invalidate(['finance-benefits']),
  })

  const recalcMora = useMutation({
    mutationFn: (obligationId?: string) => apiService.post(`/api/educativa/${slug}/financial/mora/recalculate`, obligationId ? { obligationIds: [obligationId], reason: moraReason || 'Recálculo manual' } : { allPending: true, reason: moraReason || 'Recálculo masivo' }),
    onSuccess: () => invalidate(['finance-pending-obligations', 'finance-report']),
  })
  const waiveMora = useMutation({
    mutationFn: () => apiService.post(`/api/educativa/${slug}/financial/obligations/${moraObligationId}/mora/waive`, { amount: Number(moraWaiveAmount), reason: moraReason || 'Condonación de mora' }),
    onSuccess: async () => { setMoraWaiveAmount(''); await invalidate(['finance-pending-obligations', 'finance-report']) },
  })
  const suspendMora = useMutation({
    mutationFn: (obligationId: string) => apiService.post(`/api/educativa/${slug}/financial/obligations/${obligationId}/mora/suspension`, {
      untilUtc: new Date(Date.now() + 30 * 86400000).toISOString(),
      reason: moraReason || 'Suspensión temporal de mora',
    }),
    onSuccess: () => invalidate(['finance-pending-obligations', 'finance-report']),
  })
  const waiveObligation = useMutation({
    mutationFn: (obligationId: string) => apiService.post(`/api/educativa/${slug}/financial/obligations/${obligationId}/waive`, {
      reason: window.prompt('Motivo de la condonación') ?? 'Condonación administrativa',
    }),
    onSuccess: () => invalidate(['finance-pending-obligations', 'finance-report']),
  })
  const cancelFuture = useMutation({
    mutationFn: (enrollmentId: string) => apiService.post(`/api/educativa/${slug}/financial/enrollments/${enrollmentId}/cancel-future`, {
      reason: window.prompt('Motivo de la baja / cancelación de obligaciones futuras') ?? 'Baja administrativa',
    }),
    onSuccess: () => invalidate(['finance-pending-obligations', 'finance-report']),
  })

  const requestRefund = useMutation({
    mutationFn: () => apiService.post(`/api/educativa/${slug}/financial/refunds`, { enrollmentPaymentId: refundPaymentId, amount: Number(refundAmount), type: refundType, reason: refundReason }),
    onSuccess: async () => { setRefundAmount(''); setRefundReason(''); await invalidate(['finance-refunds']) },
  })

  const refundCreditValue = Number(refundCredit || 0)
  const refundCashValue = Number(refundCash || 0)
  const refundSum = Math.round((refundCreditValue + refundCashValue) * 100) / 100
  const refundRemaining = refundTarget ? Math.round((refundTarget.amount - refundSum) * 100) / 100 : 0
  const refundAmountsValid = !!refundTarget &&
    Number.isFinite(refundCreditValue) && Number.isFinite(refundCashValue) &&
    refundCreditValue >= 0 && refundCashValue >= 0 &&
    refundSum > 0 && Math.abs(refundRemaining) <= 0.01
  const processRefund = useMutation({
    mutationFn: (payload: { refund: Refund; credit: number; cash: number }) => apiService.post(`/api/educativa/${slug}/financial/refunds/${payload.refund.id}/process`, {
      refundMethod: payload.cash > 0 ? refundMethod : null,
      creditAmount: payload.credit,
      cashAmount: payload.cash,
      notes: refundNotes || 'Procesado por administración',
    }),
    onSuccess: async () => {
      setRefundTarget(null)
      setRefundNotes('')
      setRefundError(null)
      await invalidate(['finance-refunds', 'finance-report', 'finance-credits'])
    },
    onError: (err) => setRefundError(err instanceof Error ? err.message : 'No se pudo procesar la devolución.'),
  })
  const rejectRefund = useMutation({
    mutationFn: (id: string) => apiService.post(`/api/educativa/${slug}/financial/refunds/${id}/reject`, { reason: window.prompt('Motivo del rechazo') ?? 'Rechazado' }),
    onSuccess: () => invalidate(['finance-refunds']),
  })

  const loadCredit = useMutation({
    mutationFn: (studentId: string) => apiService.get<CreditAccount>(`/api/educativa/${slug}/financial/credits/${studentId}`),
    onSuccess: (data) => setCreditAccount(data),
  })
  const addCredit = useMutation({
    mutationFn: () => apiService.post(`/api/educativa/${slug}/financial/credits/manual`, { studentUserId: creditStudentId, amount: Number(creditAmount), reason: creditReason, idempotencyKey: `credit-${Date.now()}` }),
    onSuccess: async () => { setCreditAmount(''); setCreditReason(''); if (creditStudentId) loadCredit.mutate(creditStudentId); await invalidate(['finance-report']) },
  })

  const dueDatesQuery = useQuery({
    queryKey: ['obligation-due-dates', slug, dueObligation?.id],
    queryFn: () => apiService.get<{
      dueDates: Array<{ id: string; order: number; monthOffset: number; dueDateUtc: string; incrementType: string; incrementValue: number; baseAmount: number; incrementAmount: number; totalAmount: number; isActive: boolean }>
      payable: { amount: number; baseAmount: number; incrementAmount: number; order: number; dueDateUtc?: string | null; requiresAdminReview: boolean }
    }>(`/api/educativa/${slug}/finance-settings/obligations/${dueObligation!.id}/due-dates`),
    enabled: !!slug && !!dueObligation,
  })
  const dueTemplatesQuery = useQuery({
    queryKey: ['due-date-templates', slug],
    queryFn: () => apiService.get<Array<{ id: string; name: string; isActive: boolean; items: unknown[] }>>(`/api/educativa/${slug}/finance-settings/due-date-templates`),
    enabled: !!slug && !!dueObligation,
  })
  const dueReviewsQuery = useQuery({
    queryKey: ['obligation-admin-reviews', slug, dueObligation?.id],
    queryFn: () => apiService.get<Array<{ id: string; previousAmount: number; finalAmount: number; reason: string; createdAtUtc: string; newDueDateUtc?: string | null }>>(`/api/educativa/${slug}/finance-settings/obligations/${dueObligation!.id}/admin-reviews`),
    enabled: !!slug && !!dueObligation,
  })
  const benefitApplicationsQuery = useQuery({
    queryKey: ['obligation-benefits', slug, dueObligation?.id],
    queryFn: () => apiService.get<Array<{ id: string; benefitName: string; type: string; percentage?: number | null; amount: number; originalAmount: number; resultingAmount: number; appliedAtUtc: string }>>(`/api/educativa/${slug}/financial/obligations/${dueObligation!.id}/benefits`),
    enabled: !!slug && !!dueObligation,
  })
  const applyBenefits = useMutation({
    mutationFn: () => apiService.post(`/api/educativa/${slug}/financial/obligations/${dueObligation!.id}/benefits/recalculate`, {}),
    onSuccess: async () => {
      setDueError(null)
      await benefitApplicationsQuery.refetch()
      await dueDatesQuery.refetch()
      await invalidate(['finance-pending-obligations', 'finance-report'])
    },
    onError: (err) => setDueError(err instanceof Error ? err.message : 'No se pudieron aplicar los beneficios.'),
  })

  const applyDueTemplate = useMutation({
    mutationFn: () => apiService.post(`/api/educativa/${slug}/finance-settings/obligations/${dueObligation!.id}/due-dates/apply-template?templateId=${dueTemplateId}`, {}),
    onSuccess: async () => {
      setDueError(null)
      await dueDatesQuery.refetch()
    },
    onError: (err) => setDueError(err instanceof Error ? err.message : 'No se pudo aplicar la plantilla.'),
  })
  const resolveDue = useMutation({
    mutationFn: () => apiService.post(`/api/educativa/${slug}/finance-settings/obligations/${dueObligation!.id}/admin-review`, {
      finalAmount: Number(dueFinalAmount),
      reason: dueReason,
      newDueDateUtc: dueNewDate ? `${dueNewDate}T23:59:59Z` : null,
    }),
    onSuccess: async () => {
      setDueError(null)
      await dueDatesQuery.refetch()
      await dueReviewsQuery.refetch()
      await invalidate(['finance-pending-obligations', 'finance-report'])
    },
    onError: (err) => setDueError(err instanceof Error ? err.message : 'No se pudo resolver la cuota.'),
  })

  const pendingObligations = obligationsQuery.data?.items ?? []
  const selectedTotal = Object.values(selectedObligations).reduce((a, b) => a + b, 0)
  const report = reportQuery.data

  const openProof = async (operationId: string, proofId: string) => {
    const res = await apiService.get<{ url: string }>(`/api/educativa/${slug}/financial/operations/${operationId}/proofs/${proofId}/view`)
    window.open(res.url, '_blank', 'noopener,noreferrer')
  }

  const openProcessRefund = (refund: Refund) => {
    setRefundTarget(refund)
    setRefundCredit(String(refund.amount))
    setRefundCash('0')
    setRefundMethod('Cash')
    setRefundNotes('')
    setRefundError(null)
  }

  const updateRefundCredit = (value: string) => {
    setRefundCredit(value)
    if (!refundTarget) return
    const parsed = Number(value)
    if (Number.isFinite(parsed)) setRefundCash(String(Math.round((refundTarget.amount - parsed) * 100) / 100))
  }
  const tabs = useMemo(() => [
    ['operations', 'Operaciones'], ['generation', 'Generación'], ['benefits', 'Becas y descuentos'],
    ['mora', 'Mora y cobranzas'], ['refunds', 'Devoluciones'], ['credits', 'Saldos a favor'], ['reports', 'Reportes'],
  ] as [Tab, string][], [])

  return (
    <div className="space-y-5">
      <div className="rounded-2xl border border-slate-200 bg-white text-slate-900 shadow-sm dark:border-slate-700 dark:bg-slate-900 dark:text-white p-5 sm:p-6">
        <h1 className="text-xl font-black sm:text-2xl">Finanzas integrales</h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Pagos parciales y agrupados, generación, beneficios, mora, devoluciones, saldos y reportes.</p>
      </div>

      <div className="flex gap-2 overflow-x-auto pb-1">
        {tabs.map(([id, label]) => (
          <button key={id} onClick={() => setTab(id)}
            className={`whitespace-nowrap rounded-xl px-4 py-2 text-sm font-bold transition ${tab === id ? 'bg-violet-600 text-white' : 'bg-white text-slate-600 ring-1 ring-slate-200 dark:bg-slate-900 dark:text-slate-300 dark:ring-slate-700'}`}>
            {label}
          </button>
        ))}
      </div>

      {tab === 'operations' && (
        <div className="space-y-5">
          <Card className="overflow-hidden">
            <div className="border-b border-slate-200 p-4 dark:border-slate-800">
              <h3 className="font-black text-slate-900 dark:text-white">Cobro agrupado / parcial</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">Seleccioná obligaciones y ajustá el importe imputado. La suma debe coincidir con el dinero recibido.</p>
            </div>
            <div className="grid gap-2 border-b border-slate-200 p-4 dark:border-slate-800 sm:grid-cols-[180px_1fr_auto]">
              <Select value={method} onChange={(e) => setMethod(e.target.value)}>
                <option value="Cash">Efectivo</option>
                <option value="Transfer">Transferencia</option>
                <option value="DebitCard">Débito</option>
                <option value="CreditCard">Crédito</option>
                <option value="MercadoPago">Mercado Pago</option>
              </Select>
              <Input placeholder="Notas / referencia" value={operationNotes} onChange={(e) => setOperationNotes(e.target.value)} />
              <Button variant="primary" disabled={Object.keys(selectedObligations).length === 0} loading={createOperation.isPending} onClick={() => createOperation.mutate()}>
                Cobrar {money(selectedTotal)}
              </Button>
            </div>
            {obligationsQuery.isLoading ? <div className="flex justify-center p-6"><Spinner /></div> : pendingObligations.length === 0 ? <EmptyState icon="💳" title="Sin obligaciones pendientes" description="No hay cuotas para cobrar." /> : (
              <div className="max-h-[420px] divide-y divide-slate-100 overflow-y-auto dark:divide-slate-800">
                {pendingObligations.map((o) => {
                  const selected = o.id in selectedObligations
                  const value = selectedObligations[o.id] ?? o.totalToPay
                  return (
                    <div key={o.id} className="flex flex-wrap items-center gap-2 px-4 py-3 sm:gap-3">
                      <input className="shrink-0" type="checkbox" checked={selected} onChange={(e) => setSelectedObligations((prev) => {
                        const next = { ...prev }
                        if (e.target.checked) next[o.id] = o.totalToPay
                        else delete next[o.id]
                        return next
                      })} />
                      <div className="min-w-0 flex-1 basis-[180px]">
                        <p className="font-bold text-slate-800 dark:text-slate-100">{o.studentName}</p>
                        <p className="text-xs text-slate-500 dark:text-slate-400">{o.description} · {o.trainingName} · vence {fmtDate(o.dueDateUtc)}</p>
                        <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                          {o.periodLabel ? `Período ${o.periodLabel} · ` : ''}
                          {o.snapshotPaymentMode === 'single'
                            ? 'Pago único'
                            : o.snapshotInstallmentCount
                              ? `${o.snapshotInstallmentCount} cuotas`
                              : 'En cuotas'}
                        </p>
                      </div>
                      <div className="ml-auto whitespace-nowrap text-right text-xs text-slate-500 dark:text-slate-400">
                        <p>Total {money(o.totalToPay, o.currency)}</p>
                        {o.moraAmount > 0 && <p className="text-rose-500">Mora {money(o.moraAmount, o.currency)}</p>}
                      </div>
                      <Input
                        className="w-[110px] shrink-0"
                        type="number"
                        disabled={!selected}
                        value={value}
                        onChange={(e) => setSelectedObligations((prev) => ({ ...prev, [o.id]: Number(e.target.value) }))}
                      />
                      <Button size="sm" variant="outline" className="shrink-0" onClick={() => {
                        setDueObligation(o)
                        setDueFinalAmount(String(o.totalToPay))
                        setDueReason('')
                        setDueNewDate('')
                        setDueTemplateId('')
                        setDueError(null)
                      }}>Vencimientos</Button>
                    </div>
                  )
                })}
              </div>
            )}
          </Card>

          <Card className="overflow-hidden">
            <div className="border-b border-slate-200 p-4 dark:border-slate-800"><h3 className="font-black text-slate-900 dark:text-white">Operaciones recientes</h3></div>
            {operationsQuery.isLoading ? <div className="flex justify-center p-8"><Spinner /></div> : (operationsQuery.data?.items ?? []).length === 0 ? <EmptyState icon="🧾" title="Sin operaciones" description="Todavía no hay pagos registrados." /> : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {(operationsQuery.data?.items ?? []).map((op) => (
                  <div key={op.id} className="p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="font-bold text-slate-800 dark:text-slate-100">{op.payerName} · {paymentMethodLabel[op.paymentMethod] ?? op.paymentMethod}</p>
                        <p className="text-xs text-slate-500 dark:text-slate-400">{fmtDate(op.createdAtUtc)} · {op.payments.length} imputaciones · recibido {money(op.receivedAmount, op.currency)}</p>
                      </div>
                      <div className="flex items-center gap-2">
                        {op.proofs.map((proof) => (
                          <Button key={proof.id} size="sm" variant="outline" onClick={() => openProof(op.id, proof.id)}>
                            Ver comprobante
                          </Button>
                        ))}
                        {statusBadge(op.status)}
                        {op.status === 'InReview' && <Button size="sm" variant="primary" onClick={() => approveOperation.mutate(op.id)}>Aprobar</Button>}
                        {op.status === 'InReview' && <Button size="sm" variant="danger" onClick={() => rejectOperation.mutate(op.id)}>Rechazar</Button>}
                      </div>
                    </div>
                    <div className="mt-2 flex flex-wrap gap-1 text-xs text-slate-500 dark:text-slate-400">
                      {op.payments.map((p) => <Badge key={p.id} variant="default">{p.studentName}: {p.obligationDescription} · {money(p.totalAmount, op.currency)}{p.isPartial ? ' (parcial)' : ''}</Badge>)}
                    </div>
                  </div>
                ))}
              </div>
            )}
            <div className="flex items-center justify-between border-t border-slate-200 p-4 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
              <span>{operationsQuery.data?.total ?? 0} operaciones</span>
              <div className="flex gap-2">
                <Button size="sm" variant="outline" disabled={opPage <= 1} onClick={() => setOpPage((p) => Math.max(1, p - 1))}>Anterior</Button>
                <span className="self-center">Página {opPage}</span>
                <Button size="sm" variant="outline" disabled={opPage * 20 >= (operationsQuery.data?.total ?? 0)} onClick={() => setOpPage((p) => p + 1)}>Siguiente</Button>
              </div>
            </div>
          </Card>
        </div>
      )}

      {tab === 'generation' && (
        <div className="space-y-5">
          <Card className="p-4">
            <div className="grid gap-2 md:grid-cols-[180px_auto_auto]">
              <DatePicker value={generationAsOf} onChange={setGenerationAsOf} />
              <label className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
                <input type="checkbox" checked={includeHistorical} onChange={(e) => setIncludeHistorical(e.target.checked)} />
                Completar períodos históricos impagos
              </label>
              <Button variant="primary" loading={runGeneration.isPending} onClick={() => runGeneration.mutate()}>Ejecutar generación</Button>
            </div>
            <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">La generación es idempotente: no duplica cuotas por reintentos o ejecuciones simultáneas.</p>
          </Card>

          <Card className="overflow-hidden">
            <div className="border-b border-slate-200 p-4 dark:border-slate-800"><h3 className="font-black text-slate-900 dark:text-white">Historial de generación</h3></div>
            {generationQuery.isLoading ? <div className="flex justify-center p-8"><Spinner /></div> : (generationQuery.data?.items ?? []).length === 0 ? <EmptyState icon="🔄" title="Sin ejecuciones" description="Todavía no se ejecutó la generación." /> : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {(generationQuery.data?.items ?? []).map((g) => (
                  <div key={g.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3">
                    <div>
                      <p className="font-bold text-slate-800 dark:text-slate-100">{g.trigger}{g.includeHistorical ? ' · histórico' : ''}</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">{fmtDate(g.asOfUtc)} · creadas {g.created} · omitidas {g.skipped}</p>
                    </div>
                    <Badge variant={g.created > 0 ? 'success' : 'default'}>{g.created} cuotas</Badge>
                  </div>
                ))}
              </div>
            )}
            <div className="flex items-center justify-between border-t border-slate-200 p-4 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
              <span>{generationQuery.data?.total ?? 0} ejecuciones</span>
              <div className="flex gap-2">
                <Button size="sm" variant="outline" disabled={generationPage <= 1} onClick={() => setGenerationPage((p) => Math.max(1, p - 1))}>Anterior</Button>
                <span className="self-center">Página {generationPage}</span>
                <Button size="sm" variant="outline" disabled={generationPage * 20 >= (generationQuery.data?.total ?? 0)} onClick={() => setGenerationPage((p) => p + 1)}>Siguiente</Button>
              </div>
            </div>
          </Card>
        </div>
      )}

      {tab === 'benefits' && (
        <div className="space-y-5">
          <Card className="p-4">
            <div className="grid gap-2 md:grid-cols-6">
              <Input placeholder="Nombre del beneficio" value={benefitName} onChange={(e) => setBenefitName(e.target.value)} />
              <Select value={benefitType} onChange={(e) => setBenefitType(e.target.value)}>
                <option value="Percentage">Porcentaje</option>
                <option value="FixedAmount">Importe fijo</option>
                <option value="SiblingPercentage">Hermano (%)</option>
              </Select>
              <Select value={benefitScope} onChange={(e) => setBenefitScope(e.target.value)}>
                <option value="Institutional">Institucional</option>
                <option value="Training">Por formación</option>
                <option value="Student">Individual</option>
              </Select>
              {benefitScope === 'Training' && (
                <Select value={benefitTrainingId} onChange={(e) => setBenefitTrainingId(e.target.value)}>
                  <option value="">Formación</option>
                  {(trainingsQuery.data ?? []).map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
                </Select>
              )}
              {benefitScope === 'Student' && (
                <Select value={benefitStudentId} onChange={(e) => setBenefitStudentId(e.target.value)}>
                  <option value="">Alumno</option>
                  {(studentsQuery.data?.items ?? []).map((s) => <option key={s.userId} value={s.userId}>{s.fullName}</option>)}
                </Select>
              )}
              <Input type="number" placeholder="Valor" value={benefitValue} onChange={(e) => setBenefitValue(e.target.value)} />
              <Input type="number" placeholder="Tope $" value={benefitMax} onChange={(e) => setBenefitMax(e.target.value)} />
              <Input type="number" placeholder="Prioridad" value={benefitPriority} onChange={(e) => setBenefitPriority(e.target.value)} />
            </div>
            <div className="mt-3 flex items-center gap-3">
              <label className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
                <input type="checkbox" checked={benefitStackable} onChange={(e) => setBenefitStackable(e.target.checked)} />
                Acumulable
              </label>
              <Button size="sm" variant="primary" disabled={!benefitName || !benefitValue} loading={createBenefit.isPending} onClick={() => createBenefit.mutate()}>Crear beneficio</Button>
            </div>
          </Card>
          <Card className="overflow-hidden">
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {(benefitsQuery.data ?? []).map((b) => (
                <div key={b.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3">
                  <div>
                    <p className="font-bold text-slate-800 dark:text-slate-100">{b.name}</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">{b.type} · {b.scope} · {b.type === 'FixedAmount' ? money(b.value) : `${b.value}%`}{b.maxAmount ? ` · tope ${money(b.maxAmount)}` : ''}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant={b.isActive ? 'success' : 'default'}>{b.isActive ? 'Activo' : 'Inactivo'}</Badge>
                    <Button size="sm" variant="outline" onClick={() => toggleBenefit.mutate({ benefit: b, active: !b.isActive })}>{b.isActive ? 'Desactivar' : 'Activar'}</Button>
                  </div>
                </div>
              ))}
            </div>
          </Card>
        </div>
      )}

      {tab === 'mora' && (
        <div className="space-y-5">
          <Card className="p-4">
            <div className="grid gap-2 md:grid-cols-4">
              <Select value={moraObligationId} onChange={(e) => setMoraObligationId(e.target.value)}>
                <option value="">Obligación</option>
                {pendingObligations.map((o) => <option key={o.id} value={o.id}>{o.studentName} · {o.description} · {money(o.totalToPay, o.currency)}</option>)}
              </Select>
              <Input type="number" placeholder="Monto a condonar" value={moraWaiveAmount} onChange={(e) => setMoraWaiveAmount(e.target.value)} />
              <Input placeholder="Motivo" value={moraReason} onChange={(e) => setMoraReason(e.target.value)} />
              <div className="flex gap-2">
                <Button size="sm" variant="outline" loading={recalcMora.isPending} onClick={() => recalcMora.mutate(undefined)}>Recalcular todo</Button>
                <Button size="sm" variant="primary" disabled={!moraObligationId || !moraWaiveAmount} loading={waiveMora.isPending} onClick={() => waiveMora.mutate()}>Condonar</Button>
              </div>
            </div>
            <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">La mora no bloquea automáticamente el acceso académico.</p>
            {moraObligationId && (
              <div className="mt-3 flex flex-wrap gap-2">
                <Button size="sm" variant="outline" onClick={() => suspendMora.mutate(moraObligationId)}>Suspender mora 30 días</Button>
                <Button size="sm" variant="danger" onClick={() => waiveObligation.mutate(moraObligationId)}>Condonar obligación</Button>
                {(() => {
                  const selected = pendingObligations.find((o) => o.id === moraObligationId)
                  return selected ? (
                    <Button size="sm" variant="outline" onClick={() => cancelFuture.mutate(selected.commissionEnrollmentId)}>
                      Cancelar obligaciones futuras
                    </Button>
                  ) : null
                })()}
              </div>
            )}
          </Card>
          <Card className="overflow-hidden">
            <div className="border-b border-slate-200 p-4 dark:border-slate-800"><h3 className="font-black text-slate-900 dark:text-white">Obligaciones con mora</h3></div>
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {pendingObligations.filter((o) => o.moraAmount > 0).map((o) => (
                <div key={o.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3">
                  <div>
                    <p className="font-bold text-slate-800 dark:text-slate-100">{o.studentName} · {o.description}</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">Vence {fmtDate(o.dueDateUtc)} · total {money(o.totalToPay, o.currency)}</p>
                  </div>
                  <Badge variant="warning">Mora {money(o.moraAmount, o.currency)}</Badge>
                </div>
              ))}
            </div>
          </Card>
        </div>
      )}

      {tab === 'refunds' && (
        <div className="space-y-5">
          <Card className="p-4">
            <div className="grid gap-2 md:grid-cols-5">
              <Select value={refundPaymentId} onChange={(e) => setRefundPaymentId(e.target.value)}>
                <option value="">Pago aprobado</option>
                {(approvedPaymentsQuery.data?.items ?? []).map((p) => <option key={p.id} value={p.id}>{p.studentName} · {p.obligationDescription} · {money(p.totalAmount, p.currency)}</option>)}
              </Select>
              <Input type="number" placeholder="Importe" value={refundAmount} onChange={(e) => setRefundAmount(e.target.value)} />
              <Select value={refundType} onChange={(e) => setRefundType(e.target.value)}>
                <option value="Partial">Parcial</option>
                <option value="Full">Total</option>
                <option value="Reversal">Reverso</option>
                <option value="Chargeback">Contracargo</option>
              </Select>
              <Input placeholder="Motivo" value={refundReason} onChange={(e) => setRefundReason(e.target.value)} />
              <Button size="sm" variant="primary" disabled={!refundPaymentId || !refundAmount || !refundReason} loading={requestRefund.isPending} onClick={() => requestRefund.mutate()}>Solicitar</Button>
            </div>
          </Card>
          <Card className="overflow-hidden">
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {(refundsQuery.data?.items ?? []).map((r) => (
                <div key={r.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3">
                  <div>
                    <p className="font-bold text-slate-800 dark:text-slate-100">{r.studentName} · {money(r.amount, r.currency)}</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">{r.type} · {r.reason} · {fmtDate(r.requestedAtUtc)}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    {statusBadge(r.status)}
                    {r.status === 'Requested' && <Button size="sm" variant="primary" onClick={() => openProcessRefund(r)}>Procesar</Button>}
                    {r.status === 'Requested' && <Button size="sm" variant="danger" onClick={() => rejectRefund.mutate(r.id)}>Rechazar</Button>}
                  </div>
                </div>
              ))}
            </div>
            <div className="flex items-center justify-between border-t border-slate-200 p-4 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
              <span>{refundsQuery.data?.total ?? 0} devoluciones</span>
              <div className="flex gap-2">
                <Button size="sm" variant="outline" disabled={refundPage <= 1} onClick={() => setRefundPage((p) => Math.max(1, p - 1))}>Anterior</Button>
                <span className="self-center">Página {refundPage}</span>
                <Button size="sm" variant="outline" disabled={refundPage * 20 >= (refundsQuery.data?.total ?? 0)} onClick={() => setRefundPage((p) => p + 1)}>Siguiente</Button>
              </div>
            </div>
          </Card>
        </div>
      )}

      {tab === 'credits' && (
        <div className="space-y-5">
          <Card className="p-4">
            <div className="grid gap-2 md:grid-cols-5">
              <Select value={creditStudentId} onChange={(e) => { setCreditStudentId(e.target.value); if (e.target.value) loadCredit.mutate(e.target.value) }}>
                <option value="">Alumno</option>
                {(studentsQuery.data?.items ?? []).map((s) => <option key={s.userId} value={s.userId}>{s.fullName}</option>)}
              </Select>
              <Input type="number" placeholder="Importe" value={creditAmount} onChange={(e) => setCreditAmount(e.target.value)} />
              <Input placeholder="Motivo" value={creditReason} onChange={(e) => setCreditReason(e.target.value)} />
              <Button size="sm" variant="primary" disabled={!creditStudentId || !creditAmount || !creditReason} loading={addCredit.isPending} onClick={() => addCredit.mutate()}>Acreditar</Button>
              <Button size="sm" variant="outline" disabled={!creditStudentId} onClick={() => loadCredit.mutate(creditStudentId)}>Ver saldo</Button>
            </div>
            {creditAccount && (
              <div className="mt-4 rounded-xl bg-slate-50 p-4 dark:bg-slate-800/60">
                <p className="text-xs text-slate-500 dark:text-slate-400">Saldo a favor de {creditAccount.studentName}</p>
                <p className="text-2xl font-black text-slate-900 dark:text-white">{money(creditAccount.balance, creditAccount.currency)}</p>
                <div className="mt-2 space-y-1 text-xs text-slate-500 dark:text-slate-400">
                  {creditAccount.movements.slice(0, 10).map((m) => (
                    <p key={m.id}>{fmtDate(m.createdAtUtc)} · {m.type} · {money(m.amount, creditAccount.currency)} · saldo {money(m.balanceAfter, creditAccount.currency)}</p>
                  ))}
                </div>
              </div>
            )}
          </Card>
        </div>
      )}

      {tab === 'reports' && (
        <div className="space-y-5">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {[
              ['Devengado', report?.billed], ['Cobrado', report?.collected], ['Pendiente', report?.pending], ['Deuda vencida', report?.overdue],
              ['Mora generada', report?.moraGenerated], ['Mora condonada', report?.moraWaived], ['Becas/descuentos', report?.benefits], ['Saldos a favor', report?.creditsBalance],
            ].map(([label, value]) => (
              <Card key={String(label)} className="p-4"><p className="text-xs font-semibold text-slate-500 dark:text-slate-400">{label}</p><p className="mt-1 text-xl font-black text-slate-900 dark:text-white">{money(Number(value ?? 0))}</p></Card>
            ))}
          </div>
          {[['Por sede', report?.bySite], ['Por formación', report?.byTraining], ['Por medio de pago', report?.byPaymentMethod], ['Por período', report?.byPeriod]].map(([title, rows]) => (
            <Card key={String(title)} className="overflow-hidden">
              <div className="border-b border-slate-200 p-4 dark:border-slate-800"><h3 className="font-black text-slate-900 dark:text-white">{String(title)}</h3></div>
              {((rows as ReportRow[] | undefined) ?? []).length === 0 ? <EmptyState icon="📊" title="Sin datos" description="No hay movimientos para el filtro." /> : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-slate-50 text-xs uppercase text-slate-500 dark:bg-slate-900/60 dark:text-slate-400"><tr><th className="px-4 py-3">Concepto</th><th className="px-4 py-3">Devengado</th><th className="px-4 py-3">Cobrado</th><th className="px-4 py-3">Pendiente</th><th className="px-4 py-3">Vencido</th><th className="px-4 py-3">Mora</th></tr></thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {((rows as ReportRow[] | undefined) ?? []).map((r) => (
                        <tr key={r.key}><td className="px-4 py-3 font-semibold">{r.label}</td><td className="px-4 py-3">{money(r.billed)}</td><td className="px-4 py-3">{money(r.collected)}</td><td className="px-4 py-3">{money(r.pending)}</td><td className="px-4 py-3 text-rose-700">{money(r.overdue)}</td><td className="px-4 py-3">{money(r.mora)}</td></tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </Card>
          ))}
        </div>
      )}
      <Modal open={!!dueObligation} onClose={() => setDueObligation(null)} title={`Vencimientos — ${dueObligation?.studentName ?? ''}`} className="sm:max-w-2xl">
        <div className="space-y-4 px-5 py-4 text-sm sm:px-6">
          {dueError && <div className="rounded-lg bg-rose-50 p-2 text-xs text-rose-700 dark:bg-rose-950/40 dark:text-rose-200">{dueError}</div>}
          <div className="rounded-lg border border-slate-200 p-3 dark:border-slate-700">
            <p className="font-bold">Snapshot económico aplicado</p>
            <p className="text-xs text-slate-500 dark:text-slate-400">Valores congelados al momento de la inscripción. El frontend no recalcula reglas.</p>
            <dl className="mt-2 grid grid-cols-2 gap-2 text-xs sm:grid-cols-4">
              <div><dt className="text-slate-500 dark:text-slate-400">Modalidad</dt><dd className="font-semibold">{dueObligation?.snapshotPaymentMode === 'single' ? 'Pago único' : dueObligation?.snapshotPaymentMode === 'installments' ? 'En cuotas' : '—'}</dd></div>
              <div><dt className="text-slate-500 dark:text-slate-400">Cuotas</dt><dd className="font-semibold">{dueObligation?.snapshotInstallmentCount ?? '—'}</dd></div>
              <div><dt className="text-slate-500 dark:text-slate-400">Inicio cronograma</dt><dd className="font-semibold">{dueObligation?.snapshotScheduleStartDateUtc ? fmtDate(dueObligation.snapshotScheduleStartDateUtc) : '—'}</dd></div>
              <div><dt className="text-slate-500 dark:text-slate-400">Frecuencia</dt><dd className="font-semibold">{dueObligation?.snapshotInstallmentFrequencyMonths ? `${dueObligation.snapshotInstallmentFrequencyMonths} mes(es)` : '—'}</dd></div>
            </dl>
          </div>
          <div className="rounded-lg border border-slate-200 p-3 dark:border-slate-700">
            <p className="font-bold">Vencimientos calculados</p>
            <p className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">{dueObligation?.description}</p>
            <p className="text-xs text-slate-500 dark:text-slate-400">Capital e incrementos del snapshot histórico. La configuración actual no modifica cuotas existentes.</p>
            {dueDatesQuery.isLoading ? <Spinner /> : (
              <div className="mt-2 overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="text-slate-500 dark:text-slate-400"><tr><th className="py-1">#</th><th>Vence</th><th>Tipo</th><th>Incremento</th><th>Capital</th><th>Total</th><th>Activo</th></tr></thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {(dueDatesQuery.data?.dueDates ?? []).map((d) => (
                      <tr key={d.id} className={d.isActive ? '' : 'opacity-50'}>
                        <td className="py-1">{d.order}</td>
                        <td>{fmtDate(d.dueDateUtc)}</td>
                        <td>{d.incrementType}</td>
                        <td>{money(d.incrementAmount, dueObligation?.currency)}</td>
                        <td>{money(d.baseAmount, dueObligation?.currency)}</td>
                        <td className="font-semibold">{money(d.totalAmount, dueObligation?.currency)}</td>
                        <td>{d.isActive ? 'Sí' : 'No'}</td>
                      </tr>
                    ))}
                    {(dueDatesQuery.data?.dueDates ?? []).length === 0 && <tr><td colSpan={7} className="py-2 text-slate-500 dark:text-slate-400">Sin vencimientos configurados; se usa el vencimiento histórico.</td></tr>}
                  </tbody>
                </table>
              </div>
            )}
            {dueDatesQuery.data?.payable && (
              <p className="mt-2 text-xs">
                Exigible hoy: <strong>{money(dueDatesQuery.data.payable.amount, dueObligation?.currency)}</strong>
                {dueDatesQuery.data.payable.requiresAdminReview && <span className="ml-2 font-bold text-rose-700">Vencida — Requiere revisión administrativa</span>}
              </p>
            )}
          </div>

          <div className="rounded-lg border border-slate-200 p-3 dark:border-slate-700">
            <p className="font-bold">Aplicar plantilla</p>
            <div className="mt-2 flex flex-wrap gap-2">
              <Select value={dueTemplateId} onChange={(e) => setDueTemplateId(e.target.value)}>
                <option value="">Seleccionar plantilla</option>
                {(dueTemplatesQuery.data ?? []).map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
              </Select>
              <Button size="sm" loading={applyDueTemplate.isPending} disabled={!dueTemplateId} onClick={() => applyDueTemplate.mutate()}>Aplicar</Button>
            </div>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Sólo se aplica si la cuota no tiene pagos aprobados.</p>
          </div>

          <div className="rounded-lg border border-slate-200 p-3 dark:border-slate-700">
            <p className="font-bold">Resolución administrativa</p>
            <div className="mt-2 grid gap-2 md:grid-cols-[140px_1fr_150px_auto]">
              <Input type="number" min={0} placeholder="Importe final" value={dueFinalAmount} onChange={(e) => setDueFinalAmount(e.target.value)} />
              <Input placeholder="Motivo obligatorio" value={dueReason} onChange={(e) => setDueReason(e.target.value)} />
              <DatePicker value={dueNewDate} onChange={setDueNewDate} />
              <Button size="sm" variant="primary" loading={resolveDue.isPending} disabled={!dueReason.trim() || !dueFinalAmount} onClick={() => resolveDue.mutate()}>Resolver</Button>
            </div>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Un vencimiento excepcional rehabilita el pago online. Resolver no marca la cuota como pagada.</p>
          </div>

          <div className="rounded-lg border border-slate-200 p-3 dark:border-slate-700">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="font-bold">Beneficios aplicados</p>
              <Button size="sm" variant="outline" loading={applyBenefits.isPending} onClick={() => applyBenefits.mutate()}>Aplicar beneficios</Button>
            </div>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">El cálculo lo resuelve el backend con las reglas vigentes; acá sólo se muestran los importes resultantes.</p>
            {benefitApplicationsQuery.isLoading ? <div className="mt-2 flex justify-center"><Spinner /></div> : (benefitApplicationsQuery.data ?? []).length === 0 ? <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">Sin beneficios aplicados.</p> : (
              <div className="mt-2 divide-y divide-slate-100 text-xs dark:divide-slate-800">
                {(benefitApplicationsQuery.data ?? []).map((b) => (
                  <div key={b.id} className="flex flex-wrap items-center justify-between gap-2 py-1">
                    <span className="font-semibold">{b.benefitName}{b.type === 'Percentage' && b.percentage != null ? ` (${b.percentage}%)` : ''}</span>
                    <span className="text-slate-500 dark:text-slate-400">{money(b.originalAmount, dueObligation?.currency)} → <strong>{money(b.resultingAmount, dueObligation?.currency)}</strong> · desc. {money(b.amount, dueObligation?.currency)}</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="rounded-lg border border-slate-200 p-3 dark:border-slate-700">
            <p className="font-bold">Historial de ajustes</p>
            {(dueReviewsQuery.data ?? []).length === 0 ? <p className="text-xs text-slate-500 dark:text-slate-400">Sin resoluciones previas.</p> : (
              <div className="mt-2 divide-y divide-slate-100 text-xs dark:divide-slate-800">
                {(dueReviewsQuery.data ?? []).map((r) => (
                  <div key={r.id} className="py-1">
                    <p>{fmtDate(r.createdAtUtc)} · {money(r.previousAmount, dueObligation?.currency)} → <strong>{money(r.finalAmount, dueObligation?.currency)}</strong></p>
                    <p className="text-slate-500 dark:text-slate-400">{r.reason}{r.newDueDateUtc ? ` · nuevo vencimiento ${fmtDate(r.newDueDateUtc)}` : ''}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </Modal>

      <Modal
        open={!!refundTarget}
        onClose={() => setRefundTarget(null)}
        title="Procesar devolución"
        description={refundTarget ? `${refundTarget.studentName} · ${refundTarget.reason}` : undefined}
        className="sm:max-w-xl"
        footer={(
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button size="sm" variant="outline" disabled={processRefund.isPending} onClick={() => setRefundTarget(null)}>Cancelar</Button>
            <Button
              size="sm"
              variant="primary"
              loading={processRefund.isPending}
              disabled={!refundAmountsValid}
              onClick={() => refundTarget && processRefund.mutate({ refund: refundTarget, credit: refundCreditValue, cash: refundCashValue })}
            >
              Confirmar devolución
            </Button>
          </div>
        )}
      >
        <div className="space-y-4 px-5 py-4 text-sm sm:px-6">
          {refundError && <div className="rounded-lg bg-rose-50 p-2 text-xs text-rose-700 dark:bg-rose-950/40 dark:text-rose-200">{refundError}</div>}
          <div className="rounded-lg bg-slate-50 p-3 text-xs dark:bg-slate-800/60">
            <p className="text-slate-500 dark:text-slate-400">Importe total a devolver</p>
            <p className="text-xl font-black text-slate-900 dark:text-white">{money(refundTarget?.amount ?? 0, refundTarget?.currency)}</p>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">Saldo a favor (crédito)
              <Input className="mt-1" type="number" min={0} step="0.01" value={refundCredit} onChange={(e) => updateRefundCredit(e.target.value)} />
            </label>
            <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">Efectivo / medio de pago
              <Input className="mt-1" type="number" min={0} step="0.01" value={refundCash} onChange={(e) => setRefundCash(e.target.value)} />
            </label>
            <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">Medio de la parte en efectivo
              <Select className="mt-1" value={refundMethod} onChange={(e) => setRefundMethod(e.target.value)} disabled={refundCashValue <= 0}>
                <option value="Cash">Efectivo</option>
                <option value="Transfer">Transferencia</option>
                <option value="DebitCard">Débito</option>
                <option value="CreditCard">Crédito</option>
                <option value="MercadoPago">Mercado Pago</option>
              </Select>
            </label>
            <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">Notas
              <Input className="mt-1" value={refundNotes} onChange={(e) => setRefundNotes(e.target.value)} placeholder="Referencia o detalle" />
            </label>
          </div>
          <div className={`rounded-lg border p-3 text-xs ${refundAmountsValid ? 'border-emerald-200 bg-emerald-50 dark:border-emerald-900/40 dark:bg-emerald-950/20' : 'border-amber-200 bg-amber-50 dark:border-amber-900/40 dark:bg-amber-950/20'}`}>
            <p className="font-bold text-slate-700 dark:text-slate-200">Resumen de la devolución</p>
            <div className="mt-1 flex flex-wrap justify-between gap-2">
              <span>Saldo a favor: <strong>{money(refundCreditValue, refundTarget?.currency)}</strong></span>
              <span>Efectivo: <strong>{money(refundCashValue, refundTarget?.currency)}</strong></span>
            </div>
            <div className="mt-1 flex flex-wrap justify-between gap-2">
              <span>Total asignado: <strong>{money(refundSum, refundTarget?.currency)}</strong></span>
              <span className={refundAmountsValid ? 'text-emerald-700 dark:text-emerald-300' : 'text-amber-700 dark:text-amber-300'}>
                {refundAmountsValid
                  ? 'Coincide con el total a devolver.'
                  : refundRemaining > 0
                    ? `Falta asignar ${money(refundRemaining, refundTarget?.currency)}.`
                    : `Excede el total en ${money(Math.abs(refundRemaining), refundTarget?.currency)}.`}
              </span>
            </div>
            <p className="mt-1 text-slate-500 dark:text-slate-400">La suma de ambos importes debe coincidir con el total para poder confirmar.</p>
          </div>
        </div>
      </Modal>
    </div>
  )
}

