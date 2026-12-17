import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { getApiError } from '@/lib/api'
import { natatoriosApi } from '@/lib/natatorios-api'
import { useToast } from '@/components/ui/toast'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select } from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { Spinner } from '@/components/ui/spinner'
import { NatatoriosPageHeader } from '../../components/page-header'
import { FieldLabel, FormError } from '../../components/finance-ui'
import type { NatatoriosDebtPolicy } from '@/types/natatorios'
import { Save, Settings2 } from 'lucide-react'

interface SettingsForm {
  dueDay: string
  graceDays: string
  lateFeeEnabled: boolean
  lateFeePercentage: string
  lateFeeFixedAmount: string
  debtPolicy: NatatoriosDebtPolicy
  allowAdvanceCredit: boolean
  familyDiscountEnabled: boolean
}

const EMPTY: SettingsForm = {
  dueDay: '10',
  graceDays: '0',
  lateFeeEnabled: false,
  lateFeePercentage: '0',
  lateFeeFixedAmount: '0',
  debtPolicy: 'Warn',
  allowAdvanceCredit: false,
  familyDiscountEnabled: true,
}

export function NatatoriosFinanceSettingsPage() {
  const { companySlug } = useParams<{ companySlug: string }>()
  const slug = companySlug ?? ''
  const toast = useToast()
  const [form, setForm] = useState<SettingsForm>(EMPTY)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  const query = useQuery({
    queryKey: ['natatorios-finance-settings', slug],
    queryFn: () => natatoriosApi.finance.settings(slug),
    enabled: !!slug,
    retry: false,
  })

  useEffect(() => {
    if (!query.data) return
    setForm({
      dueDay: String(query.data.dueDay),
      graceDays: String(query.data.graceDays),
      lateFeeEnabled: query.data.lateFeeEnabled,
      lateFeePercentage: String(query.data.lateFeePercentage),
      lateFeeFixedAmount: String(query.data.lateFeeFixedAmount),
      debtPolicy: query.data.debtPolicy,
      allowAdvanceCredit: query.data.allowAdvanceCredit,
      familyDiscountEnabled: query.data.familyDiscountEnabled,
    })
  }, [query.data])

  async function save() {
    const dueDay = Number(form.dueDay)
    const graceDays = Number(form.graceDays)
    const percentage = Number(form.lateFeePercentage)
    const fixed = Number(form.lateFeeFixedAmount)
    if (!Number.isInteger(dueDay) || dueDay < 1 || dueDay > 28) {
      setError('El día de vencimiento debe estar entre 1 y 28.')
      return
    }
    if (!Number.isInteger(graceDays) || graceDays < 0) {
      setError('Los días de gracia no pueden ser negativos.')
      return
    }
    if (!Number.isFinite(percentage) || percentage < 0 || percentage > 100) {
      setError('El porcentaje de mora debe estar entre 0 y 100.')
      return
    }
    if (!Number.isFinite(fixed) || fixed < 0) {
      setError('El importe fijo de mora no puede ser negativo.')
      return
    }
    setSaving(true)
    setError('')
    try {
      await natatoriosApi.finance.updateSettings(slug, {
        dueDay,
        graceDays,
        lateFeeEnabled: form.lateFeeEnabled,
        lateFeePercentage: percentage,
        lateFeeFixedAmount: fixed,
        debtPolicy: form.debtPolicy,
        allowAdvanceCredit: form.allowAdvanceCredit,
        familyDiscountEnabled: form.familyDiscountEnabled,
      })
      toast('Configuración financiera actualizada.')
      await query.refetch()
    } catch (err) {
      setError(getApiError(err) || 'No se pudo guardar la configuración.')
    } finally {
      setSaving(false)
    }
  }

  if (query.isLoading) return <div className="flex justify-center py-20"><Spinner /></div>
  if (query.isError) return <Card className="border-rose-200 bg-rose-50 text-sm text-rose-600 dark:border-rose-900 dark:bg-rose-950/30 dark:text-rose-300">No se pudo cargar la configuración financiera.</Card>

  return (
    <div className="flex flex-col gap-4 sm:gap-5">
      <NatatoriosPageHeader
        title="Configuración financiera"
        description="Vencimientos, mora, deuda y políticas de descuentos y saldo a favor."
        actions={<Button className="h-10 bg-[#3478FF] text-white hover:bg-[#2563EB]" loading={saving} onClick={save}><Save className="h-4 w-4" /> Guardar cambios</Button>}
      />

      {error && <FormError message={error} />}

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card className="p-5">
          <div className="mb-3 flex items-center gap-2">
            <Settings2 className="h-4 w-4 text-slate-400" />
            <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100">Vencimientos</h3>
          </div>
          <div className="space-y-3">
            <div>
              <FieldLabel required>Día de vencimiento</FieldLabel>
              <Input type="number" min="1" max="28" value={form.dueDay} onChange={(e) => setForm({ ...form, dueDay: e.target.value })} />
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Se usa para generar la fecha de vencimiento de cada cuota.</p>
            </div>
            <div>
              <FieldLabel required>Días de gracia</FieldLabel>
              <Input type="number" min="0" value={form.graceDays} onChange={(e) => setForm({ ...form, graceDays: e.target.value })} />
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Días posteriores al vencimiento antes de marcar la cuota como vencida.</p>
            </div>
          </div>
        </Card>

        <Card className="p-5">
          <div className="mb-3 flex items-center gap-2">
            <Settings2 className="h-4 w-4 text-slate-400" />
            <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100">Mora y deuda</h3>
          </div>
          <div className="space-y-3">
            <ToggleRow label="Aplicar mora" description="Calcula un recargo único al detectar cuotas vencidas." checked={form.lateFeeEnabled} onChange={(value) => setForm({ ...form, lateFeeEnabled: value })} />
            <div className="grid grid-cols-2 gap-3">
              <div><FieldLabel>Mora porcentual</FieldLabel><Input type="number" min="0" max="100" step="0.01" value={form.lateFeePercentage} onChange={(e) => setForm({ ...form, lateFeePercentage: e.target.value })} /></div>
              <div><FieldLabel>Mora fija</FieldLabel><Input type="number" min="0" step="0.01" value={form.lateFeeFixedAmount} onChange={(e) => setForm({ ...form, lateFeeFixedAmount: e.target.value })} /></div>
            </div>
            <div>
              <FieldLabel>Política ante deuda</FieldLabel>
              <Select value={form.debtPolicy} onChange={(e) => setForm({ ...form, debtPolicy: e.target.value as NatatoriosDebtPolicy })}>
                <option value="None">Sin política</option>
                <option value="Warn">Advertir</option>
                <option value="Block">Bloquear</option>
              </Select>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">La política se aplica al control de acceso: “Bloquear” impide el ingreso con deuda vencida; “Advertir” permite el ingreso con una advertencia.</p>
            </div>
          </div>
        </Card>

        <Card className="p-5 lg:col-span-2">
          <h3 className="mb-3 text-sm font-bold text-slate-800 dark:text-slate-100">Descuentos y saldo a favor</h3>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <ToggleRow label="Descuentos familiares" description="Permite aplicar escalas familiares en la generación de cuotas." checked={form.familyDiscountEnabled} onChange={(value) => setForm({ ...form, familyDiscountEnabled: value })} />
  
            <ToggleRow label="Permitir saldo a favor" description="Habilita registrar sobrepagos como crédito del socio." checked={form.allowAdvanceCredit} onChange={(value) => setForm({ ...form, allowAdvanceCredit: value })} />
          </div>
        </Card>
      </div>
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
