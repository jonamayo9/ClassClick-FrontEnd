import { useEffect, useMemo, useState } from 'react'
import { useParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { apiService, getApiError } from '@/lib/api'
import { useToast } from '@/components/ui/toast'
import { usePermission } from '@/hooks/usePermission'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Select } from '@/components/ui/select'
import { Spinner } from '@/components/ui/spinner'
import { EmptyState } from '@/components/ui/empty-state'
import { Modal } from '@/components/ui/modal'
import { Badge } from '@/components/ui/badge'
import { Pagination } from '@/components/ui/pagination'
import { SegmentedControl } from '@/components/ui/segmented-control'
import { FitnessPageHeader } from '../components/page-header'
import { FitnessKpiCard } from '../components/kpi-card'
import { DatePicker } from '@/components/ui/date-picker'
import {
  dateTimeLabel,
  localDateLabel,
  paymentAuditTypeLabel,
  paymentMethodLabel,
  paymentOriginLabel,
  paymentProofStatusLabel,
  paymentProofStatusVariant,
  paymentReversalStatusLabel,
  paymentReversalTypeLabel,
  paymentStatusLabel,
  paymentStatusVariant,
  todayIsoDate,
} from '@/lib/fitness'
import type {
  FitnessChargeListItem,
  FitnessChargeList,
  FitnessMemberList,
  FitnessPaymentDetail,
  FitnessPaymentListItem,
  FitnessPaymentList,
  FitnessPaymentReconciliation,
} from '@/types/fitness'
import {
  Banknote,
  CheckCircle2,
  ClipboardCheck,
  Eye,
  Plus,
  Receipt,
  RefreshCw,
  RotateCcw,
  Search,
  ShieldCheck,
  Wallet,
  XCircle,
} from 'lucide-react'

type Tab = 'payments' | 'proofs' | 'reconciliation'

const EMPTY_PAYMENT_LIST: FitnessPaymentList = {
  items: [], totalCount: 0, page: 1, pageSize: 25, totalPages: 0,
  totalCollected: 0, totalReversed: 0, pendingReviewCount: 0,
}

function money(amount: number, currency = 'ARS') {
  try {
    return new Intl.NumberFormat('es-AR', {
      style: 'currency', currency, maximumFractionDigits: 2,
    }).format(amount)
  } catch {
    return `$${amount.toLocaleString('es-AR')}`
  }
}

function isoAtLocalNoon(isoDate: string) {
  return new Date(`${isoDate}T12:00:00`).toISOString()
}

export function FitnessPaymentsPage() {
  const { companySlug } = useParams<{ companySlug: string }>()
  const slug = companySlug ?? ''
  const toast = useToast()
  const canRefund = usePermission('fitness-refunds')

  const [tab, setTab] = useState<Tab>('payments')
  const [page, setPage] = useState(1)
  const pageSize = 25
  const [searchInput, setSearchInput] = useState('')
  const [search, setSearch] = useState('')
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [method, setMethod] = useState('')
  const [status, setStatus] = useState('')
  const [detailId, setDetailId] = useState('')

  const [registerOpen, setRegisterOpen] = useState(false)
  const [memberSearch, setMemberSearch] = useState('')
  const [memberQuery, setMemberQuery] = useState('')
  const [selectedMemberId, setSelectedMemberId] = useState('')
  const [selectedChargeIds, setSelectedChargeIds] = useState<string[]>([])
  const [paymentMode, setPaymentMode] = useState<'Cash' | 'Transfer'>('Cash')
  const [paidDate, setPaidDate] = useState(todayIsoDate())
  const [notes, setNotes] = useState('')
  const [proofFile, setProofFile] = useState<File | null>(null)
  const [registerSaving, setRegisterSaving] = useState(false)
  const [registerError, setRegisterError] = useState('')
  const [idempotencyKey, setIdempotencyKey] = useState('')

  const [proofTarget, setProofTarget] = useState<{ id: string; mode: 'approve' | 'reject' } | null>(null)
  const [proofDate, setProofDate] = useState(todayIsoDate())
  const [proofNote, setProofNote] = useState('')
  const [proofSaving, setProofSaving] = useState(false)

  const [adjustTarget, setAdjustTarget] = useState<{ mode: 'void' | 'refund'; paymentId: string } | null>(null)
  const [adjustAmount, setAdjustAmount] = useState('')
  const [adjustEffectiveDate, setAdjustEffectiveDate] = useState(todayIsoDate())
  const [adjustReason, setAdjustReason] = useState('')
  const [adjustSaving, setAdjustSaving] = useState(false)

  useEffect(() => {
    const timer = window.setTimeout(() => { setSearch(searchInput); setPage(1) }, 300)
    return () => window.clearTimeout(timer)
  }, [searchInput])

  useEffect(() => {
    const timer = window.setTimeout(() => setMemberQuery(memberSearch), 300)
    return () => window.clearTimeout(timer)
  }, [memberSearch])

  const paymentsQuery = useQuery({
    queryKey: ['fitness-payments', slug, page, search, from, to, method, status],
    queryFn: () => {
      const params = new URLSearchParams({ page: String(page), pageSize: String(pageSize) })
      if (search) params.set('search', search)
      if (from) params.set('from', from)
      if (to) params.set('to', to)
      if (method) params.set('paymentMethod', method)
      if (status) params.set('status', status)
      return apiService.get<FitnessPaymentList>(`/api/admin/${slug}/fitness/payments?${params}`)
    },
    enabled: !!slug,
    placeholderData: (previous) => previous,
  })

  const proofsQuery = useQuery({
    queryKey: ['fitness-payment-proofs', slug],
    queryFn: () => apiService.get<FitnessPaymentListItem[]>(`/api/admin/${slug}/fitness/payments/pending-proofs`),
    enabled: !!slug && tab === 'proofs',
  })

  const reconciliationQuery = useQuery({
    queryKey: ['fitness-payment-reconciliation', slug],
    queryFn: () => apiService.get<FitnessPaymentReconciliation[]>(`/api/admin/${slug}/fitness/payments/reconciliation`),
    enabled: !!slug && tab === 'reconciliation',
  })

  const detailQuery = useQuery({
    queryKey: ['fitness-payment-detail', slug, detailId],
    queryFn: () => apiService.get<FitnessPaymentDetail>(`/api/admin/${slug}/fitness/payments/${detailId}`),
    enabled: !!slug && !!detailId,
  })

  const membersQuery = useQuery({
    queryKey: ['fitness-payment-members', slug, memberQuery],
    queryFn: () => {
      const params = new URLSearchParams({ page: '1', pageSize: '25', isActive: 'true' })
      if (memberQuery) params.set('search', memberQuery)
      return apiService.get<FitnessMemberList>(`/api/admin/${slug}/fitness/members?${params}`)
    },
    enabled: !!slug && registerOpen,
  })

  const member = (membersQuery.data?.items ?? []).find((item) => item.id === selectedMemberId)

  const chargesQuery = useQuery({
    queryKey: ['fitness-payment-charges', slug, member?.studentId],
    queryFn: () => {
      const params = new URLSearchParams({ page: '1', pageSize: '100', studentId: member!.studentId })
      return apiService.get<FitnessChargeList>(`/api/admin/${slug}/fitness/charges?${params}`)
    },
    enabled: !!slug && !!member?.studentId && registerOpen,
  })

  const openCharges = useMemo(
    () => (chargesQuery.data?.items ?? []).filter((charge) =>
      charge.status !== 'Paid' && charge.status !== 'Cancelled' && charge.outstandingAmount > 0),
    [chargesQuery.data],
  )

  const registerTotal = useMemo(
    () => openCharges
      .filter((charge) => selectedChargeIds.includes(charge.id))
      .reduce((total, charge) => total + charge.outstandingAmount, 0),
    [openCharges, selectedChargeIds],
  )

  const payments = paymentsQuery.data ?? EMPTY_PAYMENT_LIST
  const detail = detailQuery.data

  function openRegister() {
    setRegisterOpen(true)
    setMemberSearch('')
    setMemberQuery('')
    setSelectedMemberId('')
    setSelectedChargeIds([])
    setPaymentMode('Cash')
    setPaidDate(todayIsoDate())
    setNotes('')
    setProofFile(null)
    setRegisterError('')
    setIdempotencyKey(crypto.randomUUID())
  }

  function toggleCharge(charge: FitnessChargeListItem) {
    setSelectedChargeIds((current) =>
      current.includes(charge.id)
        ? current.filter((id) => id !== charge.id)
        : [...current, charge.id])
  }

  async function submitRegister() {
    if (!selectedMemberId) { setRegisterError('Seleccioná un socio.'); return }
    if (selectedChargeIds.length === 0) { setRegisterError('Seleccioná al menos una cuota.'); return }

    setRegisterSaving(true)
    setRegisterError('')
    try {
      if (paymentMode === 'Cash') {
        await apiService.post(`/api/admin/${slug}/fitness/payments/cash`, {
          chargeIds: selectedChargeIds,
          paidAtUtc: isoAtLocalNoon(paidDate),
          notes: notes.trim() || null,
          idempotencyKey,
        })
      } else {
        const form = new FormData()
        selectedChargeIds.forEach((id) => form.append('ChargeIds', id))
        form.append('PaidAtUtc', isoAtLocalNoon(paidDate))
        if (notes.trim()) form.append('Notes', notes.trim())
        form.append('IdempotencyKey', idempotencyKey)
        if (proofFile) form.append('Proof', proofFile)
        await apiService.postForm(`/api/admin/${slug}/fitness/payments/transfer`, form)
      }

      toast('Pago registrado.')
      setRegisterOpen(false)
      await paymentsQuery.refetch()
      if (detailId) await detailQuery.refetch()
    } catch (error) {
      const message = getApiError(error) || 'No se pudo registrar el pago.'
      setRegisterError(message)
      toast(message, 'error')
    } finally {
      setRegisterSaving(false)
    }
  }

  async function submitProofReview() {
    if (!proofTarget) return
    setProofSaving(true)
    try {
      if (proofTarget.mode === 'approve') {
        await apiService.post(`/api/admin/${slug}/fitness/payments/proofs/${proofTarget.id}/approve`, {
          paidAtUtc: isoAtLocalNoon(proofDate),
          reviewNote: proofNote.trim() || null,
        })
        toast('Comprobante aprobado.')
      } else {
        if (!proofNote.trim()) {
          toast('Ingresá el motivo del rechazo.', 'error')
          setProofSaving(false)
          return
        }
        await apiService.post(`/api/admin/${slug}/fitness/payments/proofs/${proofTarget.id}/reject`, {
          reason: proofNote.trim(),
        })
        toast('Comprobante rechazado.')
      }
      setProofTarget(null)
      setProofNote('')
      await Promise.all([
        paymentsQuery.refetch(),
        proofsQuery.refetch(),
        detailId ? detailQuery.refetch() : Promise.resolve(),
      ])
    } catch (error) {
      toast(getApiError(error) || 'No se pudo revisar el comprobante.', 'error')
    } finally {
      setProofSaving(false)
    }
  }

  async function submitAdjustment() {
    if (!adjustTarget) return
    if (!adjustReason.trim()) {
      toast('Ingresá un motivo.', 'error')
      return
    }
    setAdjustSaving(true)
    try {
      if (adjustTarget.mode === 'void') {
        await apiService.post(`/api/admin/${slug}/fitness/payments/${adjustTarget.paymentId}/void`, {
          effectiveDate: adjustEffectiveDate || null,
          reason: adjustReason.trim(),
        })
        toast('Pago anulado.')
      } else {
        const parsedAmount = adjustAmount.trim() ? Number(adjustAmount) : null
        if (parsedAmount !== null && (!Number.isFinite(parsedAmount) || parsedAmount <= 0)) {
          toast('Ingresá un importe válido.', 'error')
          setAdjustSaving(false)
          return
        }
        await apiService.post(`/api/admin/${slug}/fitness/payments/${adjustTarget.paymentId}/refund`, {
          amount: parsedAmount,
          reason: adjustReason.trim(),
        })
        toast('Reembolso confirmado.')
      }
      setAdjustTarget(null)
      setAdjustAmount('')
      setAdjustEffectiveDate(todayIsoDate())
      setAdjustReason('')
      await Promise.all([
        paymentsQuery.refetch(),
        detailId ? detailQuery.refetch() : Promise.resolve(),
      ])
    } catch (error) {
      toast(getApiError(error) || 'No se pudo completar la operación.', 'error')
    } finally {
      setAdjustSaving(false)
    }
  }

  async function reconcile(paymentId: string) {
    try {
      await apiService.post(`/api/admin/${slug}/fitness/payments/${paymentId}/reconcile`, {})
      toast('Conciliación ejecutada.')
      await Promise.all([
        reconciliationQuery.refetch(),
        paymentsQuery.refetch(),
        detailId ? detailQuery.refetch() : Promise.resolve(),
      ])
    } catch (error) {
      toast(getApiError(error) || 'No se pudo conciliar el pago.', 'error')
    }
  }

  function openDetail(payment: FitnessPaymentListItem) {
    setDetailId(payment.id)
  }

  return (
    <div className="flex flex-col gap-4 sm:gap-5">
      <FitnessPageHeader
        title="Pagos"
        description="Cobros en efectivo, transferencias, comprobantes y Mercado Pago."
        actions={
          <Button className="h-10 bg-blue-600 text-white hover:bg-blue-500" onClick={openRegister}>
            <Plus className="h-4 w-4" /> Registrar cobro
          </Button>
        }
      />

      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 sm:gap-3.5">
        <FitnessKpiCard icon={<Wallet className="h-5 w-5" />} tone="violet" value={money(payments.totalCollected)} label="Total cobrado" hint="Neto de reversiones" />
        <FitnessKpiCard icon={<RotateCcw className="h-5 w-5" />} tone="rose" value={money(payments.totalReversed)} label="Revertido" />
        <FitnessKpiCard icon={<ClipboardCheck className="h-5 w-5" />} tone="amber" value={payments.pendingReviewCount} label="Comprobantes" hint="Pendientes de revisión" />
        <FitnessKpiCard icon={<Receipt className="h-5 w-5" />} tone="blue" value={payments.totalCount} label="Operaciones" hint="Según filtros actuales" />
      </div>

      <SegmentedControl
        options={[
          { value: 'payments', label: 'Pagos' },
          { value: 'proofs', label: `Comprobantes${payments.pendingReviewCount ? ` (${payments.pendingReviewCount})` : ''}` },
          { value: 'reconciliation', label: 'Conciliación' },
        ]}
        value={tab}
        onChange={(value) => setTab(value as Tab)}
        className="max-w-xl"
      />

      {tab === 'payments' && (
        <>
          <Card className="p-4">
            <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-6">
              <div className="relative xl:col-span-2">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <Input value={searchInput} onChange={(event) => setSearchInput(event.target.value)} placeholder="Buscar socio, referencia..." className="pl-9" />
              </div>
              <DatePicker value={from} onChange={(value) => { setFrom(value); setPage(1) }} placeholder="Desde" />
              <DatePicker value={to} onChange={(value) => { setTo(value); setPage(1) }} placeholder="Hasta" />
              <Select value={method} onChange={(event) => { setMethod(event.target.value); setPage(1) }}>
                <option value="">Todos los medios</option>
                <option value="Cash">Efectivo</option>
                <option value="Transfer">Transferencia</option>
                <option value="MercadoPago">Mercado Pago</option>
              </Select>
              <Select value={status} onChange={(event) => { setStatus(event.target.value); setPage(1) }}>
                <option value="">Todos los estados</option>
                <option value="Pending">Pendiente</option>
                <option value="InReview">En revisión</option>
                <option value="Approved">Acreditado</option>
                <option value="Rejected">Rechazado</option>
                <option value="Refunded">Reembolsado</option>
                <option value="PartiallyRefunded">Reembolso parcial</option>
                <option value="Voided">Anulado</option>
                <option value="ChargedBack">Contracargo</option>
              </Select>
            </div>
          </Card>

          {paymentsQuery.isLoading ? (
            <div className="flex justify-center py-16"><Spinner /></div>
          ) : payments.items.length === 0 ? (
            <Card>
              <EmptyState icon={<Wallet className="h-10 w-10 text-slate-400" />} title="No hay pagos" description="Registrá un cobro o esperá la presentación de comprobantes." action={{ label: 'Registrar cobro', onClick: openRegister }} actionClassName="bg-blue-600 text-white hover:bg-blue-500" />
            </Card>
          ) : (
            <Card className="overflow-hidden p-0">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[900px] text-left text-sm">
                  <thead className="border-b border-slate-200 text-left text-[11px] font-semibold uppercase tracking-[0.4px] text-slate-400 dark:border-slate-800 dark:text-slate-400">
                    <tr>
                      <th className="px-3 py-3 font-semibold">Fecha</th>
                      <th className="px-3 py-3 font-semibold">Socio</th>
                      <th className="px-3 py-3 font-semibold">Método</th>
                      <th className="px-3 py-3 font-semibold">Importe</th>
                      <th className="px-3 py-3 text-center font-semibold">Estado</th>
                      <th className="px-3 py-3 text-center font-semibold">Cuotas</th>
                      <th className="px-3 py-3 text-right font-semibold">Acciones</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {payments.items.map((payment) => (
                      <tr key={payment.id} className="transition-colors duration-150 hover:bg-slate-50 dark:hover:bg-slate-800/40">
                        <td className="px-3 py-2.5 text-slate-600 dark:text-slate-300">
                          {localDateLabel(payment.paidAtUtc ?? payment.createdAtUtc)}
                          <p className="text-[11px] text-slate-400">{dateTimeLabel(payment.createdAtUtc)}</p>
                        </td>
                        <td className="px-3 py-2.5">
                          <p className="font-semibold text-slate-900 dark:text-white">{payment.payerName}</p>
                          <p className="text-xs text-slate-500 dark:text-slate-400">{payment.memberNumber ? `Socio ${payment.memberNumber}` : payment.provider}</p>
                        </td>
                        <td className="px-3 py-2.5">
                          <Badge variant="info">{paymentMethodLabel(payment.paymentMethod)}</Badge>
                          <p className="mt-1 text-[11px] text-slate-400">{paymentOriginLabel(payment.origin)}</p>
                        </td>
                        <td className="px-3 py-2.5">
                          <p className="font-semibold text-slate-900 dark:text-white">{money(payment.amount, payment.currency)}</p>
                          {payment.reversedAmount > 0 && <p className="text-xs text-rose-500">Revertido {money(payment.reversedAmount, payment.currency)}</p>}
                          {payment.unappliedAmount > 0 && <p className="text-xs text-amber-500">Sin aplicar {money(payment.unappliedAmount, payment.currency)}</p>}
                        </td>
                        <td className="px-3 py-2.5"><Badge variant={paymentStatusVariant(payment.status)}>{paymentStatusLabel(payment.status)}</Badge></td>
                        <td className="px-3 py-2.5 text-slate-600 dark:text-slate-300">{payment.chargeCount}</td>
                        <td className="px-3 py-2.5">
                          <div className="flex justify-end">
                            <Button variant="ghost" size="sm" onClick={() => openDetail(payment)} title="Ver detalle"><Eye className="h-4 w-4" /></Button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {payments.items.length > 0 && (
                <div className="border-t border-slate-200 px-4 py-3 dark:border-slate-700">
                  <Pagination
                    page={page}
                    pageSize={pageSize}
                    totalCount={payments.totalCount}
                    onPageChange={setPage}
                    showPageNumbers
                  />
                </div>
              )}
            </Card>
          )}
        </>
      )}

      {tab === 'proofs' && (
        <Card className="p-0">
          <div className="flex items-center gap-2 border-b border-slate-200 px-5 py-4 dark:border-slate-700">
            <ClipboardCheck className="h-5 w-5 text-amber-500" />
            <div>
              <h2 className="font-bold text-slate-900 dark:text-white">Comprobantes pendientes</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">Aprobá o rechazá transferencias presentadas por socios.</p>
            </div>
          </div>
          {proofsQuery.isLoading ? (
            <div className="flex justify-center py-12"><Spinner /></div>
          ) : (proofsQuery.data ?? []).length === 0 ? (
            <div className="p-6"><EmptyState icon={<Receipt className="h-10 w-10 text-slate-400" />} title="Sin comprobantes pendientes" description="No hay transferencias esperando revisión." /></div>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {(proofsQuery.data ?? []).map((payment) => (
                <div key={payment.id} className="flex flex-wrap items-center justify-between gap-3 p-4">
                  <div>
                    <p className="font-semibold text-slate-900 dark:text-white">{payment.payerName}</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {payment.proofSubmittedAtUtc ? `Presentado ${dateTimeLabel(payment.proofSubmittedAtUtc)}` : 'Comprobante pendiente'}
                      {' · '}{payment.chargeCount} cuota(s)
                    </p>
                    <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                      Informado {money(payment.amount, payment.currency)}
                      {payment.currentRequiredAmount != null
                        ? ` · Exigible ${money(payment.currentRequiredAmount, payment.currency)}`
                        : ''}
                    </p>
                    {payment.currentRequiredAmount != null && payment.currentRequiredAmount !== payment.amount && (
                      <p className="text-xs text-amber-600 dark:text-amber-400">
                        El importe informado no cubre el total exigible actual. No se puede aprobar.
                      </p>
                    )}
                    {payment.proofUrl && (
                      <a href={payment.proofUrl} target="_blank" rel="noreferrer" className="mt-1 inline-block text-xs font-semibold text-blue-600 hover:underline dark:text-blue-400">Ver comprobante</a>
                    )}
                  </div>
                  <div className="flex gap-2">
                    <Button size="sm" variant="outline" disabled={!payment.pendingProofId} onClick={() => { if (payment.pendingProofId) { setProofTarget({ id: payment.pendingProofId, mode: 'reject' }); setProofNote(''); } }}>
                      <XCircle className="h-4 w-4" /> Rechazar
                    </Button>
                    <Button size="sm" disabled={!payment.pendingProofId || (payment.currentRequiredAmount != null && payment.currentRequiredAmount !== payment.amount)} onClick={() => { if (payment.pendingProofId) { setProofTarget({ id: payment.pendingProofId, mode: 'approve' }); setProofDate(todayIsoDate()); setProofNote(''); } }}>
                      <CheckCircle2 className="h-4 w-4" /> Aprobar
                    </Button>
                    <Button size="sm" variant="ghost" onClick={() => openDetail(payment)}><Eye className="h-4 w-4" /></Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      )}

      {tab === 'reconciliation' && (
        <Card className="p-0">
          <div className="flex items-center gap-2 border-b border-slate-200 px-5 py-4 dark:border-slate-700">
            <RefreshCw className="h-5 w-5 text-blue-500" />
            <div>
              <h2 className="font-bold text-slate-900 dark:text-white">Conciliación Mercado Pago</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">Pagos iniciados que todavía no se acreditaron localmente.</p>
            </div>
          </div>
          {reconciliationQuery.isLoading ? (
            <div className="flex justify-center py-12"><Spinner /></div>
          ) : (reconciliationQuery.data ?? []).length === 0 ? (
            <div className="p-6"><EmptyState icon={<CheckCircle2 className="h-10 w-10 text-slate-400" />} title="Sin pagos pendientes de conciliación" description="No hay operaciones de Mercado Pago pendientes." /></div>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {(reconciliationQuery.data ?? []).map((item) => (
                <div key={item.paymentId} className="flex flex-wrap items-center justify-between gap-3 p-4">
                  <div>
                    <p className="font-semibold text-slate-900 dark:text-white">{item.payerName} · {money(item.amount)}</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {item.providerPaymentId ? `Pago MP ${item.providerPaymentId}` : item.providerExternalReference ?? 'Sin referencia'}
                      {item.attemptStatus ? ` · Intento ${item.attemptStatus}` : ''}
                      {item.lastVerifiedAtUtc ? ` · Verificado ${dateTimeLabel(item.lastVerifiedAtUtc)}` : ''}
                    </p>
                    {item.error && <p className="text-xs text-amber-600 dark:text-amber-400">{item.error}</p>}
                  </div>
                  <div className="flex gap-2">
                    <Button size="sm" variant="outline" onClick={() => setDetailId(item.paymentId)}><Eye className="h-4 w-4" /></Button>
                    <Button size="sm" onClick={() => reconcile(item.paymentId)}><RefreshCw className="h-4 w-4" /> Conciliar</Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      )}

      <Modal
        open={registerOpen}
        onClose={() => { if (!registerSaving) setRegisterOpen(false) }}
        title="Registrar cobro"
        description="El pago cubre el total obligatorio de todas las cuotas seleccionadas."
        className="sm:max-w-2xl"
      >
        <div className="max-h-[75vh] space-y-4 overflow-y-auto px-5 py-5 sm:px-6">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <Input value={memberSearch} onChange={(event) => setMemberSearch(event.target.value)} placeholder="Buscar socio..." className="pl-9" />
          </div>

          <Select value={selectedMemberId} onChange={(event) => { setSelectedMemberId(event.target.value); setSelectedChargeIds([]) }}>
            <option value="">Seleccionar socio...</option>
            {(membersQuery.data?.items ?? []).map((item) => (
              <option key={item.id} value={item.id}>{item.fullName}{item.memberNumber ? ` · Socio ${item.memberNumber}` : ''}</option>
            ))}
          </Select>

          {member && (
            <div className="rounded-xl border border-slate-200 dark:border-slate-700">
              <div className="border-b border-slate-100 px-3 py-2 text-xs font-bold uppercase tracking-wider text-slate-500 dark:border-slate-800 dark:text-slate-400">
                Cuotas pendientes
              </div>
              {chargesQuery.isLoading ? <div className="flex justify-center py-6"><Spinner /></div> : openCharges.length === 0 ? (
                <p className="px-3 py-4 text-sm text-slate-500 dark:text-slate-400">El socio no tiene cuotas pendientes.</p>
              ) : (
                <div className="max-h-52 divide-y divide-slate-100 overflow-y-auto dark:divide-slate-800">
                  {openCharges.map((charge) => (
                    <label key={charge.id} className="flex items-center justify-between gap-3 px-3 py-2.5 text-sm">
                      <span className="flex items-center gap-2">
                        <input type="checkbox" checked={selectedChargeIds.includes(charge.id)} onChange={() => toggleCharge(charge)} />
                        <span>
                          <span className="font-semibold text-slate-800 dark:text-slate-100">{charge.periodMonth}/{charge.periodYear} · {charge.planName}</span>
                          <span className="block text-xs text-slate-500 dark:text-slate-400">
                            Vence {localDateLabel(charge.dueDate)} · Mora {money(charge.lateFeeAmount, charge.currency)}
                          </span>
                        </span>
                      </span>
                      <span className="shrink-0 font-bold text-slate-900 dark:text-white">{money(charge.outstandingAmount, charge.currency)}</span>
                    </label>
                  ))}
                </div>
              )}
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <p className="mb-1 text-xs font-semibold text-slate-600 dark:text-slate-400">Total obligatorio</p>
              <div className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-lg font-black text-slate-900 dark:border-slate-700 dark:bg-slate-800/60 dark:text-white">
                {money(registerTotal)}
              </div>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Calculado por el sistema según las cuotas seleccionadas.</p>
            </div>
            <div>
              <p className="mb-1 text-xs font-semibold text-slate-600 dark:text-slate-400">Fecha de cobro *</p>
              <DatePicker value={paidDate} onChange={setPaidDate} />
            </div>
          </div>

          <div className="flex gap-2">
            <Button variant={paymentMode === 'Cash' ? 'primary' : 'outline'} size="sm" onClick={() => setPaymentMode('Cash')}>
              <Banknote className="h-4 w-4" /> Efectivo
            </Button>
            <Button variant={paymentMode === 'Transfer' ? 'primary' : 'outline'} size="sm" onClick={() => setPaymentMode('Transfer')}>
              <ShieldCheck className="h-4 w-4" /> Transferencia
            </Button>
          </div>

          {paymentMode === 'Transfer' && (
            <label className="block">
              <span className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">Comprobante opcional</span>
              <Input type="file" accept="image/jpeg,image/png,image/webp,application/pdf" onChange={(event) => setProofFile(event.target.files?.[0] ?? null)} />
            </label>
          )}

          <label className="block">
            <span className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">Observaciones</span>
            <Textarea value={notes} onChange={(event) => setNotes(event.target.value)} rows={2} />
          </label>

          {registerError && <p className="text-xs text-red-500">{registerError}</p>}

          <div className="flex justify-end gap-2 border-t border-slate-100 pt-4 dark:border-white/[0.06]">
            <Button variant="outline" size="sm" disabled={registerSaving} onClick={() => setRegisterOpen(false)}>Cancelar</Button>
            <Button size="sm" loading={registerSaving} onClick={submitRegister}>Confirmar cobro</Button>
          </div>
        </div>
      </Modal>

      <Modal
        open={!!detailId}
        onClose={() => setDetailId('')}
        title="Detalle de pago"
        description={detail ? `${detail.payerName} · ${money(detail.amount, detail.currency)}` : ''}
        className="sm:max-w-3xl"
      >
        <div className="max-h-[78vh] space-y-4 overflow-y-auto px-5 py-5 sm:px-6">
          {detailQuery.isLoading || !detail ? (
            <div className="flex justify-center py-10"><Spinner /></div>
          ) : (
            <>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex flex-wrap gap-2">
                    <Badge variant={paymentStatusVariant(detail.status)}>{paymentStatusLabel(detail.status)}</Badge>
                    <Badge variant="info">{paymentMethodLabel(detail.paymentMethod)}</Badge>
                    <Badge variant="default">{paymentOriginLabel(detail.origin)}</Badge>
                  </div>
                  <p className="mt-2 text-2xl font-black text-slate-900 dark:text-white">{money(detail.amount, detail.currency)}</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Acreditado {detail.paidAtUtc ? dateTimeLabel(detail.paidAtUtc) : 'pendiente'}
                    {detail.reversedAmount > 0 ? ` · Revertido ${money(detail.reversedAmount, detail.currency)}` : ''}
                    {detail.unappliedAmount > 0 ? ` · Sin aplicar ${money(detail.unappliedAmount, detail.currency)}` : ''}
                  </p>
                  {detail.currentRequiredAmount != null && detail.currentRequiredAmount !== detail.amount && (
                    <p className="mt-1 text-xs font-semibold text-amber-600 dark:text-amber-400">
                      Total exigible actual: {money(detail.currentRequiredAmount, detail.currency)}. El comprobante no cubre el total completo.
                    </p>
                  )}
                </div>
                <div className="flex flex-wrap gap-2">
                  {canRefund && detail.paymentMethod === 'MercadoPago' && ['Approved', 'PartiallyRefunded'].includes(detail.status) && (
                    <Button size="sm" variant="outline" onClick={() => { setAdjustTarget({ mode: 'refund', paymentId: detail.id }); setAdjustAmount(''); setAdjustReason(''); }}>Reembolsar</Button>
                  )}
                  {canRefund && detail.paymentMethod !== 'MercadoPago' && ['Approved', 'PartiallyRefunded'].includes(detail.status) && (
                    <Button size="sm" variant="outline" onClick={() => { setAdjustTarget({ mode: 'void', paymentId: detail.id }); setAdjustEffectiveDate(todayIsoDate()); setAdjustReason(''); }}>Anular</Button>
                  )}
                  {detail.provider === 'MercadoPago' && ['Pending', 'InReview'].includes(detail.status) && (
                    <Button size="sm" variant="outline" onClick={() => reconcile(detail.id)}><RefreshCw className="h-4 w-4" /> Conciliar</Button>
                  )}
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 p-3 dark:border-slate-700">
                <p className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Cuotas aplicadas</p>
                <div className="space-y-2">
                  {detail.allocations.map((allocation) => (
                    <div key={allocation.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-slate-50 px-3 py-2 text-sm dark:bg-slate-800/60">
                      <div>
                        <p className="font-semibold text-slate-800 dark:text-slate-100">{allocation.memberName} · {allocation.periodMonth}/{allocation.periodYear}</p>
                        <p className="text-xs text-slate-500 dark:text-slate-400">{allocation.planName} · Vence {localDateLabel(allocation.dueDate)}</p>
                      </div>
                      <div className="text-right">
                        <p className="font-bold text-slate-900 dark:text-white">{money(allocation.effectiveAmount, detail.currency)}</p>
                        <p className="text-xs text-slate-500 dark:text-slate-400">De {money(allocation.appliedAmount, detail.currency)}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {detail.proofs.length > 0 && (
                <div className="rounded-xl border border-slate-200 p-3 dark:border-slate-700">
                  <p className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Comprobantes</p>
                  <div className="space-y-2">
                    {detail.proofs.map((proof) => (
                      <div key={proof.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-slate-50 px-3 py-2 dark:bg-slate-800/60">
                        <div>
                          <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">{proof.fileName}</p>
                          <p className="text-xs text-slate-500 dark:text-slate-400">
                            {dateTimeLabel(proof.uploadedAtUtc)} · {proof.uploadedByName ?? 'Sistema'}
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <Badge variant={paymentProofStatusVariant(proof.status)}>{paymentProofStatusLabel(proof.status)}</Badge>
                          <a href={proof.fileUrl} target="_blank" rel="noreferrer" className="text-xs font-semibold text-blue-600 hover:underline dark:text-blue-400">Ver</a>
                          {proof.status === 'PendingReview' && (
                            <>
                              <Button size="sm" variant="outline" onClick={() => { setProofTarget({ id: proof.id, mode: 'reject' }); setProofNote(''); }}>Rechazar</Button>
                              <Button size="sm" disabled={detail.currentRequiredAmount != null && detail.currentRequiredAmount !== detail.amount} onClick={() => { setProofTarget({ id: proof.id, mode: 'approve' }); setProofDate(todayIsoDate()); setProofNote(''); }}>Aprobar</Button>
                            </>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {detail.reversals.length > 0 && (
                <div className="rounded-xl border border-slate-200 p-3 dark:border-slate-700">
                  <p className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Reversiones</p>
                  <div className="space-y-2">
                    {detail.reversals.map((reversal) => (
                      <div key={reversal.id} className="rounded-lg bg-slate-50 px-3 py-2 text-sm dark:bg-slate-800/60">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="font-semibold text-slate-800 dark:text-slate-100">{paymentReversalTypeLabel(reversal.reversalType)}</span>
                          <span className="font-bold text-slate-900 dark:text-white">{money(reversal.amount, detail.currency)}</span>
                        </div>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          {paymentReversalStatusLabel(reversal.status)} · Efectiva {localDateLabel(reversal.effectiveDate)} · Registrada {dateTimeLabel(reversal.createdAtUtc)} · {reversal.createdByName ?? 'Sistema'}
                        </p>
                        {reversal.reason && <p className="text-xs text-slate-500 dark:text-slate-400">{reversal.reason}</p>}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="rounded-xl border border-slate-200 p-3 dark:border-slate-700">
                <p className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Historial</p>
                <div className="space-y-2">
                  {detail.history.map((item) => (
                    <div key={item.id} className="border-l-2 border-slate-200 pl-3 dark:border-slate-700">
                      <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">{paymentAuditTypeLabel(item.eventType)}</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">{dateTimeLabel(item.occurredAtUtc)} · {item.actorName ?? item.processName ?? 'Sistema'}</p>
                      {item.reason && <p className="text-xs text-slate-500 dark:text-slate-400">{item.reason}</p>}
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}
        </div>
      </Modal>

      <Modal
        open={!!proofTarget}
        onClose={() => { if (!proofSaving) setProofTarget(null) }}
        title={proofTarget?.mode === 'approve' ? 'Aprobar comprobante' : 'Rechazar comprobante'}
        description={proofTarget?.mode === 'approve' ? 'Elegí la fecha efectiva de acreditación.' : 'El comprobante y su historial se conservarán.'}
        className="sm:max-w-lg"
      >
        <div className="space-y-4 px-5 py-5 sm:px-6">
          {proofTarget?.mode === 'approve' && (
            <div>
              <p className="mb-1 text-xs font-semibold text-slate-600 dark:text-slate-400">Fecha de acreditación *</p>
              <DatePicker value={proofDate} onChange={setProofDate} />
            </div>
          )}
          <label className="block">
            <span className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">
              {proofTarget?.mode === 'approve' ? 'Observación' : 'Motivo *'}
            </span>
            <Textarea value={proofNote} onChange={(event) => setProofNote(event.target.value)} rows={3} />
          </label>
          <div className="flex justify-end gap-2 border-t border-slate-100 pt-4 dark:border-white/[0.06]">
            <Button variant="outline" size="sm" disabled={proofSaving} onClick={() => setProofTarget(null)}>Cancelar</Button>
            <Button size="sm" loading={proofSaving} onClick={submitProofReview}>
              {proofTarget?.mode === 'approve' ? 'Aprobar' : 'Rechazar'}
            </Button>
          </div>
        </div>
      </Modal>

      <Modal
        open={!!adjustTarget}
        onClose={() => { if (!adjustSaving) setAdjustTarget(null) }}
        title={adjustTarget?.mode === 'void' ? 'Anular pago' : 'Reembolsar pago'}
        description={adjustTarget?.mode === 'void'
          ? 'Se revertirán las aplicaciones y se conservará el movimiento original.'
          : 'Mercado Pago debe confirmar el reembolso antes de revertir el pago local.'}
        className="sm:max-w-lg"
      >
        <div className="space-y-4 px-5 py-5 sm:px-6">
          {adjustTarget?.mode === 'refund' && (
            <label className="block">
              <span className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">Importe (vacío = total disponible)</span>
              <Input type="number" min={0} step="0.01" value={adjustAmount} onChange={(event) => setAdjustAmount(event.target.value)} />
              <span className="mt-1 block text-xs text-slate-500 dark:text-slate-400">
                Los reembolsos parciales deben coincidir exactamente con una o más cuotas completas.
              </span>
            </label>
          )}
          {adjustTarget?.mode === 'void' && (
            <div>
              <p className="mb-1 text-xs font-semibold text-slate-600 dark:text-slate-400">Fecha efectiva *</p>
              <DatePicker value={adjustEffectiveDate} onChange={setAdjustEffectiveDate} max={todayIsoDate()} />
            </div>
          )}
          <label className="block">
            <span className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">Motivo *</span>
            <Textarea value={adjustReason} onChange={(event) => setAdjustReason(event.target.value)} rows={3} />
          </label>
          <div className="flex justify-end gap-2 border-t border-slate-100 pt-4 dark:border-white/[0.06]">
            <Button variant="outline" size="sm" disabled={adjustSaving} onClick={() => setAdjustTarget(null)}>Cancelar</Button>
            <Button size="sm" loading={adjustSaving} onClick={submitAdjustment}>Confirmar</Button>
          </div>
        </div>
      </Modal>
    </div>
  )
}
