import { useEffect, useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { getApiError } from '@/lib/api'
import { natatoriosApi } from '@/lib/natatorios-api'
import { useToast } from '@/components/ui/toast'
import { usePermission } from '@/hooks/usePermission'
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
import { DatePicker } from '@/components/ui/date-picker'
import { RemoteCombobox } from '@/components/ui/remote-combobox'
import { remoteLookups } from '../remote-lookups'
import { NatatoriosPageHeader } from '../components/page-header'
import {
  PaymentFormFields,
  validatePaymentDraft,
  type PaymentDraft,
} from '../components/payment-form'
import {
  FieldLabel,
  FormError,
  NatatoriosKpiCard,
  StatusBadge,
  dateTime,
  money,
  paymentMethodLabel,
  paymentStatusLabel,
} from '../components/finance-ui'
import type {
  NatatoriosMemberLookup,
  NatatoriosPayment,
  NatatoriosPaymentMethod,
} from '@/types/natatorios'
import { Eye, FileCheck2, Plus, RotateCcw, Search, Undo2, Wallet } from 'lucide-react'

export function NatatoriosPaymentsPage() {
  const { companySlug } = useParams<{ companySlug: string }>()
  const [searchParams] = useSearchParams()
  const slug = companySlug ?? ''
  const toast = useToast()
  const canManageCredits = usePermission('natatorios-credits')
  const canRegister = usePermission('natatorios-payments')

  const [searchInput, setSearchInput] = useState('')
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [memberFilter, setMemberFilter] = useState(searchParams.get('memberId') ?? '')
  const [fromDate, setFromDate] = useState('')
  const [toDate, setToDate] = useState('')
  const [page, setPage] = useState(1)
  const pageSize = 20

  const [formOpen, setFormOpen] = useState(false)
  const [selectedMember, setSelectedMember] = useState<NatatoriosMemberLookup | null>(null)
  const [selectedChargeIds, setSelectedChargeIds] = useState<string[]>([])
  const [paymentAmount, setPaymentAmount] = useState('')
  const [paymentMethod, setPaymentMethod] = useState<NatatoriosPaymentMethod>('Cash')
  const [paymentReference, setPaymentReference] = useState('')
  const [paymentNotes, setPaymentNotes] = useState('')
  const [proofUrl, setProofUrl] = useState('')
  const [formError, setFormError] = useState('')
  const [saving, setSaving] = useState(false)
  const [detailId, setDetailId] = useState('')
  const [reconciling, setReconciling] = useState(false)
  const [refundTarget, setRefundTarget] = useState<NatatoriosPayment | null>(null)
  const [refundAmount, setRefundAmount] = useState('')
  const [refundReason, setRefundReason] = useState('')
  const [refundBusy, setRefundBusy] = useState(false)
  const [refundKey, setRefundKey] = useState('')

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setSearch(searchInput)
      setPage(1)
    }, 300)
    return () => window.clearTimeout(timer)
  }, [searchInput])

  function dayStartUtc(date: string) {
    return new Date(`${date}T00:00:00`).toISOString()
  }

  function dayEndUtc(date: string) {
    const next = new Date(`${date}T00:00:00`)
    next.setDate(next.getDate() + 1)
    return new Date(next.getTime() - 1).toISOString()
  }

  const query = useQuery({
    queryKey: ['natatorios-payments', slug, search, statusFilter, memberFilter, fromDate, toDate, page],
    queryFn: () =>
      natatoriosApi.payments.list(slug, {
        search: search || undefined,
        status: statusFilter || undefined,
        memberId: memberFilter || undefined,
        fromUtc: fromDate ? dayStartUtc(fromDate) : undefined,
        toUtc: toDate ? dayEndUtc(toDate) : undefined,
        page,
        pageSize,
      }),
    enabled: !!slug,
    placeholderData: (previous) => previous,
    retry: false,
  })

  const availabilityQuery = useQuery({
    queryKey: ['natatorios-payment-availability', slug, selectedMember?.id],
    queryFn: () => natatoriosApi.payments.availability(slug, selectedMember!.id),
    enabled: !!slug && !!selectedMember,
    retry: false,
  })

  const detailQuery = useQuery({
    queryKey: ['natatorios-payment-detail', slug, detailId],
    queryFn: () => natatoriosApi.payments.get(slug, detailId),
    enabled: !!slug && !!detailId,
    retry: false,
  })

  const payments = query.data?.items ?? []
  const pendingCharges = availabilityQuery.data?.charges ?? []
  const selectedCharges = pendingCharges.filter((charge) => selectedChargeIds.includes(charge.id))
  const selectedTotal = selectedCharges.reduce((sum, charge) => sum + charge.outstandingAmount, 0)

  function openCreate() {
    setSelectedMember(null)
    setSelectedChargeIds([])
    setPaymentAmount('')
    setPaymentMethod('Cash')
    setPaymentReference('')
    setPaymentNotes('')
    setProofUrl('')
    setFormError('')
    setFormOpen(true)
  }

  function toggleCharge(chargeId: string) {
    setSelectedChargeIds((current) => {
      const next = current.includes(chargeId)
        ? current.filter((id) => id !== chargeId)
        : [...current, chargeId]
      const total = pendingCharges
        .filter((charge) => next.includes(charge.id))
        .reduce((sum, charge) => sum + charge.outstandingAmount, 0)
      setPaymentAmount(total ? String(total) : '')
      return next
    })
  }

  async function register() {
    if (!canRegister) {
      setFormError('No tenés permiso para registrar pagos.')
      return
    }

    const validation = validatePaymentDraft(
      {
        amount: paymentAmount,
        method: paymentMethod,
        reference: paymentReference,
        notes: paymentNotes,
        proofUrl,
      },
      {
        hasMember: !!selectedMember,
        chargeIds: selectedChargeIds,
        total: selectedTotal,
        canManageCredits,
      },
    )

    if (validation) {
      setFormError(validation)
      return
    }

    if (!selectedMember) return

    setSaving(true)
    setFormError('')
    try {
      await natatoriosApi.payments.register(slug, {
        memberId: selectedMember.id,
        chargeIds: selectedChargeIds,
        amount: Number(paymentAmount),
        paymentMethod,
        externalReference: paymentReference.trim() || undefined,
        notes: paymentNotes.trim() || undefined,
        proofUrl: proofUrl.trim() || undefined,
      })
      toast('Pago registrado.')
      setFormOpen(false)
      await query.refetch()
      await availabilityQuery.refetch()
    } catch (error) {
      setFormError(getApiError(error) || 'No se pudo registrar el pago.')
    } finally {
      setSaving(false)
    }
  }

  async function startMercadoPago() {
    if (!canRegister) {
      setFormError('No tenés permiso para generar preferencias de Mercado Pago.')
      return
    }
    if (!selectedMember || selectedChargeIds.length === 0) {
      setFormError('Seleccioná un socio y al menos una cuota.')
      return
    }
    setSaving(true)
    setFormError('')
    try {
      const result = await natatoriosApi.payments.startMercadoPago(slug, {
        memberId: selectedMember.id,
        chargeIds: selectedChargeIds,
        amount: Number(paymentAmount) || undefined,
      })
      if (result.initPoint) {
        window.open(result.initPoint, '_blank', 'noopener,noreferrer')
        toast('Preferencia de Mercado Pago creada. El pago se confirmará por webhook.')
        setFormOpen(false)
        await query.refetch()
        await availabilityQuery.refetch()
      } else {
        setFormError('Mercado Pago no devolvió un enlace de pago.')
      }
    } catch (error) {
      setFormError(getApiError(error) || 'No se pudo crear la preferencia de Mercado Pago.')
    } finally {
      setSaving(false)
    }
  }

  function openRefund(payment: NatatoriosPayment) {
    if (!canRegister) {
      toast('No tenés permiso para registrar devoluciones.', 'error')
      return
    }
    setRefundTarget(payment)
    setRefundKey(crypto.randomUUID())
    setRefundAmount(String(Math.max(0, payment.appliedAmount - payment.reversedAmount)))
    setRefundReason('')
  }

  async function reconcileRefunds() {
    setReconciling(true)
    try {
      const result = await natatoriosApi.payments.reconcileRefunds(slug)
      toast(result.reconciled > 0
        ? `Se conciliaron ${result.reconciled} reembolso(s).`
        : 'No había reembolsos pendientes de conciliar.')
      await query.refetch()
    } catch (error) {
      toast(getApiError(error) || 'No se pudieron conciliar los reembolsos.', 'error')
    } finally {
      setReconciling(false)
    }
  }

  async function refund() {
    if (!refundTarget) return
    if (!canRegister) {
      setFormError('No tenés permiso para registrar devoluciones.')
      return
    }
    const amount = Number(refundAmount)
    if (!Number.isFinite(amount) || amount <= 0) {
      toast('Ingresá un importe válido.', 'error')
      return
    }
    setRefundBusy(true)
    try {
      await natatoriosApi.payments.refund(slug, refundTarget.id, {
        amount,
        reversalType: 'Refund',
        reason: refundReason.trim() || undefined,
        idempotencyKey: refundKey || undefined,
      })
      toast(refundTarget.paymentMethod === 'MercadoPago'
        ? 'Reembolso enviado a Mercado Pago. Si queda pendiente, usá “Conciliar reembolsos MP”.'
        : 'Devolución registrada.')
      setRefundTarget(null)
      await query.refetch()
    } catch (error) {
      toast(getApiError(error) || 'No se pudo registrar la devolución.', 'error')
    } finally {
      setRefundBusy(false)
    }
  }

  return (
    <div className="flex flex-col gap-4 sm:gap-5">
      <NatatoriosPageHeader
        title="Pagos"
        description="Pagos manuales, comprobantes, devoluciones y Mercado Pago."
        actions={
          <div className="flex flex-wrap gap-2">
            <Link to={`/natatorios/${slug}/payment-submissions`}>
              <Button variant="outline" className="h-10"><FileCheck2 className="h-4 w-4" /> Comprobantes</Button>
            </Link>
            {canRegister && (
              <Button variant="outline" className="h-10" loading={reconciling} onClick={reconcileRefunds}>
                <RotateCcw className="h-4 w-4" /> Conciliar reembolsos MP
              </Button>
            )}
            {canRegister && (
              <Button className="h-10 bg-[#3478FF] text-white hover:bg-[#2563EB]" onClick={openCreate}>
                <Plus className="h-4 w-4" /> Registrar pago
              </Button>
            )}
          </div>
        }
      />

      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-3.5">
        <NatatoriosKpiCard icon={<Wallet className="h-5 w-5" />} value={query.data?.totalCount ?? 0} label="Pagos en el filtro" tone="blue" />
        <NatatoriosKpiCard icon={<Wallet className="h-5 w-5" />} value={money(query.data?.totalApproved ?? 0)} label="Total aprobado" tone="green" />
        <NatatoriosKpiCard icon={<Undo2 className="h-5 w-5" />} value={payments.filter((payment) => payment.reversedAmount > 0).length} label="Con reversos en esta página" tone="amber" />
      </div>

      <Card className="p-4 sm:p-5">
        <div className="flex flex-col gap-2.5 xl:flex-row xl:items-center">
          <div className="relative min-w-0 xl:flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <Input value={searchInput} onChange={(e) => setSearchInput(e.target.value)} placeholder="Buscar por socio, referencia o pago..." className="pl-10" />
          </div>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 xl:w-auto">
            <Select value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1) }}>
              <option value="">Todos los estados</option>
              <option value="Pending">Pendientes</option>
              <option value="Approved">Aprobados</option>
              <option value="Rejected">Rechazados</option>
              <option value="Cancelled">Cancelados</option>
              <option value="Refunded">Devueltos</option>
              <option value="Voided">Anulados</option>
              <option value="ChargedBack">Contracargo</option>
            </Select>
            <div><DatePicker value={fromDate} onChange={(value) => { setFromDate(value); setPage(1) }} placeholder="Desde" /></div>
            <div><DatePicker value={toDate} onChange={(value) => { setToDate(value); setPage(1) }} placeholder="Hasta" /></div>
            <Button variant="outline" onClick={() => { setSearchInput(''); setSearch(''); setStatusFilter(''); setFromDate(''); setToDate(''); setMemberFilter(''); setPage(1) }}><RotateCcw className="h-4 w-4" /> Limpiar</Button>
          </div>
        </div>
        {memberFilter && <p className="mt-2 text-xs font-semibold text-[#3478FF]">Filtrando por socio. <button className="underline" onClick={() => setMemberFilter('')}>Quitar filtro</button></p>}
      </Card>

      {query.isLoading ? (
        <div className="flex justify-center py-16"><Spinner /></div>
      ) : query.isError ? (
        <Card className="p-6 text-center">
          <FormError message={getApiError(query.error) || 'No se pudieron cargar los pagos.'} />
          <Button variant="outline" size="sm" className="mt-3" onClick={() => void query.refetch()}>Reintentar</Button>
        </Card>
      ) : payments.length === 0 ? (
        <Card>
          <EmptyState
            icon={<Wallet className="h-10 w-10 text-slate-400" />}
            title="No hay pagos"
            description="Registrá el primer pago o ajustá los filtros. Los pagos aprobados desde comprobantes también aparecen acá."
            action={canRegister ? { label: 'Registrar pago', onClick: openCreate } : undefined}
            actionClassName="bg-[#3478FF] hover:bg-[#2563EB]"
          />
        </Card>
      ) : (
        <Card className="overflow-hidden p-0">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[980px] text-left text-sm">
              <thead className="border-b border-slate-200 text-[11px] font-semibold uppercase tracking-wide text-slate-400 dark:border-slate-800">
                <tr>
                  <th className="px-3 py-3">Fecha</th>
                  <th className="px-3 py-3">Socio</th>
                  <th className="px-3 py-3">Método</th>
                  <th className="px-3 py-3 text-right">Importe</th>
                  <th className="px-3 py-3">Estado</th>
                  <th className="px-3 py-3">Referencia</th>
                  <th className="px-3 py-3">Cuotas</th>
                  <th className="px-3 py-3 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {payments.map((payment) => (
                  <tr key={payment.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                    <td className="px-3 py-3 text-xs text-slate-500 dark:text-slate-400">{dateTime(payment.paidAtUtc ?? payment.createdAtUtc)}</td>
                    <td className="px-3 py-3"><p className="font-semibold text-slate-800 dark:text-slate-100">{payment.memberFullName}</p><p className="text-[11px] text-slate-400">DNI {payment.memberDni}</p></td>
                    <td className="px-3 py-3 text-xs">{paymentMethodLabel[payment.paymentMethod]}</td>
                    <td className="px-3 py-3 text-right font-semibold">{money(payment.amount, payment.currency)}</td>
                    <td className="px-3 py-3"><StatusBadge status={payment.status} label={paymentStatusLabel[payment.status]} /></td>
                    <td className="px-3 py-3 text-xs text-slate-500 dark:text-slate-400">{payment.providerPaymentId || payment.providerExternalReference || payment.idempotencyKey || '-'}</td>
                    <td className="px-3 py-3 text-xs text-slate-500 dark:text-slate-400">{payment.allocations.length} cuota(s)</td>
                    <td className="px-3 py-3">
                      <div className="flex justify-end gap-1">
                        <Button variant="ghost" size="sm" onClick={() => setDetailId(payment.id)}><Eye className="h-4 w-4" /></Button>
                        {canRegister && payment.status === 'Approved' && payment.appliedAmount - payment.reversedAmount > 0 && payment.paymentMethod !== 'CreditBalance' && (
                          <Button variant="ghost" size="sm" onClick={() => openRefund(payment)} title="Devolver"><Undo2 className="h-4 w-4 text-rose-500" /></Button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="border-t border-slate-100 px-4 py-3 dark:border-slate-800">
            <Pagination page={page} pageSize={pageSize} totalCount={query.data?.totalCount ?? 0} onPageChange={setPage} loading={query.isFetching} />
          </div>
        </Card>
      )}

      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title="Registrar pago"
        description="El pago pertenece al socio seleccionado. Podés cubrir una o varias cuotas."
        className="sm:max-w-3xl"
        footer={
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-between">
            <Button variant="outline" onClick={() => setFormOpen(false)} disabled={saving}>Cancelar</Button>
            <div className="flex flex-wrap justify-end gap-2">
              <Button variant="outline" loading={saving} onClick={startMercadoPago}>Mercado Pago</Button>
              <Button className="bg-[#3478FF] text-white hover:bg-[#2563EB]" loading={saving} onClick={register}>Registrar pago</Button>
            </div>
          </div>
        }
      >
        <div className="space-y-4 p-5 sm:p-6">
          <div>
            <FieldLabel required>Socio</FieldLabel>
            <RemoteCombobox
              value={selectedMember?.id ?? ''}
              onValueChange={(value) => {
                if (!value) {
                  setSelectedMember(null)
                  setSelectedChargeIds([])
                  setPaymentAmount('')
                }
              }}
              onSelectOption={(option) => {
                const member = option?.data as NatatoriosMemberLookup | undefined
                if (!member || member.status !== 'Active') return
                setSelectedMember(member)
                setSelectedChargeIds([])
                setPaymentAmount('')
              }}
              selectedOption={
                selectedMember
                  ? {
                      value: selectedMember.id,
                      label: selectedMember.fullName,
                      description: `DNI ${selectedMember.dni}`,
                      data: selectedMember,
                    }
                  : null
              }
              remoteKey={`members:${slug}`}
              fetchPage={(search, page) => remoteLookups.members(slug, search, page)}
              placeholder="Buscar socio..."
              searchPlaceholder="Nombre, DNI, email..."
            />
          </div>

          {selectedMember && (
            <div>
              <FieldLabel required>Cuotas pendientes</FieldLabel>
              {availabilityQuery.isLoading ? <div className="flex justify-center py-6"><Spinner /></div> : availabilityQuery.isError ? (
                <p className="rounded-xl bg-red-50 p-3 text-xs text-red-600 dark:bg-red-950/30 dark:text-red-300">
                  {getApiError(availabilityQuery.error) || 'No se pudieron cargar las cuotas pendientes.'}
                </p>
              ) : pendingCharges.length === 0 ? (
                <p className="rounded-xl bg-slate-50 p-3 text-xs text-slate-500 dark:bg-slate-800/50 dark:text-slate-400">El socio no tiene cuotas pendientes.</p>
              ) : (
                <div className="max-h-56 space-y-2 overflow-y-auto pr-1">
                  {pendingCharges.map((charge) => {
                    const selected = selectedChargeIds.includes(charge.id)
                    return (
                      <button key={charge.id} type="button" onClick={() => toggleCharge(charge.id)} className={`w-full rounded-xl border p-3 text-left text-sm transition ${selected ? 'border-[#3478FF] bg-blue-50 dark:bg-blue-950/30' : 'border-slate-200 dark:border-slate-800'}`}>
                        <div className="flex items-center justify-between gap-2">
                          <div>
                            <p className="font-semibold text-slate-800 dark:text-slate-100">{charge.periodMonth}/{charge.periodYear} · {charge.planName}</p>
                            <p className="text-xs text-slate-500 dark:text-slate-400">Vence {charge.dueDate} · Saldo {money(charge.outstandingAmount)}</p>
                          </div>
                          <Badge variant={selected ? 'success' : 'info'}>{selected ? 'Seleccionada' : 'Pendiente'}</Badge>
                        </div>
                      </button>
                    )
                  })}
                </div>
              )}
            </div>
          )}

          <PaymentFormFields
            draft={{
              amount: paymentAmount,
              method: paymentMethod,
              reference: paymentReference,
              notes: paymentNotes,
              proofUrl,
            }}
            onChange={(draft: PaymentDraft) => {
              setPaymentAmount(draft.amount)
              setPaymentMethod(draft.method)
              setPaymentReference(draft.reference)
              setPaymentNotes(draft.notes)
              setProofUrl(draft.proofUrl)
            }}
            error={formError}
            total={selectedTotal}
            currency={selectedCharges[0]?.currency}
            disabled={saving}
          />
        </div>
      </Modal>

      <Modal open={!!detailId} onClose={() => setDetailId('')} title="Detalle de pago" className="sm:max-w-3xl">
        {detailQuery.isLoading ? <div className="flex justify-center py-16"><Spinner /></div> : detailQuery.isError || !detailQuery.data ? (
          <div className="p-6 text-center">
            <FormError message={getApiError(detailQuery.error) || 'No se pudo cargar el pago.'} />
            <Button variant="outline" size="sm" className="mt-3" onClick={() => void detailQuery.refetch()}>Reintentar</Button>
          </div>
        ) : (
          <div className="space-y-4 p-5 sm:p-6">
            <PaymentDetail payment={detailQuery.data} />
          </div>
        )}
      </Modal>

      <Modal
        open={!!refundTarget}
        onClose={() => setRefundTarget(null)}
        title={refundTarget?.paymentMethod === 'MercadoPago' ? 'Reembolso en Mercado Pago' : 'Registrar devolución'}
        description={refundTarget?.paymentMethod === 'MercadoPago'
          ? 'El reembolso se envía a Mercado Pago y puede quedar pendiente de confirmación. No se modifica el pago hasta que el proveedor confirme.'
          : 'Se revierte la parte aplicada del pago. El saldo a favor se devuelve desde Saldos.'}
        footer={
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button variant="outline" onClick={() => setRefundTarget(null)} disabled={refundBusy}>Cancelar</Button>
            <Button className="bg-rose-600 text-white hover:bg-rose-700" loading={refundBusy} onClick={refund}>Registrar devolución</Button>
          </div>
        }
      >
        <div className="space-y-3 p-5 sm:p-6">
          <div><FieldLabel required>Importe</FieldLabel><Input type="number" min="0" step="0.01" value={refundAmount} onChange={(e) => setRefundAmount(e.target.value)} /></div>
          <div><FieldLabel>Motivo</FieldLabel><Textarea rows={2} value={refundReason} onChange={(e) => setRefundReason(e.target.value)} /></div>
          <p className="text-xs text-slate-500 dark:text-slate-400">Máximo reversible: {money((refundTarget?.appliedAmount ?? 0) - (refundTarget?.reversedAmount ?? 0))}</p>
        </div>
      </Modal>
    </div>
  )
}

function PaymentDetail({ payment }: { payment: NatatoriosPayment }) {
  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-slate-200 p-4 text-sm dark:border-slate-800">
        <div className="flex flex-wrap items-center gap-2">
          <p className="font-bold text-slate-900 dark:text-white">{payment.memberFullName}</p>
          <StatusBadge status={payment.status} label={paymentStatusLabel[payment.status]} />
          <Badge variant="info">{paymentMethodLabel[payment.paymentMethod]}</Badge>
        </div>
        <p className="text-xs text-slate-500 dark:text-slate-400">DNI {payment.memberDni} · {dateTime(payment.paidAtUtc ?? payment.createdAtUtc)}</p>
        <div className="mt-3 grid grid-cols-2 gap-2 text-xs sm:grid-cols-4">
          <DetailAmount label="Importe" value={money(payment.amount, payment.currency)} />
          <DetailAmount label="Aplicado" value={money(payment.appliedAmount, payment.currency)} />
          <DetailAmount label="Saldo a favor" value={money(payment.unappliedAmount, payment.currency)} />
          <DetailAmount label="Revertido" value={money(payment.reversedAmount, payment.currency)} />
        </div>
        <p className="mt-2 text-[11px] text-slate-400">Proveedor: {payment.provider}{payment.providerPaymentId ? ` · ${payment.providerPaymentId}` : ''}</p>
        {payment.providerRefundStatus && (
          <p className="mt-1 text-[11px] text-amber-600 dark:text-amber-400">
            Reembolso MP: {payment.providerRefundStatus}
            {payment.providerRefundAmount != null ? ` · ${money(payment.providerRefundAmount, payment.currency)}` : ''}
            {payment.providerRefundId ? ` · ${payment.providerRefundId}` : ''}
          </p>
        )}
        {payment.notes && <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">Observaciones: {payment.notes}</p>}
        {payment.reviewNote && <p className="mt-1 text-xs text-rose-500">Revisión: {payment.reviewNote}</p>}
      </div>

      <div>
        <h3 className="mb-2 text-sm font-bold text-slate-800 dark:text-slate-100">Cuotas cubiertas</h3>
        {payment.allocations.length === 0 ? <p className="text-sm text-slate-400">Sin asignaciones.</p> : (
          <div className="space-y-2">
            {payment.allocations.map((allocation) => (
              <div key={allocation.id} className="flex items-center justify-between rounded-xl border border-slate-200 p-3 text-sm dark:border-slate-800">
                <span>{allocation.periodMonth}/{allocation.periodYear}</span>
                <span className="font-semibold">{money(allocation.appliedAmount, payment.currency)}</span>
              </div>
            ))}
          </div>
        )}
      </div>

      {payment.proofs.length > 0 && (
        <div>
          <h3 className="mb-2 text-sm font-bold text-slate-800 dark:text-slate-100">Comprobantes</h3>
          <div className="space-y-1 text-sm">
            {payment.proofs.map((proof) => (
              <a key={proof.id} href={proof.fileUrl ?? '#'} target="_blank" rel="noreferrer" className="block text-[#3478FF] underline">
                {proof.fileName || 'Comprobante'} · {dateTime(proof.uploadedAtUtc)}
              </a>
            ))}
          </div>
        </div>
      )}

      {payment.reversals.length > 0 && (
        <div>
          <h3 className="mb-2 text-sm font-bold text-slate-800 dark:text-slate-100">Reversos</h3>
          <div className="space-y-2">
            {payment.reversals.map((reversal) => (
              <div key={reversal.id} className="flex items-center justify-between rounded-xl border border-rose-200 p-3 text-sm dark:border-rose-900">
                <span>{reversal.reversalType} · {reversal.reason || 'Sin motivo'}</span>
                <span className="font-semibold text-rose-600">{money(reversal.amount, payment.currency)}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

function DetailAmount({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-[10px] font-bold uppercase tracking-wide text-slate-400">{label}</p>
      <p className="font-semibold text-slate-700 dark:text-slate-200">{value}</p>
    </div>
  )
}
