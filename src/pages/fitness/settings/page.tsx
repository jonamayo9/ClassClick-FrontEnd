import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { apiService, getApiError } from '@/lib/api'
import { useToast } from '@/components/ui/toast'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select } from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { Spinner } from '@/components/ui/spinner'
import { SegmentedControl } from '@/components/ui/segmented-control'
import { FitnessPageHeader } from '../components/page-header'

type Tab = 'billing' | 'access' | 'operation' | 'payments'

interface FitnessSettings {
  companyId: string
  billingDueDay: number
  firstChargePolicy: string
  planChangeBillingPolicy: string
  planChangePercentage: number | null
  prorationMode: string
  allowPlanChangePolicyOverride: boolean
  cancellationBillingPolicy: string
  newStudentLateFeeGraceDays: number | null
  membershipDueGraceDays: number
  allowOvercapacity: boolean
  earlyEntryMinutes: number
  lateEntryToleranceMinutes: number
  accessControlMode: string
  debtPolicy: string
  debtGraceDays: number
  documentPolicy: string
  maxSuspensionDays: number | null
  suspensionGeneratesCharges: boolean
  makeupPolicy: string
  maxMakeupsPerMonth: number | null
  makeupValidityDays: number | null
  holidayClosureGeneratesMakeup: boolean
  documentExpirationAlertDays: number | null
}

interface PaymentMethodSetting {
  id: string
  paymentMethod: string
  paymentMethodName: string
  enabledBySuperAdmin: boolean
  isEnabledByAdmin: boolean
  mercadoPagoOnlinePaymentsEnabledBySuperAdmin: boolean
  mercadoPagoOnlinePaymentsEnabled: boolean
  surchargeType: string
  surchargeValue: number
  instructions?: string | null
  alias?: string | null
  cbu?: string | null
  holderName?: string | null
  bankName?: string | null
}

const FIRST_CHARGE_LABELS: Record<string, string> = {
  FullMonth: 'Mes completo',
  Prorated: 'Proporcional',
}

const PLAN_CHANGE_LABELS: Record<string, string> = {
  FullCharge: 'Importe completo',
  Prorated: 'Proporcional',
  Percentage: 'Porcentaje',
}

const PRORATION_LABELS: Record<string, string> = {
  CalendarDays: 'Días calendario',
  Monthly: 'Mes completo',
}

const CANCELLATION_LABELS: Record<string, string> = {
  FullMonth: 'Mes completo',
  Prorated: 'Proporcional',
  NoCharge: 'Sin cargo',
}

const ACCESS_MODE_LABELS: Record<string, string> = {
  EntryOnly: 'Solo entrada',
  EntryAndExit: 'Entrada y salida',
}

const DEBT_POLICY_LABELS: Record<string, string> = {
  Allow: 'Permitir',
  Warn: 'Advertir',
  Block: 'Bloquear',
}

const DOCUMENT_POLICY_LABELS: Record<string, string> = {
  Warn: 'Advertir',
  Block: 'Bloquear',
}

const MAKEUP_POLICY_LABELS: Record<string, string> = {
  NotAllowed: 'No permitir',
  ManualApproval: 'Aprobación manual',
  Automatic: 'Automática',
}

const PAYMENT_METHOD_LABELS: Record<string, string> = {
  Transfer: 'Transferencia',
  DebitCard: 'Tarjeta de débito',
  CreditCard: 'Tarjeta de crédito',
  MercadoPago: 'Mercado Pago',
  Cash: 'Efectivo',
}

const TABS: { key: Tab; label: string }[] = [
  { key: 'billing', label: 'Facturación' },
  { key: 'access', label: 'Acceso' },
  { key: 'operation', label: 'Operación' },
  { key: 'payments', label: 'Medios de pago' },
]

function toNumber(value: string): number {
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : 0
}

function toNullableNumber(value: string): number | null {
  if (value.trim() === '') return null
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : null
}

export function FitnessSettingsPage() {
  const { companySlug } = useParams<{ companySlug: string }>()
  const slug = companySlug ?? ''
  const toast = useToast()
  const [tab, setTab] = useState<Tab>('billing')
  const [form, setForm] = useState<FitnessSettings | null>(null)
  const [saving, setSaving] = useState(false)
  const [paymentMethods, setPaymentMethods] = useState<PaymentMethodSetting[]>([])
  const [savingPayments, setSavingPayments] = useState(false)

  const settingsQuery = useQuery({
    queryKey: ['fitness-settings', slug],
    queryFn: () => apiService.get<FitnessSettings>(`/api/fitness/${slug}/settings`),
    enabled: !!slug,
    retry: false,
  })

  const methodsQuery = useQuery({
    queryKey: ['fitness-payment-methods', slug],
    queryFn: () => apiService.get<PaymentMethodSetting[]>(`/api/admin/${slug}/payment-methods`),
    enabled: !!slug,
    retry: false,
  })

  useEffect(() => {
    if (settingsQuery.data) setForm(settingsQuery.data)
  }, [settingsQuery.data])

  useEffect(() => {
    if (methodsQuery.data) setPaymentMethods(methodsQuery.data)
  }, [methodsQuery.data])

  function update<K extends keyof FitnessSettings>(key: K, value: FitnessSettings[K]) {
    setForm((current) => current ? { ...current, [key]: value } : current)
  }

  async function saveSettings() {
    if (!form) return
    setSaving(true)
    try {
      const saved = await apiService.put<FitnessSettings>(`/api/fitness/${slug}/settings`, form)
      setForm(saved)
      toast('Configuración guardada.')
      await settingsQuery.refetch()
    } catch (error) {
      toast(getApiError(error) || 'No se pudo guardar la configuración.', 'error')
    } finally {
      setSaving(false)
    }
  }

  async function savePaymentMethods() {
    setSavingPayments(true)
    try {
      await apiService.put(`/api/admin/${slug}/payment-methods`, paymentMethods.map((method) => ({
        companyPaymentMethodId: method.id,
        isEnabledByAdmin: method.isEnabledByAdmin,
        mercadoPagoOnlinePaymentsEnabled: false,
        surchargeType: method.surchargeType,
        surchargeValue: method.surchargeValue,
        instructions: method.instructions ?? null,
        alias: method.alias ?? null,
        cbu: method.cbu ?? null,
        holderName: method.holderName ?? null,
        bankName: method.bankName ?? null,
      })))
      toast('Medios de pago guardados.')
      await methodsQuery.refetch()
    } catch (error) {
      toast(getApiError(error) || 'No se pudieron guardar los medios de pago.', 'error')
    } finally {
      setSavingPayments(false)
    }
  }

  function updateMethod(id: string, patch: Partial<PaymentMethodSetting>) {
    setPaymentMethods((current) => current.map((method) =>
      method.id === id ? { ...method, ...patch } : method))
  }

  if (settingsQuery.isLoading) {
    return <div className="flex min-h-[50vh] items-center justify-center"><Spinner /></div>
  }

  if (settingsQuery.isError || !form) {
    return (
      <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-600 dark:border-red-900 dark:bg-red-950/40 dark:text-red-400">
        No se pudo cargar la configuración Fitness.
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-4 sm:gap-5">
      <FitnessPageHeader
        title="Configuración"
        description="Facturación, acceso y reglas operativas de la institución."
      />

      <SegmentedControl
        options={TABS.map((item) => ({ value: item.key, label: item.label }))}
        value={tab}
        onChange={(value) => setTab(value as Tab)}
        className="max-w-3xl"
      />

      {tab === 'billing' && (
        <div className="space-y-5">
          <Card className="space-y-5">
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">Vencimientos y cambios de plan</h2>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                Reglas generales de facturación. Los planes podrán definir excepciones en etapas posteriores.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <Field label="Día de vencimiento mensual">
                <Input type="number" min={1} max={31} value={form.billingDueDay}
                  onChange={(e) => update('billingDueDay', toNumber(e.target.value))} />
              </Field>
              <Field label="Primera cuota">
                <Select value={form.firstChargePolicy} onChange={(e) => update('firstChargePolicy', e.target.value)}>
                  {Object.entries(FIRST_CHARGE_LABELS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                </Select>
              </Field>
              <Field label="Política de cambio de plan">
                <Select value={form.planChangeBillingPolicy} onChange={(e) => update('planChangeBillingPolicy', e.target.value)}>
                  {Object.entries(PLAN_CHANGE_LABELS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                </Select>
              </Field>
              <Field label="Porcentaje de cambio de plan">
                <Input type="number" min={0} max={100} value={form.planChangePercentage ?? ''}
                  placeholder="Solo si la política es porcentaje"
                  onChange={(e) => update('planChangePercentage', toNullableNumber(e.target.value))} />
              </Field>
              <Field label="Modalidad de prorrateo">
                <Select value={form.prorationMode} onChange={(e) => update('prorationMode', e.target.value)}>
                  {Object.entries(PRORATION_LABELS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                </Select>
              </Field>
              <Field label="Política de cancelación a mitad de mes">
                <Select value={form.cancellationBillingPolicy} onChange={(e) => update('cancellationBillingPolicy', e.target.value)}>
                  {Object.entries(CANCELLATION_LABELS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                </Select>
              </Field>
              <Field label="Gracia nuevo socio (días)">
                <Input type="number" min={0} value={form.newStudentLateFeeGraceDays ?? ''}
                  onChange={(e) => update('newStudentLateFeeGraceDays', toNumber(e.target.value))} />
              </Field>
              <Field label="Días de gracia por vencimiento de membresía">
                <Input type="number" min={0} value={form.membershipDueGraceDays}
                  onChange={(e) => update('membershipDueGraceDays', toNumber(e.target.value))} />
              </Field>
            </div>

            <ToggleRow
              label="Permitir que un administrador autorizado modifique la política de cobro en un cambio específico"
              checked={form.allowPlanChangePolicyOverride}
              onChange={(value) => update('allowPlanChangePolicyOverride', value)}
            />
          </Card>

          <SaveBar saving={saving} onSave={saveSettings} />
        </div>
      )}

      {tab === 'access' && (
        <div className="space-y-5">
          <Card className="space-y-5">
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">Horarios y cupos</h2>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                Reglas generales de ingreso y ocupación.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <Field label="Minutos de ingreso anticipado">
                <Input type="number" min={0} value={form.earlyEntryMinutes}
                  onChange={(e) => update('earlyEntryMinutes', toNumber(e.target.value))} />
              </Field>
              <Field label="Minutos de tolerancia por llegada tarde">
                <Input type="number" min={0} value={form.lateEntryToleranceMinutes}
                  onChange={(e) => update('lateEntryToleranceMinutes', toNumber(e.target.value))} />
              </Field>
              <Field label="Control de acceso">
                <Select value={form.accessControlMode} onChange={(e) => update('accessControlMode', e.target.value)}>
                  {Object.entries(ACCESS_MODE_LABELS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                </Select>
              </Field>
            </div>

            <ToggleRow
              label="Permitir sobrecupos autorizados por administradores"
              description="El administrador necesitará el permiso Autorizar sobrecupos."
              checked={form.allowOvercapacity}
              onChange={(value) => update('allowOvercapacity', value)}
            />
          </Card>

          <Card className="space-y-5">
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">Deuda y documentación</h2>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <Field label="Política de bloqueo por deuda">
                <Select value={form.debtPolicy} onChange={(e) => update('debtPolicy', e.target.value)}>
                  {Object.entries(DEBT_POLICY_LABELS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                </Select>
              </Field>
              <Field label="Días de gracia por deuda">
                <Input type="number" min={0} value={form.debtGraceDays}
                  onChange={(e) => update('debtGraceDays', toNumber(e.target.value))} />
              </Field>
              <Field label="Documentación obligatoria">
                <Select value={form.documentPolicy} onChange={(e) => update('documentPolicy', e.target.value)}>
                  {Object.entries(DOCUMENT_POLICY_LABELS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                </Select>
              </Field>
              <Field label="Días de alerta por vencimiento documental">
                <Input type="number" min={0} value={form.documentExpirationAlertDays ?? ''}
                  placeholder="Sin alerta"
                  onChange={(e) => update('documentExpirationAlertDays', toNullableNumber(e.target.value))} />
              </Field>
            </div>
          </Card>

          <SaveBar saving={saving} onSave={saveSettings} />
        </div>
      )}

      {tab === 'operation' && (
        <div className="space-y-5">
          <Card className="space-y-5">
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">Suspensiones y recuperaciones</h2>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <Field label="Duración máxima de suspensión (días)">
                <Input type="number" min={1} value={form.maxSuspensionDays ?? ''}
                  placeholder="Sin límite"
                  onChange={(e) => update('maxSuspensionDays', toNullableNumber(e.target.value))} />
              </Field>
              <Field label="Política de recuperación">
                <Select value={form.makeupPolicy} onChange={(e) => update('makeupPolicy', e.target.value)}>
                  {Object.entries(MAKEUP_POLICY_LABELS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                </Select>
              </Field>
              <Field label="Máximo de recuperaciones por mes">
                <Input type="number" min={0} value={form.maxMakeupsPerMonth ?? ''}
                  placeholder="Sin límite"
                  onChange={(e) => update('maxMakeupsPerMonth', toNullableNumber(e.target.value))} />
              </Field>
              <Field label="Vigencia de recuperaciones (días)">
                <Input type="number" min={1} value={form.makeupValidityDays ?? ''}
                  placeholder="Sin vencimiento"
                  onChange={(e) => update('makeupValidityDays', toNullableNumber(e.target.value))} />
              </Field>
            </div>

            <ToggleRow
              label="La suspensión continúa generando cuotas"
              checked={form.suspensionGeneratesCharges}
              onChange={(value) => update('suspensionGeneratesCharges', value)}
            />
            <ToggleRow
              label="Los cierres por feriados generan recuperación"
              checked={form.holidayClosureGeneratesMakeup}
              onChange={(value) => update('holidayClosureGeneratesMakeup', value)}
            />
          </Card>

          <SaveBar saving={saving} onSave={saveSettings} />
        </div>
      )}

      {tab === 'payments' && (
        <Card className="space-y-4">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white">Medios de pago</h2>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Medios habilitados por SuperAdmin para la institución. Mercado Pago Fitness se habilitará en una etapa posterior.
            </p>
          </div>

          {methodsQuery.isLoading ? (
            <div className="flex justify-center py-8"><Spinner /></div>
          ) : methodsQuery.isError ? (
            <p className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-600 dark:border-red-900 dark:bg-red-950/40 dark:text-red-400">
              No se pudieron cargar los medios de pago.
            </p>
          ) : (
            <div className="space-y-3">
              {paymentMethods.map((method) => (
                <div key={method.id} className="rounded-xl border border-slate-200 p-4 dark:border-slate-700">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="text-sm font-bold text-slate-900 dark:text-white">
                        {PAYMENT_METHOD_LABELS[method.paymentMethod] ?? method.paymentMethodName ?? method.paymentMethod}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {method.enabledBySuperAdmin ? 'Habilitado por SuperAdmin' : 'No habilitado por SuperAdmin'}
                      </p>
                    </div>
                    <Switch
                      checked={method.isEnabledByAdmin}
                      disabled={!method.enabledBySuperAdmin}
                      onCheckedChange={(value) => updateMethod(method.id, { isEnabledByAdmin: value })}
                    />
                  </div>

                  {method.paymentMethod === 'Transfer' && (
                    <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <Field label="Alias">
                        <Input value={method.alias ?? ''} onChange={(e) => updateMethod(method.id, { alias: e.target.value })} />
                      </Field>
                      <Field label="CBU/CVU">
                        <Input value={method.cbu ?? ''} onChange={(e) => updateMethod(method.id, { cbu: e.target.value })} />
                      </Field>
                      <Field label="Titular">
                        <Input value={method.holderName ?? ''} onChange={(e) => updateMethod(method.id, { holderName: e.target.value })} />
                      </Field>
                      <Field label="Banco">
                        <Input value={method.bankName ?? ''} onChange={(e) => updateMethod(method.id, { bankName: e.target.value })} />
                      </Field>
                      <div className="sm:col-span-2">
                        <Field label="Instrucciones">
                          <Input value={method.instructions ?? ''} onChange={(e) => updateMethod(method.id, { instructions: e.target.value })} />
                        </Field>
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}

          <div className="flex justify-end border-t border-slate-100 pt-4 dark:border-white/[0.06]">
            <Button loading={savingPayments} onClick={savePaymentMethods}>
              Guardar medios de pago
            </Button>
          </div>
        </Card>
      )}
    </div>
  )
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">{label}</span>
      {children}
    </label>
  )
}

function ToggleRow({
  label,
  description,
  checked,
  onChange,
}: {
  label: string
  description?: string
  checked: boolean
  onChange: (value: boolean) => void
}) {
  return (
    <div className="flex items-start justify-between gap-4 rounded-xl border border-slate-200 p-3 dark:border-slate-700">
      <div>
        <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">{label}</p>
        {description && <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{description}</p>}
      </div>
      <Switch checked={checked} onCheckedChange={onChange} />
    </div>
  )
}

function SaveBar({ saving, onSave }: { saving: boolean; onSave: () => void }) {
  return (
    <div className="flex justify-end">
      <Button loading={saving} onClick={onSave}>
        Guardar configuración
      </Button>
    </div>
  )
}
