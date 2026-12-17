import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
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
import { NatatoriosPageHeader } from '../components/page-header'
import { FieldLabel, FormError, dateTime, money } from '../components/finance-ui'
import type {
  NatatoriosExcessResolution,
  NatatoriosPaymentSubmission,
  NatatoriosPaymentSubmissionStatus,
  NatatoriosPendingPaymentSubmission,
} from '@/types/natatorios'
import { Download, FileCheck2, Search, XCircle } from 'lucide-react'

const STATUS_OPTIONS: { value: NatatoriosPaymentSubmissionStatus | ''; label: string }[] = [
  { value: 'PendingReview', label: 'Pendientes de revisión' },
  { value: 'Approved', label: 'Aprobadas' },
  { value: 'Rejected', label: 'Rechazadas' },
  { value: '', label: 'Todas' },
]

const STATUS_LABEL: Record<NatatoriosPaymentSubmissionStatus, string> = {
  PendingReview: 'Pendiente',
  Approved: 'Aprobada',
  Rejected: 'Rechazada',
}

const STATUS_TONE: Record<NatatoriosPaymentSubmissionStatus, 'warning' | 'success' | 'danger'> = {
  PendingReview: 'warning',
  Approved: 'success',
  Rejected: 'danger',
}

export function NatatoriosPaymentSubmissionsPage() {
  const { companySlug } = useParams<{ companySlug: string }>()
  const slug = companySlug ?? ''
  const toast = useToast()
  const canManagePayments = usePermission('natatorios-payments')
  const canManageCredits = usePermission('natatorios-credits')

  const [status, setStatus] = useState<NatatoriosPaymentSubmissionStatus | ''>('PendingReview')
  const [searchInput, setSearchInput] = useState('')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setSearch(searchInput)
      setPage(1)
    }, 350)
    return () => window.clearTimeout(timer)
  }, [searchInput])
  const [pageSize, setPageSize] = useState(20)
  const [detailId, setDetailId] = useState('')
  const [approveOpen, setApproveOpen] = useState(false)
  const [rejectOpen, setRejectOpen] = useState(false)
  const [receivedAmount, setReceivedAmount] = useState('')
  const [excessResolution, setExcessResolution] = useState<NatatoriosExcessResolution>('None')
  const [creditMemberId, setCreditMemberId] = useState('')
  const [refundReference, setRefundReference] = useState('')
  const [reviewNotes, setReviewNotes] = useState('')
  const [rejectReason, setRejectReason] = useState('')
  const [busy, setBusy] = useState(false)
  const [formError, setFormError] = useState('')

  const listQuery = useQuery({
    queryKey: ['natatorios-admin-submissions', slug, status, search, page, pageSize],
    queryFn: () => natatoriosApi.adminSubmissions.list(slug, {
      status: status || undefined,
      search: search.trim() || undefined,
      page,
      pageSize,
    }),
    enabled: !!slug,
    retry: false,
  })

  const detailQuery = useQuery({
    queryKey: ['natatorios-admin-submission-detail', slug, detailId],
    queryFn: () => natatoriosApi.adminSubmissions.get(slug, detailId),
    enabled: !!slug && !!detailId,
    retry: false,
  })

  const items = listQuery.data?.items ?? []
  const detail = detailQuery.data
  const detailMembers = Array.from(new Map((detail?.items ?? []).map((item) => [item.memberId, item.memberFullName])).entries())
  const detailTotal = detail?.currentTotalAmount ?? detail?.totalAmount ?? 0
  const numericReceived = Number(receivedAmount)
  const computedExcess = Number.isFinite(numericReceived) ? Math.max(0, numericReceived - detailTotal) : 0

  function openDetail(id: string) {
    setDetailId(id)
    setApproveOpen(false)
    setRejectOpen(false)
    setFormError('')
  }

  function openApprove() {
    if (!canManagePayments) {
      toast('No tenés permiso para aprobar comprobantes.', 'error')
      return
    }

    if (!detail) return
    setReceivedAmount(String(detail.totalAmount))
    setExcessResolution('None')
    setCreditMemberId(detail.items[0]?.memberId ?? '')
    setRefundReference('')
    setReviewNotes('')
    setFormError('')
    setApproveOpen(true)
  }

  function openReject() {
    if (!canManagePayments) {
      toast('No tenés permiso para rechazar comprobantes.', 'error')
      return
    }

    setRejectReason('')
    setFormError('')
    setRejectOpen(true)
  }

  async function approve() {
    if (!detail) return
    if (!canManagePayments) {
      setFormError('No tenés permiso para aprobar comprobantes.')
      return
    }
    if (!Number.isFinite(numericReceived) || numericReceived <= 0) {
      setFormError('Indicá el importe recibido.')
      return
    }
    if (numericReceived < detailTotal) {
      setFormError('El importe recibido es insuficiente. No se puede aprobar.')
      return
    }
    if (computedExcess > 0 && excessResolution === 'None') {
      setFormError('Seleccioná cómo resolver el excedente.')
      return
    }
    if (computedExcess > 0 && excessResolution === 'Credit' && !creditMemberId) {
      setFormError('Seleccioná el socio para el saldo a favor.')
      return
    }
    if (computedExcess > 0 && excessResolution === 'Credit' && !canManageCredits) {
      setFormError('No tenés permiso para administrar créditos. Elegí devolución o pedí el permiso.')
      return
    }
    if (computedExcess > 0 && excessResolution === 'Credit' && detail?.excessRefundStatus === 'Completed') {
      setFormError('El excedente ya fue devuelto. No se puede registrar además como saldo a favor.')
      return
    }
    if (computedExcess > 0 && excessResolution === 'Refund' && !refundReference.trim()) {
      setFormError('Indicá la referencia de la devolución realizada.')
      return
    }

    setBusy(true)
    setFormError('')
    try {
      if (computedExcess > 0 && excessResolution === 'Refund') {
        await natatoriosApi.adminSubmissions.registerExcessRefund(slug, detail.id, {
          receivedAmount: numericReceived,
          memberId: creditMemberId || detail.payerMemberId || detail.items[0]?.memberId,
          confirm: true,
          reference: refundReference.trim(),
          notes: reviewNotes.trim() || undefined,
        })
      }

      await natatoriosApi.adminSubmissions.approve(slug, detail.id, {
        receivedAmount: numericReceived,
        excessResolution,
        creditMemberId: excessResolution === 'Credit' || excessResolution === 'Refund' ? creditMemberId || undefined : undefined,
        refundReference: excessResolution === 'Refund' ? refundReference.trim() : undefined,
        notes: reviewNotes.trim() || undefined,
      })
      toast('Solicitud aprobada y pago aplicado.')
      setApproveOpen(false)
      setDetailId('')
      await listQuery.refetch()
    } catch (error) {
      setFormError(getApiError(error) || 'No se pudo aprobar la solicitud.')
    } finally {
      setBusy(false)
    }
  }

  async function reject() {
    if (!detail) return
    if (!canManagePayments) {
      setFormError('No tenés permiso para rechazar comprobantes.')
      return
    }
    if (!rejectReason.trim()) {
      setFormError('Indicá el motivo del rechazo.')
      return
    }
    setBusy(true)
    setFormError('')
    try {
      await natatoriosApi.adminSubmissions.reject(slug, detail.id, rejectReason.trim())
      toast('Solicitud rechazada. Las cuotas permanecen pendientes.')
      setRejectOpen(false)
      setDetailId('')
      await listQuery.refetch()
    } catch (error) {
      setFormError(getApiError(error) || 'No se pudo rechazar la solicitud.')
    } finally {
      setBusy(false)
    }
  }

  async function openProof(submission: NatatoriosPaymentSubmission, proofId: string) {
    try {
      const result = await natatoriosApi.adminSubmissions.proofUrl(slug, submission.id, proofId)
      window.open(result.url, '_blank', 'noopener,noreferrer')
    } catch (error) {
      toast(getApiError(error) || 'No se pudo abrir el comprobante.', 'error')
    }
  }

  return (
    <div className="flex flex-col gap-4 sm:gap-5">
      <NatatoriosPageHeader
        title="Comprobantes pendientes"
        description="Revisá transferencias, cuotas incluidas y resoluciones de excedentes."
      />

      <Card className="p-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-[1fr_220px]">
          <div>
            <FieldLabel>Buscar</FieldLabel>
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <Input className="pl-9" value={searchInput} onChange={(event) => setSearchInput(event.target.value)} placeholder="Socio o responsable..." />
            </div>
          </div>
          <div>
            <FieldLabel>Estado</FieldLabel>
            <Select value={status} onChange={(event) => { setStatus(event.target.value as NatatoriosPaymentSubmissionStatus | ''); setPage(1) }}>
              {STATUS_OPTIONS.map((option) => <option key={option.value || 'all'} value={option.value}>{option.label}</option>)}
            </Select>
          </div>
        </div>
      </Card>

      <Card className="p-0">
        {listQuery.isLoading ? <div className="flex justify-center py-16"><Spinner /></div> :
         listQuery.isError ? <div className="p-6"><FormError message={getApiError(listQuery.error)} /></div> :
         items.length === 0 ? <div className="p-6"><EmptyState icon={<FileCheck2 className="h-10 w-10 text-slate-400" />} title="Sin solicitudes" description="No hay comprobantes para el filtro seleccionado. Los socios presentan transferencias desde el portal y aparecen acá para su revisión." /></div> : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {items.map((item: NatatoriosPendingPaymentSubmission) => (
              <button key={item.id} type="button" onClick={() => openDetail(item.id)} className="flex w-full flex-col gap-2 px-4 py-3 text-left transition hover:bg-slate-50 dark:hover:bg-slate-900/40 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">{item.submittedByUserName}</p>
                    <Badge variant={STATUS_TONE[item.status]}>{STATUS_LABEL[item.status]}</Badge>
                    {item.familyGroupName && <Badge variant="info">{item.familyGroupName}</Badge>}
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {item.memberCount} socio(s) · {item.chargeCount} cuota(s) · Total {money(item.totalAmount)} · Declarado {money(item.declaredAmount)}
                  </p>
                  <p className="text-[11px] text-slate-400">{dateTime(item.createdAtUtc)}</p>
                </div>
                <div className="text-right text-xs text-slate-500 dark:text-slate-400">
                  <p>{item.proofCount} comprobante(s)</p>
                  {item.excessAmount > 0 && <p className="text-amber-600">Excedente {money(item.excessAmount)}</p>}
                  {item.receivedAmount != null && <p>Recibido {money(item.receivedAmount)}</p>}
                </div>
              </button>
            ))}
          </div>
        )}
        <Pagination
          page={page}
          pageSize={pageSize}
          totalCount={listQuery.data?.totalCount ?? 0}
          onPageChange={setPage}
          pageSizeOptions={[10, 20, 50]}
          onPageSizeChange={(size) => { setPageSize(size); setPage(1) }}
          showPageNumbers
          loading={listQuery.isFetching}
        />
      </Card>

      <Modal
        open={!!detailId}
        onClose={() => setDetailId('')}
        title="Detalle de solicitud"
        className="sm:max-w-3xl"
        footer={detail?.status === 'PendingReview' && canManagePayments ? (
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button variant="outline" onClick={() => setDetailId('')} disabled={busy}>Cerrar</Button>
            {detail.excessRefundStatus !== 'Completed' && (
              <Button variant="outline" onClick={openReject} disabled={busy}><XCircle className="h-4 w-4" /> Rechazar</Button>
            )}
            <Button className="bg-[#3478FF] text-white hover:bg-[#2563EB]" onClick={openApprove} disabled={busy}>Revisar y aprobar</Button>
          </div>
        ) : <Button variant="outline" onClick={() => setDetailId('')}>Cerrar</Button>}
      >
        {detailQuery.isLoading ? <div className="flex justify-center py-16"><Spinner /></div> :
         detailQuery.isError ? <div className="p-6"><FormError message={getApiError(detailQuery.error)} /></div> :
         !detail ? null : (
          <div className="space-y-4 p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-sm font-bold text-slate-800 dark:text-slate-100">{detail.submittedByUserName}</p>
                <p className="text-xs text-slate-500 dark:text-slate-400">{detail.familyGroupName || 'Sin grupo familiar'} · {dateTime(detail.createdAtUtc)}</p>
              </div>
              <Badge variant={STATUS_TONE[detail.status]}>{STATUS_LABEL[detail.status]}</Badge>
            </div>

            <div className="grid grid-cols-2 gap-3 rounded-xl bg-slate-50 p-3 text-sm dark:bg-slate-900 sm:grid-cols-4">
              <div><p className="text-[11px] text-slate-500">Total cuotas</p><p className="font-semibold">{money(detail.totalAmount)}</p></div>
              <div><p className="text-[11px] text-slate-500">Declarado</p><p className="font-semibold">{money(detail.declaredAmount)}</p></div>
              <div><p className="text-[11px] text-slate-500">Recibido</p><p className="font-semibold">{detail.receivedAmount != null ? money(detail.receivedAmount) : '-'}</p></div>
              <div><p className="text-[11px] text-slate-500">Excedente</p><p className="font-semibold">{money(detail.excessAmount)}</p></div>
            </div>

            <div>
              <h3 className="mb-2 text-sm font-bold text-slate-800 dark:text-slate-100">Cuotas</h3>
              <div className="space-y-2">
                {detail.items.map((item) => (
                  <div key={item.chargeId} className="flex items-center justify-between rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-800">
                    <div>
                      <p className="font-semibold text-slate-800 dark:text-slate-100">{item.memberFullName}</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">Cuota {item.periodMonth}/{item.periodYear}</p>
                    </div>
                    <span className="font-semibold">{money(item.amount)}</span>
                  </div>
                ))}
              </div>
            </div>

            <div>
              <h3 className="mb-2 text-sm font-bold text-slate-800 dark:text-slate-100">Comprobantes</h3>
              <div className="flex flex-wrap gap-2">
                {detail.proofs.map((proof) => (
                  <Button key={proof.id} variant="outline" size="sm" onClick={() => openProof(detail, proof.id)}>
                    <Download className="h-4 w-4" /> {proof.fileName}
                  </Button>
                ))}
              </div>
            </div>

            {detail.excessRefundStatus && (
              <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800 dark:border-amber-900 dark:bg-amber-950/30 dark:text-amber-200">
                <p className="font-semibold">Devolución del excedente: {detail.excessRefundStatus === 'Completed' ? 'confirmada' : 'pendiente'}</p>
                <p>Importe: {money(detail.excessRefundAmount ?? 0)}</p>
                {detail.excessRefundMemberName && <p>Socio: {detail.excessRefundMemberName}</p>}
                {detail.excessRefundReference && <p>Referencia: {detail.excessRefundReference}</p>}
                {detail.excessRefundConfirmedAtUtc && <p>Confirmada: {dateTime(detail.excessRefundConfirmedAtUtc)}</p>}
              </div>
            )}

            {detail.reviewNote && (
              <div className="rounded-xl border border-slate-200 p-3 text-xs text-slate-600 dark:border-slate-800 dark:text-slate-300">
                <p className="font-semibold">Revisión</p>
                <p>{detail.reviewNote}</p>
                {detail.reviewedByUserName && <p className="mt-1 text-slate-400">{detail.reviewedByUserName} · {dateTime(detail.reviewedAtUtc)}</p>}
              </div>
            )}
          </div>
        )}
      </Modal>

      <Modal
        open={approveOpen}
        onClose={() => setApproveOpen(false)}
        title="Aprobar solicitud"
        description="Solo se aplicará el pago si el importe y las cuotas siguen siendo válidos."
        footer={<div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end"><Button variant="outline" onClick={() => setApproveOpen(false)} disabled={busy}>Cancelar</Button><Button className="bg-[#3478FF] text-white hover:bg-[#2563EB]" loading={busy} onClick={approve}>Aprobar y aplicar pago</Button></div>}
      >
        <div className="space-y-3 p-5 sm:p-6">
          {formError && <FormError message={formError} />}
          <div><FieldLabel required>Importe recibido</FieldLabel><Input type="number" min="0" step="0.01" value={receivedAmount} onChange={(event) => setReceivedAmount(event.target.value)} /></div>
          <p className="text-xs text-slate-500 dark:text-slate-400">Total de cuotas: {money(detailTotal)} · Excedente calculado: {money(computedExcess)}</p>

          {computedExcess > 0 && (
            <>
              <div>
                <FieldLabel required>Resolución del excedente</FieldLabel>
                <Select value={excessResolution} onChange={(event) => setExcessResolution(event.target.value as NatatoriosExcessResolution)}>
                  <option value="None">Seleccionar...</option>
                  {canManageCredits && detail?.excessRefundStatus !== 'Completed' && <option value="Credit">Saldo a favor</option>}
                  <option value="Refund">Devolución</option>
                </Select>
              </div>
              {(excessResolution === 'Credit' || excessResolution === 'Refund') && (
                <div>
                  <FieldLabel required>Socio para el excedente</FieldLabel>
                  <Select value={creditMemberId} onChange={(event) => setCreditMemberId(event.target.value)}>
                    {detailMembers.map(([memberId, memberName]) => <option key={memberId} value={memberId}>{memberName}</option>)}
                  </Select>
                </div>
              )}
              {excessResolution === 'Refund' && (
                <div><FieldLabel required>Referencia de devolución</FieldLabel><Input value={refundReference} onChange={(event) => setRefundReference(event.target.value)} placeholder="Nro. de operación o comprobante" /></div>
              )}
            </>
          )}

          <div><FieldLabel>Notas de revisión</FieldLabel><Textarea rows={2} value={reviewNotes} onChange={(event) => setReviewNotes(event.target.value)} /></div>
        </div>
      </Modal>

      <Modal
        open={rejectOpen}
        onClose={() => setRejectOpen(false)}
        title="Rechazar solicitud"
        footer={<div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end"><Button variant="outline" onClick={() => setRejectOpen(false)} disabled={busy}>Cancelar</Button><Button variant="danger" loading={busy} onClick={reject}>Rechazar</Button></div>}
      >
        <div className="space-y-3 p-5 sm:p-6">
          {formError && <FormError message={formError} />}
          <div><FieldLabel required>Motivo</FieldLabel><Textarea rows={3} value={rejectReason} onChange={(event) => setRejectReason(event.target.value)} /></div>
          <p className="text-xs text-slate-500 dark:text-slate-400">Las cuotas permanecerán pendientes y el comprobante se conservará.</p>
        </div>
      </Modal>
    </div>
  )
}
