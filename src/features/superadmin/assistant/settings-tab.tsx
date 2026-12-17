import { useEffect, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Settings2 } from 'lucide-react'
import { apiService, getApiError } from '@/lib/api'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { useToast } from '@/components/ui/toast'
import { CAPABILITIES_QUERY_KEY } from '@/features/assistant/use-clicky-flags'
import { getAssistantSettings, updateAssistantSettings } from '@/features/assistant/assistant-api'
import { formatAssistantDate } from '@/features/assistant/assistant-labels'
import type { AssistantGlobalSettings, UpdateAssistantGlobalSettingsRequest } from '@/types/assistant'
import { ErrorBlock, Field, InfoRow, LoadingBlock, ToggleRow } from './shared'

export function SettingsTab() {
  const toast = useToast()
  const queryClient = useQueryClient()
  const settingsQuery = useQuery({ queryKey: ['assistant-settings'], queryFn: getAssistantSettings })
  const [form, setForm] = useState<UpdateAssistantGlobalSettingsRequest | null>(null)

  useEffect(() => {
    if (settingsQuery.data) setForm(toSettingsRequest(settingsQuery.data))
  }, [settingsQuery.data])

  const mutation = useMutation({
    mutationFn: (request: UpdateAssistantGlobalSettingsRequest) => updateAssistantSettings(request),
    onSuccess: (saved) => {
      toast('Configuración guardada.')
      setForm(toSettingsRequest(saved))
      queryClient.setQueryData(['assistant-settings'], saved)
      void queryClient.invalidateQueries({ queryKey: CAPABILITIES_QUERY_KEY })
      queryClient.invalidateQueries({ queryKey: ['assistant-stats'] })
    },
    onError: (error) => toast(getApiError(error), 'error'),
  })

  if (settingsQuery.isError) {
    return <ErrorBlock message={getApiError(settingsQuery.error)} onRetry={() => settingsQuery.refetch()} />
  }

  if (settingsQuery.isLoading || !form) return <LoadingBlock label="Cargando configuración..." />

  function update<K extends keyof UpdateAssistantGlobalSettingsRequest>(
    key: K,
    value: UpdateAssistantGlobalSettingsRequest[K],
  ) {
    setForm((current) => current ? { ...current, [key]: value } : current)
  }

  return (
    <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_320px]">
      <Card className="space-y-5 p-5">
        <div>
          <h2 className="text-sm font-bold">Configuración global</h2>
          <p className="text-xs text-slate-400">Aplica a todas las instituciones. El proveedor activo se elige en “Proveedores IAâ€.</p>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <ToggleRow
            label="Chatbot habilitado"
            description="Interruptor maestro. Si está apagado, Clicky no aparece en ninguna sección y no se inician conversaciones."
            checked={form.chatbotEnabled}
            onChange={(value) => update('chatbotEnabled', value)}
          />
          <ToggleRow
            label="IA habilitada"
            description="Si está apagada, solo se usan respuestas determinísticas."
            checked={form.aiEnabled}
            onChange={(value) => update('aiEnabled', value)}
          />
        </div>

        <div className="rounded-2xl border border-slate-200 p-4 dark:border-slate-700">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Clicky Â· visibilidad por sección
              </h3>
              <p className="mt-1 text-[11px] leading-relaxed text-slate-400">
                Flags globales e independientes. Si una sección está apagada, Clicky no se monta ni inicia
                conversaciones desde ese contexto. El interruptor maestro sigue teniendo prioridad.
              </p>
            </div>
            <Badge variant="info">Global</Badge>
          </div>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <ToggleRow
              label="Clicky.Landing.Enabled"
              description="Landing principal y páginas públicas comerciales (incluye login público)."
              checked={form.landingEnabled}
              onChange={(value) => update('landingEnabled', value)}
            />
            <ToggleRow
              label="Clicky.Students.Enabled"
              description="Paneles de alumnos y socios donde Clicky ya está montado. No crea superficies nuevas."
              checked={form.studentsEnabled}
              onChange={(value) => update('studentsEnabled', value)}
            />
            <ToggleRow
              label="Clicky.Admins.Enabled"
              description="Paneles administrativos institucionales. No incluye SuperAdmin."
              checked={form.adminsEnabled}
              onChange={(value) => update('adminsEnabled', value)}
            />
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Timeout (segundos)">
            <Input type="number" min={1} max={300} value={form.timeoutSeconds} onChange={(event) => update('timeoutSeconds', Number(event.target.value))} />
          </Field>
          <Field label="Máximo de tokens">
            <Input type="number" min={1} max={100000} value={form.maxTokens} onChange={(event) => update('maxTokens', Number(event.target.value))} />
          </Field>
          <Field label="Límite diario por usuario">
            <Input type="number" min={0} value={form.userDailyMessageLimit} onChange={(event) => update('userDailyMessageLimit', Number(event.target.value))} />
          </Field>
          <Field label="Límite diario por empresa">
            <Input type="number" min={0} value={form.companyDailyMessageLimit} onChange={(event) => update('companyDailyMessageLimit', Number(event.target.value))} />
          </Field>
          <Field label="Presupuesto mensual" hint="Opcional. Si lo dejás vacío, no se aplica límite de gasto de IA.">
            <Input type="number" min={0} step="0.01" value={form.monthlyBudget ?? ''} onChange={(event) => update('monthlyBudget', event.target.value === '' ? null : Number(event.target.value))} />
          </Field>
          <Field label="Moneda">
            <Input maxLength={3} value={form.currency} onChange={(event) => update('currency', event.target.value.toUpperCase())} />
          </Field>
          <Field label="Email de soporte">
            <Input type="email" value={form.supportEmail ?? ''} onChange={(event) => update('supportEmail', event.target.value || null)} placeholder="soporte@classclick.com.ar" />
          </Field>
          <Field label="Retención del historial (días)">
            <Input type="number" min={1} max={3650} value={form.historyRetentionDays} onChange={(event) => update('historyRetentionDays', Number(event.target.value))} />
          </Field>
        </div>

        <p className="rounded-xl bg-slate-50 p-3 text-[11px] leading-relaxed text-slate-500 dark:bg-slate-800/60 dark:text-slate-400">
          Los límites diarios por usuario y por empresa aplican a usuarios autenticados. Las conversaciones anónimas se controlan por rate limit por IP y no se asocian a una empresa. El presupuesto se controla con costo estimado por tokens; el costo real del proveedor no está integrado.
        </p>

        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 p-3 dark:border-slate-700">
          <p className="text-xs text-slate-500 dark:text-slate-400">Ejecutá manualmente la retención de conversaciones antiguas según los días configurados.</p>
          <Button
            variant="outline"
            size="sm"
            onClick={async () => {
              try {
                const result = await apiService.post<{ deletedConversations: number }>('/api/superadmin/assistant/retention/run')
                toast(`Retención ejecutada: ${result.deletedConversations} conversaciones eliminadas.`)
              } catch (err) {
                toast(getApiError(err), 'error')
              }
            }}
          >
            Ejecutar retención ahora
          </Button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 pt-4 dark:border-slate-700">
          <p className="text-[11px] text-slate-400">Actualizado: {formatAssistantDate(settingsQuery.data?.updatedAtUtc)}</p>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={() => settingsQuery.data && setForm(toSettingsRequest(settingsQuery.data))}>Descartar</Button>
            <Button size="sm" loading={mutation.isPending} onClick={() => mutation.mutate(form)}>Guardar cambios</Button>
          </div>
        </div>
      </Card>

      <Card className="h-fit space-y-3 p-5">
        <div className="flex items-center gap-2">
          <Settings2 className="h-4 w-4 text-slate-400" />
          <h3 className="text-sm font-bold">Estado actual</h3>
        </div>
        <InfoRow label="Proveedor activo" value={settingsQuery.data?.activeProviderId ?? 'Sin configurar'} />
        <InfoRow label="Modelo activo" value={settingsQuery.data?.activeModelId ?? 'Sin configurar'} />
        <InfoRow label="Chatbot" value={settingsQuery.data?.chatbotEnabled ? 'Habilitado' : 'Deshabilitado'} />
        <InfoRow label="IA" value={settingsQuery.data?.aiEnabled ? 'Habilitada' : 'Deshabilitada'} />
        <InfoRow label="Clicky landing" value={settingsQuery.data?.landingEnabled === false ? 'Deshabilitado' : 'Habilitado'} />
        <InfoRow label="Clicky alumnos" value={settingsQuery.data?.studentsEnabled === false ? 'Deshabilitado' : 'Habilitado'} />
        <InfoRow label="Clicky admins" value={settingsQuery.data?.adminsEnabled === false ? 'Deshabilitado' : 'Habilitado'} />
        <InfoRow label="Actualizado por" value={settingsQuery.data?.updatedByUserId ?? '-'} />
        <p className="rounded-xl bg-slate-50 p-3 text-[11px] leading-relaxed text-slate-500 dark:bg-slate-800/60 dark:text-slate-400">
          Clicky usa credenciales cifradas o referencias seguras del servidor. Las claves nunca se muestran en el frontend.
        </p>
      </Card>
    </div>
  )
}

function toSettingsRequest(settings: AssistantGlobalSettings): UpdateAssistantGlobalSettingsRequest {
  return {
    chatbotEnabled: settings.chatbotEnabled,
    aiEnabled: settings.aiEnabled,
    landingEnabled: settings.landingEnabled ?? true,
    studentsEnabled: settings.studentsEnabled ?? true,
    adminsEnabled: settings.adminsEnabled ?? true,
    timeoutSeconds: settings.timeoutSeconds,
    maxTokens: settings.maxTokens,
    userDailyMessageLimit: settings.userDailyMessageLimit,
    companyDailyMessageLimit: settings.companyDailyMessageLimit,
    monthlyBudget: settings.monthlyBudget ?? null,
    currency: settings.currency || 'USD',
    supportEmail: settings.supportEmail ?? null,
    historyRetentionDays: settings.historyRetentionDays,
  }
}
