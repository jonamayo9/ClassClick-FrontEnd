import { useEffect, useRef, useState, type ReactNode } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useSearchParams } from 'react-router-dom'
import {
  AlertTriangle,
  Ban,
  Building2,
  CheckCircle2,
  Clock,
  Download,
  Eye,
  FilePlus2,
  FileText,
  Paperclip,
  Pencil,
  Search,
  SlidersHorizontal,
  Trash2,
  Wallet,
} from 'lucide-react'
import { ToastProvider, useToast } from '@/components/ui/toast'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select } from '@/components/ui/select'
import { Modal } from '@/components/ui/modal'
import { Badge } from '@/components/ui/badge'
import { Pagination } from '@/components/ui/pagination'
import { EmptyState } from '@/components/ui/empty-state'
import { TableSkeleton } from '@/components/ui/skeleton'
import { FilterBar } from '@/components/ui/filter-bar'
import { apiService, getApiError } from '@/lib/api'
import { InvoiceStatus, normalizeInvoiceStatus, statusLabel, statusVariant, paymentMethodLabel, type SuperAdminBillingInvoice } from './billing.types'
import { BillingProofPreviewModal, type BillingProofViewPayload } from '@/components/billing/billing-proof-preview-modal'
import { BillingPeriodDetail } from '@/components/billing/billing-period-detail'

interface Company { id: string; name: string; isActive: boolean }

interface Summary {
  pendingProofs: number
  overdueInvoices: number
  paidThisMonth: number
  totalIssuedThisMonth: number
}

interface AttentionItem {
  invoiceId: string
  proofId: string | null
  companyName: string
  period: string
  totalOriginal: number
  totalExpected: number
  submittedAtUtc: string | null
  dueDateUtc: string
  daysOverdue: number
}

interface Attention {
  pendingProofs: AttentionItem[]
  overdueInvoices: AttentionItem[]
}

const PAYMENT_METHOD_OPTIONS = [
  { value: 'Transfer', label: 'Transferencia bancaria' },
  { value: 'Cash', label: 'Efectivo' },
  { value: 'Other', label: 'Otro' },
]

const PAGE_SIZE = 15

const FMT = new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'ARS', maximumFractionDigits: 0 })

const TEXTAREA_CLASS =
  'w-full resize-y rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-transparent focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:cursor-not-allowed disabled:opacity-60 dark:border-slate-700 dark:bg-slate-800 dark:text-white dark:placeholder:text-slate-500'

const FIELD_LABEL_CLASS = 'mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400'

function fmtDate(value: string | null | undefined) {
  if (!value) return '-'
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) return value
  return d.toLocaleDateString('es-AR')
}

function timeAgo(iso: string | null) {
  if (!iso) return ''
  const mins = Math.floor((Date.now() - new Date(iso).getTime()) / 60000)
  if (mins < 60) return `hace ${Math.max(1, mins)} min`
  const hours = Math.floor(mins / 60)
  if (hours < 24) return `hace ${hours} h`
  return `hace ${Math.floor(hours / 24)} d`
}

function proofStatusLabel(status: string | null | undefined) {
  if (!status) return '-'
  return status === 'Pending' ? 'Pendiente' : status === 'Approved' ? 'Aprobado' : status === 'Rejected' ? 'Rechazado' : status
}

function BillingInvoicesInner() {
  const toast = useToast()
  const qc = useQueryClient()
  const [searchParams, setSearchParams] = useSearchParams()
  const proofIdParam = searchParams.get('reviewProofId')
  const proofHandled = useRef(false)
  const [exporting, setExporting] = useState(false)

  const { data: companies = [] } = useQuery({
    queryKey: ['superadmin-company-options'],
    queryFn: () => apiService.get<Company[]>('/api/superadmin/companies/options'),
  })

  // Filtros: visibles + avanzados.
  const [companyId, setCompanyId] = useState('')
  const [status, setStatus] = useState('')
  const [year, setYear] = useState('')
  const [month, setMonth] = useState('')
  const [search, setSearch] = useState('')
  const [showAdvanced, setShowAdvanced] = useState(false)
  const [page, setPage] = useState(1)

  const params = new URLSearchParams()
  if (companyId) params.set('companyId', companyId)
  if (year) params.set('year', year)
  if (month) params.set('month', month)
  if (status) params.set('status', status)
  if (search.trim()) params.set('search', search.trim())
  params.set('page', String(page))
  params.set('pageSize', String(PAGE_SIZE))

  const { data: list, isLoading, isError, isFetching, refetch } = useQuery({
    queryKey: ['billing-invoices', companyId, year, month, status, search.trim(), page],
    queryFn: () => apiService.get<{ items: SuperAdminBillingInvoice[]; total: number }>(`/api/superadmin/billing/invoices?${params.toString()}`),
  })

  const { data: summary } = useQuery({
    queryKey: ['billing-invoices-summary'],
    queryFn: () => apiService.get<Summary>('/api/superadmin/billing/invoices/summary'),
    refetchInterval: 60_000,
  })

  const { data: attention } = useQuery({
    queryKey: ['billing-invoices-attention'],
    queryFn: () => apiService.get<Attention>('/api/superadmin/billing/invoices/attention'),
    refetchInterval: 60_000,
  })

  const [detailTarget, setDetailTarget] = useState<SuperAdminBillingInvoice | null>(null)
  const [reviewTarget, setReviewTarget] = useState<{ invoiceId: string } | null>(null)
  const [proofPreview, setProofPreview] = useState<{ invoiceId: string; period: string } | null>(null)
  const [reviewMode, setReviewMode] = useState<'approve' | 'reject' | null>(null)
  const [reviewForm, setReviewForm] = useState({ reference: '', notes: '', reason: '' })
  const [markPaidTarget, setMarkPaidTarget] = useState<SuperAdminBillingInvoice | null>(null)
  const [markPaidForm, setMarkPaidForm] = useState({ paymentMethod: 'Transfer', reference: '', notes: '' })
  const [deleteTarget, setDeleteTarget] = useState<SuperAdminBillingInvoice | null>(null)
  const [deleteReason, setDeleteReason] = useState('')
  const [cancelTarget, setCancelTarget] = useState<SuperAdminBillingInvoice | null>(null)
  const [cancelReason, setCancelReason] = useState('')
  const [showSpecific, setShowSpecific] = useState(false)
  const nowDate = new Date()
  const [specificForm, setSpecificForm] = useState({
    companyId: '',
    conceptCode: '',
    description: '',
    periodYear: String(nowDate.getUTCFullYear()),
    periodMonth: String(nowDate.getUTCMonth() + 1),
    amount: '',
    currency: 'ARS',
    dueDate: '',
  })
  const [adjustTarget, setAdjustTarget] = useState<SuperAdminBillingInvoice | null>(null)
  const [adjustForm, setAdjustForm] = useState({ totalAmount: '', comment: '' })

  const { data: reviewDetail } = useQuery({
    queryKey: ['billing-invoice', reviewTarget?.invoiceId],
    queryFn: () => apiService.get<SuperAdminBillingInvoice>(`/api/superadmin/billing/invoices/${reviewTarget!.invoiceId}`),
    enabled: !!reviewTarget,
  })

  // Apertura directa por proofId (desde notificación). Limpia el parámetro tras cargar.
  useEffect(() => {
    if (!proofIdParam || proofHandled.current) return
    proofHandled.current = true
    apiService
      .get<SuperAdminBillingInvoice>(`/api/superadmin/billing/invoices/by-proof/${proofIdParam}`)
      .then((inv) => {
        setReviewTarget({ invoiceId: inv.id })
        setSearchParams({}, { replace: true })
      })
      .catch(() => {
        setSearchParams({}, { replace: true })
      })
  }, [proofIdParam, setSearchParams])

  function invalidateAll() {
    qc.invalidateQueries({ queryKey: ['billing-invoices-summary'] })
    qc.invalidateQueries({ queryKey: ['billing-invoices-attention'] })
    qc.invalidateQueries({ queryKey: ['billing-invoices'] })
    qc.invalidateQueries({ queryKey: ['billing-invoice'] })
    qc.invalidateQueries({ queryKey: ['notifications'] })
  }

  const approveMutation = useMutation({
    mutationFn: () =>
      apiService.post(`/api/superadmin/billing/invoices/${reviewTarget!.invoiceId}/proof/approve`, {
        paymentReference: reviewForm.reference || null,
        notes: reviewForm.notes || null,
      }),
    onSuccess: () => {
      toast('Comprobante aprobado. Cargo marcado como pagado.')
      setReviewTarget(null)
      setReviewMode(null)
      setReviewForm({ reference: '', notes: '', reason: '' })
      invalidateAll()
    },
    onError: (err) => toast(getApiError(err), 'error'),
  })

  const rejectMutation = useMutation({
    mutationFn: () =>
      apiService.post(`/api/superadmin/billing/invoices/${reviewTarget!.invoiceId}/proof/reject`, { reason: reviewForm.reason }),
    onSuccess: () => {
      toast('Comprobante rechazado.')
      setReviewTarget(null)
      setReviewMode(null)
      setReviewForm({ reference: '', notes: '', reason: '' })
      invalidateAll()
    },
    onError: (err) => toast(getApiError(err), 'error'),
  })

  const markPaidMutation = useMutation({
    mutationFn: () =>
      apiService.post<SuperAdminBillingInvoice>(`/api/superadmin/billing/invoices/${markPaidTarget!.id}/paid`, {
        paymentMethod: markPaidForm.paymentMethod,
        paymentReference: markPaidForm.reference || null,
        notes: markPaidForm.notes || null,
      }),
    onSuccess: () => {
      toast('Cargo marcado como pagado.')
      setMarkPaidTarget(null)
      setMarkPaidForm({ paymentMethod: 'Transfer', reference: '', notes: '' })
      invalidateAll()
    },
    onError: (err) => toast(getApiError(err), 'error'),
  })

  const specificMutation = useMutation({
    mutationFn: () => apiService.post('/api/superadmin/billing/invoices/specific', {
      companyId: specificForm.companyId,
      conceptCode: specificForm.conceptCode.trim(),
      description: specificForm.description.trim() || null,
      periodYear: Number(specificForm.periodYear),
      periodMonth: Number(specificForm.periodMonth),
      amount: Number(specificForm.amount),
      currency: specificForm.currency.trim().toUpperCase(),
      dueDateUtc: new Date(`${specificForm.dueDate}T12:00:00Z`).toISOString(),
    }),
    onSuccess: () => {
      toast('Cuota específica generada.')
      setShowSpecific(false)
      setSpecificForm({ companyId: '', conceptCode: '', description: '', periodYear: String(new Date().getUTCFullYear()), periodMonth: String(new Date().getUTCMonth() + 1), amount: '', currency: 'ARS', dueDate: '' })
      invalidateAll()
    },
    onError: (err) => toast(getApiError(err), 'error'),
  })

  const deleteMutation = useMutation({
    mutationFn: () => {
      const reason = deleteReason.trim()
      const query = reason ? `?reason=${encodeURIComponent(reason)}` : ''
      return apiService.del(`/api/superadmin/billing/invoices/${deleteTarget!.id}${query}`)
    },
    onSuccess: () => {
      toast('Factura eliminada y período excluido.')
      setDeleteTarget(null)
      setDeleteReason('')
      setDetailTarget(null)
      invalidateAll()
    },
    onError: (err) => toast(getApiError(err), 'error'),
  })

  const cancelMutation = useMutation({
    mutationFn: () => {
      const reason = cancelReason.trim()
      return apiService.post<SuperAdminBillingInvoice>(`/api/superadmin/billing/invoices/${cancelTarget!.id}/cancel`, {
        reason: reason || null,
      })
    },
    onSuccess: (updated) => {
      toast('Factura cancelada. El período queda excluido de futuras generaciones.')
      setCancelTarget(null)
      setCancelReason('')
      setDetailTarget((current) => (current && current.id === updated.id ? updated : current))
      invalidateAll()
    },
    onError: (err) => toast(getApiError(err), 'error'),
  })

  const adjustMutation = useMutation({
    mutationFn: () =>
      apiService.post<SuperAdminBillingInvoice>(`/api/superadmin/billing/invoices/${adjustTarget!.id}/adjust`, {
        totalAmount: Number(adjustForm.totalAmount),
        comment: adjustForm.comment.trim(),
      }),
    onSuccess: (updated) => {
      toast('Cargo actualizado. El comentario queda visible para la empresa.')
      setAdjustTarget(null)
      setAdjustForm({ totalAmount: '', comment: '' })
      setDetailTarget((current) => (current && current.id === updated.id ? updated : current))
      invalidateAll()
    },
    onError: (err) => toast(getApiError(err), 'error'),
  })

  // Sólo se ofrece el alta manual sin comprobante para facturas sin comprobante activo.
  // Si hay comprobante se mantiene el flujo actual de revisión/aprobación.
  function canMarkPaid(inv: SuperAdminBillingInvoice): boolean {
    const status = normalizeInvoiceStatus(inv.status)
    return !inv.hasPaymentProof && (status === InvoiceStatus.Pending || status === InvoiceStatus.Issued || status === InvoiceStatus.Overdue)
  }

  function startMarkPaid(inv: SuperAdminBillingInvoice) {
    setMarkPaidForm({ paymentMethod: 'Transfer', reference: '', notes: '' })
    setMarkPaidTarget(inv)
  }

  // Cancelar / dar de baja una factura no requiere comprobante adjunto:
  // solo queda bloqueado si ya está pagada o cancelada.
  function canCancel(inv: SuperAdminBillingInvoice): boolean {
    const status = normalizeInvoiceStatus(inv.status)
    return status !== InvoiceStatus.Paid && status !== InvoiceStatus.Cancelled
  }

  function startCancel(inv: SuperAdminBillingInvoice) {
    setCancelReason('')
    setCancelTarget(inv)
  }

  function startReview(inv: { id: string }) {
    setReviewTarget({ invoiceId: inv.id })
    setReviewMode(null)
    setReviewForm({ reference: '', notes: '', reason: '' })
  }

  // Solo se puede ajustar un cargo que todavía no está cerrado (pagado,
  // cancelado o con comprobante en revisión).
  function canAdjust(inv: SuperAdminBillingInvoice): boolean {
    const status = normalizeInvoiceStatus(inv.status)
    return status === InvoiceStatus.Pending || status === InvoiceStatus.Issued || status === InvoiceStatus.Overdue
  }

  function startAdjust(inv: SuperAdminBillingInvoice) {
    setAdjustForm({ totalAmount: String(inv.totalAmount), comment: '' })
    setAdjustTarget(inv)
  }

  function resetFilters() {
    setCompanyId('')
    setStatus('')
    setYear('')
    setMonth('')
    setSearch('')
    setPage(1)
  }

  async function handleExportCsv() {
    const exportParams = new URLSearchParams()
    if (companyId) exportParams.set('companyId', companyId)
    if (year) exportParams.set('year', year)
    if (month) exportParams.set('month', month)
    if (status) exportParams.set('status', status)
    if (search.trim()) exportParams.set('search', search.trim())
    setExporting(true)
    try {
      const blob = await apiService.getBlob(`/api/superadmin/billing/invoices/export?${exportParams.toString()}`)
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = `classclick-facturacion-${new Date().toISOString().slice(0, 10)}.csv`
      document.body.appendChild(link)
      link.click()
      link.remove()
      URL.revokeObjectURL(url)
    } catch (err) {
      toast(getApiError(err), 'error')
    } finally {
      setExporting(false)
    }
  }

  const currentYear = new Date().getFullYear()
  const years = Array.from({ length: currentYear - 2023 }, (_, i) => currentYear - i)
  const months = Array.from({ length: 12 }, (_, i) => i + 1)

  const reviewTransferSurcharge =
    reviewDetail && reviewDetail.paymentProofTotalExpected != null && reviewDetail.paymentProofTotalExpected > reviewDetail.amountWithLateFee
      ? reviewDetail.paymentProofTotalExpected - reviewDetail.amountWithLateFee
      : 0

  const reviewResolved = !!reviewDetail && (
    normalizeInvoiceStatus(reviewDetail.status) === InvoiceStatus.Paid ||
    normalizeInvoiceStatus(reviewDetail.status) === InvoiceStatus.Cancelled ||
    reviewDetail.paymentProofStatus === 'Approved' ||
    reviewDetail.paymentProofStatus === 'Rejected'
  )

  const activeFiltersCount = [companyId, status, year, month, search.trim()].filter(Boolean).length
  const hasAttention = Boolean(attention && (attention.pendingProofs.length > 0 || attention.overdueInvoices.length > 0))

  return (
    <div className="space-y-5 pb-8">
      {/* Encabezado */}
      <header className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-slate-800 to-slate-950 p-5 text-white shadow-sm sm:p-6">
        <div aria-hidden="true" className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-blue-500/10 blur-3xl" />
        <div aria-hidden="true" className="pointer-events-none absolute -bottom-12 left-1/3 h-40 w-40 rounded-full bg-emerald-400/10 blur-3xl" />
        <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <p className="text-[11px] font-bold uppercase tracking-[0.25em] text-blue-300/80">Facturación</p>
            <h1 className="mt-1 text-xl font-black tracking-tight sm:text-2xl">Cobros de empresas</h1>
            <p className="mt-1 text-sm text-slate-300/80">Seguimiento de cargos, comprobantes y pagos de las empresas.</p>
          </div>
        </div>
      </header>

      {/* Resumen */}
      <section aria-label="Resumen de cobros" className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <SummaryCard label="Comprobantes por revisar" value={String(summary?.pendingProofs ?? 0)} accent="violet" icon={<Paperclip className="h-4 w-4" />} />
        <SummaryCard label="Cargos vencidos" value={String(summary?.overdueInvoices ?? 0)} accent="red" icon={<AlertTriangle className="h-4 w-4" />} />
        <SummaryCard label="Pagados este mes" value={String(summary?.paidThisMonth ?? 0)} accent="emerald" icon={<CheckCircle2 className="h-4 w-4" />} />
        <SummaryCard label="Total facturado" value={FMT.format(summary?.totalIssuedThisMonth ?? 0)} accent="default" icon={<Wallet className="h-4 w-4" />} />
      </section>

      {/* Requieren mi atención */}
      {hasAttention ? (
        <section aria-labelledby="attention-heading" className="space-y-3">
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 text-amber-500" aria-hidden="true" />
            <h2 id="attention-heading" className="text-sm font-bold">Requieren mi atención</h2>
          </div>

          {attention!.pendingProofs.length > 0 && (
            <div className="space-y-2">
              <p className="text-xs font-semibold text-violet-600 dark:text-violet-400">Comprobantes recibidos</p>
              <ul className="space-y-2">
                {attention!.pendingProofs.map((item) => (
                  <li key={item.invoiceId}>
                    <Card className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
                      <div className="flex min-w-0 items-start gap-3">
                        <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-violet-50 text-violet-600 dark:bg-violet-900/30 dark:text-violet-300">
                          <Paperclip className="h-4 w-4" aria-hidden="true" />
                        </span>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-bold">{item.companyName}</p>
                          <p className="text-xs text-slate-500 dark:text-slate-400">Período {item.period} · {FMT.format(item.totalExpected)}</p>
                          <p className="text-xs text-slate-500 dark:text-slate-400">Comprobante recibido {timeAgo(item.submittedAtUtc)}</p>
                        </div>
                      </div>
                      <div className="flex flex-wrap items-center gap-2 sm:shrink-0">
                        <Badge variant="violet">Comprobante recibido</Badge>
                        <Button
                          size="sm"
                          onClick={() => startReview({ id: item.invoiceId })}
                          className="min-h-9 bg-slate-800 text-white hover:bg-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2"
                        >
                          Revisar
                        </Button>
                      </div>
                    </Card>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {attention!.overdueInvoices.length > 0 && (
            <div className="space-y-2">
              <p className="text-xs font-semibold text-red-600 dark:text-red-400">Cargos vencidos</p>
              <ul className="space-y-2">
                {attention!.overdueInvoices.map((item) => (
                  <li key={item.invoiceId}>
                    <Card className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
                      <div className="flex min-w-0 items-start gap-3">
                        <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-red-50 text-red-600 dark:bg-red-900/30 dark:text-red-300">
                          <Clock className="h-4 w-4" aria-hidden="true" />
                        </span>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-bold">{item.companyName}</p>
                          <p className="text-xs text-slate-500 dark:text-slate-400">Período {item.period} · {FMT.format(item.totalExpected)}</p>
                          <p className="text-xs text-slate-500 dark:text-slate-400">Vence {fmtDate(item.dueDateUtc)} · {item.daysOverdue} día{item.daysOverdue === 1 ? '' : 's'} vencida</p>
                        </div>
                      </div>
                      <div className="flex flex-wrap items-center gap-2 sm:shrink-0">
                        <Badge variant="danger">Vencida</Badge>
                        <Button
                          variant="outline"
                          size="sm"
                          className="min-h-9 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2"
                          onClick={() => {
                            const inv = list?.items.find((x) => x.id === item.invoiceId)
                            if (inv) setDetailTarget(inv)
                          }}
                        >
                          Ver
                        </Button>
                      </div>
                    </Card>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>
      ) : null}

      {/* Filtros */}
      <FilterBar
        actions={
          <>
            <Button
              variant="outline"
              size="sm"
              aria-expanded={showAdvanced}
              onClick={() => setShowAdvanced(!showAdvanced)}
              className="min-h-9 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2"
            >
              <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
              {showAdvanced ? 'Menos filtros' : 'Más filtros'}
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={resetFilters}
              disabled={activeFiltersCount === 0}
              className="min-h-9 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2"
            >
              Limpiar
            </Button>
            <Button
              size="sm"
              onClick={() => setShowSpecific(true)}
              className="min-h-9 bg-slate-800 text-white hover:bg-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2"
            >
              <FilePlus2 className="h-3.5 w-3.5" aria-hidden="true" />
              Cuota específica
            </Button>
            <Button
              variant="outline"
              size="sm"
              loading={exporting}
              onClick={() => { void handleExportCsv() }}
              className="min-h-9 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2"
            >
              {!exporting && <Download className="h-3.5 w-3.5" aria-hidden="true" />}
              Exportar CSV
            </Button>
          </>
        }
        advanced={showAdvanced ? (
          <div className="flex flex-wrap items-end gap-3">
            <div className="w-[calc(50%-0.375rem)] min-w-[110px] sm:w-auto sm:min-w-[120px]">
              <label htmlFor="billing-filter-year" className={FIELD_LABEL_CLASS}>Año</label>
              <Select value={year} onChange={(e) => { setYear(e.target.value); setPage(1) }} aria-label="Filtrar por año">
                <option value="">Todos</option>
                {years.map((y) => <option key={y} value={String(y)}>{y}</option>)}
              </Select>
            </div>
            <div className="w-[calc(50%-0.375rem)] min-w-[110px] sm:w-auto sm:min-w-[120px]">
              <span className={FIELD_LABEL_CLASS}>Mes</span>
              <Select value={month} onChange={(e) => { setMonth(e.target.value); setPage(1) }} aria-label="Filtrar por mes">
                <option value="">Todos</option>
                {months.map((m) => <option key={m} value={String(m)}>{String(m).padStart(2, '0')}</option>)}
              </Select>
            </div>
            <div className="min-w-0 flex-1 sm:min-w-[200px] sm:flex-none">
              <label htmlFor="billing-filter-search" className={FIELD_LABEL_CLASS}>Número interno</label>
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
                <Input
                  id="billing-filter-search"
                  value={search}
                  onChange={(e) => { setSearch(e.target.value); setPage(1) }}
                  placeholder="Buscar por número..."
                  className="pl-9"
                />
              </div>
            </div>
          </div>
        ) : undefined}
      >
        <div className="w-full sm:w-auto sm:min-w-[200px] sm:flex-1">
          <span className={FIELD_LABEL_CLASS}>Buscar empresa</span>
          <Select value={companyId} onChange={(e) => { setCompanyId(e.target.value); setPage(1) }} aria-label="Filtrar por empresa">
            <option value="">Todas</option>
            {companies.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </Select>
        </div>
        <div className="w-full sm:w-auto sm:min-w-[170px]">
          <span className={FIELD_LABEL_CLASS}>Estado</span>
          <Select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1) }} aria-label="Filtrar por estado">
            <option value="">Todos</option>
            {Object.values(InvoiceStatus).map((v) => <option key={v} value={String(v)}>{statusLabel(v)}</option>)}
          </Select>
        </div>
      </FilterBar>

      {/* Historial */}
      <Card className="space-y-4 p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-bold">Historial de cobros</h2>
            {activeFiltersCount > 0 && (
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                {activeFiltersCount} filtro{activeFiltersCount === 1 ? '' : 's'} activo{activeFiltersCount === 1 ? '' : 's'}
              </p>
            )}
          </div>
          {list && (
            <span className="text-xs text-slate-500 dark:text-slate-400">
              {list.total} resultado{list.total === 1 ? '' : 's'}
            </span>
          )}
        </div>

        {isLoading ? (
          <div className="rounded-xl border border-slate-200 dark:border-slate-700">
            <TableSkeleton rows={6} />
          </div>
        ) : isError ? (
          <EmptyState
            icon={<AlertTriangle className="h-10 w-10 text-red-500" />}
            title="No pudimos cargar los cobros"
            description="Ocurrió un error al obtener el historial. Intentá nuevamente."
            action={{ label: 'Reintentar', onClick: () => { void refetch() } }}
            actionClassName="bg-slate-800 hover:bg-slate-700"
          />
        ) : !list || list.items.length === 0 ? (
          <EmptyState
            icon={<FileText className="h-10 w-10 text-slate-300 dark:text-slate-600" />}
            title="Sin cargos"
            description={activeFiltersCount > 0
              ? 'No hay cargos que coincidan con los filtros seleccionados. Probá limpiarlos.'
              : 'Los cargos se generan automáticamente a partir del consumo registrado.'}
            action={activeFiltersCount > 0 ? { label: 'Limpiar filtros', onClick: resetFilters } : undefined}
            actionClassName="bg-slate-800 hover:bg-slate-700"
          />
        ) : (
          <>
            {/* Mobile: cards */}
            <ul className="space-y-2 md:hidden">
              {list.items.map((inv) => (
                <li key={inv.id}>
                  <article className="rounded-xl border border-slate-200 bg-white p-3.5 shadow-sm dark:border-slate-700 dark:bg-slate-900/40">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="flex items-center gap-1.5 text-sm font-bold">
                          <Building2 className="h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden="true" />
                          <span className="truncate">{inv.companyName ?? '-'}</span>
                        </p>
                        <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                          Período {inv.period}
                          {inv.invoiceNumber ? ` · Nº ${inv.invoiceNumber}` : ''}
                        </p>
                      </div>
                      <Badge variant={statusVariant(inv.status)} className="shrink-0">{statusLabel(inv.status)}</Badge>
                    </div>

                    <dl className="mt-3 grid grid-cols-2 gap-x-3 gap-y-1.5 text-xs">
                      <div>
                        <dt className="text-slate-500 dark:text-slate-400">Total</dt>
                        <dd className="text-base font-black">{FMT.format(inv.amountWithLateFee || inv.totalAmount)}</dd>
                      </div>
                      <div>
                        <dt className="text-slate-500 dark:text-slate-400">Vencimiento</dt>
                        <dd className="font-medium">{fmtDate(inv.dueDateUtc)}</dd>
                      </div>
                      <div>
                        <dt className="text-slate-500 dark:text-slate-400">Medio</dt>
                        <dd className="font-medium">{paymentMethodLabel(inv.paymentMethod) ?? '—'}</dd>
                      </div>
                      <div>
                        <dt className="text-slate-500 dark:text-slate-400">Fecha de pago</dt>
                        <dd className="font-medium">{inv.paidAtUtc ? fmtDate(inv.paidAtUtc) : '—'}</dd>
                      </div>
                    </dl>

                    <div className="mt-3 flex flex-wrap gap-2 border-t border-slate-100 pt-3 dark:border-slate-800">
                      {normalizeInvoiceStatus(inv.status) === InvoiceStatus.UnderReview && (
                        <Button
                          size="sm"
                          onClick={() => startReview(inv)}
                          className="min-h-9 bg-slate-800 text-white hover:bg-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2"
                        >
                          Revisar
                        </Button>
                      )}
                      {canMarkPaid(inv) && (
                        <Button
                          size="sm"
                          onClick={() => startMarkPaid(inv)}
                          className="min-h-9 bg-emerald-600 text-white hover:bg-emerald-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2"
                        >
                          Marcar como pagada
                        </Button>
                      )}
                      {canCancel(inv) && (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => startCancel(inv)}
                          className="min-h-9 border-amber-300 text-amber-700 hover:bg-amber-50 dark:border-amber-700 dark:text-amber-300 dark:hover:bg-amber-950/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2"
                        >
                          <Ban className="h-3.5 w-3.5" aria-hidden="true" />
                          Cancelar
                        </Button>
                      )}
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setDetailTarget(inv)}
                        className="min-h-9 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2"
                      >
                        <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                        Ver
                      </Button>
                      {inv.hasPaymentProof && (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setProofPreview({ invoiceId: inv.id, period: inv.period })}
                          className="min-h-9 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2"
                        >
                          <Paperclip className="h-3.5 w-3.5" aria-hidden="true" />
                          Ver comprobante
                        </Button>
                      )}
                    </div>
                  </article>
                </li>
              ))}
            </ul>

            {/* Desktop: tabla */}
            <div className="hidden overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-700 md:block">
              <table className="w-full text-sm">
                <caption className="sr-only">Historial de cobros de empresas</caption>
                <thead className="bg-slate-50 dark:bg-slate-800/50">
                  <tr className="text-left text-[10px] font-bold uppercase tracking-widest text-slate-500 dark:text-slate-400">
                    <th scope="col" className="px-3 py-2.5">Empresa</th>
                    <th scope="col" className="px-3 py-2.5">Período</th>
                    <th scope="col" className="px-3 py-2.5">Total</th>
                    <th scope="col" className="px-3 py-2.5">Estado</th>
                    <th scope="col" className="px-3 py-2.5">Vencimiento</th>
                    <th scope="col" className="px-3 py-2.5">Medio</th>
                    <th scope="col" className="px-3 py-2.5">Fecha de pago</th>
                    <th scope="col" className="px-3 py-2.5 text-right">Acción</th>
                  </tr>
                </thead>
                <tbody>
                  {list.items.map((inv) => (
                    <tr key={inv.id} className="border-t border-slate-100 transition hover:bg-slate-50/70 dark:border-slate-800 dark:hover:bg-slate-800/30">
                      <td className="px-3 py-2.5">
                        <span className="block max-w-[220px] truncate font-medium" title={inv.companyName ?? '-'}>{inv.companyName ?? '-'}</span>
                      </td>
                      <td className="whitespace-nowrap px-3 py-2.5">{inv.period}</td>
                      <td className="whitespace-nowrap px-3 py-2.5 font-medium">{FMT.format(inv.amountWithLateFee || inv.totalAmount)}</td>
                      <td className="px-3 py-2.5"><Badge variant={statusVariant(inv.status)}>{statusLabel(inv.status)}</Badge></td>
                      <td className="whitespace-nowrap px-3 py-2.5">{fmtDate(inv.dueDateUtc)}</td>
                      <td className="whitespace-nowrap px-3 py-2.5">{paymentMethodLabel(inv.paymentMethod) ?? '—'}</td>
                      <td className="whitespace-nowrap px-3 py-2.5">{inv.paidAtUtc ? fmtDate(inv.paidAtUtc) : '—'}</td>
                      <td className="px-3 py-2.5 text-right">
                        <div className="flex flex-wrap items-center justify-end gap-1.5">
                          {normalizeInvoiceStatus(inv.status) === InvoiceStatus.UnderReview && (
                            <Button
                              size="sm"
                              onClick={() => startReview(inv)}
                              className="min-h-8 whitespace-nowrap bg-slate-800 text-white hover:bg-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2"
                            >
                              Revisar
                            </Button>
                          )}
                          {canMarkPaid(inv) && (
                            <Button
                              size="sm"
                              onClick={() => startMarkPaid(inv)}
                              className="min-h-8 whitespace-nowrap bg-emerald-600 text-white hover:bg-emerald-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2"
                            >
                              Marcar como pagada
                            </Button>
                          )}
                          {canCancel(inv) && (
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => startCancel(inv)}
                              className="min-h-8 whitespace-nowrap border-amber-300 text-amber-700 hover:bg-amber-50 dark:border-amber-700 dark:text-amber-300 dark:hover:bg-amber-950/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2"
                            >
                              <Ban className="h-3.5 w-3.5" aria-hidden="true" />
                              Cancelar
                            </Button>
                          )}
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setDetailTarget(inv)}
                            className="min-h-8 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2"
                          >
                            Ver
                          </Button>
                          {inv.hasPaymentProof && (
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => setProofPreview({ invoiceId: inv.id, period: inv.period })}
                              className="min-h-8 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2"
                            >
                              Ver comprobante
                            </Button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div aria-busy={isFetching}>
              <Pagination page={page} pageSize={PAGE_SIZE} totalCount={list.total} onPageChange={setPage} loading={isFetching} />
            </div>
          </>
        )}
      </Card>

      {/* Modal Revisar comprobante */}
      {reviewTarget && reviewDetail && (
        <Modal open onClose={() => setReviewTarget(null)} title={`Revisar comprobante — ${reviewDetail.companyName ?? ''}`} className="sm:max-w-lg">
          <div className="space-y-3 px-5 py-4 sm:px-6">
            <div className="grid gap-x-6 gap-y-1.5 sm:grid-cols-2">
              <DetailRow label="Empresa" value={reviewDetail.companyName} />
              <DetailRow label="Período" value={reviewDetail.period} />
              <DetailRow label="Número interno" value={reviewDetail.invoiceNumber} />
              <DetailRow label="Importe original" value={FMT.format(reviewDetail.totalAmount)} />
              {reviewDetail.lateFeeAmount > 0 && (
                <DetailRow label={reviewDetail.lateFeeLabel ?? `Mora (${reviewDetail.lateFeePercentage}%)`} value={FMT.format(reviewDetail.lateFeeAmount)} />
              )}
              {reviewTransferSurcharge > 0 && <DetailRow label="Recargo por transferencia" value={FMT.format(reviewTransferSurcharge)} />}
              <DetailRow label="Total esperado" value={reviewDetail.paymentProofTotalExpected != null ? FMT.format(reviewDetail.paymentProofTotalExpected) : FMT.format(reviewDetail.amountWithLateFee)} />
              <DetailRow label="Fecha de envío" value={fmtDate(reviewDetail.paymentProofSubmittedAtUtc)} />
              <DetailRow label="Referencia sugerida" value={`Cargo ClassClick ${reviewDetail.period} - ${reviewDetail.invoiceNumber}`} />
            </div>

            <div className="flex items-center gap-2 pt-1">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setProofPreview({ invoiceId: reviewTarget.invoiceId, period: reviewDetail.period })}
                className="min-h-9 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2"
              >
                <Paperclip className="h-3.5 w-3.5" aria-hidden="true" />
                Ver comprobante
              </Button>
            </div>

            {!reviewMode && reviewResolved && (
              <div className="space-y-2 border-t border-slate-100 pt-3 dark:border-slate-800">
                <h3 className="text-sm font-bold">Estado de la revisión</h3>
                <DetailRow label="Comprobante" value={proofStatusLabel(reviewDetail?.paymentProofStatus)} />
                {reviewDetail?.paymentProofReviewedAtUtc && (
                  <DetailRow label="Fecha de revisión" value={fmtDate(reviewDetail.paymentProofReviewedAtUtc)} />
                )}
                {reviewDetail?.paymentProofStatus === 'Approved' && (
                  <DetailRow label="Referencia" value={reviewDetail.paymentReference} />
                )}
                {reviewDetail?.paymentProofStatus === 'Rejected' && reviewDetail?.paymentProofReviewNote && (
                  <DetailRow label="Motivo de rechazo" value={reviewDetail.paymentProofReviewNote} />
                )}
                {normalizeInvoiceStatus(reviewDetail?.status) === InvoiceStatus.Paid && (
                  <DetailRow label="Cargo" value="Pagado" />
                )}
              </div>
            )}

            {!reviewMode && !reviewResolved && (
              <div className="flex flex-col gap-2 pt-2 sm:flex-row">
                <Button
                  size="sm"
                  onClick={() => setReviewMode('approve')}
                  className="min-h-9 bg-emerald-600 text-white hover:bg-emerald-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2"
                >
                  <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                  Aprobar
                </Button>
                <Button
                  variant="danger"
                  size="sm"
                  onClick={() => setReviewMode('reject')}
                  className="min-h-9 bg-red-600 text-white hover:bg-red-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2"
                >
                  <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                  Rechazar
                </Button>
              </div>
            )}

            {reviewMode === 'approve' && (
              <div className="space-y-3 border-t border-slate-100 pt-3 dark:border-slate-800">
                <p className="rounded-lg bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-700 dark:bg-emerald-900/20 dark:text-emerald-300">
                  Al aprobar, el cargo queda pagado por Transferencia.
                </p>
                <div>
                  <label htmlFor="review-payment-reference" className={FIELD_LABEL_CLASS}>Referencia de pago</label>
                  <Input
                    id="review-payment-reference"
                    value={reviewForm.reference}
                    onChange={(e) => setReviewForm({ ...reviewForm, reference: e.target.value })}
                    placeholder="Nº de transferencia"
                  />
                </div>
                <div>
                  <label htmlFor="review-payment-notes" className={FIELD_LABEL_CLASS}>Observación</label>
                  <textarea
                    id="review-payment-notes"
                    value={reviewForm.notes}
                    onChange={(e) => setReviewForm({ ...reviewForm, notes: e.target.value })}
                    rows={2}
                    className={TEXTAREA_CLASS}
                  />
                </div>
                <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                  <Button variant="outline" size="sm" onClick={() => setReviewMode(null)} className="min-h-9">Volver</Button>
                  <Button
                    size="sm"
                    loading={approveMutation.isPending}
                    onClick={() => approveMutation.mutate()}
                    className="min-h-9 bg-emerald-600 text-white hover:bg-emerald-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2"
                  >
                    Confirmar aprobación
                  </Button>
                </div>
              </div>
            )}

            {reviewMode === 'reject' && (
              <div className="space-y-3 border-t border-slate-100 pt-3 dark:border-slate-800">
                <div>
                  <label htmlFor="review-reject-reason" className={FIELD_LABEL_CLASS}>Motivo del rechazo *</label>
                  <textarea
                    id="review-reject-reason"
                    value={reviewForm.reason}
                    onChange={(e) => setReviewForm({ ...reviewForm, reason: e.target.value })}
                    rows={2}
                    required
                    aria-required="true"
                    className={TEXTAREA_CLASS}
                  />
                </div>
                <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                  <Button variant="outline" size="sm" onClick={() => setReviewMode(null)} className="min-h-9">Volver</Button>
                  <Button
                    size="sm"
                    variant="danger"
                    loading={rejectMutation.isPending}
                    disabled={!reviewForm.reason.trim()}
                    onClick={() => rejectMutation.mutate()}
                    className="min-h-9 bg-red-600 text-white hover:bg-red-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2"
                  >
                    Confirmar rechazo
                  </Button>
                </div>
              </div>
            )}
          </div>
        </Modal>
      )}

      {/* Modal Ver detalle */}
      {detailTarget && (
        <Modal open onClose={() => setDetailTarget(null)} title={`Cargo ${detailTarget.period} — ${detailTarget.companyName ?? ''}`} className="sm:max-w-2xl">
          <div className="space-y-4 px-5 py-4 sm:px-6">
            <div className="grid gap-x-6 gap-y-1.5 sm:grid-cols-2">
              <DetailRow label="Período" value={detailTarget.period} />
              <DetailRow label="Número interno" value={detailTarget.invoiceNumber} />
              <DetailRow label="Estado" value={statusLabel(detailTarget.status)} />
              <DetailRow label="Emisión" value={fmtDate(detailTarget.issuedAtUtc)} />
              <DetailRow label="Vencimiento" value={fmtDate(detailTarget.dueDateUtc)} />
              <DetailRow label="Medio" value={paymentMethodLabel(detailTarget.paymentMethod)} />
              <DetailRow label="Fecha de pago" value={detailTarget.paidAtUtc ? fmtDate(detailTarget.paidAtUtc) : '-'} />
              <DetailRow label="Referencia" value={detailTarget.paymentReference} />
              <DetailRow label="Observaciones" value={detailTarget.notes} />
            </div>

            <div className="border-t border-slate-100 pt-3 dark:border-slate-800">
              <BillingPeriodDetail
                period={detailTarget.period}
                billableUsers={detailTarget.billableUsers}
                extraUsers={detailTarget.extraUsers}
                basePrice={detailTarget.baseAmount}
                extraChargeMode={detailTarget.extraChargeMode}
                extraUserPrice={detailTarget.extraUserPrice}
                extraFixedAmount={detailTarget.extraFixedAmount}
                extraAmount={detailTarget.extraAmount}
                totalAmount={detailTarget.totalAmount}
              />
            </div>

            {detailTarget.lateFeeAmount > 0 && (
              <div className="border-t border-slate-100 pt-3 dark:border-slate-800">
                <h3 className="mb-3 text-sm font-bold">Importe del cargo</h3>
                <div className="grid gap-x-6 gap-y-1.5 sm:grid-cols-2">
                  <DetailRow label="Importe original" value={FMT.format(detailTarget.totalAmount)} />
                  <DetailRow label={detailTarget.lateFeeLabel ?? `Mora (${detailTarget.lateFeePercentage}%)`} value={FMT.format(detailTarget.lateFeeAmount)} />
                  <DetailRow label="Total actualizado" value={FMT.format(detailTarget.amountWithLateFee)} />
                </div>
              </div>
            )}

            <div className="flex flex-col-reverse gap-2 border-t border-slate-100 pt-3 dark:border-slate-800 sm:flex-row sm:flex-wrap sm:justify-end">
              {detailTarget.hasPaymentProof && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setProofPreview({ invoiceId: detailTarget.id, period: detailTarget.period })}
                  className="min-h-9 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2"
                >
                  <Paperclip className="h-3.5 w-3.5" aria-hidden="true" />
                  Ver comprobante
                </Button>
              )}
              {canAdjust(detailTarget) && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => startAdjust(detailTarget)}
                  className="min-h-9 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2"
                >
                  <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                  Editar importe
                </Button>
              )}
              {canCancel(detailTarget) && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => startCancel(detailTarget)}
                  className="min-h-9 border-amber-300 text-amber-700 hover:bg-amber-50 dark:border-amber-700 dark:text-amber-300 dark:hover:bg-amber-950/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2"
                >
                  <Ban className="h-3.5 w-3.5" aria-hidden="true" />
                  Cancelar factura
                </Button>
              )}
              <Button
                size="sm"
                onClick={() => downloadPdf(detailTarget)}
                className="min-h-9 bg-slate-800 text-white hover:bg-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2"
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                Descargar PDF
              </Button>
              <Button
                size="sm"
                variant="danger"
                onClick={() => setDeleteTarget(detailTarget)}
                className="min-h-9 bg-red-600 text-white hover:bg-red-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                Eliminar
              </Button>
            </div>
          </div>
        </Modal>
      )}

      {/* Modal Editar importe + comentario */}
      {adjustTarget && (
        <Modal open onClose={() => setAdjustTarget(null)} title={`Editar cargo ${adjustTarget.period} — ${adjustTarget.companyName ?? ''}`} className="sm:max-w-md">
          <div className="space-y-4 px-5 py-4 sm:px-6">
            <div>
              <label htmlFor="adjust-total-amount" className={FIELD_LABEL_CLASS}>Nuevo importe total *</label>
              <Input
                id="adjust-total-amount"
                type="number"
                min={0}
                step="0.01"
                value={adjustForm.totalAmount}
                onChange={(e) => setAdjustForm({ ...adjustForm, totalAmount: e.target.value })}
                required
              />
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Importe actual: {FMT.format(adjustTarget.totalAmount)}. La mora, si corresponde, se recalcula sobre el nuevo total.
              </p>
            </div>

            <div>
              <label htmlFor="adjust-comment" className={FIELD_LABEL_CLASS}>Comentario para la empresa *</label>
              <textarea
                id="adjust-comment"
                value={adjustForm.comment}
                onChange={(e) => setAdjustForm({ ...adjustForm, comment: e.target.value })}
                rows={3}
                maxLength={1500}
                required
                placeholder="Ej: se corrigió el cargo porque faltaban usuarios adicionales del período."
                className={TEXTAREA_CLASS}
              />
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">El comentario queda visible para la empresa en el detalle del cargo.</p>
            </div>

            <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <Button variant="outline" size="sm" onClick={() => setAdjustTarget(null)} disabled={adjustMutation.isPending} className="min-h-9">Cancelar</Button>
              <Button
                size="sm"
                loading={adjustMutation.isPending}
                disabled={
                  adjustForm.totalAmount === '' ||
                  Number(adjustForm.totalAmount) < 0 ||
                  !adjustForm.comment.trim()
                }
                onClick={() => adjustMutation.mutate()}
                className="min-h-9 bg-slate-800 text-white hover:bg-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2"
              >
                Guardar cambio
              </Button>
            </div>
          </div>
        </Modal>
      )}

      {/* Modal Nueva cuota específica */}
      {showSpecific && (
        <Modal open onClose={() => setShowSpecific(false)} title="Nueva cuota específica" className="sm:max-w-lg">
          <div className="space-y-3 px-5 py-4 sm:px-6">
            <div>
              <span className={FIELD_LABEL_CLASS}>Empresa *</span>
              <Select
                value={specificForm.companyId}
                onChange={(e) => setSpecificForm({ ...specificForm, companyId: e.target.value })}
                className="w-full"
                aria-label="Empresa para la cuota específica"
              >
                <option value="">Seleccionar empresa</option>
                {companies.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </Select>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="specific-concept-code" className={FIELD_LABEL_CLASS}>Concepto *</label>
                <Input
                  id="specific-concept-code"
                  value={specificForm.conceptCode}
                  onChange={(e) => setSpecificForm({ ...specificForm, conceptCode: e.target.value })}
                  placeholder="Ej: INSTALACION"
                  required
                />
              </div>
              <div>
                <label htmlFor="specific-amount" className={FIELD_LABEL_CLASS}>Importe *</label>
                <Input
                  id="specific-amount"
                  type="number"
                  min={0}
                  value={specificForm.amount}
                  onChange={(e) => setSpecificForm({ ...specificForm, amount: e.target.value })}
                  placeholder="0"
                  required
                />
              </div>
              <div>
                <label htmlFor="specific-year" className={FIELD_LABEL_CLASS}>Año *</label>
                <Input
                  id="specific-year"
                  type="number"
                  value={specificForm.periodYear}
                  onChange={(e) => setSpecificForm({ ...specificForm, periodYear: e.target.value })}
                  required
                />
              </div>
              <div>
                <label htmlFor="specific-month" className={FIELD_LABEL_CLASS}>Mes *</label>
                <Input
                  id="specific-month"
                  type="number"
                  min={1}
                  max={12}
                  value={specificForm.periodMonth}
                  onChange={(e) => setSpecificForm({ ...specificForm, periodMonth: e.target.value })}
                  required
                />
              </div>
              <div>
                <label htmlFor="specific-currency" className={FIELD_LABEL_CLASS}>Moneda *</label>
                <Input
                  id="specific-currency"
                  value={specificForm.currency}
                  maxLength={3}
                  onChange={(e) => setSpecificForm({ ...specificForm, currency: e.target.value })}
                  required
                />
              </div>
              <div>
                <label htmlFor="specific-due-date" className={FIELD_LABEL_CLASS}>Vencimiento *</label>
                <Input
                  id="specific-due-date"
                  type="date"
                  value={specificForm.dueDate}
                  onChange={(e) => setSpecificForm({ ...specificForm, dueDate: e.target.value })}
                  required
                />
              </div>
            </div>
            <div>
              <label htmlFor="specific-description" className={FIELD_LABEL_CLASS}>Descripción (opcional)</label>
              <Input
                id="specific-description"
                value={specificForm.description}
                onChange={(e) => setSpecificForm({ ...specificForm, description: e.target.value })}
              />
            </div>
            <div className="flex flex-col-reverse gap-2 pt-1 sm:flex-row sm:justify-end">
              <Button variant="outline" onClick={() => setShowSpecific(false)} disabled={specificMutation.isPending} className="min-h-9">Cancelar</Button>
              <Button
                loading={specificMutation.isPending}
                disabled={!specificForm.companyId || !specificForm.conceptCode.trim() || !specificForm.amount || !specificForm.dueDate || Number(specificForm.amount) <= 0}
                onClick={() => specificMutation.mutate()}
                className="min-h-9 bg-slate-800 text-white hover:bg-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2"
              >
                Generar cuota
              </Button>
            </div>
          </div>
        </Modal>
      )}

      {/* Modal Editar importe + comentario */}
      {adjustTarget && (
        <Modal open onClose={() => setAdjustTarget(null)} title={`Editar cargo ${adjustTarget.period} — ${adjustTarget.companyName ?? ''}`} className="sm:max-w-md">
          <div className="px-5 py-4 sm:px-6 space-y-4">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">Nuevo importe total *</label>
              <Input
                type="number"
                min={0}
                step="0.01"
                value={adjustForm.totalAmount}
                onChange={(e) => setAdjustForm({ ...adjustForm, totalAmount: e.target.value })}
              />
              <p className="mt-1 text-xs text-slate-400">
                Importe actual: {FMT.format(adjustTarget.totalAmount)}. La mora, si corresponde, se recalcula sobre el nuevo total.
              </p>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">Comentario para la empresa *</label>
              <textarea
                value={adjustForm.comment}
                onChange={(e) => setAdjustForm({ ...adjustForm, comment: e.target.value })}
                rows={3}
                maxLength={1500}
                placeholder="Ej: se corrigió el cargo porque faltaban usuarios adicionales del período."
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
              <p className="mt-1 text-xs text-slate-400">El comentario queda visible para la empresa en el detalle del cargo.</p>
            </div>

            <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <Button variant="outline" size="sm" onClick={() => setAdjustTarget(null)} disabled={adjustMutation.isPending}>Cancelar</Button>
              <Button
                size="sm"
                loading={adjustMutation.isPending}
                disabled={
                  adjustForm.totalAmount === '' ||
                  Number(adjustForm.totalAmount) < 0 ||
                  !adjustForm.comment.trim()
                }
                onClick={() => adjustMutation.mutate()}
                className="bg-slate-800 text-white hover:bg-slate-700"
              >
                Guardar cambio
              </Button>
            </div>
          </div>
        </Modal>
      )}

      {/* Modal Confirmar cancelación de factura */}
      {cancelTarget && (
        <Modal open onClose={() => { if (!cancelMutation.isPending) setCancelTarget(null) }} title="¿Cancelar esta factura?" className="sm:max-w-md">
          <div className="space-y-4 px-5 py-4 sm:px-6">
            <div className="flex gap-3 rounded-xl border border-amber-200 bg-amber-50 p-3 dark:border-amber-700/50 dark:bg-amber-950/20">
              <Ban className="mt-0.5 h-5 w-5 shrink-0 text-amber-600 dark:text-amber-400" aria-hidden="true" />
              <p className="text-sm text-slate-700 dark:text-slate-300">
                Estás por cancelar la factura{' '}
                <span className="font-semibold text-slate-900 dark:text-white">{cancelTarget.period}</span> de{' '}
                <span className="font-semibold text-slate-900 dark:text-white">{cancelTarget.companyName ?? 'la empresa'}</span>.
                No hace falta que tenga un comprobante adjunto: la factura quedará cancelada, dejará de contar en deuda y el período quedará excluido de futuras generaciones.
              </p>
            </div>
            <div>
              <label htmlFor="cancel-reason" className="mb-1 block text-xs font-semibold text-slate-500 dark:text-slate-400">
                Motivo de la cancelación (opcional)
              </label>
              <Input
                id="cancel-reason"
                value={cancelReason}
                onChange={(e) => setCancelReason(e.target.value)}
                maxLength={1000}
                placeholder="Ej: acuerdo comercial, cargo duplicado..."
              />
            </div>
            <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <Button variant="outline" size="sm" onClick={() => { setCancelTarget(null); setCancelReason('') }} disabled={cancelMutation.isPending} className="min-h-9">Volver</Button>
              <Button
                size="sm"
                loading={cancelMutation.isPending}
                onClick={() => { if (cancelTarget) cancelMutation.mutate() }}
                className="min-h-9 bg-amber-600 text-white hover:bg-amber-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2"
              >
                {cancelMutation.isPending ? 'Cancelando...' : 'Confirmar cancelación'}
              </Button>
            </div>
          </div>
        </Modal>
      )}

      {/* Modal Confirmar eliminación de factura */}
      {deleteTarget && (
        <Modal open onClose={() => setDeleteTarget(null)} title="¿Eliminar esta factura?" className="sm:max-w-md">
          <div className="space-y-4 px-5 py-4 sm:px-6">
            <div className="flex gap-3 rounded-xl border border-red-200 bg-red-50 p-3 dark:border-red-900/50 dark:bg-red-950/20">
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-red-600 dark:text-red-400" aria-hidden="true" />
              <p className="text-sm text-slate-700 dark:text-slate-300">
                Estás por eliminar la factura{' '}
                <span className="font-semibold text-slate-900 dark:text-white">{deleteTarget.period}</span> de{' '}
                <span className="font-semibold text-slate-900 dark:text-white">{deleteTarget.companyName ?? 'la empresa'}</span>.
                Esta acción hará que deje de figurar como pendiente y no se tendrá en cuenta en deuda, mora, alertas ni historial activo.
                Además, el período quedará excluido de forma persistente y no volverá a generarse automáticamente.
              </p>
            </div>
            <div>
              <label htmlFor="delete-reason" className="mb-1 block text-xs font-semibold text-slate-500 dark:text-slate-400">
                Motivo de la eliminación (opcional)
              </label>
              <Input
                id="delete-reason"
                value={deleteReason}
                onChange={(e) => setDeleteReason(e.target.value)}
                maxLength={1000}
                placeholder="Ej: acuerdo comercial, carga duplicada..."
              />
            </div>
            <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <Button variant="outline" size="sm" onClick={() => { setDeleteTarget(null); setDeleteReason('') }} disabled={deleteMutation.isPending} className="min-h-9">Cancelar</Button>
              <Button
                size="sm"
                variant="danger"
                loading={deleteMutation.isPending}
                onClick={() => { if (deleteTarget) deleteMutation.mutate() }}
                className="min-h-9 bg-red-600 text-white hover:bg-red-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2"
              >
                {deleteMutation.isPending ? 'Eliminando...' : 'Eliminar factura'}
              </Button>
            </div>
          </div>
        </Modal>
      )}

      {/* Modal Confirmar pago sin comprobante */}
      {markPaidTarget && (
        <Modal open onClose={() => setMarkPaidTarget(null)} title="Confirmar pago sin comprobante" className="sm:max-w-md">
          <div className="space-y-4 px-5 py-4 sm:px-6">
            <p className="text-sm text-slate-600 dark:text-slate-300">
              Estás por marcar como pagada la cuota{' '}
              <span className="font-semibold text-slate-900 dark:text-white">{markPaidTarget.period}</span> de{' '}
              <span className="font-semibold text-slate-900 dark:text-white">{markPaidTarget.companyName ?? 'la empresa'}</span>{' '}
              sin un comprobante adjunto. ¿Confirmás que querés continuar?
            </p>

            <div className="space-y-3 rounded-xl border border-amber-200 bg-amber-50 p-3 dark:border-amber-700/50 dark:bg-amber-900/20">
              <div>
                <span className={FIELD_LABEL_CLASS}>Medio de pago</span>
                <Select
                  value={markPaidForm.paymentMethod}
                  onChange={(e) => setMarkPaidForm({ ...markPaidForm, paymentMethod: e.target.value })}
                  aria-label="Medio de pago"
                >
                  {PAYMENT_METHOD_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                </Select>
              </div>
              <div>
                <label htmlFor="mark-paid-reference" className={FIELD_LABEL_CLASS}>Referencia de pago</label>
                <Input
                  id="mark-paid-reference"
                  value={markPaidForm.reference}
                  onChange={(e) => setMarkPaidForm({ ...markPaidForm, reference: e.target.value })}
                  placeholder="Opcional"
                />
              </div>
              <div>
                <label htmlFor="mark-paid-notes" className={FIELD_LABEL_CLASS}>Observación</label>
                <textarea
                  id="mark-paid-notes"
                  value={markPaidForm.notes}
                  onChange={(e) => setMarkPaidForm({ ...markPaidForm, notes: e.target.value })}
                  rows={2}
                  placeholder="Opcional"
                  className={TEXTAREA_CLASS}
                />
              </div>
            </div>

            <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <Button variant="outline" size="sm" onClick={() => setMarkPaidTarget(null)} disabled={markPaidMutation.isPending} className="min-h-9">Cancelar</Button>
              <Button
                size="sm"
                loading={markPaidMutation.isPending}
                onClick={() => markPaidMutation.mutate()}
                className="min-h-9 bg-emerald-600 text-white hover:bg-emerald-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2"
              >
                Confirmar como pagada
              </Button>
            </div>
          </div>
        </Modal>
      )}

      <BillingProofPreviewModal
        open={!!proofPreview}
        onClose={() => setProofPreview(null)}
        period={proofPreview?.period ?? ''}
        load={
          proofPreview
            ? () =>
                apiService.get<BillingProofViewPayload>(
                  `/api/superadmin/billing/invoices/${proofPreview.invoiceId}/proof/view`,
                )
            : async () => {
                throw new Error('No invoice seleccionada')
              }
        }
      />
    </div>
  )
}

async function downloadPdf(invoice: SuperAdminBillingInvoice) {
  const blob = await apiService.getBlob(`/api/superadmin/billing/invoices/${invoice.id}/download/pdf`)
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `billing-ClassClick-${invoice.companyId.slice(0, 8)}-${invoice.periodYear}-${String(invoice.periodMonth).padStart(2, '0')}.pdf`
  a.click()
  URL.revokeObjectURL(url)
}

function SummaryCard({
  label,
  value,
  accent,
  icon,
}: {
  label: string
  value: string
  accent: 'violet' | 'red' | 'emerald' | 'default'
  icon: ReactNode
}) {
  const accentClasses = {
    violet: 'text-violet-700 dark:text-violet-300',
    red: 'text-red-600 dark:text-red-400',
    emerald: 'text-emerald-600 dark:text-emerald-400',
    default: 'text-slate-800 dark:text-slate-200',
  }
  const iconClasses = {
    violet: 'bg-violet-50 text-violet-600 dark:bg-violet-900/30 dark:text-violet-300',
    red: 'bg-red-50 text-red-600 dark:bg-red-900/30 dark:text-red-300',
    emerald: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-900/30 dark:text-emerald-300',
    default: 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300',
  }
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm transition hover:shadow-md dark:border-slate-700 dark:bg-slate-800">
      <div className="flex items-start justify-between gap-2">
        <p className="text-[10px] font-bold uppercase tracking-widest text-slate-500 dark:text-slate-400">{label}</p>
        <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${iconClasses[accent]}`} aria-hidden="true">
          {icon}
        </span>
      </div>
      <p className={`mt-2 text-xl font-black tabular-nums sm:text-2xl ${accentClasses[accent]}`}>{value}</p>
    </div>
  )
}

function DetailRow({ label, value }: { label: string; value?: string | number | null }) {
  return (
    <div className="flex justify-between gap-3 border-b border-slate-100 pb-1.5 dark:border-slate-800">
      <span className="text-xs text-slate-500 dark:text-slate-400">{label}</span>
      <span className="break-words text-right text-xs font-medium">{value === undefined || value === null || value === '' ? '-' : value}</span>
    </div>
  )
}

export default function BillingInvoicesPage() {
  return <ToastProvider><BillingInvoicesInner /></ToastProvider>
}
