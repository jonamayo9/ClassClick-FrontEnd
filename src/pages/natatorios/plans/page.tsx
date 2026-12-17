import { useEffect, useState } from 'react'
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
import { RemoteMultiCombobox } from '@/components/ui/remote-combobox'
import { Switch } from '@/components/ui/switch'
import { NatatoriosPageHeader } from '../components/page-header'
import { NatatoriosQueryError } from '../components/query-error'
import { useNatatoriosSummary } from '@/hooks/useNatatoriosSummary'
import { remoteLookups } from '../remote-lookups'
import { FieldLabel, FormError, NatatoriosKpiCard, StatusBadge, money, shortDate } from '../components/finance-ui'
import type { CreateNatatoriosPlanRequest, NatatoriosPlan, NatatoriosPlanPriceHistory } from '@/types/natatorios'
import { FileCheck2, History, Layers, Pencil, Plus, Power, Receipt, TrendingUp } from 'lucide-react'

interface PlanForm {
  name: string
  description: string
  monthlyPrice: string
  currency: string
  isActive: boolean
  allowsMultipleActivities: boolean
  requiresActiveEnrollment: boolean
  isFamilyDiscountEligible: boolean
  availableFrom: string
  availableTo: string
  maxActiveContractsPerMember: string
  unlimitedClasses: boolean
  monthlyClassLimit: string
  activityIds: string[]
}

const EMPTY_FORM: PlanForm = {
  name: '',
  description: '',
  monthlyPrice: '',
  currency: 'ARS',
  isActive: true,
  allowsMultipleActivities: true,
  requiresActiveEnrollment: true,
  isFamilyDiscountEligible: true,
  availableFrom: '',
  availableTo: '',
  maxActiveContractsPerMember: '',
  unlimitedClasses: true,
  monthlyClassLimit: '',
  activityIds: [],
}

export function NatatoriosPlansPage() {
  const { companySlug } = useParams<{ companySlug: string }>()
  const slug = companySlug ?? ''
  const toast = useToast()

  const [searchInput, setSearchInput] = useState('')
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<NatatoriosPlan | null>(null)
  const [form, setForm] = useState<PlanForm>(EMPTY_FORM)
  const [formError, setFormError] = useState('')
  const [saving, setSaving] = useState(false)
  const [statusTarget, setStatusTarget] = useState<NatatoriosPlan | null>(null)
  const [statusBusy, setStatusBusy] = useState(false)
  const [priceTarget, setPriceTarget] = useState<NatatoriosPlan | null>(null)
  const [newPrice, setNewPrice] = useState('')
  const [priceReason, setPriceReason] = useState('')
  const [priceBusy, setPriceBusy] = useState(false)
  const [historyTarget, setHistoryTarget] = useState<NatatoriosPlan | null>(null)
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(20)
  const [historyPage, setHistoryPage] = useState(1)

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setSearch(searchInput)
      setPage(1)
    }, 350)
    return () => window.clearTimeout(timer)
  }, [searchInput])

  const plansQuery = useQuery({
    queryKey: ['natatorios-plans', slug, search, statusFilter, page, pageSize],
    queryFn: () =>
      natatoriosApi.plans.list(slug, {
        search: search || undefined,
        isActive: statusFilter || undefined,
        page,
        pageSize,
      }),
    enabled: !!slug,
    placeholderData: (previous) => previous,
    retry: false,
  })

  const historyQuery = useQuery({
    queryKey: ['natatorios-plan-history', slug, historyTarget?.id, historyPage],
    queryFn: () => natatoriosApi.plans.priceHistory(slug, historyTarget!.id, { page: historyPage, pageSize: 20 }),
    enabled: !!slug && !!historyTarget,
    retry: false,
  })

  const plans = plansQuery.data?.items ?? []
  const summary = useNatatoriosSummary(slug).data
  const activePlans = summary?.plansActive ?? plans.filter((plan) => plan.isActive).length
  const combinedPlans = summary?.plansCombined ?? plans.filter((plan) => plan.activities.length > 1).length
  const totalContracts = summary?.contractsActive ?? plans.reduce((sum, plan) => sum + plan.activeContractsCount, 0)
  const totalPlans = summary?.plansTotal ?? plans.length

  function openCreate() {
    setEditing(null)
    setForm(EMPTY_FORM)
    setFormError('')
    setFormOpen(true)
  }

  function openEdit(plan: NatatoriosPlan) {
    setEditing(plan)
    setForm({
      name: plan.name,
      description: plan.description ?? '',
      monthlyPrice: String(plan.monthlyPrice),
      currency: plan.currency,
      isActive: plan.isActive,
      allowsMultipleActivities: plan.allowsMultipleActivities,
      requiresActiveEnrollment: plan.requiresActiveEnrollment,
      isFamilyDiscountEligible: plan.isFamilyDiscountEligible,
      availableFrom: plan.availableFrom ?? '',
      availableTo: plan.availableTo ?? '',
      maxActiveContractsPerMember: plan.maxActiveContractsPerMember ? String(plan.maxActiveContractsPerMember) : '',
      unlimitedClasses: plan.unlimitedClasses ?? true,
      monthlyClassLimit: plan.monthlyClassLimit != null ? String(plan.monthlyClassLimit) : '',
      activityIds: plan.activities.map((activity) => activity.activityId),
    })
    setFormError('')
    setFormOpen(true)
  }

  async function save() {
    if (!form.name.trim()) {
      setFormError('El nombre es obligatorio.')
      return
    }
    if (form.activityIds.length === 0) {
      setFormError('Seleccioná al menos una actividad.')
      return
    }
    const price = Number(form.monthlyPrice)
    if (!Number.isFinite(price) || price < 0) {
      setFormError('El precio mensual debe ser un número mayor o igual a cero.')
      return
    }
    if (!form.unlimitedClasses) {
      const limit = Number(form.monthlyClassLimit)
      if (!Number.isFinite(limit) || limit < 1) {
        setFormError('Indicá el límite mensual de clases o marcá "Ilimitadas".')
        return
      }
    }

    const payload: CreateNatatoriosPlanRequest = {
      name: form.name.trim(),
      description: form.description.trim() || null,
      monthlyPrice: price,
      currency: form.currency.trim().toUpperCase() || 'ARS',
      isActive: form.isActive,
      allowsMultipleActivities: form.allowsMultipleActivities,
      requiresActiveEnrollment: form.requiresActiveEnrollment,
      isFamilyDiscountEligible: form.isFamilyDiscountEligible,
      availableFrom: form.availableFrom || null,
      availableTo: form.availableTo || null,
      maxActiveContractsPerMember: form.maxActiveContractsPerMember ? Number(form.maxActiveContractsPerMember) : null,
      unlimitedClasses: form.unlimitedClasses,
      monthlyClassLimit: form.unlimitedClasses ? null : Number(form.monthlyClassLimit) || null,
      activityIds: form.activityIds,
    }

    setSaving(true)
    setFormError('')
    try {
      if (editing) {
        await natatoriosApi.plans.update(slug, editing.id, payload)
        toast('Plan actualizado.')
      } else {
        await natatoriosApi.plans.create(slug, payload)
        toast('Plan creado.')
      }
      setFormOpen(false)
      await plansQuery.refetch()
    } catch (error) {
      setFormError(getApiError(error) || 'No se pudo guardar el plan.')
    } finally {
      setSaving(false)
    }
  }

  async function changeStatus() {
    if (!statusTarget) return
    setStatusBusy(true)
    try {
      await natatoriosApi.plans.setStatus(slug, statusTarget.id, !statusTarget.isActive)
      toast(statusTarget.isActive ? 'Plan desactivado.' : 'Plan activado.')
      setStatusTarget(null)
      await plansQuery.refetch()
    } catch (error) {
      toast(getApiError(error) || 'No se pudo cambiar el estado.', 'error')
    } finally {
      setStatusBusy(false)
    }
  }

  async function changePrice() {
    if (!priceTarget) return
    const price = Number(newPrice)
    if (!Number.isFinite(price) || price < 0) {
      toast('Ingresá un precio válido.', 'error')
      return
    }
    setPriceBusy(true)
    try {
      await natatoriosApi.plans.changePrice(slug, priceTarget.id, price, priceReason.trim() || undefined)
      toast('Precio actualizado para futuras cuotas.')
      setPriceTarget(null)
      setNewPrice('')
      setPriceReason('')
      await plansQuery.refetch()
    } catch (error) {
      toast(getApiError(error) || 'No se pudo cambiar el precio.', 'error')
    } finally {
      setPriceBusy(false)
    }
  }

  return (
    <div className="flex flex-col gap-4 sm:gap-5">
      <NatatoriosPageHeader
        title="Planes"
        description="Planes individuales y combinados con precio mensual único."
        actions={
          <Button className="h-10 bg-[#3478FF] text-white hover:bg-[#2563EB]" onClick={openCreate}>
            <Plus className="h-4 w-4" /> Nuevo plan
          </Button>
        }
      />

      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 sm:gap-3.5">
        <NatatoriosKpiCard icon={<Layers className="h-5 w-5" />} value={totalPlans} label="Planes" tone="blue" />
        <NatatoriosKpiCard icon={<Power className="h-5 w-5" />} value={activePlans} label="Activos" tone="green" />
        <NatatoriosKpiCard icon={<Receipt className="h-5 w-5" />} value={combinedPlans} label="Combinados" tone="violet" />
        <NatatoriosKpiCard icon={<FileCheck2 className="h-5 w-5" />} value={totalContracts} label="Planes contratados activos" tone="amber" />
      </div>

      <Card className="p-4 sm:p-5">
        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
          <Input value={searchInput} onChange={(e) => setSearchInput(e.target.value)} placeholder="Buscar plan..." className="sm:flex-1" />
          <div className="sm:w-44">
            <Select value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1) }}>
              <option value="">Todos los estados</option>
              <option value="true">Activos</option>
              <option value="false">Inactivos</option>
            </Select>
          </div>
        </div>
      </Card>

      {plansQuery.isError ? (
        <NatatoriosQueryError error={plansQuery.error} fallback="No se pudieron cargar los planes." onRetry={() => void plansQuery.refetch()} />
      ) : plansQuery.isLoading ? (
        <div className="flex justify-center py-16"><Spinner /></div>
      ) : plans.length === 0 ? (
        <Card>
          <EmptyState
            icon={<Layers className="h-10 w-10 text-slate-400" />}
            title="No hay planes"
            description="Creá un plan individual o combinado para comenzar a contratar actividades."
            action={{ label: 'Nuevo plan', onClick: openCreate }}
            actionClassName="bg-[#3478FF] text-white hover:bg-[#2563EB]"
          />
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
          {plans.map((plan) => (
            <Card key={plan.id} className="p-4 sm:p-5">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-base font-bold text-slate-900 dark:text-white">{plan.name}</h3>
                    <StatusBadge status={plan.isActive ? 'Active' : 'Inactive'} label={plan.isActive ? 'Activo' : 'Inactivo'} />
                    <Badge variant={plan.activities.length > 1 ? 'violet' : 'info'}>
                      {plan.activities.length > 1 ? 'Combinado' : 'Individual'}
                    </Badge>
                  </div>
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{plan.description || 'Sin descripción'}</p>
                </div>
                <p className="shrink-0 text-right text-lg font-bold text-slate-900 dark:text-white">{money(plan.monthlyPrice, plan.currency)}<span className="block text-[10px] font-medium text-slate-400">por mes</span></p>
              </div>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {plan.activities.map((activity) => (
                  <span key={activity.activityId} className="rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                    {activity.activityName}
                  </span>
                ))}
              </div>
              <div className="mt-3 flex flex-wrap gap-2 text-[11px] text-slate-500">
                <span>{plan.activeContractsCount} contratación(es)</span>
                {plan.availableFrom && <span>Desde {shortDate(plan.availableFrom)}</span>}
                {plan.availableTo && <span>Hasta {shortDate(plan.availableTo)}</span>}
              </div>
              <div className="mt-4 flex flex-wrap justify-end gap-1">
                <Button variant="ghost" size="sm" onClick={() => { setHistoryPage(1); setHistoryTarget(plan) }}><History className="h-4 w-4" /> Historial</Button>
                <Button variant="ghost" size="sm" onClick={() => { setPriceTarget(plan); setNewPrice(String(plan.monthlyPrice)) }}><TrendingUp className="h-4 w-4" /> Precio</Button>
                <Button variant="ghost" size="sm" onClick={() => openEdit(plan)}><Pencil className="h-4 w-4" /></Button>
                <Button variant="ghost" size="sm" onClick={() => setStatusTarget(plan)}><Power className={`h-4 w-4 ${plan.isActive ? 'text-emerald-600' : 'text-slate-400'}`} /></Button>
              </div>
            </Card>
          ))}
        </div>
      )}
      <Pagination
        page={page}
        pageSize={pageSize}
        totalCount={plansQuery.data?.totalCount ?? 0}
        onPageChange={setPage}
        pageSizeOptions={[10, 20, 50, 100]}
        onPageSizeChange={(size) => { setPageSize(size); setPage(1) }}
        showPageNumbers
        loading={plansQuery.isFetching}
      />

      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editing ? 'Editar plan' : 'Nuevo plan'}
        description="El precio mensual es único para todas las actividades incluidas."
        className="sm:max-w-3xl"
        footer={
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button variant="outline" onClick={() => setFormOpen(false)} disabled={saving}>Cancelar</Button>
            <Button className="bg-[#3478FF] text-white hover:bg-[#2563EB]" loading={saving} onClick={save}>Guardar plan</Button>
          </div>
        }
      >
        <div className="space-y-4 p-5 sm:p-6">
          {formError && <FormError message={formError} />}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="sm:col-span-2"><FieldLabel required>Nombre</FieldLabel><Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
            <div className="sm:col-span-2"><FieldLabel>Descripción</FieldLabel><Textarea rows={2} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></div>
            <div>
              <FieldLabel required>Precio mensual</FieldLabel>
              <Input type="number" min="0" step="0.01" value={form.monthlyPrice} onChange={(e) => setForm({ ...form, monthlyPrice: e.target.value })} disabled={!!editing} />
              {editing && <p className="mt-1 text-[11px] text-slate-500">Para modificar el precio usá la acción “Precio” y su historial.</p>}
            </div>
            <div><FieldLabel>Moneda</FieldLabel><Input value={form.currency} maxLength={3} onChange={(e) => setForm({ ...form, currency: e.target.value })} /></div>
            <div><FieldLabel>Disponible desde</FieldLabel><DatePicker value={form.availableFrom} onChange={(value) => setForm({ ...form, availableFrom: value })} /></div>
            <div><FieldLabel>Disponible hasta</FieldLabel><DatePicker value={form.availableTo} onChange={(value) => setForm({ ...form, availableTo: value })} /></div>
            <div>
              <FieldLabel>Clases por mes</FieldLabel>
              <label className="flex h-10 items-center gap-2 text-sm text-slate-700 dark:text-slate-200">
                <input
                  type="checkbox"
                  className="h-4 w-4 rounded border-slate-300"
                  checked={form.unlimitedClasses}
                  onChange={(event) => setForm({ ...form, unlimitedClasses: event.target.checked })}
                />
                Ilimitadas
              </label>
            </div>
            <div>
              <FieldLabel>Límite mensual</FieldLabel>
              <Input
                type="number"
                min={1}
                value={form.monthlyClassLimit}
                disabled={form.unlimitedClasses}
                placeholder="Ej.: 12"
                onChange={(event) => setForm({ ...form, monthlyClassLimit: event.target.value })}
              />
              {!form.unlimitedClasses && <p className="mt-1 text-[11px] text-slate-500">Obligatorio para planes limitados.</p>}
            </div>
            <div><FieldLabel>Máx. contrataciones activas por socio</FieldLabel><Input type="number" min="1" value={form.maxActiveContractsPerMember} onChange={(e) => setForm({ ...form, maxActiveContractsPerMember: e.target.value })} placeholder="Sin límite" /></div>
          </div>
          <div>
            <FieldLabel required>Actividades incluidas</FieldLabel>
            <RemoteMultiCombobox
              values={form.activityIds}
              onValuesChange={(values) => setForm({ ...form, activityIds: values })}
              selectedOptions={(editing?.activities ?? []).map((activity) => ({
                value: activity.activityId,
                label: activity.activityName,
              }))}
              remoteKey={`activities:${slug}:active`}
              fetchPage={(search, page) => remoteLookups.activities(slug, search, page, { isActive: true })}
              placeholder="Seleccionar actividades..."
              searchPlaceholder="Buscar actividad..."
            />
          </div>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <ToggleRow label="Plan activo" description="Disponible para nuevas contrataciones." checked={form.isActive} onChange={(value) => setForm({ ...form, isActive: value })} />
            <ToggleRow label="Permite varias actividades" description="Habilita planes combinados." checked={form.allowsMultipleActivities} onChange={(value) => setForm({ ...form, allowsMultipleActivities: value })} />
            <ToggleRow label="Exigir inscripciones activas" description="Valida que el socio esté inscripto en las actividades incluidas." checked={form.requiresActiveEnrollment} onChange={(value) => setForm({ ...form, requiresActiveEnrollment: value })} />
            <ToggleRow label="Elegible para descuento familiar" description="Participa de escalas familiares." checked={form.isFamilyDiscountEligible} onChange={(value) => setForm({ ...form, isFamilyDiscountEligible: value })} />
          </div>
        </div>
      </Modal>

      <Modal open={!!historyTarget} onClose={() => setHistoryTarget(null)} title="Historial de precios" description={historyTarget?.name}>
        {historyQuery.isLoading ? (
          <div className="flex justify-center py-12"><Spinner /></div>
        ) : (historyQuery.data?.items.length ?? 0) === 0 ? (
          <p className="p-6 text-sm text-slate-400">Sin cambios de precio registrados.</p>
        ) : (
          <div className="divide-y divide-slate-100 p-5 dark:divide-slate-800">
            {historyQuery.data?.items.map((entry: NatatoriosPlanPriceHistory, index) => (
              <div key={`${entry.createdAtUtc}-${index}`} className="flex flex-col gap-1 py-2 text-sm sm:flex-row sm:justify-between">
                <div>
                  <p className="font-semibold text-slate-800 dark:text-slate-100">{money(entry.previousPrice)} → {money(entry.newPrice)}</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">{entry.reason || 'Sin motivo indicado'}</p>
                </div>
                <div className="text-xs text-slate-400">
                  <p>{shortDate(entry.effectiveFromDate)}</p>
                  {entry.createdByUserName && <p>{entry.createdByUserName}</p>}
                </div>
              </div>
            ))}
            <Pagination
              page={historyPage}
              pageSize={20}
              totalCount={historyQuery.data?.totalCount ?? 0}
              onPageChange={setHistoryPage}
              loading={historyQuery.isFetching}
            />
          </div>
        )}
      </Modal>

      <Modal
        open={!!priceTarget}
        onClose={() => setPriceTarget(null)}
        title="Cambiar precio mensual"
        description="El nuevo precio se aplicará a futuras cuotas. Las cuotas ya generadas conservarán su importe."
        footer={
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button variant="outline" onClick={() => setPriceTarget(null)} disabled={priceBusy}>Cancelar</Button>
            <Button className="bg-[#3478FF] text-white hover:bg-[#2563EB]" loading={priceBusy} onClick={changePrice}>Guardar precio</Button>
          </div>
        }
      >
        <div className="space-y-3 p-5 sm:p-6">
          <div><FieldLabel required>Nuevo precio</FieldLabel><Input type="number" min="0" step="0.01" value={newPrice} onChange={(e) => setNewPrice(e.target.value)} /></div>
          <div><FieldLabel>Motivo</FieldLabel><Input value={priceReason} onChange={(e) => setPriceReason(e.target.value)} placeholder="Ajuste anual..." /></div>
          <p className="rounded-xl bg-amber-50 p-3 text-xs text-amber-700 dark:bg-amber-950/30 dark:text-amber-300">No se permite programar precios a futuro en esta etapa.</p>
        </div>
      </Modal>

      <ConfirmModal
        open={!!statusTarget}
        onClose={() => setStatusTarget(null)}
        title={statusTarget?.isActive ? 'Desactivar plan' : 'Activar plan'}
        message={
          statusTarget?.isActive
            ? 'No se podrán crear nuevas contrataciones con este plan. Las contrataciones existentes y sus cuotas continuarán sin cambios.'
            : 'El plan volverá a estar disponible para nuevas contrataciones.'
        }
        confirmText={statusTarget?.isActive ? 'Desactivar' : 'Activar'}
        variant={statusTarget?.isActive ? 'danger' : 'primary'}
        loading={statusBusy}
        onConfirm={changeStatus}
      />
    </div>
  )
}

function ToggleRow({ label, description, checked, onChange }: { label: string; description: string; checked: boolean; onChange: (value: boolean) => void }) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 px-3 py-2.5 dark:border-slate-800">
      <div>
        <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">{label}</p>
        <p className="text-xs text-slate-500 dark:text-slate-400">{description}</p>
      </div>
      <Switch checked={checked} onCheckedChange={onChange} />
    </div>
  )
}
