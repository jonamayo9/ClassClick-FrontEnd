import { useEffect, useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { getApiError } from '@/lib/api'
import { natatoriosApi } from '@/lib/natatorios-api'
import { useToast } from '@/components/ui/toast'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Select } from '@/components/ui/select'
import { Modal } from '@/components/ui/modal'
import { ConfirmModal } from '@/components/ui/confirm-modal'
import { Spinner } from '@/components/ui/spinner'
import { EmptyState } from '@/components/ui/empty-state'
import { Badge } from '@/components/ui/badge'
import { Pagination } from '@/components/ui/pagination'
import { DatePicker } from '@/components/ui/date-picker'
import { NatatoriosPageHeader } from '../components/page-header'
import { NatatoriosQueryError } from '../components/query-error'
import { useNatatoriosSummary } from '@/hooks/useNatatoriosSummary'
import { RemoteCombobox } from '@/components/ui/remote-combobox'
import { MemberRemoteCombobox } from '../components/member-combobox'
import { remoteLookups } from '../remote-lookups'
import {
  FieldLabel,
  FormError,
  NatatoriosKpiCard,
  StatusBadge,
  chargeStatusLabel,
  contractStatusLabel,
  discountTypeLabel,
  money,
  shortDate,
} from '../components/finance-ui'
import { NatatoriosAuditHistory } from '../components/audit-history'
import type {
  NatatoriosContract,
  NatatoriosContractDetail,
  NatatoriosContractStatus,
  NatatoriosMemberLookup,
  NatatoriosPlan,
} from '@/types/natatorios'
import { Eye, FileCheck2, Pencil, Plus, Power, Search } from 'lucide-react'

interface ContractForm {
  memberId: string
  planId: string
  startDate: string
  endDate: string
  billingDayOverride: string
  notes: string
}

const EMPTY_FORM: ContractForm = {
  memberId: '',
  planId: '',
  startDate: new Date().toISOString().slice(0, 10),
  endDate: '',
  billingDayOverride: '',
  notes: '',
}

export function NatatoriosContractsPage() {
  const { companySlug } = useParams<{ companySlug: string }>()
  const [searchParams] = useSearchParams()
  const slug = companySlug ?? ''
  const toast = useToast()

  const [searchInput, setSearchInput] = useState('')
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [memberFilter, setMemberFilter] = useState(searchParams.get('memberId') ?? '')
  const [page, setPage] = useState(1)
  const pageSize = 25
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<NatatoriosContract | null>(null)
  const [form, setForm] = useState<ContractForm>(EMPTY_FORM)
  const [formError, setFormError] = useState('')
  const [saving, setSaving] = useState(false)
  const [selectedMember, setSelectedMember] = useState<NatatoriosMemberLookup | null>(null)
  const [selectedPlan, setSelectedPlan] = useState<NatatoriosPlan | null>(null)
  const [detailId, setDetailId] = useState('')
  const [statusTarget, setStatusTarget] = useState<NatatoriosContract | null>(null)
  const [statusBusy, setStatusBusy] = useState(false)

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setSearch(searchInput)
      setPage(1)
    }, 350)
    return () => window.clearTimeout(timer)
  }, [searchInput])

  const query = useQuery({
    queryKey: ['natatorios-contracts', slug, search, statusFilter, memberFilter, page],
    queryFn: () => natatoriosApi.contracts.list(slug, { search: search || undefined, status: statusFilter || undefined, memberId: memberFilter || undefined, page, pageSize }),
    enabled: !!slug,
    placeholderData: (previous) => previous,
    retry: false,
  })

  const detailQuery = useQuery({
    queryKey: ['natatorios-contract-detail', slug, detailId],
    queryFn: () => natatoriosApi.contracts.get(slug, detailId),
    enabled: !!slug && !!detailId,
    retry: false,
  })

  const summary = useNatatoriosSummary(slug).data
  const contracts = query.data?.items ?? []
  function openCreate() {
    setEditing(null)
    setForm(EMPTY_FORM)
    setSelectedMember(null)
    setSelectedPlan(null)
    setFormError('')
    setFormOpen(true)
  }

  function openEdit(contract: NatatoriosContract) {
    setEditing(contract)
    setForm({
      memberId: contract.memberId,
      planId: contract.planId,
      startDate: contract.startDate,
      endDate: contract.endDate ?? '',
      billingDayOverride: contract.billingDayOverride ? String(contract.billingDayOverride) : '',
      notes: contract.notes ?? '',
    })
    setSelectedMember({
      id: contract.memberId,
      fullName: contract.memberFullName,
      dni: contract.memberDni,
      status: 'Active',
    })
    setFormError('')
    setFormOpen(true)
  }

  async function save() {
    if (!form.memberId) {
      setFormError('Seleccioná un socio.')
      return
    }
    if (!form.planId) {
      setFormError('Seleccioná un plan.')
      return
    }
    setSaving(true)
    setFormError('')
    try {
      if (editing) {
        await natatoriosApi.contracts.update(slug, editing.id, {
          endDate: form.endDate || null,
          billingDayOverride: form.billingDayOverride ? Number(form.billingDayOverride) : null,
          notes: form.notes.trim() || null,
        })
        toast('Contratación actualizada.')
      } else {
        await natatoriosApi.contracts.create(slug, {
          memberId: form.memberId,
          planId: form.planId,
          startDate: form.startDate,
          endDate: form.endDate || null,
          billingDayOverride: form.billingDayOverride ? Number(form.billingDayOverride) : null,
          notes: form.notes.trim() || null,
        })
        toast('Contratación creada.')
      }
      setFormOpen(false)
      await query.refetch()
    } catch (error) {
      const message = getApiError(error) || 'No se pudo guardar la contratación.'
      setFormError(message)
      if (message.toLowerCase().includes('inscripci')) toast('Faltan inscripciones obligatorias. Revisá Inscripciones.', 'error')
    } finally {
      setSaving(false)
    }
  }

  async function changeStatus() {
    if (!statusTarget) return
    const nextStatus: NatatoriosContractStatus = statusTarget.status === 'Active' ? 'Cancelled' : 'Active'
    setStatusBusy(true)
    try {
      await natatoriosApi.contracts.setStatus(
        slug,
        statusTarget.id,
        nextStatus,
        nextStatus === 'Cancelled' ? 'Cancelación administrativa.' : undefined,
        // La baja no fija una fecha arbitraria: el backend calcula una fecha de
        // fin válida (nunca anterior al inicio de la contratación).
        null,
      )
      toast(nextStatus === 'Cancelled' ? 'Contratación cancelada.' : 'Contratación reactivada.')
      setStatusTarget(null)
      await query.refetch()
    } catch (error) {
      toast(getApiError(error) || 'No se pudo cambiar el estado.', 'error')
    } finally {
      setStatusBusy(false)
    }
  }

  return (
    <div className="flex flex-col gap-4 sm:gap-5">
      <NatatoriosPageHeader
        title="Planes contratados"
        description="Vinculá socios con planes. La contratación no crea inscripciones automáticamente."
        actions={
          <Button className="h-10 bg-[#3478FF] text-white hover:bg-[#2563EB]" onClick={openCreate}>
            <Plus className="h-4 w-4" /> Nueva contratación
          </Button>
        }
      />

      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-3.5">
        <NatatoriosKpiCard icon={<FileCheck2 className="h-5 w-5" />} value={query.data?.totalCount ?? 0} label="Planes contratados" tone="blue" />
        <NatatoriosKpiCard icon={<FileCheck2 className="h-5 w-5" />} value={summary?.contractsActive ?? 0} label="Activas" tone="green" />
        <NatatoriosKpiCard icon={<FileCheck2 className="h-5 w-5" />} value={money(summary?.outstandingTotal ?? 0)} label="Saldo pendiente" tone="amber" />
      </div>

      <Card className="p-4 sm:p-5">
        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
          <div className="relative min-w-0 sm:flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <Input value={searchInput} onChange={(e) => setSearchInput(e.target.value)} placeholder="Buscar por socio o plan..." className="pl-10" />
          </div>
          <div className="sm:w-44">
            <Select value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1) }}>
              <option value="">Todos los estados</option>
              <option value="Active">Activas</option>
              <option value="Suspended">Suspendidas</option>
              <option value="Cancelled">Canceladas</option>
              <option value="Finished">Finalizadas</option>
            </Select>
          </div>
        </div>
        {memberFilter && <p className="mt-2 text-xs font-semibold text-[#3478FF]">Filtrando por socio. <button className="underline" onClick={() => setMemberFilter('')}>Quitar filtro</button></p>}
      </Card>

      {query.isError ? (
        <NatatoriosQueryError error={query.error} fallback="No se pudieron cargar las contrataciones." onRetry={() => void query.refetch()} />
      ) : query.isLoading ? (
        <div className="flex justify-center py-16"><Spinner /></div>
      ) : contracts.length === 0 ? (
        <Card>
          <EmptyState
            icon={<FileCheck2 className="h-10 w-10 text-slate-400" />}
            title="No hay contrataciones"
            description="Creá una contratación para vincular un plan a un socio."
            action={{ label: 'Nueva contratación', onClick: openCreate }}
            actionClassName="bg-[#3478FF] text-white hover:bg-[#2563EB]"
          />
        </Card>
      ) : (
        <Card className="overflow-hidden p-0">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px] text-left text-sm">
              <thead className="border-b border-slate-200 text-[11px] font-semibold uppercase tracking-wide text-slate-400 dark:border-slate-800">
                <tr>
                  <th className="px-4 py-3">Socio</th>
                  <th className="px-4 py-3">Plan</th>
                  <th className="px-4 py-3">Actividades</th>
                  <th className="px-4 py-3">Inicio</th>
                  <th className="px-4 py-3">Fin</th>
                  <th className="px-4 py-3">Importe</th>
                  <th className="px-4 py-3">Estado</th>
                  <th className="px-4 py-3 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {contracts.map((contract) => (
                  <tr key={contract.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                    <td className="px-4 py-3"><p className="font-semibold text-slate-800 dark:text-slate-100">{contract.memberFullName}</p><p className="text-xs text-slate-400">DNI {contract.memberDni}</p></td>
                    <td className="px-4 py-3">{contract.planName}</td>
                    <td className="px-4 py-3"><div className="flex flex-wrap gap-1">{contract.activities.map((activity) => <Badge key={activity.activityId} variant="info">{activity.activityName}</Badge>)}</div></td>
                    <td className="px-4 py-3 text-xs text-slate-500 dark:text-slate-400">{shortDate(contract.startDate)}</td>
                    <td className="px-4 py-3 text-xs text-slate-500 dark:text-slate-400">{shortDate(contract.endDate)}</td>
                    <td className="px-4 py-3">{money(contract.monthlyPriceSnapshot, contract.currency)}</td>
                    <td className="px-4 py-3"><StatusBadge status={contract.status} label={contractStatusLabel[contract.status]} /></td>
                    <td className="px-4 py-3">
                      <div className="flex justify-end gap-1">
                        <Button variant="ghost" size="sm" onClick={() => setDetailId(contract.id)}><Eye className="h-4 w-4" /></Button>
                        <Button variant="ghost" size="sm" onClick={() => openEdit(contract)}><Pencil className="h-4 w-4" /></Button>
                        <Button variant="ghost" size="sm" onClick={() => setStatusTarget(contract)}><Power className={`h-4 w-4 ${contract.status === 'Active' ? 'text-emerald-600' : 'text-slate-400'}`} /></Button>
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
        title={editing ? 'Editar contratación' : 'Nueva contratación'}
        description="La contratación genera obligaciones financieras, no inscripciones."
        className="sm:max-w-2xl"
        footer={
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button variant="outline" onClick={() => setFormOpen(false)} disabled={saving}>Cancelar</Button>
            <Button className="bg-[#3478FF] text-white hover:bg-[#2563EB]" loading={saving} onClick={save}>Guardar contratación</Button>
          </div>
        }
      >
        <div className="space-y-4 p-5 sm:p-6">
          {formError && <FormError message={formError} />}
          {formError.toLowerCase().includes('inscripci') && (
            <Link to={`/natatorios/${slug}/enrollments${form.memberId ? `?memberId=${form.memberId}` : ''}`} className="block">
              <Button variant="outline" size="sm">Ir a Inscripciones</Button>
            </Link>
          )}
          <div>
            <FieldLabel required>Socio</FieldLabel>
            <MemberRemoteCombobox
              slug={slug}
              value={form.memberId}
              selectedMember={selectedMember}
              onSelect={(member) => {
                setSelectedMember(member ?? null)
                setForm((current) => ({ ...current, memberId: member?.id ?? '' }))
              }}
              placeholder="Buscar socio activo..."
              disabled={!!editing}
            />
          </div>
          <div>
            <FieldLabel required>Plan</FieldLabel>
            <RemoteCombobox
              value={form.planId}
              onValueChange={(value) => {
                if (!value) setSelectedPlan(null)
                setForm((current) => ({ ...current, planId: value }))
              }}
              onSelectOption={(option) => setSelectedPlan((option?.data as NatatoriosPlan | undefined) ?? null)}
              selectedOption={
                form.planId
                  ? { value: form.planId, label: editing?.planName ?? selectedPlan?.name ?? 'Plan seleccionado', data: selectedPlan ?? undefined }
                  : null
              }
              remoteKey={`plans:${slug}:active`}
              fetchPage={(search, page) => remoteLookups.plans(slug, search, page)}
              placeholder="Seleccionar plan"
              searchPlaceholder="Buscar plan..."
              disabled={!!editing}
            />
          </div>
          {selectedPlan && (
            <div className="rounded-xl border border-slate-200 p-3 text-sm dark:border-slate-800">
              <p className="font-semibold text-slate-800 dark:text-slate-100">{selectedPlan.name}</p>
              <p className="text-xs text-slate-500 dark:text-slate-400">{selectedPlan.activities.map((activity) => activity.activityName).join(' · ')}</p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Precio mensual: {money(selectedPlan.monthlyPrice, selectedPlan.currency)}</p>
              {selectedPlan.maxActiveContractsPerMember && (
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  Máximo de contrataciones activas por socio: {selectedPlan.maxActiveContractsPerMember}
                </p>
              )}
              {selectedPlan.requiresActiveEnrollment && <p className="mt-1 text-xs text-amber-600 dark:text-amber-400">Requiere inscripciones activas en todas las actividades incluidas.</p>}
            </div>
          )}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div><FieldLabel>Fecha de inicio</FieldLabel><DatePicker value={form.startDate} onChange={(value) => setForm({ ...form, startDate: value })} disabled={!!editing} /></div>
            <div><FieldLabel>Fecha de fin</FieldLabel><DatePicker value={form.endDate} onChange={(value) => setForm({ ...form, endDate: value })} /></div>
            <div><FieldLabel>Día de vencimiento particular</FieldLabel><Input type="number" min="1" max="28" value={form.billingDayOverride} onChange={(e) => setForm({ ...form, billingDayOverride: e.target.value })} placeholder="Usar configuración" /></div>
            <div className="sm:col-span-2"><FieldLabel>Observaciones</FieldLabel><Textarea rows={2} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} /></div>
          </div>
        </div>
      </Modal>

      <Modal open={!!detailId} onClose={() => setDetailId('')} title="Detalle de contratación" className="sm:max-w-4xl">
        {detailQuery.isLoading || !detailQuery.data ? (
          <div className="flex justify-center py-16"><Spinner /></div>
        ) : (
          <ContractDetail slug={slug} detail={detailQuery.data} />
        )}
      </Modal>

      <ConfirmModal
        open={!!statusTarget}
        onClose={() => setStatusTarget(null)}
        title={statusTarget?.status === 'Active' ? 'Cancelar contratación' : 'Reactivar contratación'}
        message={
          statusTarget?.status === 'Active'
            ? 'La contratación dejará de generar nuevas cuotas. Las cuotas y pagos existentes se conservarán. Las inscripciones y horarios no se modifican.'
            : 'La contratación volverá a estar activa y podrá generar cuotas futuras.'
        }
        confirmText={statusTarget?.status === 'Active' ? 'Cancelar' : 'Reactivar'}
        variant={statusTarget?.status === 'Active' ? 'danger' : 'primary'}
        loading={statusBusy}
        onConfirm={changeStatus}
      />
    </div>
  )
}

function ContractDetail({ slug, detail }: { slug: string; detail: NatatoriosContractDetail }) {
  const contract = detail.contract
  return (
    <div className="space-y-4 p-5 sm:p-6">
      <div className="rounded-xl border border-slate-200 p-4 text-sm dark:border-slate-800">
        <div className="flex flex-wrap items-center gap-2">
          <p className="font-bold text-slate-900 dark:text-white">{contract.memberFullName}</p>
          <StatusBadge status={contract.status} label={contractStatusLabel[contract.status]} />
        </div>
        <p className="text-xs text-slate-500 dark:text-slate-400">DNI {contract.memberDni} · {contract.planName}</p>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{shortDate(contract.startDate)} — {shortDate(contract.endDate)} · {money(contract.monthlyPriceSnapshot, contract.currency)} / mes</p>
        <div className="mt-2 flex flex-wrap gap-1">{contract.activities.map((activity) => <Badge key={activity.activityId} variant="info">{activity.activityName}</Badge>)}</div>
      </div>

      <div>
        <h3 className="mb-2 text-sm font-bold text-slate-800 dark:text-slate-100">Cuotas</h3>
        {detail.charges.length === 0 ? <p className="text-sm text-slate-400">Sin cuotas.</p> : (
          <div className="space-y-2">
            {detail.charges.map((charge) => (
              <div key={charge.id} className="flex flex-col gap-1 rounded-xl border border-slate-200 p-3 text-sm sm:flex-row sm:items-center sm:justify-between dark:border-slate-800">
                <div>
                  <p className="font-semibold text-slate-800 dark:text-slate-100">{charge.periodMonth}/{charge.periodYear} · {money(charge.totalAmount)}</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">Saldo {money(charge.outstandingAmount)} · Vence {shortDate(charge.dueDate)}</p>
                </div>
                <StatusBadge status={charge.status} label={chargeStatusLabel[charge.status]} />
              </div>
            ))}
          </div>
        )}
      </div>

      <div>
        <h3 className="mb-2 text-sm font-bold text-slate-800 dark:text-slate-100">Descuentos</h3>
        {detail.discounts.length === 0 ? <p className="text-sm text-slate-400">Sin descuentos individuales.</p> : (
          <div className="space-y-2">
            {detail.discounts.map((discount) => (
              <div key={discount.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 p-3 text-sm dark:border-slate-800">
                <div>
                  <p className="font-semibold text-slate-800 dark:text-slate-100">{discountTypeLabel[discount.discountType]} · {discount.discountType === 'Percentage' ? `${discount.value}%` : money(discount.value)}</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">{shortDate(discount.startDate)} — {shortDate(discount.endDate)} · {discount.reason || 'Sin motivo'}</p>
                </div>
                <StatusBadge status={discount.isActive ? 'Active' : 'Inactive'} label={discount.isActive ? 'Activo' : 'Inactivo'} />
              </div>
            ))}
          </div>
        )}
      </div>

      <div>
        <h3 className="mb-2 text-sm font-bold text-slate-800 dark:text-slate-100">Historial</h3>
        <NatatoriosAuditHistory slug={slug} entityType="Contract" entityId={detail.contract.id} />
      </div>
    </div>
  )
}
