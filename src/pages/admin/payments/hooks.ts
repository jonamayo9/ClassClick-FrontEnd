import { useQuery, useMutation, useQueryClient, type QueryClient } from '@tanstack/react-query'
import { apiService, getApiError } from '@/lib/api'
import { useAuth } from '@/stores/auth'
import { useCallback, useMemo, useState } from 'react'
import type { Charge, Payment, PaymentMethod, CourseOption, ProofSubmission, ProofView } from '@/types/payments'

const ARS = new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'ARS', maximumFractionDigits: 0 })

const monthNames = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre']

export function money(value: number) { return ARS.format(value) }

// Invalida todas las queries financieras de la pantalla tras una mutación exitosa.
// Los queryKeys son prefijos: el refetch conserva los filtros (mes/año/estado/tipo/búsqueda/página).
function invalidatePaymentsData(queryClient: QueryClient) {
  queryClient.invalidateQueries({ queryKey: ['charges'] })
  queryClient.invalidateQueries({ queryKey: ['payments'] })
  queryClient.invalidateQueries({ queryKey: ['payments-summary'] })
}

function unwrapList<T>(result: T[] | { items?: T[]; data?: T[] }): T[] {
  if (Array.isArray(result)) return result
  if (Array.isArray((result as { items?: T[] })?.items)) return (result as { items: T[] }).items
  if (Array.isArray((result as { data?: T[] })?.data)) return (result as { data: T[] }).data
  return []
}

export function formatDate(value: string | null | undefined) {
  if (!value) return '-'
  return new Date(value).toLocaleDateString('es-AR', { day: '2-digit', month: '2-digit', year: 'numeric' })
}

export function formatDateTime(value: string | null | undefined) {
  if (!value) return '-'
  return new Date(value).toLocaleString('es-AR', { dateStyle: 'short', timeStyle: 'short' })
}

function slug() { return useAuth.getState().activeCompanySlug ?? '' }

export function useCourseOptions() {
  return useQuery({
    queryKey: ['courses-options', slug()],
    queryFn: () => apiService.get<CourseOption[] | { items?: CourseOption[]; data?: CourseOption[] }>(`/api/admin/${slug()}/dashboard/courses/options`).then(unwrapList),
    enabled: !!slug(),
  })
}

export function usePaymentMethods() {
  return useQuery({
    queryKey: ['payment-methods', slug()],
    queryFn: () => apiService.get<PaymentMethod[] | { items?: PaymentMethod[]; data?: PaymentMethod[] }>(`/api/admin/${slug()}/payment-methods`).then(unwrapList),
    enabled: !!slug(),
  })
}

/* ── Charges ── */
export function useCharges(year: number | '', month: number | '', status: string, search: string, page: number, chargeTypeId?: string, courseId?: string, pageSize: number = 10) {
  const params = new URLSearchParams()
  if (year) params.set('year', String(year))
  if (month) params.set('month', String(month))
  if (status) params.set('status', status)
  if (search) params.set('search', search)
  if (chargeTypeId) params.set('chargeTypeId', chargeTypeId)
  if (courseId) params.set('courseId', courseId)
  params.set('page', String(page))
  params.set('pageSize', String(pageSize))

  return useQuery({
    queryKey: ['charges', slug(), year, month, status, search, page, pageSize, chargeTypeId, courseId],
    queryFn: async () => {
      const raw = await apiService.get<unknown>(`/api/admin/${slug()}/monthly-charges?${params}`)
      const data = raw as Record<string, unknown>
      if (Array.isArray(raw)) {
        return { items: raw as Charge[], totalCount: raw.length, totalPages: 1, page: 1 }
      }
      if (Array.isArray(data?.items)) {
        return { items: data.items as Charge[], totalCount: (data.totalCount as number) ?? data.items.length, totalPages: (data.totalPages as number) ?? 1, page: (data.page as number) ?? 1 }
      }
      if (Array.isArray(data?.data)) {
        return { items: data.data as Charge[], totalCount: (data.totalCount as number) ?? data.data.length, totalPages: (data.totalPages as number) ?? 1, page: (data.page as number) ?? 1 }
      }
      return { items: [], totalCount: 0, totalPages: 1, page: 1 }
    },
    enabled: !!slug(),
  })
}

/* ── Payments ── */
export interface PaymentListFilters {
  search: string
  courseId: string
  period: string
  method: string
  status: string
  eventId: string
  chargeTypeId: string
  page: number
  pageSize: number
}

export interface PaymentsSummary {
  totalAmount: number
  inReview: number
  approved: number
  rejected: number
}

function parsePeriodParam(value: string): { month: number; year: number } | null {
  const match = value.trim().match(/^(\d{1,2})\/(\d{4})$/)
  if (!match) return null
  const month = Number(match[1])
  const year = Number(match[2])
  if (month < 1 || month > 12) return null
  return { month, year }
}

function appendPaymentFilters(params: URLSearchParams, filters: PaymentListFilters) {
  if (filters.search.trim()) params.set('search', filters.search.trim())
  if (filters.eventId) {
    params.set('eventId', filters.eventId)
  } else {
    if (filters.courseId) params.set('courseId', filters.courseId)
    if (filters.chargeTypeId) params.set('chargeTypeId', filters.chargeTypeId)
    const period = parsePeriodParam(filters.period)
    if (period) {
      params.set('year', String(period.year))
      params.set('month', String(period.month))
    }
  }
  if (filters.method) params.set('paymentMethod', filters.method)
}

// Las tres KPIs mensuales usan el período de la cuota (Cuotas).
// "En revisión" se calcula global en el backend.
export function usePaymentsSummary(year: number | '', month: number | '', chargeTypeId?: string, courseId?: string) {
  const params = new URLSearchParams()
  if (year) params.set('year', String(year))
  if (month) params.set('month', String(month))
  if (chargeTypeId) params.set('chargeTypeId', chargeTypeId)
  if (courseId) params.set('courseId', courseId)

  return useQuery({
    queryKey: ['payments-summary', slug(), year, month, chargeTypeId, courseId],
    queryFn: () => apiService.get<PaymentsSummary>(`/api/admin/${slug()}/payments/summary?${params}`),
    enabled: !!slug(),
  })
}

export function usePayments(filters: PaymentListFilters) {
  return useQuery({
    queryKey: ['payments', slug(), filters],
    queryFn: async () => {
      // Todos los filtros se resuelven en backend (antes de paginar), compartiendo
      // la misma regla que el export de pagos.
      const params = new URLSearchParams()
      appendPaymentFilters(params, filters)
      if (filters.status) params.set('paymentStatus', filters.status)
      params.set('page', String(filters.page))
      params.set('pageSize', String(filters.pageSize))

      const raw = await apiService.get<unknown>(`/api/admin/${slug()}/payments?${params}`)
      const data = raw as Record<string, unknown>
      if (Array.isArray(raw)) {
        return { items: raw as Payment[], totalCount: raw.length, totalPages: 1, page: 1 }
      }
      if (Array.isArray(data?.items)) {
        const items = data.items as Payment[]
        return {
          items,
          totalCount: (data.totalCount as number) ?? items.length,
          totalPages: (data.totalPages as number) ?? 1,
          page: (data.page as number) ?? 1,
        }
      }
      throw new Error('Respuesta inesperada del servidor al consultar los pagos.')
    },
    enabled: !!slug(),
  })
}

/* ── Mutations ── */
export function useApprovePayment() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ paymentId, reviewNote }: { paymentId: string; reviewNote: string }) =>
      apiService.post(`/api/admin/${slug()}/payments/${paymentId}/approve`, { reviewNote }),
    onSuccess: () => invalidatePaymentsData(qc),
  })
}

export function useRejectSubmission() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ submissionId, reviewNote }: { submissionId: string; reviewNote: string }) =>
      apiService.post(`/api/admin/${slug()}/payments/proof-submissions/${submissionId}/reject`, { reviewNote }),
    onSuccess: () => invalidatePaymentsData(qc),
  })
}

export function useProofSubmissions(paymentId: string | null) {
  return useQuery({
    queryKey: ['proof-submissions', slug(), paymentId],
    queryFn: () => apiService.get<ProofSubmission[] | { items?: ProofSubmission[]; data?: ProofSubmission[] }>(`/api/admin/${slug()}/payments/${paymentId}/proof-submissions`).then(unwrapList),
    enabled: !!paymentId && !!slug(),
  })
}

export function useProofViewUrl(chargeId: string | null) {
  return useQuery({
    queryKey: ['charge-proof-view', slug(), chargeId],
    queryFn: async () => {
      try {
        return await apiService.get<ProofView>(`/api/admin/${slug()}/monthly-charges/${chargeId}/proof/view`)
      } catch {
        return null
      }
    },
    enabled: !!chargeId && !!slug(),
    retry: false,
  })
}

export function useProofSubmissionView(submissionId: string | null) {
  return useQuery({
    queryKey: ['proof-submission-view', slug(), submissionId],
    queryFn: () => apiService.get<ProofView>(`/api/admin/${slug()}/payments/proof-submissions/${submissionId}/view`),
    enabled: !!submissionId && !!slug(),
  })
}

export function useBulkGenerateCharges() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (body: { year: number; month: number; chargeTypeId?: string; courseId?: string; courseIds?: string[]; studentIds?: string[]; skipExisting: boolean }) =>
      apiService.post(`/api/admin/${slug()}/payments/monthly-charges/manual/bulk`, body),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['charges'] }),
  })
}

export function useUpdateCharge() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ chargeId, ...body }: { chargeId: string; basePrice?: number; dueDateUtc?: string; lateChargeAmount?: number; siblingDiscountAmount?: number; notes?: string }) =>
      apiService.put(`/api/admin/${slug()}/payments/monthly-charges/${chargeId}`, body),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['charges'] }),
  })
}

export function useManualPay() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ chargeId, ...body }: { chargeId: string; paymentMethod: string | number; paymentReference?: string; notes?: string }) =>
      apiService.post(`/api/admin/${slug()}/monthly-charges/${chargeId}/pay-manual`, body),
    onSuccess: () => invalidatePaymentsData(qc),
  })
}

export function useDeleteCharge() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (chargeId: string) => apiService.del(`/api/admin/${slug()}/monthly-charges/${chargeId}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['charges'] }),
  })
}

/* ── Labels & Badges ── */
export function getChargePaymentMethodText(method: string | number | undefined): string {
  const map: Record<string, string> = {
    '1': 'Transferencia', '2': 'Tarjeta de débito', '3': 'Tarjeta de crédito',
    '4': 'Mercado Pago', '5': 'Efectivo',
    'transfer': 'Transferencia', 'transferencia': 'Transferencia',
    'debitcard': 'Tarjeta de débito', 'tarjeta de débito': 'Tarjeta de débito', 'tarjetadebito': 'Tarjeta de débito', 'debito': 'Tarjeta de débito',
    'creditcard': 'Tarjeta de crédito', 'tarjeta de crédito': 'Tarjeta de crédito', 'tarjetacredito': 'Tarjeta de crédito', 'credito': 'Tarjeta de crédito',
    'mercadopago': 'Mercado Pago',
    'cash': 'Efectivo', 'efectivo': 'Efectivo',
  }
  return map[String(method).toLowerCase()] ?? String(method)
}

export function paymentStatusBadge(status: string | number) {
  const key = normalizeStatus(status)
  const map: Record<string, { label: string; classes: string }> = {
    pending: { label: 'Pendiente', classes: 'bg-slate-50 text-slate-600 ring-1 ring-slate-300 dark:bg-slate-800 dark:text-slate-300 dark:ring-slate-600' },
    inreview: { label: 'En revisión', classes: 'bg-amber-50 text-amber-700 ring-1 ring-amber-300 dark:bg-amber-900/40 dark:text-amber-300 dark:ring-amber-700' },
    approved: { label: 'Aprobado', classes: 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-300 dark:bg-emerald-900/40 dark:text-emerald-300 dark:ring-emerald-700' },
    rejected: { label: 'Rechazado', classes: 'bg-red-50 text-red-700 ring-1 ring-red-300 dark:bg-red-900/40 dark:text-red-300 dark:ring-red-700' },
  }
  return map[key] ?? { label: String(status), classes: 'bg-slate-50 text-slate-600 ring-1 ring-slate-300 dark:bg-slate-800 dark:text-slate-400 dark:ring-slate-600' }
}

const statusAlias: Record<string, string> = {
  pagada: 'paid', pendiente: 'pending', vencida: 'overdue',
  'en revisión': 'inreview', enrevision: 'inreview', en_revision: 'inreview',
  aprobado: 'approved', aprobada: 'approved', rechazado: 'rejected', rechazada: 'rejected',
  '0': 'pending', '1': 'paid', '2': 'inreview', '3': 'approved', '4': 'rejected',
}

const chargeStatusAlias: Record<string, string> = {
  pagada: 'paid', pendiente: 'pending', vencida: 'overdue',
  '0': 'pending',
  '1': 'paid',
  '2': 'inreview',
  '3': 'overdue',
  '4': 'cancelled',
  '5': 'refundpending',
}

export function normalizeStatus(status: string | number): string {
  const lower = String(status).toLowerCase().trim()
  return statusAlias[lower] ?? lower
}

function normalizeChargeStatus(status: string | number): string {
  const lower = String(status).toLowerCase().trim()
  return chargeStatusAlias[lower] ?? lower
}

export function chargeStatusBadge(status: string | number) {
  const key = normalizeChargeStatus(status)
  const map: Record<string, { label: string; classes: string }> = {
    pending: { label: 'Pendiente', classes: 'bg-amber-50 text-amber-700 ring-1 ring-amber-300 dark:bg-amber-900/40 dark:text-amber-300 dark:ring-amber-700' },
    paid: { label: 'Pagada', classes: 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-300 dark:bg-emerald-900/40 dark:text-emerald-300 dark:ring-emerald-700' },
    overdue: { label: 'Vencida', classes: 'bg-red-50 text-red-700 ring-1 ring-red-300 dark:bg-red-900/40 dark:text-red-300 dark:ring-red-700' },
    inreview: { label: 'En revisión', classes: 'bg-amber-50 text-amber-700 ring-1 ring-amber-300 dark:bg-amber-900/40 dark:text-amber-300 dark:ring-amber-700' },
    cancelled: { label: 'Cancelada', classes: 'bg-slate-100 text-slate-500 ring-1 ring-slate-200 dark:bg-slate-800 dark:text-slate-400' },
    refundpending: { label: 'Pend. aprobación', classes: 'bg-amber-50 text-amber-700 ring-1 ring-amber-300 dark:bg-amber-900/40 dark:text-amber-300 dark:ring-amber-700' },
  }
  return map[key] ?? { label: String(status), classes: 'bg-slate-50 text-slate-600 ring-1 ring-slate-300 dark:bg-slate-800 dark:text-slate-400 dark:ring-slate-600' }
}

export function isChargePaid(status: string | number): boolean {
  return normalizeChargeStatus(status) === 'paid'
}

export function isChargeOverdue(status: string | number): boolean {
  return normalizeChargeStatus(status) === 'overdue'
}

export function isChargeCancelled(status: string | number): boolean {
  return normalizeChargeStatus(status) === 'cancelled'
}

/* ── Main page state ── */
export function usePaymentsPage() {
  const activeSlug = useAuth((s) => s.activeCompanySlug)
  const now = new Date()
  const [tab, setTab] = useState<'charges' | 'payments' | 'financing'>('charges')

  const [chargeYear, setChargeYear] = useState<number | ''>(now.getFullYear())
  const [chargeMonth, setChargeMonth] = useState<number | ''>(now.getMonth() + 1)
  const [chargeStatus, setChargeStatus] = useState('')
  const [chargeSearch, setChargeSearch] = useState('')
  const [chargeTypeId, setChargeTypeId] = useState('')
  const [chargeCourseId, setChargeCourseId] = useState('')
  const [chargePage, setChargePage] = useState(1)
  const [chargePageSize, setChargePageSize] = useState(10)

  const [paySearch, setPaySearch] = useState('')
  const [payCourseId, setPayCourseId] = useState('')
  const [payPeriod, setPayPeriod] = useState('')
  const [payMethod, setPayMethod] = useState('')
  const [payStatus, setPayStatus] = useState('')
  const [payChargeType, setPayChargeType] = useState('')
  const [payEventId, setPayEventId] = useState('')
  const [payPage, setPayPage] = useState(1)
  const [payPageSize, setPayPageSize] = useState(10)

  const { data: courses } = useCourseOptions()
  const { data: paymentMethods } = usePaymentMethods()
  const {
    data: paymentsData,
    isLoading: loadingPayments,
    isError: paymentsError,
    refetch: refetchPayments,
  } = usePayments({
    search: paySearch, courseId: payCourseId, period: payPeriod,
    method: payMethod, status: payStatus, eventId: payEventId,
    chargeTypeId: payChargeType, page: payPage, pageSize: payPageSize,
  })
  const { data: chargesData, isLoading: loadingCharges } = useCharges(chargeYear, chargeMonth, chargeStatus, chargeSearch, chargePage, chargeTypeId || undefined, chargeCourseId || undefined, chargePageSize)
  const {
    data: paySummaryData,
    isLoading: loadingPaySummary,
    isError: paySummaryError,
    refetch: refetchPaySummary,
  } = usePaymentsSummary(
    chargeYear,
    chargeMonth,
    chargeTypeId || undefined,
    chargeCourseId || undefined,
  )

  const chargeItems = chargesData?.items
  const charges = useMemo(() => chargeItems ?? [], [chargeItems])
  const chargeTotalCount = chargesData?.totalCount ?? 0
  const chargeTotalPages = chargesData?.totalPages ?? 1

  const payments = useMemo(() => paymentsData?.items ?? [], [paymentsData])
  const payTotalCount = paymentsData?.totalCount ?? 0
  const payTotalPages = paymentsData?.totalPages ?? 1
  const payMethods = paymentMethods ?? []

  const chargeSummary = useMemo(() => {
    if (!charges.length) return { total: 0, paid: 0, pending: 0, overdue: 0 }
    return charges.reduce(
      (acc, c) => {
        acc.total += c.finalAmount
        const s = normalizeStatus(c.status)
        if (s === 'paid') acc.paid += c.finalAmountPaid
        if (s === 'pending') acc.pending += c.finalAmount
        if (s === 'overdue') acc.overdue += c.finalAmount
        return acc
      },
      { total: 0, paid: 0, pending: 0, overdue: 0 }
    )
  }, [charges])

  const paySummary = useMemo(
    () => ({
      total: paySummaryData?.totalAmount ?? 0,
      inreview: paySummaryData?.inReview ?? 0,
      approved: paySummaryData?.approved ?? 0,
      rejected: paySummaryData?.rejected ?? 0,
    }),
    [paySummaryData],
  )

  const resetChargesFilters = () => { setChargeStatus(''); setChargeSearch(''); setChargeTypeId(''); setChargeCourseId(''); setChargePage(1) }
  const resetPaymentsFilters = () => {
    setPaySearch(''); setPayCourseId(''); setPayPeriod(''); setPayMethod(''); setPayStatus(''); setPayChargeType(''); setPayEventId(''); setPayPage(1)
  }

  // Navegación desde las KPIs y desde la alerta de pendientes: la vista de Pagos
  // debe mostrar todos los movimientos del estado elegido, sin que el período u
  // otro filtro los oculten.
  const focusPayments = useCallback((status: string) => {
    setTab('payments')
    setPaySearch('')
    setPayCourseId('')
    setPayPeriod('')
    setPayMethod('')
    setPayStatus(status)
    setPayChargeType('')
    setPayEventId('')
    setPayPage(1)
  }, [])

  // Cualquier cambio de filtro vuelve a la página 1 (server-side).
  const setPaySearchReset = (value: string) => { setPaySearch(value); setPayPage(1) }
  const setPayCourseIdReset = (value: string) => { setPayCourseId(value); setPayPage(1) }
  const setPayPeriodReset = (value: string) => { setPayPeriod(value); setPayPage(1) }
  const setPayMethodReset = (value: string) => { setPayMethod(value); setPayPage(1) }
  const setPayStatusReset = (value: string) => { setPayStatus(value); setPayPage(1) }
  const setPayChargeTypeReset = (value: string) => { setPayChargeType(value); setPayPage(1) }
  const setPayEventIdReset = (value: string) => { setPayEventId(value); setPayPage(1) }

  const [exporting, setExporting] = useState(false)
  const exportCharges = useCallback(async (format: 'pdf' | 'xlsx'): Promise<string | null> => {
    if (!activeSlug) return null
    setExporting(true)
    try {
      const params = new URLSearchParams()
      if (chargeYear) params.set('year', String(chargeYear))
      if (chargeMonth) params.set('month', String(chargeMonth))
      if (chargeStatus) params.set('status', chargeStatus)
      if (chargeSearch) params.set('search', chargeSearch)
      if (chargeTypeId) params.set('chargeTypeId', chargeTypeId)
      if (chargeCourseId) params.set('courseId', chargeCourseId)
      params.set('format', format)

      const blob = await apiService.getBlob(`/api/admin/${activeSlug}/monthly-charges/export?${params}`)
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      if (chargeYear && chargeMonth) {
        a.download = `Cuotas_${monthNames[chargeMonth - 1]}_${chargeYear}.${format}`
      } else {
        const stamp = new Date()
        const stampText = `${stamp.toISOString().slice(0, 10).replace(/-/g, '')}-${stamp.toTimeString().slice(0, 5).replace(':', '')}`
        a.download = `Cuotas_${stampText}.${format}`
      }
      a.href = url
      a.click()
      URL.revokeObjectURL(url)
      return null
    } catch (err) {
      return getApiError(err)
    } finally {
      setExporting(false)
    }
  }, [activeSlug, chargeYear, chargeMonth, chargeStatus, chargeSearch, chargeTypeId, chargeCourseId])

  return {
    activeSlug, tab, setTab,
    chargeYear, setChargeYear, chargeMonth, setChargeMonth,
    chargeStatus, setChargeStatus, chargeSearch, setChargeSearch,
    chargeTypeId, setChargeTypeId, chargeCourseId, setChargeCourseId,
    chargePage, setChargePage, chargePageSize, setChargePageSize,
    charges, loadingCharges,
    chargeTotalCount, chargeTotalPages, chargeSummary,
    resetChargesFilters,
    exporting, exportCharges,
    paySearch, setPaySearch: setPaySearchReset, payCourseId, setPayCourseId: setPayCourseIdReset,
    payPeriod, setPayPeriod: setPayPeriodReset, payMethod, setPayMethod: setPayMethodReset,
    payStatus, setPayStatus: setPayStatusReset, payChargeType, setPayChargeType: setPayChargeTypeReset,
    payEventId, setPayEventId: setPayEventIdReset,
    payPage, setPayPage, payPageSize, setPayPageSize,
    payments, loadingPayments, paymentsError, refetchPayments,
    paySummary, loadingPaySummary, paySummaryError, refetchPaySummary,
    payTotalCount, payTotalPages,
    resetPaymentsFilters, focusPayments,
    courses, paymentMethods: payMethods,
  }
}
