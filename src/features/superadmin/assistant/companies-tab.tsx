import { useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { getApiError } from '@/lib/api'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Modal } from '@/components/ui/modal'
import { Spinner } from '@/components/ui/spinner'
import { Switch } from '@/components/ui/switch'
import { Textarea } from '@/components/ui/textarea'
import { useToast } from '@/components/ui/toast'
import { listAssistantCompanySettings, updateAssistantCompanySettings } from '@/features/assistant/assistant-api'
import type { AssistantCompanySettings } from '@/types/assistant'
import { ErrorBlock, Field, LoadingBlock } from './shared'
import { formatMoney } from './utils'

export function CompaniesTab() {
  const toast = useToast()
  const queryClient = useQueryClient()
  const query = useQuery({
    queryKey: ['assistant-companies'],
    queryFn: listAssistantCompanySettings,
  })
  const [editing, setEditing] = useState<AssistantCompanySettings | null>(null)
  const [saving, setSaving] = useState(false)
  const [form, setForm] = useState({
    isAiEnabled: true,
    monthlyBudget: '',
    currency: 'USD',
    userDailyMessageLimit: '',
    companyDailyMessageLimit: '',
    alertThresholdPercent: '80',
    disabledTools: '',
  })

  function open(company: AssistantCompanySettings) {
    setEditing(company)
    setForm({
      isAiEnabled: company.isAiEnabled ?? true,
      monthlyBudget: company.monthlyBudget != null ? String(company.monthlyBudget) : '',
      currency: company.currency ?? 'USD',
      userDailyMessageLimit: company.userDailyMessageLimit != null ? String(company.userDailyMessageLimit) : '',
      companyDailyMessageLimit: company.companyDailyMessageLimit != null ? String(company.companyDailyMessageLimit) : '',
      alertThresholdPercent: company.alertThresholdPercent != null ? String(company.alertThresholdPercent) : '80',
      disabledTools: Object.entries(company.enabledTools ?? {})
        .filter(([, value]) => !value)
        .map(([key]) => key)
        .join('\n'),
    })
  }

  async function save() {
    if (!editing) return
    setSaving(true)
    try {
      const numberOrNull = (value: string) => value.trim() === '' ? null : Number(value)
      const disabledTools = form.disabledTools.split(/\r?\n/).map((value) => value.trim()).filter(Boolean)
      const enabledTools = Object.fromEntries(disabledTools.map((key) => [key, false]))

      await updateAssistantCompanySettings(editing.companyId, {
        isAiEnabled: form.isAiEnabled,
        monthlyBudget: numberOrNull(form.monthlyBudget),
        currency: form.currency.trim() || null,
        userDailyMessageLimit: numberOrNull(form.userDailyMessageLimit),
        companyDailyMessageLimit: numberOrNull(form.companyDailyMessageLimit),
        alertThresholdPercent: numberOrNull(form.alertThresholdPercent),
        enabledTools,
      })

      toast('Configuración de la institución guardada.')
      setEditing(null)
      queryClient.invalidateQueries({ queryKey: ['assistant-companies'] })
    } catch (error) {
      toast(getApiError(error), 'error')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-sm font-bold">Instituciones</h2>
        <p className="text-xs text-slate-400">
          IA, presupuesto, límites y herramientas por institución. Los campos vacíos heredan la configuración global.
        </p>
      </div>

      {query.isLoading ? (
        <LoadingBlock label="Cargando instituciones..." />
      ) : query.isError ? (
        <ErrorBlock message={getApiError(query.error)} onRetry={() => query.refetch()} />
      ) : (
        <Card className="overflow-x-auto p-0">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-[10px] uppercase tracking-wide text-slate-400 dark:bg-slate-800/60">
              <tr>
                <th className="px-3 py-2">Institución</th>
                <th className="px-3 py-2">IA</th>
                <th className="px-3 py-2">Presupuesto</th>
                <th className="px-3 py-2">Límites diarios</th>
                <th className="px-3 py-2">Alerta</th>
                <th className="px-3 py-2" />
              </tr>
            </thead>
            <tbody>
              {(query.data ?? []).map((company) => (
                <tr key={company.companyId} className="border-t border-slate-100 dark:border-slate-800">
                  <td className="px-3 py-2">
                    <p className="font-semibold text-slate-700 dark:text-slate-200">{company.companyName}</p>
                    <p className="text-[10px] text-slate-400">{company.companySlug}</p>
                  </td>
                  <td className="px-3 py-2">{company.isAiEnabled === false ? 'Deshabilitada' : 'Habilitada'}</td>
                  <td className="px-3 py-2">
                    {company.monthlyBudget != null
                      ? formatMoney(company.monthlyBudget, company.currency ?? 'USD')
                      : 'Global'}
                  </td>
                  <td className="px-3 py-2">
                    {company.userDailyMessageLimit != null ? company.userDailyMessageLimit : 'Global'} /{' '}
                    {company.companyDailyMessageLimit != null ? company.companyDailyMessageLimit : 'Global'}
                  </td>
                  <td className="px-3 py-2">
                    {company.alertThresholdPercent != null ? String(company.alertThresholdPercent) + '%' : '80%'}
                  </td>
                  <td className="px-3 py-2 text-right">
                    <Button size="sm" variant="outline" onClick={() => open(company)}>Editar</Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}

      <Modal
        open={!!editing}
        onClose={() => setEditing(null)}
        title="Configuración de Clicky por institución"
        description={editing ? editing.companyName : undefined}
        className="dark !bg-cc-bg sm:max-w-2xl"
        portal
      >
        {editing && (
          <div className="space-y-3 bg-cc-bg p-4">
            <div className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 p-3 dark:border-slate-700">
              <div>
                <p className="text-xs font-bold">IA habilitada para la institución</p>
                <p className="text-[10px] text-slate-400">Si se deshabilita, Clicky sigue con respuestas determinísticas.</p>
              </div>
              <Switch
                checked={form.isAiEnabled}
                onCheckedChange={(value) => setForm((previous) => ({ ...previous, isAiEnabled: value }))}
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Presupuesto mensual (vacío = global)">
                <Input inputMode="decimal" value={form.monthlyBudget} onChange={(event) => setForm((previous) => ({ ...previous, monthlyBudget: event.target.value }))} />
              </Field>
              <Field label="Moneda">
                <Input maxLength={3} value={form.currency} onChange={(event) => setForm((previous) => ({ ...previous, currency: event.target.value }))} />
              </Field>
              <Field label="Límite diario por usuario">
                <Input inputMode="numeric" value={form.userDailyMessageLimit} onChange={(event) => setForm((previous) => ({ ...previous, userDailyMessageLimit: event.target.value }))} />
              </Field>
              <Field label="Límite diario por institución">
                <Input inputMode="numeric" value={form.companyDailyMessageLimit} onChange={(event) => setForm((previous) => ({ ...previous, companyDailyMessageLimit: event.target.value }))} />
              </Field>
              <Field label="Alerta de consumo (%)">
                <Input inputMode="numeric" value={form.alertThresholdPercent} onChange={(event) => setForm((previous) => ({ ...previous, alertThresholdPercent: event.target.value }))} />
              </Field>
            </div>

            <Field label="Herramientas deshabilitadas (una por línea)">
              <Textarea
                rows={4}
                value={form.disabledTools}
                placeholder={'operation.create_student\nread.admin.students_summary'}
                onChange={(event) => setForm((previous) => ({ ...previous, disabledTools: event.target.value }))}
              />
            </Field>
            <p className="text-[10px] text-slate-400">
              Vacío = todas habilitadas. Las claves de operación usan el prefijo operation. (por ejemplo operation.create_student).
            </p>

            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setEditing(null)} disabled={saving}>Cancelar</Button>
              <Button onClick={() => void save()} disabled={saving}>
                {saving ? <Spinner className="h-3.5 w-3.5" /> : null}
                Guardar
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  )
}
