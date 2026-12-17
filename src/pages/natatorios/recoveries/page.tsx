import { useState } from 'react'
import { useParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { getApiError } from '@/lib/api'
import { natatoriosApi } from '@/lib/natatorios-api'
import { useToast } from '@/components/ui/toast'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { Modal } from '@/components/ui/modal'
import { Spinner } from '@/components/ui/spinner'
import { EmptyState } from '@/components/ui/empty-state'
import { Pagination } from '@/components/ui/pagination'
import { DatePicker } from '@/components/ui/date-picker'
import { ConfirmModal } from '@/components/ui/confirm-modal'
import { NatatoriosPageHeader } from '../components/page-header'
import { NatatoriosQueryError } from '../components/query-error'
import { usePermission } from '@/hooks/usePermission'
import { FieldLabel, FormError, dateTime, shortDate } from '../components/finance-ui'
import { localTodayIso } from '../lib'
import { RemoteCombobox } from '@/components/ui/remote-combobox'
import { MemberRemoteCombobox } from '../components/member-combobox'
import { remoteLookups } from '../remote-lookups'
import type {
  NatatoriosMemberLookup,
  NatatoriosRecovery,
  NatatoriosRecoveryStatus,
} from '@/types/natatorios'
import { CalendarClock, CheckCircle2, Plus, RotateCcw, XCircle } from 'lucide-react'

const STATUS_LABELS: Record<NatatoriosRecoveryStatus, string> = {
  Pending: 'Pendiente',
  Approved: 'Aprobada',
  Rejected: 'Rechazada',
  Used: 'Usada',
  Expired: 'Vencida',
  Cancelled: 'Cancelada',
}

const STATUS_TONE: Record<NatatoriosRecoveryStatus, 'warning' | 'success' | 'danger' | 'violet' | 'default' | 'info'> = {
  Pending: 'warning',
  Approved: 'success',
  Rejected: 'danger',
  Used: 'violet',
  Expired: 'default',
  Cancelled: 'default',
}

export function NatatoriosRecoveriesPage() {
  const { companySlug } = useParams<{ companySlug: string }>()
  const slug = companySlug ?? ''
  const toast = useToast()
  const canManage = usePermission('natatorios-recoveries')

  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(20)

  const [createOpen, setCreateOpen] = useState(false)
  const [selectedMember, setSelectedMember] = useState<NatatoriosMemberLookup | null>(null)
  const [enrollmentId, setEnrollmentId] = useState('')
  const [originalDate, setOriginalDate] = useState(localTodayIso())
  const [reason, setReason] = useState('')
  const [createError, setCreateError] = useState('')
  const [creating, setCreating] = useState(false)

  const [approveTarget, setApproveTarget] = useState<NatatoriosRecovery | null>(null)
  const [recoveryDate, setRecoveryDate] = useState(localTodayIso())
  const [recoveryScheduleId, setRecoveryScheduleId] = useState('')
  const [approveNotes, setApproveNotes] = useState('')
  const [approveError, setApproveError] = useState('')
  const [approving, setApproving] = useState(false)
  const [pendingAction, setPendingAction] = useState<{ recovery: NatatoriosRecovery; action: 'reject' | 'use' | 'cancel' } | null>(null)
  const [actionBusy, setActionBusy] = useState(false)

  function openCreate() {
    setSelectedMember(null)
    setEnrollmentId('')
    setOriginalDate(localTodayIso())
    setReason('')
    setCreateError('')
    setCreateOpen(true)
  }

  async function create() {
    if (!selectedMember || !enrollmentId || !reason.trim()) {
      setCreateError('Seleccioná socio, inscripción e ingresá el motivo.')
      return
    }
    setCreating(true)
    setCreateError('')
    try {
      await natatoriosApi.recoveries.create(slug, {
        memberId: selectedMember.id,
        originalEnrollmentId: enrollmentId,
        originalDate,
        reason: reason.trim(),
      })
      toast('Recuperación registrada.')
      setCreateOpen(false)
      await listQuery.refetch()
    } catch (error) {
      setCreateError(getApiError(error) || 'No se pudo registrar la recuperación.')
    } finally {
      setCreating(false)
    }
  }

  function openApprove(recovery: NatatoriosRecovery) {
    setApproveTarget(recovery)
    setRecoveryDate(localTodayIso())
    setRecoveryScheduleId('')
    setApproveNotes('')
    setApproveError('')
  }

  async function approve() {
    if (!approveTarget) return
    if (!recoveryScheduleId) {
      setApproveError('Seleccioná un horario de recuperación.')
      return
    }
    setApproving(true)
    setApproveError('')
    try {
      await natatoriosApi.recoveries.approve(slug, approveTarget.id, {
        recoveryDate,
        recoveryScheduleId,
        notes: approveNotes.trim() || undefined,
      })
      toast('Recuperación aprobada.')
      setApproveTarget(null)
      await listQuery.refetch()
    } catch (error) {
      setApproveError(getApiError(error) || 'No se pudo aprobar la recuperación.')
    } finally {
      setApproving(false)
    }
  }

  function simpleAction(recovery: NatatoriosRecovery, action: 'reject' | 'use' | 'cancel') {
    setPendingAction({ recovery, action })
  }

  async function performAction() {
    if (!pendingAction) return
    const { recovery, action } = pendingAction
    setActionBusy(true)
    try {
      if (action === 'reject') await natatoriosApi.recoveries.reject(slug, recovery.id)
      if (action === 'use') await natatoriosApi.recoveries.use(slug, recovery.id)
      if (action === 'cancel') await natatoriosApi.recoveries.cancel(slug, recovery.id)
      toast(action === 'reject' ? 'Recuperación rechazada.' : action === 'use' ? 'Recuperación usada.' : 'Recuperación cancelada.')
      setPendingAction(null)
      await listQuery.refetch()
    } catch (error) {
      toast(getApiError(error) || 'No se pudo actualizar la recuperación.', 'error')
    } finally {
      setActionBusy(false)
    }
  }

  const listQuery = useQuery({
    queryKey: ['natatorios-recoveries', slug, search, statusFilter, from, to, page, pageSize],
    queryFn: () =>
      natatoriosApi.recoveries.list(slug, {
        status: (statusFilter || undefined) as NatatoriosRecoveryStatus | undefined,
        search: search || undefined,
        from: from || undefined,
        to: to || undefined,
        page,
        pageSize,
      }),
    enabled: !!slug,
    placeholderData: (previous) => previous,
    retry: false,
  })

  const recoveries = listQuery.data?.items ?? []

  return (
    <div className="flex flex-col gap-4 sm:gap-5">
      <NatatoriosPageHeader
        title="Recuperaciones"
        description="Solicitudes de recuperación de clases, aprobación, uso y vencimiento."
        actions={
          <Button className="h-10 bg-[#3478FF] text-white hover:bg-[#2563EB]" onClick={openCreate} disabled={!canManage}>
            <Plus className="h-4 w-4" /> Nueva recuperación
          </Button>
        }
      />

      <Card className="p-4 sm:p-5">
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-5">
          <div className="lg:col-span-2">
            <FieldLabel>Buscar</FieldLabel>
            <Input value={search} onChange={(event) => { setSearch(event.target.value); setPage(1) }} placeholder="Socio o DNI..." />
          </div>
          <div>
            <FieldLabel>Estado</FieldLabel>
            <Select value={statusFilter} onChange={(event) => { setStatusFilter(event.target.value); setPage(1) }}>
              <option value="">Todos</option>
              {(Object.keys(STATUS_LABELS) as NatatoriosRecoveryStatus[]).map((status) => (
                <option key={status} value={status}>{STATUS_LABELS[status]}</option>
              ))}
            </Select>
          </div>
          <div>
            <FieldLabel>Desde</FieldLabel>
            <DatePicker value={from} onChange={(value) => { setFrom(value); setPage(1) }} />
          </div>
          <div>
            <FieldLabel>Hasta</FieldLabel>
            <DatePicker value={to} onChange={(value) => { setTo(value); setPage(1) }} />
          </div>
        </div>
      </Card>

      <Card className="overflow-hidden p-0">
        {listQuery.isError ? (
          <NatatoriosQueryError error={listQuery.error} fallback="No se pudieron cargar las recuperaciones." onRetry={() => void listQuery.refetch()} />
        ) : listQuery.isLoading ? (
          <div className="flex justify-center py-16"><Spinner /></div>
        ) : recoveries.length === 0 ? (
          <EmptyState icon={<RotateCcw className="h-10 w-10 text-slate-400" />} title="Sin recuperaciones" description="Las solicitudes de recuperación aparecerán acá." />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[980px] text-left text-sm">
                <thead className="border-b border-slate-200 text-[11px] font-semibold uppercase tracking-wide text-slate-400 dark:border-slate-800">
                  <tr>
                    <th className="px-4 py-3">Socio</th>
                    <th className="px-4 py-3">Actividad original</th>
                    <th className="px-4 py-3">Fecha original</th>
                    <th className="px-4 py-3">Recuperación</th>
                    <th className="px-4 py-3">Motivo</th>
                    <th className="px-4 py-3">Estado</th>
                    <th className="px-4 py-3 text-right">Acciones</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {recoveries.map((recovery) => (
                    <tr key={recovery.id}>
                      <td className="px-4 py-3">
                        <p className="font-semibold text-slate-800 dark:text-slate-100">{recovery.memberFullName}</p>
                        <p className="text-[11px] text-slate-400">DNI {recovery.memberDni}</p>
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-500 dark:text-slate-400">
                        {recovery.originalActivityName}
                        {recovery.originalScheduleLabel ? ` · ${recovery.originalScheduleLabel}` : ''}
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-500 dark:text-slate-400">{shortDate(recovery.originalDate)}</td>
                      <td className="px-4 py-3 text-xs text-slate-500 dark:text-slate-400">
                        {recovery.recoveryDate ? shortDate(recovery.recoveryDate) : '-'}
                        {recovery.recoveryScheduleLabel ? ` · ${recovery.recoveryScheduleLabel}` : ''}
                      </td>
                      <td className="max-w-[220px] px-4 py-3 text-xs text-slate-500 dark:text-slate-400">
                        <p className="truncate" title={recovery.reason}>{recovery.reason}</p>
                        <p className="text-[10px] text-slate-400">{dateTime(recovery.requestedAtUtc)}</p>
                      </td>
                      <td className="px-4 py-3"><Badge variant={STATUS_TONE[recovery.status]}>{STATUS_LABELS[recovery.status]}</Badge></td>
                      <td className="px-4 py-3">
                        <div className="flex flex-wrap justify-end gap-1">
                          {recovery.status === 'Pending' && canManage && (
                            <>
                              <Button variant="ghost" size="sm" onClick={() => openApprove(recovery)}>
                                <CheckCircle2 className="h-4 w-4" /> Aprobar
                              </Button>
                              <Button variant="ghost" size="sm" onClick={() => simpleAction(recovery, 'reject')}>
                                <XCircle className="h-4 w-4" /> Rechazar
                              </Button>
                            </>
                          )}
                          {recovery.status === 'Approved' && canManage && (
                            <>
                              <Button variant="ghost" size="sm" onClick={() => simpleAction(recovery, 'use')}>
                                <RotateCcw className="h-4 w-4" /> Usar
                              </Button>
                              <Button variant="ghost" size="sm" onClick={() => simpleAction(recovery, 'cancel')}>Cancelar</Button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="px-4 py-3">
              <Pagination
                page={page}
                pageSize={pageSize}
                totalCount={listQuery.data?.totalCount ?? 0}
                onPageChange={setPage}
                pageSizeOptions={[10, 20, 50, 100]}
                onPageSizeChange={(size) => { setPageSize(size); setPage(1) }}
                showPageNumbers
                loading={listQuery.isFetching}
              />
            </div>
          </>
        )}
      </Card>

      <Modal open={createOpen} onClose={() => { if (!creating) setCreateOpen(false) }} title="Nueva recuperación" description="Registrá una ausencia informada para que el socio pueda recuperar la clase.">
        <div className="space-y-3 p-5 sm:p-6">
          {createError && <FormError message={createError} />}
          <div>
            <FieldLabel>Socio *</FieldLabel>
            <MemberRemoteCombobox
              slug={slug}
              value={selectedMember?.id ?? ''}
              selectedMember={selectedMember}
              onSelect={(member) => {
                setSelectedMember(member ?? null)
                setEnrollmentId('')
              }}
              placeholder="Buscar socio por nombre o DNI..."
            />
          </div>
          <div>
            <FieldLabel>Inscripción *</FieldLabel>
            <RemoteCombobox
              value={enrollmentId}
              onValueChange={setEnrollmentId}
              remoteKey={`enrollments:${slug}:${selectedMember?.id ?? ''}:active`}
              fetchPage={(search, page) =>
                remoteLookups.enrollments(slug, search, page, {
                  memberId: selectedMember?.id,
                  status: 'Active',
                })
              }
              enabled={!!selectedMember}
              placeholder="Seleccionar inscripción"
              searchPlaceholder="Buscar inscripción..."
            />
          </div>
          <div>
            <FieldLabel>Fecha de la clase original *</FieldLabel>
            <DatePicker value={originalDate} onChange={setOriginalDate} />
          </div>
          <div>
            <FieldLabel>Motivo *</FieldLabel>
            <Textarea rows={3} value={reason} onChange={(event) => setReason(event.target.value)} placeholder="Motivo de la ausencia o solicitud..." />
          </div>
        </div>
        <div className="flex flex-col-reverse gap-2 border-t border-slate-200 px-5 py-4 dark:border-slate-800 sm:flex-row sm:justify-end">
          <Button variant="outline" onClick={() => setCreateOpen(false)} disabled={creating}>Cancelar</Button>
          <Button className="bg-[#3478FF] text-white hover:bg-[#2563EB]" loading={creating} onClick={create}>Registrar</Button>
        </div>
      </Modal>

      <Modal open={!!approveTarget} onClose={() => { if (!approving) setApproveTarget(null) }} title="Aprobar recuperación" description={approveTarget ? `${approveTarget.memberFullName} · ${approveTarget.originalActivityName}` : undefined}>
        <div className="space-y-3 p-5 sm:p-6">
          {approveError && <FormError message={approveError} />}
          <div>
            <FieldLabel>Fecha de recuperación *</FieldLabel>
            <DatePicker value={recoveryDate} onChange={setRecoveryDate} />
          </div>
          <div>
            <FieldLabel>Horario *</FieldLabel>
            <RemoteCombobox
              value={recoveryScheduleId}
              onValueChange={setRecoveryScheduleId}
              remoteKey={`schedules:${slug}:${approveTarget?.originalActivityId ?? ''}:active`}
              fetchPage={(search, page) =>
                remoteLookups.schedules(slug, search, page, {
                  activityId: approveTarget?.originalActivityId,
                  isActive: true,
                })
              }
              placeholder="Seleccionar horario"
              searchPlaceholder="Buscar horario..."
            />
          </div>
          <div>
            <FieldLabel>Notas</FieldLabel>
            <Textarea rows={2} value={approveNotes} onChange={(event) => setApproveNotes(event.target.value)} />
          </div>
          <div className="flex items-center gap-2 rounded-lg bg-slate-50 px-3 py-2 text-[11px] text-slate-500 dark:bg-slate-800/60">
            <CalendarClock className="h-4 w-4" />
            Se validará cupo, nivel, vigencia y clase cancelada al confirmar.
          </div>
        </div>
        <div className="flex flex-col-reverse gap-2 border-t border-slate-200 px-5 py-4 dark:border-slate-800 sm:flex-row sm:justify-end">
          <Button variant="outline" onClick={() => setApproveTarget(null)} disabled={approving}>Cancelar</Button>
          <Button className="bg-emerald-600 text-white hover:bg-emerald-700" loading={approving} onClick={approve}>Aprobar</Button>
        </div>
      </Modal>

      <ConfirmModal
        open={!!pendingAction}
        onClose={() => setPendingAction(null)}
        title={pendingAction?.action === 'reject' ? 'Rechazar recuperación' : pendingAction?.action === 'use' ? 'Registrar uso de recuperación' : 'Cancelar recuperación'}
        message={pendingAction?.action === 'reject'
          ? 'La recuperación quedará rechazada. Esta acción quedará auditada.'
          : pendingAction?.action === 'use'
            ? 'Se registrará el uso efectivo de la recuperación. Verificá que corresponda a la fecha y horario aprobados.'
            : 'La recuperación quedará cancelada y se liberará su cupo.'}
        confirmText={pendingAction?.action === 'reject' ? 'Rechazar' : pendingAction?.action === 'use' ? 'Registrar uso' : 'Cancelar recuperación'}
        variant={pendingAction?.action === 'reject' ? 'danger' : 'primary'}
        loading={actionBusy}
        onConfirm={performAction}
      />
    </div>
  )
}
