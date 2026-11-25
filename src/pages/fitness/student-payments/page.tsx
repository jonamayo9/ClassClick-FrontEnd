import { useMemo, useState } from 'react'
import { useParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { apiService, getApiError } from '@/lib/api'
import { useToast } from '@/components/ui/toast'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Spinner } from '@/components/ui/spinner'
import { EmptyState } from '@/components/ui/empty-state'
import { Modal } from '@/components/ui/modal'
import { Badge } from '@/components/ui/badge'
import { PageHero } from '@/components/ui/page-hero'
import {
  chargeStatusLabel,
  chargeStatusVariant,
  dateTimeLabel,
  localDateLabel,
  paymentMethodLabel,
  paymentStatusLabel,
  paymentStatusVariant,
  todayIsoDate,
} from '@/lib/fitness'
import type {
  FitnessChargeListItem,
  FitnessChargeList,
  FitnessMercadoPagoCheckout,
  FitnessPaymentList,
  FitnessPaymentMethodOption,
  FitnessPaymentSummary,
} from '@/types/fitness'
import { Banknote, CreditCard, Landmark, Receipt, ShieldCheck } from 'lucide-react'

function money(amount: number, currency = 'ARS') {
  try {
    return new Intl.NumberFormat('es-AR', {
      style: 'currency', currency, maximumFractionDigits: 2,
    }).format(amount)
  } catch {
    return `$${amount.toLocaleString('es-AR')}`
  }
}

export function FitnessStudentPaymentsPage() {
  const { companySlug } = useParams<{ companySlug: string }>()
  const slug = companySlug ?? ''
  const toast = useToast()

  const [selectedIds, setSelectedIds] = useState<string[]>([])
  const [transferOpen, setTransferOpen] = useState(false)
  const [file, setFile] = useState<File | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [mpLoading, setMpLoading] = useState(false)

  const summaryQuery = useQuery({
    queryKey: ['fitness-student-summary', slug],
    queryFn: () => apiService.get<FitnessPaymentSummary>(`/api/fitness/${slug}/student/payments/summary`),
    enabled: !!slug,
    retry: false,
  })

  const chargesQuery = useQuery({
    queryKey: ['fitness-student-charges', slug],
    queryFn: () => apiService.get<FitnessChargeList>(`/api/fitness/${slug}/student/payments/charges?page=1&pageSize=100`),
    enabled: !!slug,
    retry: false,
  })

  const paymentsQuery = useQuery({
    queryKey: ['fitness-student-payments', slug],
    queryFn: () => apiService.get<FitnessPaymentList>(`/api/fitness/${slug}/student/payments?page=1&pageSize=30`),
    enabled: !!slug,
    retry: false,
  })

  const methodsQuery = useQuery({
    queryKey: ['fitness-student-methods', slug],
    queryFn: () => apiService.get<FitnessPaymentMethodOption[]>(`/api/fitness/${slug}/student/payments/methods`),
    enabled: !!slug,
    retry: false,
  })

  const summary = summaryQuery.data
  const methods = methodsQuery.data ?? []
  const transferMethod = methods.find((item) => item.paymentMethod === 'Transfer')
  const mpMethod = methods.find((item) => item.paymentMethod === 'MercadoPago' && item.allowsOnlineCheckout)

  const openCharges = useMemo(
    () => (chargesQuery.data?.items ?? []).filter((charge) =>
      charge.status !== 'Paid' && charge.status !== 'Cancelled' && charge.outstandingAmount > 0),
    [chargesQuery.data],
  )

  const selectedTotal = useMemo(
    () => openCharges.filter((charge) => selectedIds.includes(charge.id))
      .reduce((sum, charge) => sum + charge.outstandingAmount, 0),
    [openCharges, selectedIds],
  )

  function toggleCharge(charge: FitnessChargeListItem) {
    setSelectedIds((current) =>
      current.includes(charge.id)
        ? current.filter((id) => id !== charge.id)
        : [...current, charge.id])
    setError('')
  }

  function validate() {
    if (selectedIds.length === 0) {
      setError('Seleccioná al menos una cuota.')
      return false
    }
    setError('')
    return true
  }

  async function submitTransfer() {
    if (!validate()) return
    if (!file) {
      setError('Adjuntá el comprobante.')
      return
    }

    setSubmitting(true)
    try {
      const form = new FormData()
      selectedIds.forEach((id) => form.append('ChargeIds', id))
      form.append('File', file)
      form.append('IdempotencyKey', crypto.randomUUID())
      await apiService.postForm(`/api/fitness/${slug}/student/payments/transfer-proof`, form)
      toast('Comprobante presentado. Quedará pendiente de revisión.')
      setTransferOpen(false)
      setFile(null)
      setSelectedIds([])
      await Promise.all([chargesQuery.refetch(), paymentsQuery.refetch(), summaryQuery.refetch()])
    } catch (err) {
      const message = getApiError(err) || 'No se pudo presentar el comprobante.'
      setError(message)
      toast(message, 'error')
    } finally {
      setSubmitting(false)
    }
  }

  async function startMercadoPago() {
    if (!validate()) return
    setMpLoading(true)
    try {
      const checkout = await apiService.post<FitnessMercadoPagoCheckout>(
        `/api/fitness/${slug}/student/payments/mercadopago`,
        { chargeIds: selectedIds },
      )
      if (!checkout.initPoint) throw new Error('Mercado Pago no devolvió un enlace de pago.')
      window.location.href = checkout.initPoint
    } catch (err) {
      toast(getApiError(err) || 'No se pudo iniciar Mercado Pago.', 'error')
    } finally {
      setMpLoading(false)
    }
  }

  return (
    <div className="mx-auto w-full max-w-[1120px] space-y-6 p-4 pb-28 sm:p-6">
      <PageHero
        label="ClassClick Fitness"
        title="Mis pagos"
        description="Consultá tus cuotas, moras y pagos. Si sos responsable familiar, también podés pagar las cuotas de tus integrantes."
        stats={[
          { label: 'Saldo', value: money(summary?.outstandingAmount ?? 0, summary?.currency) },
          { label: 'Mora', value: money(summary?.lateFeeAmount ?? 0, summary?.currency) },
        ]}
      />

      <div className="grid gap-3 sm:grid-cols-3">
        <Card className="p-4">
          <p className="text-xs font-bold uppercase tracking-wider text-slate-400">Cuotas pendientes</p>
          <p className="mt-1 text-2xl font-black text-slate-900 dark:text-white">{summary?.pendingCharges ?? 0}</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs font-bold uppercase tracking-wider text-slate-400">Vencidas</p>
          <p className="mt-1 text-2xl font-black text-rose-600 dark:text-rose-400">{summary?.overdueCharges ?? 0}</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs font-bold uppercase tracking-wider text-slate-400">Saldo total</p>
          <p className="mt-1 text-2xl font-black text-slate-900 dark:text-white">{money(summary?.outstandingAmount ?? 0, summary?.currency)}</p>
          <p className="text-xs text-slate-500 dark:text-slate-400">Incluye moras</p>
        </Card>
      </div>

      <Card className="p-0">
        <div className="flex items-center gap-2 border-b border-slate-200 px-5 py-4 dark:border-slate-700">
          <Receipt className="h-5 w-5 text-emerald-500" />
          <div>
            <h2 className="font-bold text-slate-900 dark:text-white">Cuotas</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">Seleccioná una o varias obligaciones para pagar.</p>
          </div>
        </div>

        {chargesQuery.isLoading ? (
          <div className="flex justify-center py-12"><Spinner /></div>
        ) : chargesQuery.isError ? (
          <p className="px-5 py-6 text-sm text-red-600 dark:text-red-400">No se pudieron cargar las cuotas.</p>
        ) : openCharges.length === 0 ? (
          <div className="p-6"><EmptyState icon="✅" title="Sin cuotas pendientes" description="No tenés obligaciones abiertas." /></div>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {openCharges.map((charge) => (
              <label key={charge.id} className="flex cursor-pointer flex-wrap items-center justify-between gap-3 px-5 py-3 hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                <div className="flex min-w-0 items-start gap-3">
                  <input type="checkbox" className="mt-1" checked={selectedIds.includes(charge.id)} onChange={() => toggleCharge(charge)} />
                  <div className="min-w-0">
                    <p className="font-semibold text-slate-900 dark:text-white">
                      {charge.periodMonth}/{charge.periodYear} · {charge.planName}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {charge.studentName}{charge.memberNumber ? ` · Socio ${charge.memberNumber}` : ''} · Vence {localDateLabel(charge.dueDate)}
                    </p>
                    <div className="mt-1 flex flex-wrap gap-1.5">
                      <Badge variant={chargeStatusVariant(charge.status)}>{chargeStatusLabel(charge.status)}</Badge>
                      {charge.discountAmount > 0 && <Badge variant="success">Descuento {money(charge.discountAmount, charge.currency)}</Badge>}
                      {charge.lateFeeAmount > 0 && <Badge variant="danger">Mora {money(charge.lateFeeAmount, charge.currency)}</Badge>}
                    </div>
                  </div>
                </div>
                <div className="text-right">
                  <p className="font-bold text-slate-900 dark:text-white">{money(charge.outstandingAmount, charge.currency)}</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">Total {money(charge.totalAmount, charge.currency)}</p>
                </div>
              </label>
            ))}
          </div>
        )}
      </Card>

      {openCharges.length > 0 && (
        <Card className="space-y-4 p-5">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div className="w-full max-w-xs">
              <span className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">Total obligatorio</span>
              <div className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-lg font-black text-slate-900 dark:border-slate-700 dark:bg-slate-800/60 dark:text-white">
                {money(selectedTotal)}
              </div>
              <span className="mt-1 block text-xs text-slate-500 dark:text-slate-400">Calculado según las cuotas seleccionadas.</span>
            </div>
            <div className="flex flex-wrap gap-2">
              {transferMethod && (
                <Button variant="outline" onClick={() => { setError(''); setTransferOpen(true) }}>
                  <Landmark className="h-4 w-4" /> Transferencia
                </Button>
              )}
              {mpMethod && (
                <Button loading={mpLoading} onClick={startMercadoPago}>
                  <CreditCard className="h-4 w-4" /> Mercado Pago
                </Button>
              )}
            </div>
          </div>
          {error && <p className="text-xs text-red-500">{error}</p>}
          <p className="text-xs text-slate-500 dark:text-slate-400">
            El pago cubre el total obligatorio de todas las cuotas seleccionadas. La mora se calcula con la política vigente de cada cuota.
          </p>
        </Card>
      )}

      <Card className="p-0">
        <div className="border-b border-slate-200 px-5 py-4 dark:border-slate-700">
          <h2 className="font-bold text-slate-900 dark:text-white">Historial de pagos</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">Pagos propios y de integrantes familiares autorizados.</p>
        </div>
        {paymentsQuery.isLoading ? (
          <div className="flex justify-center py-10"><Spinner /></div>
        ) : (paymentsQuery.data?.items ?? []).length === 0 ? (
          <div className="p-6"><EmptyState icon="🧾" title="Todavía no hay pagos" description="Cuando registres un pago aparecerá acá." /></div>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {(paymentsQuery.data?.items ?? []).map((payment) => (
              <div key={payment.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-semibold text-slate-900 dark:text-white">{money(payment.amount, payment.currency)}</p>
                    <Badge variant={paymentStatusVariant(payment.status)}>{paymentStatusLabel(payment.status)}</Badge>
                    <Badge variant="info">{paymentMethodLabel(payment.paymentMethod)}</Badge>
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {dateTimeLabel(payment.paidAtUtc ?? payment.createdAtUtc)} · {payment.chargeCount} cuota(s)
                    {payment.payerName ? ` · ${payment.payerName}` : ''}
                  </p>
                  {payment.reviewNote && <p className="text-xs text-amber-600 dark:text-amber-400">{payment.reviewNote}</p>}
                </div>
                {payment.proofUrl && (
                  <a href={payment.proofUrl} target="_blank" rel="noreferrer" className="text-xs font-semibold text-blue-600 hover:underline dark:text-blue-400">
                    Ver comprobante
                  </a>
                )}
              </div>
            ))}
          </div>
        )}
      </Card>

      <Modal
        open={transferOpen}
        onClose={() => { if (!submitting) setTransferOpen(false) }}
        title="Pagar por transferencia"
        description="Transferí el importe y adjuntá el comprobante. El pago quedará pendiente de revisión."
        className="sm:max-w-lg"
      >
        <div className="space-y-4 px-5 py-5 sm:px-6">
          {transferMethod && (
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm dark:border-slate-700 dark:bg-slate-800/60">
              <p className="font-semibold text-slate-900 dark:text-white">{transferMethod.bankName || 'Datos bancarios'}</p>
              {transferMethod.holderName && <p className="text-slate-600 dark:text-slate-300">Titular: {transferMethod.holderName}</p>}
              {transferMethod.alias && <p className="text-slate-600 dark:text-slate-300">Alias: {transferMethod.alias}</p>}
              {transferMethod.cbu && <p className="text-slate-600 dark:text-slate-300">CBU: {transferMethod.cbu}</p>}
              {transferMethod.instructions && <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{transferMethod.instructions}</p>}
            </div>
          )}
          <div className="flex items-center justify-between rounded-xl border border-slate-200 px-3 py-2.5 dark:border-slate-700">
            <span className="text-sm text-slate-600 dark:text-slate-300">Total obligatorio</span>
            <span className="font-bold text-slate-900 dark:text-white">{money(selectedTotal)}</span>
          </div>
          <label className="block">
            <span className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">Comprobante *</span>
            <Input type="file" accept="image/jpeg,image/png,image/webp,application/pdf" onChange={(event) => setFile(event.target.files?.[0] ?? null)} />
          </label>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Fecha de presentación: {localDateLabel(todayIsoDate())}. La acreditación se registra cuando un administrador valida el comprobante.
          </p>
          {error && <p className="text-xs text-red-500">{error}</p>}
          <div className="flex justify-end gap-2 border-t border-slate-100 pt-4 dark:border-white/[0.06]">
            <Button variant="outline" size="sm" disabled={submitting} onClick={() => setTransferOpen(false)}>Cancelar</Button>
            <Button size="sm" loading={submitting} onClick={submitTransfer}>
              <ShieldCheck className="h-4 w-4" /> Presentar comprobante
            </Button>
          </div>
        </div>
      </Modal>

      {methods.length === 0 && (
        <Card className="border-amber-200 bg-amber-50 p-4 text-sm text-amber-800 dark:border-amber-900 dark:bg-amber-950/20 dark:text-amber-300">
          <Banknote className="mr-1 inline h-4 w-4" />
          La institución todavía no habilitó medios de pago online.
        </Card>
      )}
    </div>
  )
}
