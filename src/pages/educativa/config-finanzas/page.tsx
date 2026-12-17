import { useState, useEffect } from 'react'
import { useParams } from 'react-router-dom'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { apiService, getApiError } from '@/lib/api'
import { Card } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select } from '@/components/ui/select'
import { Spinner } from '@/components/ui/spinner'
import { Switch } from '@/components/ui/switch'
import { EmptyState } from '@/components/ui/empty-state'
import { ConfirmModal } from '@/components/ui/confirm-modal'
import { ToastProvider, useToast } from '@/components/ui/toast'
import { usePermission } from '@/hooks/usePermission'
import type { EducativaFinancialPage, EducativaObligationRow } from '../types'

interface FinanceSettings {
  allowPartialPayments: boolean
  allowBenefitStacking: boolean
  maxBenefitCapPercent?: number | null
  defaultMaxResubmissions?: number | null
}
interface DueDateItem {
  id?: string
  order: number
  monthOffset: number
  dayOfMonth: number
  incrementType: string
  incrementValue: number
  maxIncrementAmount?: number | null
  isActive: boolean
}
interface DueDateTemplate {
  id: string
  name: string
  isActive: boolean
  items: DueDateItem[]
}
interface ReminderRule {
  id: string
  name: string
  isEnabled: boolean
}
interface ReminderDelivery {
  id: string
  enrollmentObligationId: string
  studentName: string
  recipientName: string
  milestone: string
  channels: string
  title: string
  status: string
  error?: string | null
  createdAtUtc: string
}

const emptyRow = (order: number): DueDateItem => ({
  order, monthOffset: order === 1 ? 0 : 0, dayOfMonth: 10,
  incrementType: 'Percentage', incrementValue: order === 1 ? 0 : 10, isActive: true,
})

function SchemaPreview({ rows, base }: { rows: DueDateItem[]; base: number }) {
  const computed = rows.map((r) => {
    let inc = r.incrementType === 'Percentage'
      ? Math.round(base * r.incrementValue) / 100
      : r.incrementType === 'Fixed' ? r.incrementValue : 0
    if (r.maxIncrementAmount != null) inc = Math.min(inc, r.maxIncrementAmount)
    return { ...r, inc, total: base + inc }
  })
  return (
    <div className="overflow-x-auto rounded-lg border border-slate-200 dark:border-slate-700">
      <table className="w-full text-left text-xs">
        <thead className="bg-slate-50 dark:bg-slate-800/60">
          <tr><th className="px-2 py-2">#</th><th className="px-2 py-2">Mes +</th><th className="px-2 py-2">Día</th><th className="px-2 py-2">Incremento</th><th className="px-2 py-2">Importe</th></tr>
        </thead>
        <tbody className="divide-y divide-slate-200 dark:divide-slate-700">
          {computed.map((r) => (
            <tr key={r.order}>
              <td className="px-2 py-2">{r.order}</td>
              <td className="px-2 py-2">{r.monthOffset}</td>
              <td className="px-2 py-2">{r.dayOfMonth}</td>
              <td className="px-2 py-2">{r.incrementType === 'Percentage' ? `${r.incrementValue}%` : r.incrementType === 'Fixed' ? `$${r.incrementValue}` : '—'}</td>
              <td className="px-2 py-2 font-semibold">${r.total.toLocaleString('es-AR')}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function deliveryBadge(status: string) {
  const value = status?.toLowerCase() ?? ''
  if (value.includes('sent') || value.includes('success')) return <Badge variant="success">{status}</Badge>
  if (value.includes('fail') || value.includes('error')) return <Badge variant="danger">{status}</Badge>
  return <Badge variant="warning">{status}</Badge>
}

function ConfigFinanzasInner() {
  const { companySlug } = useParams<{ companySlug: string }>()
  const slug = companySlug ?? ''
  const toast = useToast()
  const qc = useQueryClient()
  const canViewObligations = usePermission('cuotas')
  const [historyRuleId, setHistoryRuleId] = useState('')
  const [historyObligationId, setHistoryObligationId] = useState('')
  const [historyStatus, setHistoryStatus] = useState('')
  const [confirmRule, setConfirmRule] = useState<ReminderRule | null>(null)
  const [runningRuleId, setRunningRuleId] = useState<string | null>(null)
  const [allowPartial, setAllowPartial] = useState(false)
  const [allowStacking, setAllowStacking] = useState(false)
  const [cap, setCap] = useState('')
  const [maxResubmissions, setMaxResubmissions] = useState('')
  const [saving, setSaving] = useState(false)

  const [templateName, setTemplateName] = useState('Vencimientos estándar')
  const [rows, setRows] = useState<DueDateItem[]>([emptyRow(1), emptyRow(2)])
  const [editingId, setEditingId] = useState<string | null>(null)
  const [templateSaving, setTemplateSaving] = useState(false)

  const settingsQuery = useQuery({
    queryKey: ['finance-settings', slug],
    queryFn: () => apiService.get<FinanceSettings>(`/api/educativa/${slug}/finance-settings`),
    enabled: !!slug,
  })
  const templatesQuery = useQuery({
    queryKey: ['due-date-templates', slug],
    queryFn: () => apiService.get<DueDateTemplate[]>(`/api/educativa/${slug}/finance-settings/due-date-templates`),
    enabled: !!slug,
  })

  const reminderRulesQuery = useQuery({
    queryKey: ['finance-reminder-rules', slug],
    queryFn: () => apiService.get<ReminderRule[]>(`/api/educativa/${slug}/payment-reminders/rules`),
    enabled: !!slug,
  })
  const obligationsQuery = useQuery({
    queryKey: ['finance-reminder-obligations', slug],
    queryFn: async () => {
      const params = 'page=1&pageSize=100'
      const [pending, overdue] = await Promise.all([
        apiService.get<EducativaFinancialPage<EducativaObligationRow>>(`/api/educativa/${slug}/financial/obligations?status=Pending&${params}`),
        apiService.get<EducativaFinancialPage<EducativaObligationRow>>(`/api/educativa/${slug}/financial/obligations?status=Overdue&${params}`),
      ])
      return [...(pending.items ?? []), ...(overdue.items ?? [])]
    },
    enabled: !!slug && canViewObligations,
  })
  const remindersQuery = useQuery({
    queryKey: ['finance-reminders', slug, historyRuleId, historyObligationId, historyStatus],
    queryFn: () => {
      const params = new URLSearchParams({ take: '100' })
      if (historyRuleId) params.set('ruleId', historyRuleId)
      if (historyObligationId) params.set('obligationId', historyObligationId)
      if (historyStatus) params.set('status', historyStatus)
      return apiService.get<ReminderDelivery[]>(`/api/educativa/${slug}/financial/reminders?${params.toString()}`)
    },
    enabled: !!slug,
  })

  const reminderRules = reminderRulesQuery.data ?? []
  const obligations = obligationsQuery.data ?? []
  const reminders = remindersQuery.data ?? []
  const selectedObligation = obligations.find((obligation) => obligation.id === historyObligationId)

  useEffect(() => {
    const data = settingsQuery.data
    if (!data) return
    setAllowPartial(data.allowPartialPayments)
    setAllowStacking(data.allowBenefitStacking)
    setCap(data.maxBenefitCapPercent != null ? String(data.maxBenefitCapPercent) : '')
    setMaxResubmissions(data.defaultMaxResubmissions != null ? String(data.defaultMaxResubmissions) : '')
  }, [settingsQuery.data])

  async function saveSettings() {
    setSaving(true)
    try {
      await apiService.put(`/api/educativa/${slug}/finance-settings`, {
        allowPartialPayments: allowPartial,
        allowBenefitStacking: allowStacking,
        maxBenefitCapPercent: cap === '' ? null : Number(cap),
        defaultMaxResubmissions: maxResubmissions === '' ? null : Number(maxResubmissions),
      })
      await settingsQuery.refetch()
      toast('Configuración financiera guardada.', 'success')
    } catch (err) {
      toast(getApiError(err) || 'No se pudo guardar.', 'error')
    } finally {
      setSaving(false)
    }
  }

  function updateRow(index: number, patch: Partial<DueDateItem>) {
    setRows((prev) => prev.map((r, i) => i === index ? { ...r, ...patch } : r))
  }
  function addRow() {
    setRows((prev) => [...prev, emptyRow(prev.length + 1)])
  }
  function removeRow(index: number) {
    setRows((prev) => prev.filter((_, i) => i !== index).map((r, i) => ({ ...r, order: i + 1 })))
  }
  function loadTemplate(t: DueDateTemplate) {
    setEditingId(t.id)
    setTemplateName(t.name)
    setRows(t.items.map((i) => ({ ...i })))
  }
  function resetTemplate() {
    setEditingId(null)
    setTemplateName('Vencimientos estándar')
    setRows([emptyRow(1), emptyRow(2)])
  }

  async function runReminders() {
    if (!confirmRule) return
    setRunningRuleId(confirmRule.id)
    try {
      const result = await apiService.post<{ total: number; items: ReminderDelivery[] }>(
        `/api/educativa/${slug}/financial/reminders/run`,
        { ruleId: confirmRule.id },
      )
      toast(`${result.total} recordatorio(s) procesado(s).`, 'success')
      setConfirmRule(null)
      await qc.invalidateQueries({ queryKey: ['finance-reminders', slug] })
    } catch (err) {
      toast(getApiError(err) || 'No se pudieron ejecutar los recordatorios.', 'error')
    } finally {
      setRunningRuleId(null)
    }
  }

  async function saveTemplate() {
    if (!templateName.trim() || rows.length === 0) return
    setTemplateSaving(true)
    try {
      const payload = {
        name: templateName,
        isActive: true,
        items: rows.map((r, i) => ({
          order: i + 1,
          monthOffset: Number(r.monthOffset) || 0,
          dayOfMonth: Number(r.dayOfMonth) || 10,
          incrementType: r.incrementType,
          incrementValue: Number(r.incrementValue) || 0,
          maxIncrementAmount: r.maxIncrementAmount == null ? null : Number(r.maxIncrementAmount),
          isActive: true,
        })),
      }
      if (editingId) {
        await apiService.put(`/api/educativa/${slug}/finance-settings/due-date-templates/${editingId}`, payload)
      } else {
        await apiService.post(`/api/educativa/${slug}/finance-settings/due-date-templates`, payload)
      }
      await templatesQuery.refetch()
      resetTemplate()
      toast('Plantilla de vencimientos guardada.', 'success')
    } catch (err) {
      toast(getApiError(err) || 'No se pudo guardar la plantilla.', 'error')
    } finally {
      setTemplateSaving(false)
    }
  }

  return (
    <div className="space-y-5">
      <div className="rounded-2xl border border-slate-200 bg-white text-slate-900 shadow-sm dark:border-slate-700 dark:bg-slate-900 dark:text-white p-5 sm:p-6">
        <h1 className="text-xl font-black sm:text-2xl">Configuración financiera</h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Pagos parciales, acumulación de beneficios, topes y vencimientos.</p>
      </div>

      <Card className="space-y-4 p-4">
        <label className="flex items-center justify-between gap-3 text-sm">
          <span>Permitir pagos parciales</span>
          <Switch checked={allowPartial} onCheckedChange={setAllowPartial} />
        </label>
        <label className="flex items-center justify-between gap-3 text-sm">
          <span>Permitir acumulación de beneficios compatibles</span>
          <Switch checked={allowStacking} onCheckedChange={setAllowStacking} />
        </label>
        <label className="block text-sm">
          <span className="text-slate-600 dark:text-slate-300">Tope máximo acumulado de beneficios (%)</span>
          <Input type="number" min={0} max={100} value={cap} onChange={(e) => setCap(e.target.value)} className="mt-1" />
        </label>
        <label className="block text-sm">
          <span className="text-slate-600 dark:text-slate-300">Reentregas por defecto (vacío = sin límite)</span>
          <Input type="number" min={0} value={maxResubmissions} onChange={(e) => setMaxResubmissions(e.target.value)} className="mt-1" />
        </label>
        <div className="flex justify-end">
          <Button loading={saving} onClick={saveSettings}>Guardar</Button>
        </div>
      </Card>

      <Card className="space-y-3 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-bold">Plantillas de vencimientos</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">La plantilla aplicada a una cuota queda congelada como snapshot histórico.</p>
          </div>
          <Button variant="outline" size="sm" onClick={resetTemplate}>{editingId ? 'Nueva plantilla' : 'Limpiar'}</Button>
        </div>

        <Input placeholder="Nombre de la plantilla" value={templateName} onChange={(e) => setTemplateName(e.target.value)} />

        <div className="space-y-2">
          {rows.map((r, i) => (
            <div key={i} className="grid gap-2 rounded-lg border border-slate-200 p-2 text-xs dark:border-slate-700 md:grid-cols-[60px_80px_80px_120px_110px_110px_auto]">
              <span className="self-center font-bold">#{i + 1}</span>
              <Input type="number" min={0} title="Meses desde el primero" value={r.monthOffset} onChange={(e) => updateRow(i, { monthOffset: Number(e.target.value) })} />
              <Input type="number" min={1} max={31} title="Día de vencimiento" value={r.dayOfMonth} onChange={(e) => updateRow(i, { dayOfMonth: Number(e.target.value) })} />
              <Select value={r.incrementType} onChange={(e) => updateRow(i, { incrementType: e.target.value })}>
                <option value="None">Sin incremento</option>
                <option value="Percentage">Porcentaje</option>
                <option value="Fixed">Fijo</option>
              </Select>
              <Input type="number" min={0} title="Valor del incremento" value={r.incrementValue} onChange={(e) => updateRow(i, { incrementValue: Number(e.target.value) })} />
              <Input type="number" min={0} title="Tope del incremento (opcional)" value={r.maxIncrementAmount ?? ''} onChange={(e) => updateRow(i, { maxIncrementAmount: e.target.value === '' ? null : Number(e.target.value) })} />
              <Button variant="outline" size="sm" onClick={() => removeRow(i)} disabled={rows.length === 1}>Quitar</Button>
            </div>
          ))}
        </div>

        <div className="flex flex-wrap justify-between gap-2">
          <Button variant="outline" size="sm" onClick={addRow}>Agregar vencimiento</Button>
          <Button loading={templateSaving} onClick={saveTemplate}>{editingId ? 'Guardar cambios' : 'Crear plantilla'}</Button>
        </div>

        <div>
          <p className="mb-1 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Vista previa sobre capital de $50.000</p>
          <SchemaPreview rows={rows} base={50000} />
        </div>

        <div className="divide-y divide-slate-200 dark:divide-slate-700">
          {(templatesQuery.data ?? []).map((t) => (
            <div key={t.id} className="flex flex-wrap items-center justify-between gap-2 py-2 text-sm">
              <div><p className="font-semibold">{t.name}</p><p className="text-xs text-slate-500 dark:text-slate-400">{t.items.length} vencimiento(s){t.isActive ? '' : ' · inactiva'}</p></div>
              <Button variant="outline" size="sm" onClick={() => loadTemplate(t)}>Editar</Button>
            </div>
          ))}
          {(templatesQuery.data ?? []).length === 0 && <p className="py-2 text-sm text-slate-500 dark:text-slate-400">Sin plantillas configuradas.</p>}
        </div>
      </Card>

      <Card className="space-y-4 p-4">
        <div>
          <h2 className="font-bold">Recordatorios financieros</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">Historial por obligación y ejecución manual por regla. La ejecución no envía correos reales en entornos de prueba.</p>
        </div>

        <div>
          <p className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Reglas</p>
          {reminderRulesQuery.isLoading ? (
            <div className="flex justify-center py-4"><Spinner /></div>
          ) : reminderRulesQuery.isError ? (
            <div className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-300">
              <p>No se pudieron cargar las reglas.</p>
              <Button size="sm" variant="outline" className="mt-2" onClick={() => reminderRulesQuery.refetch()}>Reintentar</Button>
            </div>
          ) : reminderRules.length === 0 ? (
            <p className="text-sm text-slate-500 dark:text-slate-400">No hay reglas configuradas. Creá una en Recordatorios de pago.</p>
          ) : (
            <div className="divide-y divide-slate-200 rounded-xl border border-slate-200 dark:divide-slate-700 dark:border-slate-700">
              {reminderRules.map((rule) => (
                <div key={rule.id} className="flex flex-wrap items-center justify-between gap-2 p-3">
                  <div className="min-w-0">
                    <p className="break-words text-sm font-semibold">{rule.name}</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">{rule.isEnabled ? 'Regla activa' : 'Regla inactiva'}</p>
                  </div>
                  <Button
                    size="sm"
                    variant={rule.isEnabled ? 'primary' : 'outline'}
                    disabled={!rule.isEnabled || !!runningRuleId}
                    loading={runningRuleId === rule.id}
                    onClick={() => setConfirmRule(rule)}
                  >
                    Ejecutar
                  </Button>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="grid gap-2 sm:grid-cols-3">
          <label className="text-xs font-semibold text-slate-500 dark:text-slate-400">Filtrar por regla
            <Select className="mt-1" value={historyRuleId} onChange={(e) => setHistoryRuleId(e.target.value)}>
              <option value="">Todas</option>
              {reminderRules.map((rule) => <option key={rule.id} value={rule.id}>{rule.name}</option>)}
            </Select>
          </label>
          <label className="text-xs font-semibold text-slate-500 dark:text-slate-400">Filtrar por obligación
            <Select
              className="mt-1"
              value={historyObligationId}
              onChange={(e) => setHistoryObligationId(e.target.value)}
              disabled={!canViewObligations}
            >
              <option value="">Todas</option>
              {obligations.map((obligation) => (
                <option key={obligation.id} value={obligation.id}>
                  {obligation.studentName} · {obligation.description}
                </option>
              ))}
            </Select>
          </label>
          <label className="text-xs font-semibold text-slate-500 dark:text-slate-400">Estado
            <Select className="mt-1" value={historyStatus} onChange={(e) => setHistoryStatus(e.target.value)}>
              <option value="">Todos</option>
              <option value="Sent">Enviado</option>
              <option value="Failed">Fallido</option>
            </Select>
          </label>
        </div>
        {!canViewObligations && (
          <p className="text-xs text-slate-500 dark:text-slate-400">Para filtrar por obligación necesitás el permiso de Gestión de Cuotas.</p>
        )}
        {selectedObligation && (
          <div className="rounded-xl bg-slate-50 p-3 text-xs text-slate-600 dark:bg-slate-800/60 dark:text-slate-300">
            <p className="font-bold text-slate-800 dark:text-slate-100">{selectedObligation.studentName}</p>
            <p>{selectedObligation.description} · {selectedObligation.trainingName} · {selectedObligation.commissionName}</p>
            <p>Vence {new Date(selectedObligation.dueDateUtc).toLocaleDateString('es-AR')} · Saldo ${selectedObligation.totalToPay.toLocaleString('es-AR')}</p>
          </div>
        )}

        <div>
          <p className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Historial de envíos</p>
          {remindersQuery.isLoading ? (
            <div className="flex justify-center py-6"><Spinner /></div>
          ) : remindersQuery.isError ? (
            <div className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-300">
              <p>No se pudo cargar el historial.</p>
              <Button size="sm" variant="outline" className="mt-2" onClick={() => remindersQuery.refetch()}>Reintentar</Button>
            </div>
          ) : reminders.length === 0 ? (
            <EmptyState title="Sin recordatorios" description="No hay envíos para los filtros seleccionados." />
          ) : (
            <div className="divide-y divide-slate-100 overflow-hidden rounded-xl border border-slate-200 dark:divide-slate-800 dark:border-slate-700">
              {reminders.map((delivery) => {
                const obligation = obligations.find((item) => item.id === delivery.enrollmentObligationId)
                return (
                  <div key={delivery.id} className="min-w-0 p-3">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="break-words text-sm font-bold text-slate-800 dark:text-slate-100">
                          {delivery.studentName} → {delivery.recipientName}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          {delivery.milestone} · {delivery.channels} · {new Date(delivery.createdAtUtc).toLocaleString('es-AR')}
                        </p>
                        {obligation && (
                          <p className="text-xs text-slate-500 dark:text-slate-400">
                            Obligación: {obligation.description} · {obligation.trainingName ?? '—'}
                          </p>
                        )}
                      </div>
                      {deliveryBadge(delivery.status)}
                    </div>
                    <p className="mt-1 break-words text-xs text-slate-500 dark:text-slate-400">{delivery.title}</p>
                    {delivery.error && <p className="mt-1 break-words text-xs text-rose-700 dark:text-rose-300">{delivery.error}</p>}
                  </div>
                )
              })}
            </div>
          )}
        </div>
      </Card>

      <ConfirmModal
        open={!!confirmRule}
        onClose={() => { if (!runningRuleId) setConfirmRule(null) }}
        title="Ejecutar recordatorios"
        message={`¿Ejecutar manualmente la regla “${confirmRule?.name ?? ''}”? Se procesarán las obligaciones pendientes que correspondan.`}
        confirmText="Ejecutar"
        variant="primary"
        loading={!!runningRuleId}
        onConfirm={runReminders}
      />
    </div>
  )
}

export default function ConfigFinanzasPage() {
  return (
    <ToastProvider>
      <ConfigFinanzasInner />
    </ToastProvider>
  )
}
