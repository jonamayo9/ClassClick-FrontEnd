import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  AlertCircle,
  CalendarClock,
  Eye,
  Pencil,
  Plus,
  TrendingUp,
  Users,
  XCircle,
} from 'lucide-react'
import { ToastProvider, useToast } from '@/components/ui/toast'
import { Card } from '@/components/ui/card'
import { FilterBar } from '@/components/ui/filter-bar'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select } from '@/components/ui/select'
import { Modal } from '@/components/ui/modal'
import { Badge } from '@/components/ui/badge'
import { ConfirmModal } from '@/components/ui/confirm-modal'
import { EmptyState } from '@/components/ui/empty-state'
import { TableSkeleton } from '@/components/ui/skeleton'
import { apiService, getApiError } from '@/lib/api'

interface Company { id: string; name: string; isActive: boolean }

const PRICE_INCREASE_COMPONENT = { FixedAmount: 1, Percentage: 2 } as const
const SCHEDULE_STATUS = { Scheduled: 1, Applied: 2, Cancelled: 3, Failed: 4 } as const

interface PriceIncreaseTarget {
  targetId: string
  companyId: string | null
  companyName: string
  billingMode: number
  status: number
  appliedAtUtc: string | null
  errorMessage: string | null
}

interface PriceIncrease {
  id: string
  effectiveAtUtc: string
  status: number
  baseIncreaseType: number
  baseIncreaseValue: number
  extraIncreaseType: number
  extraIncreaseValue: number
  createdByUserId: string | null
  createdAtUtc: string
  appliedAtUtc: string | null
  cancelledAtUtc: string | null
  errorMessage: string | null
  targetCompanyCount: number
  targets: PriceIncreaseTarget[]
}

interface HistoryItem {
  id: string
  companyId: string | null
  companyName: string
  billingMode: number
  effectiveAtUtc: string
  appliedAtUtc: string
  previousBasePrice: number
  newBasePrice: number
  baseIncreaseType: number
  baseIncreaseValue: number
  previousExtraUserPrice: number
  newExtraUserPrice: number
  extraIncreaseType: number
  extraIncreaseValue: number
  status: number
  note: string | null
}

interface PreviewCompany {
  companyId: string
  companyName: string
  billingMode: number
  currentBasePrice: number
  estimatedNewBasePrice: number
  currentExtraUserPrice: number
  estimatedNewExtraUserPrice: number
  extraNote: string | null
}

interface PreviewResult {
  anyPercentage: boolean
  companies: PreviewCompany[]
}

const FMT = new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'ARS', maximumFractionDigits: 0 })
const NUM = new Intl.NumberFormat('es-AR', { maximumFractionDigits: 2 })

// Fecha + hora en horario LOCAL del usuario (el backend guarda UTC).
function fmtDateTime(value: string | null | undefined) {
  if (!value) return '-'
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) return value
  return d.toLocaleString('es-AR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

function fmtCount(n: number) {
  return `${n} empresa${n === 1 ? '' : 's'}`
}

function toLocalInputValue(value: string) {
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) return ''
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}

// El backend serializa los enums como STRING (JsonStringEnumConverter); se aceptan también números.
function componentLabel(type: string | number, value: number) {
  const s = String(type)
  const isPercent = s === 'Percentage' || s === String(PRICE_INCREASE_COMPONENT.Percentage)
  return isPercent ? `+${NUM.format(value)}%` : `+${FMT.format(value)}`
}

function billingModeLabel(mode: string | number) {
  const s = String(mode)
  return s === 'UsageBased' || s === String(2) ? 'Usage' : 'Fijo'
}

const STATUS_VARIANT: Record<string, 'success' | 'warning' | 'danger' | 'info' | 'default'> = {
  Scheduled: 'warning',
  Applied: 'success',
  Cancelled: 'default',
  Failed: 'danger',
  '1': 'warning',
  '2': 'success',
  '3': 'default',
  '4': 'danger',
}

const STATUS_LABEL: Record<string, string> = {
  Scheduled: 'Pendiente',
  Applied: 'Aplicado',
  Cancelled: 'Cancelado',
  Failed: 'Error',
  '1': 'Pendiente',
  '2': 'Aplicado',
  '3': 'Cancelado',
  '4': 'Error',
}

const TARGET_STATUS_LABEL: Record<string, string> = {
  Pending: 'Pendiente',
  Applied: 'Aplicado',
  Skipped: 'Omitida',
  Failed: 'Error',
  '1': 'Pendiente',
  '2': 'Aplicado',
  '3': 'Omitida',
  '4': 'Error',
}

function scheduleStatusVariant(status: string | number) {
  return STATUS_VARIANT[String(status)] ?? 'default'
}

function scheduleStatusLabel(status: string | number) {
  return STATUS_LABEL[String(status)] ?? '—'
}

function targetStatusLabel(status: string | number) {
  return TARGET_STATUS_LABEL[String(status)] ?? String(status)
}

function PriceIncreasesInner() {
  const toast = useToast()
  const qc = useQueryClient()

  const { data: companies = [] } = useQuery({
    queryKey: ['superadmin-companies'],
    queryFn: () => apiService.get<Company[]>('/api/superadmin/companies'),
  })

  const [statusFilter, setStatusFilter] = useState('')
  const { data: schedules = [], isLoading, isError, error, refetch } = useQuery({
    queryKey: ['superadmin-price-increases', statusFilter],
    queryFn: () =>
      apiService.get<PriceIncrease[]>('/api/superadmin/price-increases' + (statusFilter ? `?status=${statusFilter}` : '')),
    // Mientras exista al menos una programación Pendiente, refresca cada 30s para
    // reflejar el "Aplicado" cuando el job la ejecute (sin hacer polling innecesario).
    refetchInterval: (query) => {
      const data = query.state.data as PriceIncrease[] | undefined
      const hasPending = (data ?? []).some((s) => String(s.status) === 'Scheduled' || String(s.status) === '1')
      return hasPending ? 30_000 : false
    },
  })

  const [editor, setEditor] = useState<PriceIncrease | 'new' | null>(null)
  const [detail, setDetail] = useState<PriceIncrease | null>(null)
  const [cancelTarget, setCancelTarget] = useState<PriceIncrease | null>(null)
  const [preview, setPreview] = useState<PreviewResult | null>(null)
  const [previewLoading, setPreviewLoading] = useState(false)

  const [form, setForm] = useState({
    effectiveAtUtc: '',
    allCompanies: true,
    companyIds: [] as string[],
    baseType: PRICE_INCREASE_COMPONENT.Percentage as number,
    baseValue: '',
    extraType: PRICE_INCREASE_COMPONENT.Percentage as number,
    extraValue: '',
  })

  function openCreate() {
    setForm({
      effectiveAtUtc: new Date().toISOString().slice(0, 16),
      allCompanies: true,
      companyIds: [],
      baseType: PRICE_INCREASE_COMPONENT.Percentage,
      baseValue: '10',
      extraType: PRICE_INCREASE_COMPONENT.Percentage,
      extraValue: '10',
    })
    setPreview(null)
    setEditor('new')
  }

  function openEdit(item: PriceIncrease) {
    setForm({
      effectiveAtUtc: toLocalInputValue(item.effectiveAtUtc),
      allCompanies: false,
      companyIds: item.targets.map((t) => t.companyId).filter((x): x is string => !!x),
      baseType: item.baseIncreaseType,
      baseValue: String(item.baseIncreaseValue),
      extraType: item.extraIncreaseType,
      extraValue: String(item.extraIncreaseValue),
    })
    setPreview(null)
    setEditor(item)
  }

  function toggleCompany(id: string) {
    setForm((prev) => ({
      ...prev,
      companyIds: prev.companyIds.includes(id) ? prev.companyIds.filter((x) => x !== id) : [...prev.companyIds, id],
    }))
  }

  async function loadPreview() {
    const body = {
      effectiveAtUtc: new Date(form.effectiveAtUtc).toISOString(),
      allCompanies: form.allCompanies,
      companyIds: form.companyIds,
      baseIncreaseType: form.baseType,
      baseIncreaseValue: Number(form.baseValue || 0),
      extraIncreaseType: form.extraType,
      extraIncreaseValue: Number(form.extraValue || 0),
    }
    setPreviewLoading(true)
    try {
      const res = await apiService.post<PreviewResult>('/api/superadmin/price-increases/preview', body)
      setPreview(res)
    } catch (err) {
      toast(getApiError(err), 'error')
    } finally {
      setPreviewLoading(false)
    }
  }

  const saveMutation = useMutation({
    mutationFn: () => {
      const body = {
        effectiveAtUtc: new Date(form.effectiveAtUtc).toISOString(),
        allCompanies: form.allCompanies,
        companyIds: form.companyIds,
        baseIncreaseType: form.baseType,
        baseIncreaseValue: Number(form.baseValue || 0),
        extraIncreaseType: form.extraType,
        extraIncreaseValue: Number(form.extraValue || 0),
      }
      if (editor === 'new') return apiService.post('/api/superadmin/price-increases', body)
      return apiService.put(`/api/superadmin/price-increases/${(editor as PriceIncrease).id}`, body)
    },
    onSuccess: () => {
      toast(editor === 'new' ? 'Aumento programado.' : 'Aumento actualizado.')
      setEditor(null)
      setPreview(null)
      qc.invalidateQueries({ queryKey: ['superadmin-price-increases'] })
    },
    onError: (err) => toast(getApiError(err), 'error'),
  })

  const cancelMutation = useMutation({
    mutationFn: () => apiService.post(`/api/superadmin/price-increases/${cancelTarget!.id}/cancel`),
    onSuccess: () => {
      toast('Programación cancelada.')
      setCancelTarget(null)
      qc.invalidateQueries({ queryKey: ['superadmin-price-increases'] })
    },
    onError: (err) => toast(getApiError(err), 'error'),
  })

  const baseValue = Number(form.baseValue || 0)
  const extraValue = Number(form.extraValue || 0)
  const canSave = form.effectiveAtUtc && baseValue >= 0 && extraValue >= 0 && (!form.allCompanies ? form.companyIds.length > 0 : true)

  function closeEditor() {
    if (!saveMutation.isPending) setEditor(null)
  }

  return (
    <div className="space-y-5 pb-8">
      <header className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-slate-800 to-slate-900 p-5 text-white shadow-sm sm:p-6">
        <div aria-hidden="true" className="pointer-events-none absolute -right-10 -top-10 h-40 w-40 rounded-full bg-blue-500/20 blur-3xl" />
        <div aria-hidden="true" className="pointer-events-none absolute -bottom-12 left-1/3 h-36 w-36 rounded-full bg-violet-500/10 blur-3xl" />
        <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-slate-400">SuperAdmin · Facturación</p>
            <h1 className="mt-1 text-xl font-black sm:text-2xl">Aumentos programados</h1>
            <p className="mt-1 text-sm text-slate-400">Aumentos de precios ClassClick → Empresas aplicados automáticamente.</p>
          </div>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={openCreate}
            className="w-full shrink-0 sm:w-auto"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Programar aumento
          </Button>
        </div>
      </header>

      <FilterBar>
        <label className="min-w-[180px] flex-1 space-y-1 text-xs font-semibold text-slate-500 sm:max-w-xs dark:text-slate-400">
          <span>Estado</span>
          <Select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="w-full"
            aria-label="Filtrar programaciones por estado"
          >
            <option value="">Todos</option>
            <option value={String(SCHEDULE_STATUS.Scheduled)}>Programados</option>
            <option value={String(SCHEDULE_STATUS.Applied)}>Aplicados</option>
            <option value={String(SCHEDULE_STATUS.Cancelled)}>Cancelados</option>
            <option value={String(SCHEDULE_STATUS.Failed)}>Con errores</option>
          </Select>
        </label>
      </FilterBar>

      {isLoading ? (
        <Card className="p-0">
          <TableSkeleton rows={6} />
        </Card>
      ) : isError ? (
        <Card className="space-y-3 p-5 sm:p-6">
          <div className="flex items-start gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-red-50 text-red-600 dark:bg-red-900/30 dark:text-red-400">
              <AlertCircle className="h-4 w-4" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-red-600 dark:text-red-400">No se pudieron cargar las programaciones.</p>
              <p className="mt-1 break-words text-xs text-slate-500 dark:text-slate-400">{getApiError(error)}</p>
            </div>
          </div>
          <Button type="button" variant="outline" size="sm" onClick={() => void refetch()}>
            Reintentar
          </Button>
        </Card>
      ) : schedules.length === 0 ? (
        <Card className="p-2 sm:p-4">
          <EmptyState
            icon={<CalendarClock className="h-10 w-10 text-slate-400" aria-hidden="true" />}
            title="Sin programaciones"
            description="Programá un aumento futuro de precios para las empresas."
            action={{ label: 'Programar aumento', onClick: openCreate }}
          />
        </Card>
      ) : (
        <div role="list" className="grid gap-3 lg:grid-cols-2">
          {schedules.map((item) => {
            const isScheduled = String(item.status) === 'Scheduled' || String(item.status) === String(SCHEDULE_STATUS.Scheduled)
            const effectiveLabel = fmtDateTime(item.effectiveAtUtc)
            return (
              <Card key={item.id} role="listitem" className="flex h-full flex-col gap-3 p-4 sm:p-5">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="flex items-start gap-2 text-sm font-bold text-slate-900 dark:text-white">
                      <CalendarClock className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
                      <span className="break-words">Efectiva: {effectiveLabel}</span>
                    </p>
                    <p className="mt-1 text-xs text-slate-400">
                      Creada: {fmtDateTime(item.createdAtUtc)} · {fmtCount(item.targetCompanyCount)}
                    </p>
                  </div>
                  <Badge variant={scheduleStatusVariant(item.status)} className="shrink-0">
                    {scheduleStatusLabel(item.status)}
                  </Badge>
                </div>

                <dl className="grid gap-2 sm:grid-cols-2">
                  <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-3 dark:border-slate-800 dark:bg-slate-800/40">
                    <dt className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">Base</dt>
                    <dd className="mt-0.5 text-sm font-bold text-slate-900 dark:text-white">
                      {componentLabel(item.baseIncreaseType, item.baseIncreaseValue)}
                    </dd>
                  </div>
                  <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-3 dark:border-slate-800 dark:bg-slate-800/40">
                    <dt className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                      Extra por alumno
                    </dt>
                    <dd className="mt-0.5 text-sm font-bold text-slate-900 dark:text-white">
                      {componentLabel(item.extraIncreaseType, item.extraIncreaseValue)}
                    </dd>
                  </div>
                </dl>

                {item.errorMessage && (
                  <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-300">
                    <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <p className="min-w-0 break-words">{item.errorMessage}</p>
                  </div>
                )}

                <div className="mt-auto flex flex-wrap gap-2 pt-1">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setDetail(item)}
                    aria-label={`Ver detalle del aumento efectivo ${effectiveLabel}`}
                    className="flex-1 sm:flex-none"
                  >
                    <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                    Ver
                  </Button>
                  {isScheduled && (
                    <>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => openEdit(item)}
                        aria-label={`Editar aumento efectivo ${effectiveLabel}`}
                        className="flex-1 sm:flex-none"
                      >
                        <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                        Editar
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="danger"
                        onClick={() => setCancelTarget(item)}
                        aria-label={`Cancelar aumento efectivo ${effectiveLabel}`}
                        className="flex-1 sm:flex-none"
                      >
                        <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                        Cancelar
                      </Button>
                    </>
                  )}
                </div>
              </Card>
            )
          })}
        </div>
      )}

      {editor && (
        <Modal
          open
          onClose={closeEditor}
          title={editor === 'new' ? 'Programar aumento' : 'Editar aumento'}
          description="Definí la vigencia, las empresas y los componentes del aumento."
          className="sm:max-w-2xl"
          footer={
            <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <Button type="button" variant="outline" size="sm" onClick={closeEditor} disabled={saveMutation.isPending}>
                Cancelar
              </Button>
              <Button
                type="button"
                size="sm"
                loading={saveMutation.isPending}
                disabled={!canSave}
                onClick={() => saveMutation.mutate()}
                className="bg-slate-800 text-white hover:bg-slate-700 dark:bg-white dark:text-slate-900 dark:hover:bg-slate-200"
              >
                Guardar
              </Button>
            </div>
          }
        >
          <div className="space-y-4 px-5 py-4 sm:px-6">
            <div className="space-y-1.5">
              <label htmlFor="price-increase-effective-at" className="block text-xs font-semibold text-slate-600 dark:text-slate-400">
                Fecha de entrada en vigencia *
              </label>
              <Input
                id="price-increase-effective-at"
                type="datetime-local"
                value={form.effectiveAtUtc}
                onChange={(e) => setForm({ ...form, effectiveAtUtc: e.target.value })}
                required
                aria-required="true"
              />
            </div>

            <div className="space-y-1.5">
              <span className="block text-xs font-semibold text-slate-600 dark:text-slate-400">Empresas</span>
              <Select
                value={form.allCompanies ? 'all' : 'selected'}
                onChange={(e) => setForm({ ...form, allCompanies: e.target.value === 'all' })}
                aria-label="Empresas alcanzadas por el aumento"
              >
                <option value="all">Todas las empresas</option>
                <option value="selected">Empresas específicas</option>
              </Select>
            </div>

            {!form.allCompanies && (
              <fieldset className="space-y-1.5">
                <legend className="text-xs font-semibold text-slate-600 dark:text-slate-400">
                  Seleccionar empresas{form.companyIds.length > 0 ? ` (${form.companyIds.length})` : ''}
                </legend>
                <div className="max-h-44 overflow-y-auto overscroll-contain rounded-xl border border-slate-200 p-2 dark:border-slate-700">
                  {companies.length === 0 ? (
                    <p className="px-2 py-3 text-center text-xs text-slate-400">No hay empresas disponibles.</p>
                  ) : (
                    companies.map((c) => (
                      <label
                        key={c.id}
                        className="flex cursor-pointer items-center gap-2 rounded-lg px-2 py-2 text-sm transition hover:bg-slate-50 dark:hover:bg-slate-800"
                      >
                        <input
                          type="checkbox"
                          checked={form.companyIds.includes(c.id)}
                          onChange={() => toggleCompany(c.id)}
                          className="h-4 w-4 shrink-0 rounded border-slate-300 accent-violet-600"
                        />
                        <span className="min-w-0 truncate" title={c.name}>{c.name}</span>
                      </label>
                    ))
                  )}
                </div>
              </fieldset>
            )}

            <div className="grid gap-3 sm:grid-cols-2">
              <fieldset className="min-w-0 space-y-2 rounded-xl border border-slate-200 p-3 dark:border-slate-700">
                <legend className="px-1 text-xs font-bold text-slate-600 dark:text-slate-300">Precio BASE</legend>
                <div className="space-y-1">
                  <span className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400">Tipo</span>
                  <Select
                    value={String(form.baseType)}
                    onChange={(e) => setForm({ ...form, baseType: Number(e.target.value) })}
                    aria-label="Tipo de aumento del precio base"
                  >
                    <option value={String(PRICE_INCREASE_COMPONENT.Percentage)}>Porcentaje</option>
                    <option value={String(PRICE_INCREASE_COMPONENT.FixedAmount)}>Monto fijo</option>
                  </Select>
                </div>
                <div className="space-y-1">
                  <label htmlFor="price-increase-base-value" className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                    Valor
                  </label>
                  <Input
                    id="price-increase-base-value"
                    type="number"
                    min={0}
                    step="0.01"
                    inputMode="decimal"
                    value={form.baseValue}
                    onChange={(e) => setForm({ ...form, baseValue: e.target.value })}
                    placeholder={form.baseType === PRICE_INCREASE_COMPONENT.Percentage ? '20' : '5000'}
                  />
                </div>
              </fieldset>

              <fieldset className="min-w-0 space-y-2 rounded-xl border border-slate-200 p-3 dark:border-slate-700">
                <legend className="px-1 text-xs font-bold text-slate-600 dark:text-slate-300">Precio por alumno EXTRA</legend>
                <div className="space-y-1">
                  <span className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400">Tipo</span>
                  <Select
                    value={String(form.extraType)}
                    onChange={(e) => setForm({ ...form, extraType: Number(e.target.value) })}
                    aria-label="Tipo de aumento del precio por alumno extra"
                  >
                    <option value={String(PRICE_INCREASE_COMPONENT.Percentage)}>Porcentaje</option>
                    <option value={String(PRICE_INCREASE_COMPONENT.FixedAmount)}>Monto fijo</option>
                  </Select>
                </div>
                <div className="space-y-1">
                  <label htmlFor="price-increase-extra-value" className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                    Valor
                  </label>
                  <Input
                    id="price-increase-extra-value"
                    type="number"
                    min={0}
                    step="0.01"
                    inputMode="decimal"
                    value={form.extraValue}
                    onChange={(e) => setForm({ ...form, extraValue: e.target.value })}
                    placeholder={form.extraType === PRICE_INCREASE_COMPONENT.Percentage ? '10' : '200'}
                  />
                </div>
              </fieldset>
            </div>

            <p className="text-xs text-slate-400">
              Permitido: 0 o mayor (0 = sin incremento en ese componente). Los valores no pueden ser negativos.
            </p>

            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <Button
                type="button"
                variant="outline"
                size="sm"
                loading={previewLoading}
                onClick={loadPreview}
                className="w-full sm:w-auto"
              >
                <TrendingUp className="h-3.5 w-3.5" aria-hidden="true" />
                Vista previa
              </Button>
              {preview?.anyPercentage && (
                <p className="text-xs text-slate-400 sm:max-w-xs sm:text-right">
                  El porcentaje se aplicará sobre el valor vigente al momento de ejecución. El resultado mostrado es estimado.
                </p>
              )}
            </div>

            {preview && (
              <div className="overflow-hidden rounded-xl border border-slate-200 dark:border-slate-700" aria-live="polite">
                <div className="border-b border-slate-200 bg-slate-50 px-3 py-2 dark:border-slate-700 dark:bg-slate-800/50">
                  <p className="text-xs font-bold text-slate-600 dark:text-slate-300">
                    Resultado estimado (precios vigentes hoy)
                  </p>
                </div>
                <div className="max-h-56 divide-y divide-slate-100 overflow-y-auto overscroll-contain dark:divide-slate-800">
                  {preview.companies.length === 0 ? (
                    <p className="px-3 py-4 text-center text-xs text-slate-400">Sin empresas para mostrar.</p>
                  ) : (
                    preview.companies.map((c) => (
                      <div key={c.companyId} className="px-3 py-2.5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <p className="min-w-0 truncate text-xs font-semibold" title={c.companyName}>{c.companyName}</p>
                          <Badge variant="default" className="shrink-0">{billingModeLabel(c.billingMode)}</Badge>
                        </div>
                        <div className="mt-1 grid gap-1 sm:grid-cols-2">
                          <p className="text-xs text-slate-500 dark:text-slate-400">
                            Base: {FMT.format(c.currentBasePrice)} →{' '}
                            <span className="font-semibold text-slate-700 dark:text-slate-200">
                              {FMT.format(c.estimatedNewBasePrice)}
                            </span>
                          </p>
                          <p className="text-xs text-slate-500 dark:text-slate-400">
                            Extra: {FMT.format(c.currentExtraUserPrice)} →{' '}
                            <span className="font-semibold text-slate-700 dark:text-slate-200">
                              {FMT.format(c.estimatedNewExtraUserPrice)}
                            </span>
                          </p>
                        </div>
                        {c.extraNote && <p className="mt-1 text-[10px] text-amber-600 dark:text-amber-400">{c.extraNote}</p>}
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>
        </Modal>
      )}

      {detail && <ScheduleDetail schedule={detail} onClose={() => setDetail(null)} />}

      {cancelTarget && (
        <ConfirmModal
          open
          onClose={() => setCancelTarget(null)}
          title="¿Cancelar programación?"
          message={`Vas a cancelar el aumento con fecha efectiva ${fmtDateTime(cancelTarget.effectiveAtUtc)} para ${fmtCount(cancelTarget.targetCompanyCount)}. Esta acción no se puede deshacer.`}
          confirmText="Cancelar programación"
          loading={cancelMutation.isPending}
          onConfirm={() => cancelMutation.mutate()}
        />
      )}
    </div>
  )
}

function ScheduleDetail({ schedule, onClose }: { schedule: PriceIncrease; onClose: () => void }) {
  const { data: history = [] } = useQuery({
    queryKey: ['superadmin-price-increase-history', schedule.id],
    queryFn: () => apiService.get<HistoryItem[]>(`/api/superadmin/price-increases/${schedule.id}/history`),
  })

  return (
    <Modal open onClose={onClose} title={`Aumento — ${fmtDateTime(schedule.effectiveAtUtc)}`} className="sm:max-w-2xl">
      <div className="space-y-5 px-5 py-4 sm:px-6">
        <dl className="grid gap-2 sm:grid-cols-2">
          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 dark:border-slate-700 dark:bg-slate-800/40">
            <dt className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">Base</dt>
            <dd className="mt-0.5 text-sm font-bold text-slate-900 dark:text-white">
              {componentLabel(schedule.baseIncreaseType, schedule.baseIncreaseValue)}
            </dd>
          </div>
          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 dark:border-slate-700 dark:bg-slate-800/40">
            <dt className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
              Extra por alumno
            </dt>
            <dd className="mt-0.5 text-sm font-bold text-slate-900 dark:text-white">
              {componentLabel(schedule.extraIncreaseType, schedule.extraIncreaseValue)}
            </dd>
          </div>
        </dl>

        <section>
          <h3 className="mb-2 flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
            <Users className="h-4 w-4 text-slate-400" aria-hidden="true" />
            Empresas ({schedule.targets.length})
          </h3>
          {schedule.targets.length === 0 ? (
            <p className="rounded-xl border border-slate-200 px-3 py-4 text-center text-xs text-slate-400 dark:border-slate-700">
              Sin empresas asociadas.
            </p>
          ) : (
            <ul className="max-h-48 space-y-1 overflow-y-auto overscroll-contain rounded-xl border border-slate-200 p-2 dark:border-slate-700">
              {schedule.targets.map((t) => (
                <li key={t.targetId} className="flex items-center justify-between gap-2 rounded-lg px-1.5 py-1.5 text-xs">
                  <span className="min-w-0 truncate" title={t.companyName}>{t.companyName}</span>
                  <span className="flex shrink-0 items-center gap-1.5">
                    <Badge variant="default">{billingModeLabel(t.billingMode)}</Badge>
                    <span className="text-slate-500 dark:text-slate-400">{targetStatusLabel(t.status)}</span>
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>

        {history.length > 0 && (
          <section>
            <h3 className="mb-2 text-sm font-bold text-slate-900 dark:text-white">Historial de aplicación</h3>
            <div className="space-y-2">
              {history.map((h) => (
                <div
                  key={h.id}
                  className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs dark:border-slate-700 dark:bg-slate-800/50"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="min-w-0 break-words font-semibold text-slate-900 dark:text-white">{h.companyName}</p>
                    <Badge variant="default" className="shrink-0">{billingModeLabel(h.billingMode)}</Badge>
                  </div>
                  <div className="mt-1.5 space-y-0.5 text-slate-500 dark:text-slate-400">
                    <p>Fecha programada: {fmtDateTime(h.effectiveAtUtc)}</p>
                    <p>Ejecutada: {fmtDateTime(h.appliedAtUtc)}</p>
                    <p>Base: {FMT.format(h.previousBasePrice)} → {FMT.format(h.newBasePrice)}</p>
                    <p>Extra: {FMT.format(h.previousExtraUserPrice)} → {FMT.format(h.newExtraUserPrice)}</p>
                  </div>
                  {h.note && <p className="mt-1 text-amber-600 dark:text-amber-400">{h.note}</p>}
                </div>
              ))}
            </div>
          </section>
        )}
      </div>
    </Modal>
  )
}

export default function SuperAdminPriceIncreasesPage() {
  return <ToastProvider><PriceIncreasesInner /></ToastProvider>
}
