import { useState } from 'react'
import { useParams } from 'react-router-dom'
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
import { RemoteCombobox } from '@/components/ui/remote-combobox'
import { MemberRemoteCombobox } from '../components/member-combobox'
import { remoteLookups } from '../remote-lookups'
import { Switch } from '@/components/ui/switch'
import { NatatoriosPageHeader } from '../components/page-header'
import { NatatoriosQueryError } from '../components/query-error'
import {
  FieldLabel,
  FormError,
  SectionTabs,
  StatusBadge,
  discountTypeLabel,
  money,
  shortDate,
} from '../components/finance-ui'
import type {
  NatatoriosDiscountType,
  NatatoriosFamilyDiscountScale,
  NatatoriosMemberDiscount,
  NatatoriosMemberLookup,
} from '@/types/natatorios'
import { BadgePercent, Pencil, Plus, Power } from 'lucide-react'

type DiscountTab = 'individual' | 'family'

interface IndividualForm {
  memberId: string
  contractId: string
  discountType: NatatoriosDiscountType
  value: string
  startDate: string
  endDate: string
  reason: string
}

const EMPTY_INDIVIDUAL: IndividualForm = {
  memberId: '',
  contractId: '',
  discountType: 'Percentage',
  value: '',
  startDate: new Date().toISOString().slice(0, 10),
  endDate: '',
  reason: '',
}

interface FamilyForm {
  minMembers: string
  percentage: string
  description: string
  isActive: boolean
}

const EMPTY_FAMILY: FamilyForm = { minMembers: '', percentage: '', description: '', isActive: true }

export function NatatoriosDiscountsPage() {
  const { companySlug } = useParams<{ companySlug: string }>()
  const slug = companySlug ?? ''
  const toast = useToast()
  const [tab, setTab] = useState<DiscountTab>('individual')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(20)

  const [individualOpen, setIndividualOpen] = useState(false)
  const [editingIndividual, setEditingIndividual] = useState<NatatoriosMemberDiscount | null>(null)
  const [individualForm, setIndividualForm] = useState<IndividualForm>(EMPTY_INDIVIDUAL)
  const [individualError, setIndividualError] = useState('')
  const [individualBusy, setIndividualBusy] = useState(false)
  const [selectedMember, setSelectedMember] = useState<NatatoriosMemberLookup | null>(null)
  const [deactivateTarget, setDeactivateTarget] = useState<NatatoriosMemberDiscount | null>(null)
  const [deactivateReason, setDeactivateReason] = useState('')
  const [deactivateBusy, setDeactivateBusy] = useState(false)

  const [familyOpen, setFamilyOpen] = useState(false)
  const [editingFamily, setEditingFamily] = useState<NatatoriosFamilyDiscountScale | null>(null)
  const [familyForm, setFamilyForm] = useState<FamilyForm>(EMPTY_FAMILY)
  const [familyError, setFamilyError] = useState('')
  const [familyBusy, setFamilyBusy] = useState(false)

  const individualsQuery = useQuery({
    queryKey: ['natatorios-member-discounts', slug, page, pageSize],
    queryFn: () => natatoriosApi.discounts.memberDiscounts(slug, { page, pageSize }),
    enabled: !!slug && tab === 'individual',
    retry: false,
  })

  const familyQuery = useQuery({
    queryKey: ['natatorios-family-discounts', slug, page, pageSize],
    queryFn: () => natatoriosApi.discounts.familyScales(slug, { page, pageSize }),
    enabled: !!slug && tab === 'family',
    retry: false,
  })

  const individuals = individualsQuery.data?.items ?? []
  const familyScales = familyQuery.data?.items ?? []
  function openCreateIndividual() {
    setEditingIndividual(null)
    setIndividualForm(EMPTY_INDIVIDUAL)
    setSelectedMember(null)
    setIndividualError('')
    setIndividualOpen(true)
  }

  function openEditIndividual(discount: NatatoriosMemberDiscount) {
    setEditingIndividual(discount)
    setIndividualForm({
      memberId: discount.memberId,
      contractId: discount.contractId,
      discountType: discount.discountType,
      value: String(discount.value),
      startDate: discount.startDate,
      endDate: discount.endDate ?? '',
      reason: discount.reason ?? '',
    })
    setSelectedMember(null)
    setIndividualError('')
    setIndividualOpen(true)
  }

  async function saveIndividual() {
    if (!individualForm.memberId || !individualForm.contractId) {
      setIndividualError('Seleccioná socio y contratación.')
      return
    }
    const value = Number(individualForm.value)
    if (!Number.isFinite(value) || value < 0) {
      setIndividualError('Ingresá un valor válido.')
      return
    }
    if (individualForm.discountType === 'Percentage' && value > 100) {
      setIndividualError('El porcentaje no puede superar 100%.')
      return
    }
    setIndividualBusy(true)
    setIndividualError('')
    try {
      if (editingIndividual) {
        await natatoriosApi.discounts.updateMemberDiscount(slug, editingIndividual.id, {
          discountType: individualForm.discountType,
          value,
          startDate: individualForm.startDate,
          endDate: individualForm.endDate || null,
          reason: individualForm.reason.trim() || null,
        })
        toast('Descuento actualizado.')
      } else {
        await natatoriosApi.discounts.createMemberDiscount(slug, {
          memberId: individualForm.memberId,
          contractId: individualForm.contractId,
          discountType: individualForm.discountType,
          value,
          startDate: individualForm.startDate,
          endDate: individualForm.endDate || null,
          reason: individualForm.reason.trim() || null,
        })
        toast('Descuento creado.')
      }
      setIndividualOpen(false)
      await individualsQuery.refetch()
    } catch (error) {
      setIndividualError(getApiError(error) || 'No se pudo guardar el descuento.')
    } finally {
      setIndividualBusy(false)
    }
  }

  async function deactivateIndividual() {
    if (!deactivateTarget) return
    setDeactivateBusy(true)
    try {
      await natatoriosApi.discounts.deactivateMemberDiscount(slug, deactivateTarget.id, deactivateReason.trim() || undefined)
      toast('Descuento desactivado.')
      setDeactivateTarget(null)
      setDeactivateReason('')
      await individualsQuery.refetch()
    } catch (error) {
      toast(getApiError(error) || 'No se pudo desactivar el descuento.', 'error')
    } finally {
      setDeactivateBusy(false)
    }
  }

  function openCreateFamily() {
    setEditingFamily(null)
    setFamilyForm(EMPTY_FAMILY)
    setFamilyError('')
    setFamilyOpen(true)
  }

  function openEditFamily(scale: NatatoriosFamilyDiscountScale) {
    setEditingFamily(scale)
    setFamilyForm({
      minMembers: String(scale.minMembers),
      percentage: String(scale.percentage),
      description: scale.description ?? '',
      isActive: scale.isActive,
    })
    setFamilyError('')
    setFamilyOpen(true)
  }

  async function saveFamily() {
    const min = Number(familyForm.minMembers)
    const percentage = Number(familyForm.percentage)
    if (!Number.isInteger(min) || min <= 0) {
      setFamilyError('La cantidad mínima de integrantes debe ser mayor a cero.')
      return
    }
    if (!Number.isFinite(percentage) || percentage < 0 || percentage > 100) {
      setFamilyError('El porcentaje debe estar entre 0 y 100.')
      return
    }
    setFamilyBusy(true)
    setFamilyError('')
    try {
      const payload = {
        minMembers: min,
        percentage,
        description: familyForm.description.trim() || null,
        isActive: familyForm.isActive,
      }
      if (editingFamily) {
        await natatoriosApi.discounts.updateFamilyScale(slug, editingFamily.id, payload)
        toast('Escala familiar actualizada.')
      } else {
        await natatoriosApi.discounts.createFamilyScale(slug, payload)
        toast('Escala familiar creada.')
      }
      setFamilyOpen(false)
      await familyQuery.refetch()
    } catch (error) {
      setFamilyError(getApiError(error) || 'No se pudo guardar la escala familiar.')
    } finally {
      setFamilyBusy(false)
    }
  }

  async function toggleFamily(scale: NatatoriosFamilyDiscountScale) {
    try {
      await natatoriosApi.discounts.setFamilyScaleStatus(slug, scale.id, !scale.isActive)
      toast(scale.isActive ? 'Escala familiar desactivada.' : 'Escala familiar activada.')
      await familyQuery.refetch()
    } catch (error) {
      toast(getApiError(error) || 'No se pudo cambiar el estado.', 'error')
    }
  }

  return (
    <div className="flex flex-col gap-4 sm:gap-5">
      <NatatoriosPageHeader
        title="Descuentos"
        description="Descuentos individuales por contratación y escalas familiares."
        actions={
          tab === 'individual' ? (
            <Button className="h-10 bg-[#3478FF] text-white hover:bg-[#2563EB]" onClick={openCreateIndividual}><Plus className="h-4 w-4" /> Nuevo descuento</Button>
          ) : (
            <Button className="h-10 bg-[#3478FF] text-white hover:bg-[#2563EB]" onClick={openCreateFamily}><Plus className="h-4 w-4" /> Nueva escala</Button>
          )
        }
      />

      <SectionTabs
        value={tab}
        onChange={(value) => { setTab(value); setPage(1) }}
        tabs={[
          { value: 'individual', label: 'Individuales', count: individuals.length },
          { value: 'family', label: 'Familiares', count: familyScales.length },
        ]}
      />

      {tab === 'individual' ? (
        individualsQuery.isError ? <NatatoriosQueryError error={individualsQuery.error} fallback="No se pudieron cargar los descuentos." onRetry={() => void individualsQuery.refetch()} /> : individualsQuery.isLoading ? <div className="flex justify-center py-16"><Spinner /></div> : individuals.length === 0 ? (
          <Card><EmptyState icon={<BadgePercent className="h-10 w-10 text-slate-400" />} title="Sin descuentos individuales" description="Podés crear un descuento temporal o permanente para una contratación." action={{ label: 'Nuevo descuento', onClick: openCreateIndividual }} actionClassName="bg-[#3478FF] text-white hover:bg-[#2563EB]" /></Card>
        ) : (
          <Card className="overflow-hidden p-0">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[840px] text-left text-sm">
                <thead className="border-b border-slate-200 text-[11px] font-semibold uppercase tracking-wide text-slate-400 dark:border-slate-800">
                  <tr><th className="px-4 py-3">Socio</th><th className="px-4 py-3">Contratación</th><th className="px-4 py-3">Tipo</th><th className="px-4 py-3">Valor</th><th className="px-4 py-3">Vigencia</th><th className="px-4 py-3">Estado</th><th className="px-4 py-3 text-right">Acciones</th></tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {individuals.map((discount) => (
                    <tr key={discount.id}>
                      <td className="px-4 py-3 text-xs text-slate-600 dark:text-slate-300">
                        {discount.memberFullName}
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-500 dark:text-slate-400">
                        {discount.planName}
                      </td>
                      <td className="px-4 py-3">{discountTypeLabel[discount.discountType]}</td>
                      <td className="px-4 py-3 font-semibold">{discount.discountType === 'Percentage' ? `${discount.value}%` : money(discount.value)}</td>
                      <td className="px-4 py-3 text-xs text-slate-500 dark:text-slate-400">{shortDate(discount.startDate)} — {shortDate(discount.endDate)}</td>
                      <td className="px-4 py-3"><StatusBadge status={discount.isActive ? 'Active' : 'Inactive'} label={discount.isActive ? 'Activo' : 'Inactivo'} /></td>
                      <td className="px-4 py-3"><div className="flex justify-end gap-1"><Button variant="ghost" size="sm" onClick={() => openEditIndividual(discount)} disabled={!discount.isActive}><Pencil className="h-4 w-4" /></Button><Button variant="ghost" size="sm" onClick={() => setDeactivateTarget(discount)} disabled={!discount.isActive}><Power className="h-4 w-4 text-rose-500" /></Button></div></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination
              page={page}
              pageSize={pageSize}
              totalCount={individualsQuery.data?.totalCount ?? 0}
              onPageChange={setPage}
              pageSizeOptions={[10, 20, 50, 100]}
              onPageSizeChange={(size) => { setPageSize(size); setPage(1) }}
              showPageNumbers
              loading={individualsQuery.isFetching}
            />
          </Card>
        )
      ) : familyQuery.isLoading ? <div className="flex justify-center py-16"><Spinner /></div> : familyScales.length === 0 ? (
        <Card><EmptyState icon={<BadgePercent className="h-10 w-10 text-slate-400" />} title="Sin escalas familiares" description="Configurá descuentos por cantidad de integrantes elegibles." action={{ label: 'Nueva escala', onClick: openCreateFamily }} actionClassName="bg-[#3478FF] text-white hover:bg-[#2563EB]" /></Card>
      ) : (
        <Card className="overflow-hidden p-0">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-left text-sm">
              <thead className="border-b border-slate-200 text-[11px] font-semibold uppercase tracking-wide text-slate-400 dark:border-slate-800">
                <tr><th className="px-4 py-3">Integrantes elegibles</th><th className="px-4 py-3">Descuento</th><th className="px-4 py-3">Descripción</th><th className="px-4 py-3">Estado</th><th className="px-4 py-3 text-right">Acciones</th></tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {familyScales.map((scale) => (
                  <tr key={scale.id}>
                    <td className="px-4 py-3 font-semibold">{scale.minMembers} o más</td>
                    <td className="px-4 py-3"><Badge variant="success">{scale.percentage}%</Badge></td>
                    <td className="px-4 py-3 text-xs text-slate-500 dark:text-slate-400">{scale.description || '-'}</td>
                    <td className="px-4 py-3"><StatusBadge status={scale.isActive ? 'Active' : 'Inactive'} label={scale.isActive ? 'Activa' : 'Inactiva'} /></td>
                    <td className="px-4 py-3"><div className="flex justify-end gap-1"><Button variant="ghost" size="sm" onClick={() => openEditFamily(scale)}><Pencil className="h-4 w-4" /></Button><Button variant="ghost" size="sm" onClick={() => toggleFamily(scale)}><Power className={`h-4 w-4 ${scale.isActive ? 'text-emerald-600' : 'text-slate-400'}`} /></Button></div></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="border-t border-slate-100 px-4 py-3 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
            El descuento familiar se calcula con integrantes activos que tengan contrataciones activas elegibles. Si coincide con un descuento individual, se aplica el más favorable salvo configuración de acumulación.
          </div>
          <Pagination
            page={page}
            pageSize={pageSize}
            totalCount={familyQuery.data?.totalCount ?? 0}
            onPageChange={setPage}
            pageSizeOptions={[10, 20, 50, 100]}
            onPageSizeChange={(size) => { setPageSize(size); setPage(1) }}
            showPageNumbers
            loading={familyQuery.isFetching}
          />
        </Card>
      )}

      <Modal
        open={individualOpen}
        onClose={() => setIndividualOpen(false)}
        title={editingIndividual ? 'Editar descuento individual' : 'Nuevo descuento individual'}
        footer={<div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end"><Button variant="outline" onClick={() => setIndividualOpen(false)} disabled={individualBusy}>Cancelar</Button><Button className="bg-[#3478FF] text-white hover:bg-[#2563EB]" loading={individualBusy} onClick={saveIndividual}>Guardar descuento</Button></div>}
      >
        <div className="space-y-3 p-5 sm:p-6">
          {individualError && <FormError message={individualError} />}
          {!editingIndividual && (
            <div>
              <FieldLabel required>Socio</FieldLabel>
              <MemberRemoteCombobox
                slug={slug}
                value={individualForm.memberId}
                selectedMember={selectedMember}
                onSelect={(member) => {
                  setSelectedMember(member ?? null)
                  setIndividualForm((current) => ({ ...current, memberId: member?.id ?? '', contractId: '' }))
                }}
              />
            </div>
          )}
          <div>
            <FieldLabel required>Contratación</FieldLabel>
            <RemoteCombobox
              value={individualForm.contractId}
              onValueChange={(value) => setIndividualForm((current) => ({ ...current, contractId: value }))}
              selectedOption={
                individualForm.contractId
                  ? {
                      value: individualForm.contractId,
                      label: editingIndividual?.planName ?? 'Contratación seleccionada',
                    }
                  : null
              }
              remoteKey={`contracts:${slug}:${individualForm.memberId}:active`}
              fetchPage={(search, page) =>
                remoteLookups.contracts(slug, search, page, {
                  memberId: individualForm.memberId || undefined,
                  status: 'Active',
                })
              }
              enabled={!!individualForm.memberId}
              placeholder="Seleccionar contratación"
              searchPlaceholder="Buscar contratación..."
              disabled={!!editingIndividual}
            />
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div><FieldLabel required>Tipo</FieldLabel><Select value={individualForm.discountType} onChange={(e) => setIndividualForm({ ...individualForm, discountType: e.target.value as NatatoriosDiscountType })}><option value="Percentage">Porcentaje</option><option value="FixedAmount">Importe fijo</option></Select></div>
            <div><FieldLabel required>Valor</FieldLabel><Input type="number" min="0" step="0.01" value={individualForm.value} onChange={(e) => setIndividualForm({ ...individualForm, value: e.target.value })} /></div>
            <div><FieldLabel>Desde</FieldLabel><DatePicker value={individualForm.startDate} onChange={(value) => setIndividualForm({ ...individualForm, startDate: value })} /></div>
            <div><FieldLabel>Hasta</FieldLabel><DatePicker value={individualForm.endDate} onChange={(value) => setIndividualForm({ ...individualForm, endDate: value })} /></div>
            <div className="sm:col-span-2"><FieldLabel>Motivo</FieldLabel><Textarea rows={2} value={individualForm.reason} onChange={(e) => setIndividualForm({ ...individualForm, reason: e.target.value })} /></div>
          </div>
        </div>
      </Modal>

      <Modal
        open={familyOpen}
        onClose={() => setFamilyOpen(false)}
        title={editingFamily ? 'Editar escala familiar' : 'Nueva escala familiar'}
        footer={<div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end"><Button variant="outline" onClick={() => setFamilyOpen(false)} disabled={familyBusy}>Cancelar</Button><Button className="bg-[#3478FF] text-white hover:bg-[#2563EB]" loading={familyBusy} onClick={saveFamily}>Guardar escala</Button></div>}
      >
        <div className="space-y-3 p-5 sm:p-6">
          {familyError && <FormError message={familyError} />}
          <div className="grid grid-cols-2 gap-3">
            <div><FieldLabel required>Integrantes mínimos</FieldLabel><Input type="number" min="1" value={familyForm.minMembers} onChange={(e) => setFamilyForm({ ...familyForm, minMembers: e.target.value })} /></div>
            <div><FieldLabel required>Porcentaje</FieldLabel><Input type="number" min="0" max="100" step="0.01" value={familyForm.percentage} onChange={(e) => setFamilyForm({ ...familyForm, percentage: e.target.value })} /></div>
          </div>
          <div><FieldLabel>Descripción</FieldLabel><Textarea rows={2} value={familyForm.description} onChange={(e) => setFamilyForm({ ...familyForm, description: e.target.value })} /></div>
          <div className="flex items-center justify-between rounded-xl border border-slate-200 px-3 py-2.5 dark:border-slate-800">
            <span className="text-sm font-semibold text-slate-700 dark:text-slate-200">Escala activa</span>
            <Switch checked={familyForm.isActive} onCheckedChange={(value) => setFamilyForm({ ...familyForm, isActive: value })} />
          </div>
        </div>
      </Modal>

      <ConfirmModal
        open={!!deactivateTarget}
        onClose={() => setDeactivateTarget(null)}
        title="Desactivar descuento"
        message="Las cuotas ya generadas conservarán el descuento aplicado. El descuento dejará de aplicarse a futuras cuotas."
        confirmText="Desactivar"
        loading={deactivateBusy}
        onConfirm={deactivateIndividual}
      />
    </div>
  )
}
