import { useEffect, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select } from '@/components/ui/select'
import { CardsSkeleton } from '@/components/ui/skeleton'
import { ToastProvider, useToast } from '@/components/ui/toast'
import { apiService, getApiError } from '@/lib/api'

interface CompanyOption { id: string; name: string }
interface BillingModeOption { value: number; label: string }
interface CommercialSettings {
  companyId: string
  isEnabled: boolean
  autoGenerate: boolean
  generationDay: number
  monthlyAmount: number
  currency: string
  planName?: string | null
  graceDays: number
  allowsTransfer: boolean
  classClickAlias?: string | null
  classClickCbu?: string | null
  classClickHolder?: string | null
  billingMode: number | string
  createdAtUtc?: string
  updatedAtUtc?: string
}

const MODES: BillingModeOption[] = [
  { value: 1, label: 'FixedPlan (plan fijo)' },
  { value: 2, label: 'UsageBased (consumo)' },
  { value: 3, label: 'Hybrid (sin autogeneración)' },
]

function normalizeMode(value: unknown): number {
  const raw = String(value ?? '').trim().toLowerCase()
  if (raw === '2' || raw === 'usagebased') return 2
  if (raw === '3' || raw === 'hybrid') return 3
  return 1
}

export default function SuperAdminCommercialBillingPage() {
  return <ToastProvider><CommercialBillingContent /></ToastProvider>
}

function CommercialBillingContent() {
  const toast = useToast()
  const qc = useQueryClient()
  const [companyId, setCompanyId] = useState('')
  const [form, setForm] = useState({
    isEnabled: false,
    autoGenerate: false,
    generationDay: 1,
    monthlyAmount: 0,
    currency: 'ARS',
    planName: '',
    billingMode: 1,
    graceDays: 0,
    allowsTransfer: true,
    classClickAlias: '',
    classClickCbu: '',
    classClickHolder: '',
  })

  const { data: companies = [], isLoading: loadingCompanies, isError: errorCompanies, error: companiesError, refetch: refetchCompanies } = useQuery({
    queryKey: ['superadmin-commercial-companies'],
    queryFn: () => apiService.get<CompanyOption[]>('/api/superadmin/companies/options'),
  })

  const settingsQuery = useQuery({
    queryKey: ['superadmin-commercial-settings', companyId],
    queryFn: () => apiService.get<CommercialSettings | null>(`/api/superadmin/billing/${companyId}/invoice-settings`),
    enabled: !!companyId,
  })

  useEffect(() => {
    const s = settingsQuery.data
    if (!companyId || !s) {
      if (companyId && settingsQuery.isSuccess && !s) {
        setForm({
          isEnabled: false, autoGenerate: false, generationDay: 1, monthlyAmount: 0, currency: 'ARS',
          planName: '', billingMode: 1, graceDays: 0, allowsTransfer: true,
          classClickAlias: '', classClickCbu: '', classClickHolder: '',
        })
      }
      return
    }
    setForm({
      isEnabled: s.isEnabled,
      autoGenerate: s.autoGenerate,
      generationDay: s.generationDay,
      monthlyAmount: s.monthlyAmount,
      currency: s.currency || 'ARS',
      planName: s.planName ?? '',
      billingMode: normalizeMode(s.billingMode),
      graceDays: s.graceDays,
      allowsTransfer: s.allowsTransfer,
      classClickAlias: s.classClickAlias ?? '',
      classClickCbu: s.classClickCbu ?? '',
      classClickHolder: s.classClickHolder ?? '',
    })
  }, [companyId, settingsQuery.data, settingsQuery.isSuccess])

  const mutation = useMutation({
    mutationFn: () => apiService.put<CommercialSettings>(`/api/superadmin/billing/${companyId}/invoice-settings`, {
      isEnabled: form.isEnabled,
      autoGenerate: form.billingMode === 3 ? false : form.autoGenerate,
      generationDay: form.generationDay,
      monthlyAmount: form.monthlyAmount,
      currency: form.currency.trim().toUpperCase(),
      planName: form.planName.trim() || null,
      billingMode: form.billingMode,
      graceDays: form.graceDays,
      allowsTransfer: form.allowsTransfer,
      classClickAlias: form.classClickAlias.trim() || null,
      classClickCbu: form.classClickCbu.trim() || null,
      classClickHolder: form.classClickHolder.trim() || null,
    }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['superadmin-commercial-settings', companyId] })
      toast('Configuración comercial guardada.')
    },
    onError: (err) => toast(getApiError(err), 'error'),
  })

  if (loadingCompanies) return <div className="space-y-5 pb-8"><h1 className="text-xl font-black sm:text-2xl">Configuración comercial</h1><CardsSkeleton count={4} /></div>
  if (errorCompanies) {
    return (
      <div className="space-y-5 pb-8">
        <h1 className="text-xl font-black sm:text-2xl">Configuración comercial</h1>
        <Card className="space-y-3 p-6">
          <p className="text-sm font-semibold text-red-600 dark:text-red-400">No se pudieron cargar las empresas.</p>
          <p className="text-xs text-slate-500 dark:text-slate-400">{getApiError(companiesError)}</p>
          <Button variant="outline" size="sm" onClick={() => void refetchCompanies()}>Reintentar</Button>
        </Card>
      </div>
    )
  }

  return (
    <div className="space-y-5 pb-8">
      <div>
        <h1 className="text-xl font-black sm:text-2xl">Configuración comercial</h1>
        <p className="mt-1 text-sm text-slate-500">Plan, modalidad, importe, generación y datos de transferencia por empresa.</p>
      </div>

      <Card className="p-4">
        <label className="block space-y-1 text-xs font-semibold text-slate-500 dark:text-slate-400">
          Empresa
          <Select value={companyId} onChange={(e) => setCompanyId(e.target.value)} className="w-full sm:max-w-md">
            <option value="">Seleccionar empresa</option>
            {companies.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </Select>
        </label>
      </Card>

      {companyId && settingsQuery.isLoading && <CardsSkeleton count={4} />}

      {companyId && settingsQuery.isError && (
        <Card className="space-y-3 p-6">
          <p className="text-sm font-semibold text-red-600">No se pudo cargar la configuración comercial.</p>
          <p className="text-xs text-slate-500 dark:text-slate-400">{getApiError(settingsQuery.error)}</p>
          <Button variant="outline" size="sm" onClick={() => void settingsQuery.refetch()}>Reintentar</Button>
        </Card>
      )}

      {companyId && settingsQuery.isSuccess && (
        <Card className="space-y-4 p-5">
          <div className="grid gap-4 md:grid-cols-2">
            <label className="space-y-1 text-xs font-semibold text-slate-500 dark:text-slate-400">
              Modalidad
              <Select value={String(form.billingMode)} onChange={(e) => setForm({ ...form, billingMode: Number(e.target.value) })} className="w-full">
                {MODES.map((m) => <option key={m.value} value={String(m.value)}>{m.label}</option>)}
              </Select>
            </label>
            <label className="space-y-1 text-xs font-semibold text-slate-500 dark:text-slate-400">
              Nombre del plan
              <Input value={form.planName} onChange={(e) => setForm({ ...form, planName: e.target.value })} placeholder="Plan mensual" />
            </label>
            <label className="space-y-1 text-xs font-semibold text-slate-500 dark:text-slate-400">
              Importe mensual
              <Input type="number" min={0} step="0.01" value={form.monthlyAmount} onChange={(e) => setForm({ ...form, monthlyAmount: Number(e.target.value) })} />
            </label>
            <label className="space-y-1 text-xs font-semibold text-slate-500 dark:text-slate-400">
              Moneda
              <Input value={form.currency} maxLength={3} onChange={(e) => setForm({ ...form, currency: e.target.value.toUpperCase() })} />
            </label>
            <label className="space-y-1 text-xs font-semibold text-slate-500 dark:text-slate-400">
              Día de generación
              <Input type="number" min={1} max={31} value={form.generationDay} onChange={(e) => setForm({ ...form, generationDay: Number(e.target.value) })} />
            </label>
            <label className="space-y-1 text-xs font-semibold text-slate-500 dark:text-slate-400">
              Días de gracia
              <Input type="number" min={0} value={form.graceDays} onChange={(e) => setForm({ ...form, graceDays: Number(e.target.value) })} />
            </label>
            <label className="space-y-1 text-xs font-semibold text-slate-500 dark:text-slate-400">
              Alias transferencia
              <Input value={form.classClickAlias} onChange={(e) => setForm({ ...form, classClickAlias: e.target.value })} />
            </label>
            <label className="space-y-1 text-xs font-semibold text-slate-500 dark:text-slate-400">
              CBU/CVU
              <Input value={form.classClickCbu} onChange={(e) => setForm({ ...form, classClickCbu: e.target.value })} />
            </label>
            <label className="space-y-1 text-xs font-semibold text-slate-500 md:col-span-2 dark:text-slate-400">
              Titular de la cuenta
              <Input value={form.classClickHolder} onChange={(e) => setForm({ ...form, classClickHolder: e.target.value })} />
            </label>
          </div>

          <div className="grid gap-2 sm:grid-cols-3">
            <label className="flex items-center gap-2 rounded-xl border border-slate-200 p-3 text-sm dark:border-slate-700">
              <input type="checkbox" checked={form.isEnabled} onChange={(e) => setForm({ ...form, isEnabled: e.target.checked })} />
              Facturación habilitada
            </label>
            <label className="flex items-center gap-2 rounded-xl border border-slate-200 p-3 text-sm dark:border-slate-700">
              <input type="checkbox" checked={form.autoGenerate} disabled={form.billingMode === 3} onChange={(e) => setForm({ ...form, autoGenerate: e.target.checked })} />
              Autogenerar factura
            </label>
            <label className="flex items-center gap-2 rounded-xl border border-slate-200 p-3 text-sm dark:border-slate-700">
              <input type="checkbox" checked={form.allowsTransfer} onChange={(e) => setForm({ ...form, allowsTransfer: e.target.checked })} />
              Permite transferencia
            </label>
          </div>
          {form.billingMode === 3 && (
            <p className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-200">
              La modalidad Hybrid queda configurada sin generación automática de facturas en esta etapa.
            </p>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 pt-4 dark:border-slate-700">
            <p className="text-xs text-slate-500 dark:text-slate-400">Actualizado: {settingsQuery.data?.updatedAtUtc ? new Date(settingsQuery.data.updatedAtUtc).toLocaleString('es-AR') : 'Sin configurar'}</p>
            <Button loading={mutation.isPending} onClick={() => mutation.mutate()} className="bg-slate-800 text-white hover:bg-slate-700">
              Guardar configuración
            </Button>
          </div>
        </Card>
      )}
    </div>
  )
}
