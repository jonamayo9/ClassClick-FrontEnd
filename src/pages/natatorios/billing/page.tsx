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
import { Pagination } from '@/components/ui/pagination'
import { NatatoriosPageHeader } from '../components/page-header'
import { NatatoriosQueryError } from '../components/query-error'
import {
  FieldLabel,
  NatatoriosKpiCard,
  StatusBadge,
  chargeStatusLabel,
  dateTime,
  discountSourceLabel,
  money,
  shortDate,
} from '../components/finance-ui'
import { NatatoriosAuditHistory } from '../components/audit-history'
import {
  PaymentFormFields,
  validatePaymentDraft,
  type PaymentDraft,
} from '../components/payment-form'
import type {
  NatatoriosCharge,
  NatatoriosGenerateChargesResult,
  NatatoriosPaymentMethod,
} from '@/types/natatorios'
import { AlertTriangle, Eye, FileCheck2, History, Receipt, RefreshCcw, Search, Wallet } from 'lucide-react'

const MONTHS = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre']

export function NatatoriosBillingPage() {
  const { companySlug } = useParams<{ companySlug: string }>()
  const [searchParams] = useSearchParams()
  const slug = companySlug ?? ''
  const toast = useToast()
  const canManage = usePermission('natatorios-charges')
  const canPay = usePermission('natatorios-payments')
  const canManageCredits = usePermission('natatorios-credits')

  const now = new Date()
  const [searchInput, setSearchInput] = useState('')
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [yearFilter, setYearFilter] = useState('')
  const [monthFilter, setMonthFilter] = useState('')
  const [memberFilter, setMemberFilter] = useState(searchParams.get('memberId') ?? '')
  const [page, setPage] = useState(1)
  const pageSize = 20

  const [generateOpen, setGenerateOpen] = useState(false)
  const [generateYear, setGenerateYear] = useState(String(now.getFullYear()))
  const [generateMonth, setGenerateMonth] = useState(String(now.getMonth() + 1))
  const [generateBusy, setGenerateBusy] = useState(false)
  const [generateResult, setGenerateResult] = useState<NatatoriosGenerateChargesResult | null>(null)

  const [detailId, setDetailId] = useState('')
  const [historyId, setHistoryId] = useState('')
  const [paymentTarget, setPaymentTarget] = useState<NatatoriosCharge | null>(null)
  const [paymentAmount, setPaymentAmount] = useState('')
  const [paymentMethod, setPaymentMethod] = useState<NatatoriosPaymentMethod>('Cash')
  const [paymentReference, setPaymentReference] = useState('')
  const [paymentNotes, setPaymentNotes] = useState('')
  const [paymentProofUrl, setPaymentProofUrl] = useState('')
  const [paymentBusy, setPaymentBusy] = useState(false)
  const [mpBusy, setMpBusy] = useState(false)
  const [paymentError, setPaymentError] = useState('')
  const [cancelTarget, setCancelTarget] = useState<NatatoriosCharge | null>(null)
  const [cancelReason, setCancelReason] = useState('')
  const [cancelBusy, setCancelBusy] = useState(false)

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setSearch(searchInput)
      setPage(1)
    }, 300)
    return () => window.clearTimeout(timer)
  }, [searchInput])

  const query = useQuery({
    queryKey: ['natatorios-billing', slug, search, statusFilter, yearFilter, monthFilter, memberFilter, page],
    queryFn: () =>
      natatoriosApi.billing.charges(slug, {
        search: search || undefined,
        status: statusFilter || undefined,
        year: yearFilter ? Number(yearFilter) : undefined,
        month: monthFilter ? Number(monthFilter) : undefined,
        memberId: memberFilter || undefined,
        page,
        pageSize,
      }),
    enabled: !!slug,
    placeholderData: (previous) => previous,
    retry: false,
  })

  const detailQuery = useQuery({
    queryKey: ['natatorios-charge-detail', slug, detailId],
    queryFn: () => natatoriosApi.billing.charge(slug, detailId),
    enabled: !!slug && !!detailId,
    retry: false,
  })

  const historyQuery = useQuery({
    queryKey: ['natatorios-charge-history', slug, historyId],
    queryFn: () => natatoriosApi.billing.history(slug, historyId),
    enabled: !!slug && !!historyId,
    retry: false,
  })

  const charges = query.data?.items ?? []
  const overdueInPage = charges.filter((charge) => charge.status === 'Overdue').length

  function openPayment(charge: NatatoriosCharge) {
    setPaymentTarget(charge)
    setPaymentAmount(String(charge.outstandingAmount))
    setPaymentMethod('Cash')
    setPaymentReference('')
    setPaymentNotes('')
    setPaymentProofUrl('')
    setPaymentError('')
  }

  async function generate() {
    setGenerateBusy(true)
    setGenerateResult(null)
    try {
      const result = await natatoriosApi.billing.generate(slug, {
        year: Number(generateYear),
        month: Number(generateMonth),
      })
      setGenerateResult(result)
      toast(`Generación completada: ${result.generated} cuota(s) creadas.`)
      await query.refetch()
    } catch (error) {
      toast(getApiError(error) || 'No se pudieron generar las cuotas.', 'error')
    } finally {
      setGenerateBusy(false)
    }
  }

  async function updateOverdue() {
    try {
      const result = await natatoriosApi.billing.updateOverdue(slug)
      toast(`Vencimientos actualizados: ${result.updated} cuota(s).`)
      await query.refetch()
    } catch (error) {
      toast(getApiError(error) || 'No se pudieron actualizar los vencimientos.', 'error')
    }
  }

  async function registerPayment() {
    if (!paymentTarget) return

    const validation = validatePaymentDraft(
      {
        amount: paymentAmount,
        method: paymentMethod,
        reference: paymentReference,
        notes: paymentNotes,
        proofUrl: paymentProofUrl,
      },
      {
        hasMember: true,
        chargeIds: [paymentTarget.id],
        total: paymentTarget.outstandingAmount,
        canManageCredits,
      },
    )

    if (validation) {
      setPaymentError(validation)
      return
    }

    setPaymentBusy(true)
    setPaymentError('')
    try {
      await natatoriosApi.payments.register(slug, {
        memberId: paymentTarget.memberId,
        chargeIds: [paymentTarget.id],
        amount: Number(paymentAmount),
        paymentMethod,
        externalReference: paymentReference.trim() || undefined,
        notes: paymentNotes.trim() || undefined,
        proofUrl: paymentProofUrl.trim() || undefined,
      })
      toast('Pago registrado.')
      setPaymentTarget(null)
      await query.refetch()
    } catch (error) {
      setPaymentError(getApiError(error) || 'No se pudo registrar el pago.')
    } finally {
      setPaymentBusy(false)
    }
  }

  async function startMercadoPago() {
    if (!paymentTarget) return
    if (!canPay) {
      setPaymentError('No tenés permiso para generar preferencias de Mercado Pago.')
      return
    }
    setMpBusy(true)
    setPaymentError('')
    try {
      const result = await natatoriosApi.payments.startMercadoPago(slug, {
        memberId: paymentTarget.memberId,
        chargeIds: [paymentTarget.id],
        amount: Number(paymentAmount) || undefined,
      })
      if (!result.initPoint) {
        setPaymentError('Mercado Pago no devolvió un enlace de pago.')
        return
      }
      window.open(result.initPoint, '_blank', 'noopener,noreferrer')
      toast('Preferencia de Mercado Pago creada. El pago se confirmará por webhook.')
      setPaymentTarget(null)
      await query.refetch()
    } catch (error) {
      setPaymentError(getApiError(error) || 'No se pudo crear la preferencia de Mercado Pago.')
    } finally {
      setMpBusy(false)
    }
  }

  async function cancelCharge() {
    if (!cancelTarget) return
    setCancelBusy(true)
    try {
      await natatoriosApi.billing.cancel(slug, cancelTarget.id, cancelReason.trim() || undefined)
      toast('Cuota cancelada.')
      setCancelTarget(null)
      setCancelReason('')
      await query.refetch()
    } catch (error) {
      toast(getApiError(error) || 'No se pudo cancelar la cuota.', 'error')
    } finally {
      setCancelBusy(false)
    }
  }

  return (
    <div className="flex flex-col gap-4 sm:gap-5">
      <NatatoriosPageHeader
        title="Cuotas"
        description="Emití, consultá y cobrá las obligaciones financieras de los socios."
        actions={
          <div className="flex flex-wrap gap-2">
            {canPay && (
              <Link to={`/natatorios/${slug}/payment-submissions`}>
                <Button variant="outline" size="sm"><FileCheck2 className="h-4 w-4" /> Comprobantes</Button>
              </Link>
            )}
            {canManage && <Button variant="outline" size="sm" onClick={updateOverdue}><RefreshCcw className="h-4 w-4" /> Actualizar vencimientos</Button>}
            {canManage && <Button className="bg-[#3478FF] text-white hover:bg-[#2563EB]" onClick={() => setGenerateOpen(true)}><Receipt className="h-4 w-4" /> Generar cuotas</Button>}
          </div>
        }
      />

      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 sm:gap-3.5">
        <NatatoriosKpiCard icon={<Receipt className="h-5 w-5" />} value={query.data?.totalCount ?? 0} label="Cuotas en el filtro" tone="blue" />
        <NatatoriosKpiCard icon={<Wallet className="h-5 w-5" />} value={money(query.data?.totalOutstanding ?? 0)} label="Saldo pendiente" tone="amber" />
        <NatatoriosKpiCard icon={<AlertTriangle className="h-5 w-5" />} value={overdueInPage} label="Vencidas en esta página" tone="rose" />
        <NatatoriosKpiCard icon={<Receipt className="h-5 w-5" />} value={charges.filter((charge) => charge.status === 'Paid').length} label="Pagadas en esta página" tone="green" />
      </div>

      <Card className="p-4 sm:p-5">
        <div className="flex flex-col gap-2.5 xl:flex-row xl:items-center">
          <div className="relative min-w-0 xl:flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <Input value={searchInput} onChange={(e) => setSearchInput(e.target.value)} placeholder="Buscar por socio, DNI o plan..." className="pl-10" />
          </div>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 xl:w-auto">
            <Select value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1) }}>
              <option value="">Todos los estados</option>
              <option value="Pending">Pendientes</option>
              <option value="PartiallyPaid">Parciales</option>
              <option value="Paid">Pagadas</option>
              <option value="Overdue">Vencidas</option>
              <option value="Cancelled">Canceladas</option>
            </Select>
            <Select value={monthFilter} onChange={(e) => { setMonthFilter(e.target.value); setPage(1) }}>
              <option value="">Todos los meses</option>
              {MONTHS.map((month, index) => <option key={month} value={index + 1}>{month}</option>)}
            </Select>
            <Input type="number" value={yearFilter} onChange={(e) => { setYearFilter(e.target.value); setPage(1) }} placeholder="Año" />
            <Button variant="outline" onClick={() => { setSearchInput(''); setSearch(''); setStatusFilter(''); setYearFilter(''); setMonthFilter(''); setMemberFilter(''); setPage(1) }}>Limpiar</Button>
          </div>
        </div>
        {memberFilter && <p className="mt-2 text-xs font-semibold text-[#3478FF]">Filtrando por socio. <button className="underline" onClick={() => setMemberFilter('')}>Quitar filtro</button></p>}
      </Card>

      {query.isError ? (
        <NatatoriosQueryError error={query.error} fallback="No se pudieron cargar las cuotas." onRetry={() => void query.refetch()} />
      ) : query.isLoading ? (
        <div className="flex justify-center py-16"><Spinner /></div>
      ) : charges.length === 0 ? (
        <Card>
          <EmptyState
            icon={<Receipt className="h-10 w-10 text-slate-400" />}
            title="No hay cuotas"
            description="Generá las cuotas del período o ajustá los filtros para ver otros resultados."
            action={canManage ? { label: 'Generar cuotas', onClick: () => setGenerateOpen(true) } : undefined}
            actionClassName="bg-[#3478FF] hover:bg-[#2563EB]"
          />
        </Card>
      ) : (
        <Card className="overflow-hidden p-0">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1100px] text-left text-sm">
              <thead className="border-b border-slate-200 text-[11px] font-semibold uppercase tracking-wide text-slate-400 dark:border-slate-800">
                <tr>
                  <th className="px-3 py-3">Socio</th>
                  <th className="px-3 py-3">Período</th>
                  <th className="px-3 py-3">Plan</th>
                  <th className="px-3 py-3 text-right">Original</th>
                  <th className="px-3 py-3 text-right">Descuento</th>
                  <th className="px-3 py-3 text-right">Final</th>
                  <th className="px-3 py-3 text-right">Pagado</th>
                  <th className="px-3 py-3 text-right">Saldo</th>
                  <th className="px-3 py-3">Vence</th>
                  <th className="px-3 py-3">Estado</th>
                  <th className="px-3 py-3 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {charges.map((charge) => (
                  <tr key={charge.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                    <td className="px-3 py-3"><p className="font-semibold text-slate-800 dark:text-slate-100">{charge.memberFullName}</p><p className="text-[11px] text-slate-400">DNI {charge.memberDni}</p></td>
                    <td className="px-3 py-3 text-xs text-slate-500 dark:text-slate-400">{charge.periodMonth}/{charge.periodYear}</td>
                    <td className="px-3 py-3 text-xs text-slate-500 dark:text-slate-400">{charge.planName}</td>
                    <td className="px-3 py-3 text-right">{money(charge.originalAmount, charge.currency)}</td>
                    <td className="px-3 py-3 text-right text-emerald-600">{money(charge.discountAmount, charge.currency)}</td>
                    <td className="px-3 py-3 text-right font-semibold">{money(charge.finalAmount, charge.currency)}</td>
                    <td className="px-3 py-3 text-right">{money(charge.paidAmount, charge.currency)}</td>
                    <td className="px-3 py-3 text-right font-semibold text-amber-600">{money(charge.outstandingAmount, charge.currency)}</td>
                    <td className="px-3 py-3 text-xs text-slate-500 dark:text-slate-400">{shortDate(charge.dueDate)}</td>
                    <td className="px-3 py-3"><StatusBadge status={charge.status} label={chargeStatusLabel[charge.status]} /></td>
                    <td className="px-3 py-3">
                      <div className="flex justify-end gap-1">
                        <Button variant="ghost" size="sm" onClick={() => setDetailId(charge.id)} title="Ver detalle"><Eye className="h-4 w-4" /></Button>
                        <Button variant="ghost" size="sm" onClick={() => setHistoryId(charge.id)} title="Historial"><History className="h-4 w-4" /></Button>
                        {canPay && charge.outstandingAmount > 0 && charge.status !== 'Cancelled' && (
                          <Button variant="ghost" size="sm" onClick={() => openPayment(charge)} title="Registrar pago"><Wallet className="h-4 w-4" /></Button>
                        )}
                        {canManage && charge.status !== 'Paid' && charge.paidAmount <= 0 && charge.status !== 'Cancelled' && (
                          <Button variant="ghost" size="sm" onClick={() => setCancelTarget(charge)} title="Cancelar cuota"><AlertTriangle className="h-4 w-4 text-rose-500" /></Button>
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
        open={generateOpen}
        onClose={() => { setGenerateOpen(false); setGenerateResult(null) }}
        title="Generar cuotas"
        description="La generación es idempotente por contratación y período."
        footer={
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button variant="outline" onClick={() => { setGenerateOpen(false); setGenerateResult(null) }} disabled={generateBusy}>Cerrar</Button>
            <Button className="bg-[#3478FF] text-white hover:bg-[#2563EB]" loading={generateBusy} onClick={generate}>Generar</Button>
          </div>
        }
      >
        <div className="space-y-3 p-5 sm:p-6">
          <div className="grid grid-cols-2 gap-3">
            <div><FieldLabel required>Mes</FieldLabel><Select value={generateMonth} onChange={(e) => setGenerateMonth(e.target.value)}>{MONTHS.map((month, index) => <option key={month} value={index + 1}>{month}</option>)}</Select></div>
            <div><FieldLabel required>Año</FieldLabel><Input type="number" value={generateYear} onChange={(e) => setGenerateYear(e.target.value)} /></div>
          </div>
          {generateResult && (
            <div className="rounded-xl border border-slate-200 p-3 text-sm dark:border-slate-800">
              <p className="font-semibold text-slate-800 dark:text-slate-100">Resultado</p>
              <p>Creadas: {generateResult.generated} · Existentes: {generateResult.existing} · Omitidas: {generateResult.omitted} · Errores: {generateResult.errors}</p>
              {generateResult.messages.length > 0 && <ul className="mt-2 list-inside list-disc text-xs text-slate-500 dark:text-slate-400">{generateResult.messages.map((message) => <li key={message}>{message}</li>)}</ul>}
            </div>
          )}
        </div>
      </Modal>

      <Modal open={!!detailId} onClose={() => setDetailId('')} title="Detalle de cuota" className="sm:max-w-3xl">
        {detailQuery.isLoading || !detailQuery.data ? <div className="flex justify-center py-16"><Spinner /></div> : (
          <div className="space-y-4 p-5 sm:p-6">
            <ChargeDetail charge={detailQuery.data} />
            <div className="flex flex-wrap gap-2">
              {canPay && detailQuery.data.outstandingAmount > 0 && detailQuery.data.status !== 'Cancelled' && (
                <Button className="bg-[#3478FF] text-white hover:bg-[#2563EB]" size="sm" onClick={() => { setDetailId(''); openPayment(detailQuery.data) }}><Wallet className="h-4 w-4" /> Registrar pago</Button>
              )}
              <Button variant="outline" size="sm" onClick={() => { setDetailId(''); setHistoryId(detailQuery.data.id) }}><History className="h-4 w-4" /> Historial</Button>
            </div>
          </div>
        )}
      </Modal>

      <Modal open={!!historyId} onClose={() => setHistoryId('')} title="Historial de cuota">
        {historyQuery.isLoading ? <div className="flex justify-center py-12"><Spinner /></div> : <div className="p-5"><NatatoriosAuditHistory slug={slug} entityType="Charge" entityId={historyId} /></div>}
      </Modal>

      <Modal
        open={!!paymentTarget}
        onClose={() => setPaymentTarget(null)}
        title="Registrar pago"
        description={paymentTarget ? `${paymentTarget.memberFullName} · ${paymentTarget.periodMonth}/${paymentTarget.periodYear}` : undefined}
        footer={
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button variant="outline" onClick={() => setPaymentTarget(null)} disabled={paymentBusy || mpBusy}>Cancelar</Button>
            <Button variant="outline" loading={mpBusy} disabled={paymentBusy} onClick={startMercadoPago}>Mercado Pago</Button>
            <Button className="bg-[#3478FF] text-white hover:bg-[#2563EB]" loading={paymentBusy} disabled={mpBusy} onClick={registerPayment}>Registrar pago</Button>
          </div>
        }
      >
        <div className="p-5 sm:p-6">
          <PaymentFormFields
            draft={{
              amount: paymentAmount,
              method: paymentMethod,
              reference: paymentReference,
              notes: paymentNotes,
              proofUrl: paymentProofUrl,
            }}
            onChange={(draft: PaymentDraft) => {
              setPaymentAmount(draft.amount)
              setPaymentMethod(draft.method)
              setPaymentReference(draft.reference)
              setPaymentNotes(draft.notes)
              setPaymentProofUrl(draft.proofUrl)
            }}
            error={paymentError}
            total={paymentTarget?.outstandingAmount ?? 0}
            currency={paymentTarget?.currency}
            summary="Saldo pendiente de la cuota. El backend valida sobrepagos, crédito y permisos."
            disabled={paymentBusy || mpBusy}
          />
        </div>
      </Modal>

      <Modal
        open={!!cancelTarget}
        onClose={() => setCancelTarget(null)}
        title="Cancelar cuota"
        description="La cuota se conserva en el historial y deja de ser exigible."
        footer={
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button variant="outline" onClick={() => setCancelTarget(null)} disabled={cancelBusy}>Volver</Button>
            <Button className="bg-rose-600 text-white hover:bg-rose-700" loading={cancelBusy} onClick={cancelCharge}>Cancelar cuota</Button>
          </div>
        }
      >
        <div className="space-y-3 p-5 sm:p-6">
          <FieldLabel>Motivo</FieldLabel>
          <Textarea rows={2} value={cancelReason} onChange={(e) => setCancelReason(e.target.value)} />
        </div>
      </Modal>
    </div>
  )
}

function ChargeDetail({ charge }: { charge: NatatoriosCharge }) {
  return (
    <div className="space-y-3">
      <div className="rounded-xl border border-slate-200 p-4 text-sm dark:border-slate-800">
        <div className="flex flex-wrap items-center gap-2">
          <p className="font-bold text-slate-900 dark:text-white">{charge.memberFullName}</p>
          <StatusBadge status={charge.status} label={chargeStatusLabel[charge.status]} />
        </div>
        <p className="text-xs text-slate-500 dark:text-slate-400">DNI {charge.memberDni} · {charge.planName} · {charge.periodMonth}/{charge.periodYear}</p>
        <div className="mt-3 grid grid-cols-2 gap-2 text-xs sm:grid-cols-4">
          <Amount label="Original" value={money(charge.originalAmount, charge.currency)} />
          <Amount label="Descuento" value={money(charge.discountAmount, charge.currency)} />
          <Amount label="Mora" value={money(charge.lateFeeAmount, charge.currency)} />
          <Amount label="Total" value={money(charge.totalAmount, charge.currency)} />
          <Amount label="Pagado" value={money(charge.paidAmount, charge.currency)} />
          <Amount label="Saldo" value={money(charge.outstandingAmount, charge.currency)} />
          <Amount label="Vence" value={shortDate(charge.dueDate)} />
          <Amount label="Origen descuento" value={discountSourceLabel[charge.discountSource]} />
        </div>
        {charge.discountSnapshotJson && <pre className="mt-2 max-h-24 overflow-auto rounded-lg bg-slate-50 p-2 text-[10px] text-slate-500 dark:bg-slate-800/50">{charge.discountSnapshotJson}</pre>}
        <p className="mt-2 text-[11px] text-slate-400">Emitida {dateTime(charge.issuedAtUtc)} · {charge.generatedAutomatically ? 'Generación automática' : 'Generación manual'}</p>
      </div>
    </div>
  )
}

function Amount({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-[10px] font-bold uppercase tracking-wide text-slate-400">{label}</p>
      <p className="font-semibold text-slate-700 dark:text-slate-200">{value}</p>
    </div>
  )
}
