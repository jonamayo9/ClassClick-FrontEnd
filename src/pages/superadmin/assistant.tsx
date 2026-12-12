import { useEffect, useRef, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  Activity,
  AlertCircle,
  BookOpen,
  Bot,
  Building2,
  CheckCircle2,
  ChevronRight,
  Cog,
  Database,
  LifeBuoy,
  MessageSquareText,
  Plus,
  RefreshCw,
  Search,
  Settings2,
  Sparkles,
} from 'lucide-react'
import { apiService, getApiError } from '@/lib/api'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { EmptyState } from '@/components/ui/empty-state'
import { Input } from '@/components/ui/input'
import { Modal } from '@/components/ui/modal'
import { Pagination } from '@/components/ui/pagination'
import { Select } from '@/components/ui/select'
import { Spinner } from '@/components/ui/spinner'
import { Switch } from '@/components/ui/switch'
import { Textarea } from '@/components/ui/textarea'
import { useToast } from '@/components/ui/toast'
import { ClickMascot } from '@/features/assistant/components/click-mascot'
import { CAPABILITIES_QUERY_KEY } from '@/features/assistant/use-clicky-flags'
import {
  activateAssistantProvider,
  createAssistantKnowledge,
  createAssistantProvider,
  deleteAssistantProviderCredential,
  getAssistantAdminConversation,
  getAssistantAdminSupportRequest,
  getAssistantKnowledgeHistory,
  getAssistantProviderCatalog,
  getAssistantSettings,
  getAssistantStatistics,
  importAssistantKnowledgeSeed,
  listAssistantAdminConversations,
  listAssistantCompanySettings,
  listAssistantAdminSupportRequests,
  listAssistantAudit,
  listAssistantKnowledge,
  listAssistantProviders,
  saveAssistantProviderCredential,
  setAssistantKnowledgeActive,
  setAssistantProviderEnabled,
  testAssistantProviderConnection,
  updateAssistantKnowledge,
  updateAssistantCompanySettings,
  updateAssistantProvider,
  updateAssistantSettings,
} from '@/features/assistant/assistant-api'
import {
  AUDIT_EVENT_LABEL,
  CONVERSATION_STATUS_LABEL,
  CONVERSATION_STATUS_VARIANT,
  KNOWLEDGE_AUDIENCE_LABEL,
  KNOWLEDGE_CATEGORY_LABEL,
  KNOWLEDGE_CATEGORY_OPTIONS,
  MESSAGE_SENDER_LABEL,
  SUPPORT_CATEGORY_LABEL,
  SUPPORT_STATUS_LABEL,
  SUPPORT_STATUS_VARIANT,
  formatAssistantDate,
} from '@/features/assistant/assistant-labels'
import type {
  AssistantAdminConversationListItem,
  AssistantAdminSupportRequest,
  AssistantCompanySettings,
  AssistantGlobalSettings,
  AssistantKnowledgeArticle,
  AssistantKnowledgeAudience,
  AssistantKnowledgeRequest,
  AssistantModelCatalogItem,
  AssistantProviderCatalog,
  AssistantProviderCatalogItem,
  AssistantProviderConfiguration,
  AssistantProviderConnectionTestResult,
  AssistantUsageBreakdown,
  UpdateAssistantCompanySettingsRequest,
  UpdateAssistantGlobalSettingsRequest,
} from '@/types/assistant'
import { cn } from '@/lib/utils'

type AdminTab =
  | 'overview'
  | 'settings'
  | 'companies'
  | 'providers'
  | 'knowledge'
  | 'conversations'
  | 'support'
  | 'statistics'
  | 'audit'

const TABS: { id: AdminTab; label: string; icon: React.ReactNode }[] = [
  { id: 'overview', label: 'Resumen', icon: <Activity className="h-3.5 w-3.5" /> },
  { id: 'settings', label: 'Configuración', icon: <Cog className="h-3.5 w-3.5" /> },
  { id: 'companies', label: 'Instituciones', icon: <Building2 className="h-3.5 w-3.5" /> },
  { id: 'providers', label: 'Proveedores IA', icon: <Bot className="h-3.5 w-3.5" /> },
  { id: 'knowledge', label: 'Base de ayuda', icon: <BookOpen className="h-3.5 w-3.5" /> },
  { id: 'conversations', label: 'Conversaciones', icon: <MessageSquareText className="h-3.5 w-3.5" /> },
  { id: 'support', label: 'Soporte', icon: <LifeBuoy className="h-3.5 w-3.5" /> },
  { id: 'statistics', label: 'Estadísticas', icon: <Activity className="h-3.5 w-3.5" /> },
  { id: 'audit', label: 'Auditoría', icon: <Database className="h-3.5 w-3.5" /> },
]

interface CompanyOption { id: string; name: string }

export function SuperAdminAssistantPage() {
  const [tab, setTab] = useState<AdminTab>('overview')

  return (
    <div className="space-y-5 pb-8">
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-slate-950 via-slate-900 to-blue-950 p-5 text-white shadow-xl sm:p-6">
        <div className="absolute -right-20 -top-24 h-64 w-64 rounded-full bg-blue-500/20 blur-3xl" />
        <div className="relative">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <span className="flex h-10 w-10 items-center justify-center rounded-full border border-white/60 bg-[#F8FBFF] p-0.5 shadow-lg">
                  <ClickMascot variant="face" size={36} className="h-full w-full" />
                </span>
                <h1 className="text-xl font-black tracking-tight sm:text-2xl">Clicky Â· Asistente ClassClick</h1>
              </div>
              <p className="mt-1.5 max-w-2xl text-sm text-slate-400">
                Configuración global, proveedores de IA, base de conocimiento, conversaciones y trazabilidad.
              </p>
            </div>
            <Badge variant="info" className="border border-white/10 bg-white/10 text-blue-100">Solo SuperAdmin</Badge>
          </div>

          <div className="mt-4 flex gap-1 overflow-x-auto pb-1 scrollbar-hide">
            {TABS.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={cn(
                  'inline-flex shrink-0 items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold transition',
                  tab === item.id ? 'bg-white text-slate-900 shadow' : 'bg-white/5 text-slate-300 hover:bg-white/10',
                )}
              >
                {item.icon}
                {item.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {tab === 'overview' && <OverviewTab onTabChange={setTab} />}
      {tab === 'settings' && <SettingsTab />}
      {tab === 'providers' && <ProvidersTab />}
      {tab === 'companies' && <CompaniesTab />}
      {tab === 'knowledge' && <KnowledgeTab />}
      {tab === 'conversations' && <ConversationsTab />}
      {tab === 'support' && <SupportTab />}
      {tab === 'statistics' && <StatisticsTab />}
      {tab === 'audit' && <AuditTab />}
    </div>
  )
}

function OverviewTab({ onTabChange }: { onTabChange: (tab: AdminTab) => void }) {
  const settingsQuery = useQuery({ queryKey: ['assistant-settings'], queryFn: getAssistantSettings })
  const statsQuery = useQuery({ queryKey: ['assistant-stats', 'overview'], queryFn: () => getAssistantStatistics() })
  const conversationsQuery = useQuery({
    queryKey: ['assistant-admin-conversations', 'overview'],
    queryFn: () => listAssistantAdminConversations({ page: 1, pageSize: 5 }),
  })
  const supportQuery = useQuery({
    queryKey: ['assistant-admin-support', 'overview'],
    queryFn: () => listAssistantAdminSupportRequests({ page: 1, pageSize: 5 }),
  })
  const auditQuery = useQuery({
    queryKey: ['assistant-admin-audit', 'overview'],
    queryFn: () => listAssistantAudit({ page: 1, pageSize: 5 }),
  })

  const settings = settingsQuery.data
  const stats = statsQuery.data

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard icon={<Bot className="h-4 w-4" />} label="Chatbot" value={settings?.chatbotEnabled ? 'Activo' : 'Apagado'} tone={settings?.chatbotEnabled ? 'emerald' : 'slate'} hint={settings?.aiEnabled ? 'IA habilitada' : 'Modo sin IA'} />
        <StatCard icon={<MessageSquareText className="h-4 w-4" />} label="Conversaciones" value={String(stats?.totalConversations ?? 0)} tone="blue" hint={`${stats?.activeConversations ?? 0} activas`} />
        <StatCard icon={<LifeBuoy className="h-4 w-4" />} label="Soporte abierto" value={String((stats?.supportRequestsOpen ?? 0) + (stats?.supportRequestsInProgress ?? 0))} tone="amber" hint={`${stats?.supportRequestsResolved ?? 0} resueltas`} />
        <StatCard icon={<Sparkles className="h-4 w-4" />} label="Tokens" value={formatNumber(stats?.totalTokens ?? 0)} tone="violet" hint={`${formatMoney(stats?.estimatedCost ?? 0, stats?.currency ?? 'USD')} estimado`} />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <QuickPanel
          title="Conversaciones recientes"
          action="Ver todas"
          onAction={() => onTabChange('conversations')}
          loading={conversationsQuery.isLoading}
          empty={!conversationsQuery.data?.items.length ? 'Sin conversaciones registradas.' : undefined}
        >
          {conversationsQuery.data?.items.map((item) => (
            <div key={item.id} className="flex items-center gap-2 rounded-xl border border-slate-200 p-2.5 dark:border-slate-700">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-600 dark:bg-blue-950/40 dark:text-blue-300">
                <MessageSquareText className="h-4 w-4" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-bold">{item.title}</p>
                <p className="truncate text-[10px] text-slate-400">
                  {item.userEmail ?? 'Anónimo'} Â· {item.companyName ?? 'Sin institución'}
                </p>
              </div>
              <Badge variant={CONVERSATION_STATUS_VARIANT[item.status]} className="shrink-0 text-[9px]">
                {CONVERSATION_STATUS_LABEL[item.status]}
              </Badge>
            </div>
          ))}
        </QuickPanel>

        <QuickPanel
          title="Solicitudes de soporte"
          action="Ver bandeja"
          onAction={() => onTabChange('support')}
          loading={supportQuery.isLoading}
          empty={!supportQuery.data?.items.length ? 'No hay solicitudes de soporte.' : undefined}
        >
          {supportQuery.data?.items.map((item) => (
            <div key={item.id} className="flex items-center gap-2 rounded-xl border border-slate-200 p-2.5 dark:border-slate-700">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-amber-50 text-amber-600 dark:bg-amber-950/40 dark:text-amber-300">
                <LifeBuoy className="h-4 w-4" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-bold">{item.publicCaseId}</p>
                <p className="truncate text-[10px] text-slate-400">{item.summary}</p>
              </div>
              <Badge variant={SUPPORT_STATUS_VARIANT[item.status]} className="shrink-0 text-[9px]">
                {SUPPORT_STATUS_LABEL[item.status]}
              </Badge>
            </div>
          ))}
        </QuickPanel>
      </div>

      <Card className="p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-bold">Últimos eventos</h2>
            <p className="text-[11px] text-slate-400">Actividad reciente del asistente</p>
          </div>
          <Button size="sm" variant="outline" onClick={() => onTabChange('audit')}>
            Ver auditoría <ChevronRight className="h-3.5 w-3.5" />
          </Button>
        </div>
        <div className="mt-3 space-y-1.5">
          {auditQuery.data?.items.length ? auditQuery.data.items.map((event) => (
            <div key={event.id} className="flex items-center gap-2 text-[11px]">
              <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-blue-500" />
              <span className="min-w-0 flex-1 truncate font-medium text-slate-600 dark:text-slate-300">{AUDIT_EVENT_LABEL[event.eventType]}</span>
              <span className="shrink-0 text-slate-400">{formatAssistantDate(event.createdAtUtc)}</span>
            </div>
          )) : (
            <p className="py-4 text-center text-xs text-slate-400">Sin eventos recientes.</p>
          )}
        </div>
      </Card>
    </div>
  )
}

function SettingsTab() {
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

  if (settingsQuery.isLoading || !form) return <LoadingBlock label="Cargando configuración..." />

  if (settingsQuery.isError) {
    return <ErrorBlock message={getApiError(settingsQuery.error)} onRetry={() => settingsQuery.refetch()} />
  }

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
          <Field label="Presupuesto mensual" hint="Opcional. Dejalo vacío para no fijar límite.">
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

function findCatalogProvider(catalog: AssistantProviderCatalog | undefined, providerId: string) {
  return catalog?.providers.find((provider) => provider.providerId === providerId)
}

function findCatalogModel(provider: AssistantProviderCatalogItem | undefined, modelId: string) {
  return provider?.models.find((model) => model.modelId === modelId)
}

function providerDisplay(providerId: string, catalog?: AssistantProviderCatalog) {
  return findCatalogProvider(catalog, providerId)?.displayName ?? providerId
}

function modelDisplay(providerId: string, modelId: string, catalog?: AssistantProviderCatalog) {
  return findCatalogModel(findCatalogProvider(catalog, providerId), modelId)?.displayName ?? modelId
}

function modelOptionLabel(model: AssistantModelCatalogItem) {
  return model.displayName + ' — ' + model.description + (model.recommended ? ' Â· Recomendado' : '')
}

function ProvidersTab() {
  const toast = useToast()
  const queryClient = useQueryClient()
  const catalogQuery = useQuery({ queryKey: ['assistant-provider-catalog'], queryFn: getAssistantProviderCatalog })
  const providersQuery = useQuery({ queryKey: ['assistant-providers'], queryFn: listAssistantProviders })
  const settingsQuery = useQuery({ queryKey: ['assistant-settings'], queryFn: getAssistantSettings })
  const [editor, setEditor] = useState<AssistantProviderConfiguration | 'new' | null>(null)

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ['assistant-providers'] })
    queryClient.invalidateQueries({ queryKey: ['assistant-settings'] })
  }

  const enabledMutation = useMutation({
    mutationFn: ({ id, enabled }: { id: string; enabled: boolean }) => setAssistantProviderEnabled(id, enabled),
    onSuccess: () => { toast('Proveedor actualizado.'); invalidate() },
    onError: (error) => toast(getApiError(error), 'error'),
  })
  const activateMutation = useMutation({
    mutationFn: activateAssistantProvider,
    onSuccess: () => { toast('Proveedor activado.'); invalidate() },
    onError: (error) => toast(getApiError(error), 'error'),
  })

  const activeProviderId = settingsQuery.data?.activeProviderId
  const activeModelId = settingsQuery.data?.activeModelId
  const catalog = catalogQuery.data

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-sm font-bold">Proveedores de IA</h2>
          <p className="text-xs text-slate-400">Configuración global. Las instituciones heredan este proveedor; los costos se asignan automáticamente.</p>
        </div>
        <Button
          size="sm"
          onClick={() => setEditor('new')}
          disabled={catalogQuery.isLoading || !catalog?.providers.length}
        >
          <Plus className="h-3.5 w-3.5" />
          Nuevo proveedor
        </Button>
      </div>

      {catalogQuery.isError && (
        <ErrorBlock message={getApiError(catalogQuery.error)} onRetry={() => catalogQuery.refetch()} />
      )}

      {providersQuery.isLoading ? (
        <LoadingBlock label="Cargando proveedores..." />
      ) : providersQuery.isError ? (
        <ErrorBlock message={getApiError(providersQuery.error)} onRetry={() => providersQuery.refetch()} />
      ) : providersQuery.data?.length ? (
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {providersQuery.data.map((provider) => {
            const isActive = provider.providerId === activeProviderId && provider.modelId === activeModelId
            const supported = !!findCatalogModel(findCatalogProvider(catalog, provider.providerId), provider.modelId)

            return (
              <Card key={provider.id} className={cn('space-y-3 p-4', isActive && 'ring-2 ring-blue-500')}>
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <p className="truncate text-sm font-black">{providerDisplay(provider.providerId, catalog)}</p>
                      {isActive && <Badge variant="info" className="text-[9px]">Activo</Badge>}
                      {provider.isDefault && <Badge variant="violet" className="text-[9px]">Predeterminado</Badge>}
                    </div>
                    <p className="mt-0.5 truncate text-xs text-slate-500 dark:text-slate-400">
                      {modelDisplay(provider.providerId, provider.modelId, catalog)}
                    </p>
                  </div>
                  <Switch checked={provider.isEnabled} disabled={enabledMutation.isPending} onCheckedChange={(enabled) => enabledMutation.mutate({ id: provider.id, enabled })} />
                </div>

                <div className="flex flex-wrap gap-2">
                  <Badge variant={provider.hasCredential ? 'success' : 'warning'}>
                    {provider.hasCredential ? 'Credencial configurada' : 'Sin credencial'}
                  </Badge>
                  {!supported && <Badge variant="warning">Configuración existente</Badge>}
                </div>

                <div className="flex flex-wrap items-center gap-2 border-t border-slate-200 pt-3 dark:border-slate-700">
                  <Button size="sm" variant="outline" onClick={() => setEditor(provider)}>Editar</Button>
                  <Button
                    size="sm"
                    disabled={!provider.isEnabled || isActive || activateMutation.isPending}
                    onClick={() => activateMutation.mutate(provider.id)}
                    className="bg-blue-600 text-white"
                  >
                    {isActive ? 'En uso' : 'Activar'}
                  </Button>
                </div>
              </Card>
            )
          })}
        </div>
      ) : (
        <Card><EmptyState title="Sin proveedores" description="Configurá un proveedor para habilitar respuestas con IA." /></Card>
      )}

      <ProviderEditor
        editor={editor}
        catalog={catalog}
        onClose={() => setEditor(null)}
        onPersisted={invalidate}
        onSaved={() => { setEditor(null); invalidate() }}
      />
    </div>
  )
}

function ProviderEditor({
  editor,
  catalog,
  onClose,
  onPersisted,
  onSaved,
}: {
  editor: AssistantProviderConfiguration | 'new' | null
  catalog?: AssistantProviderCatalog
  onClose: () => void
  onPersisted: () => void
  onSaved: () => void
}) {
  const toast = useToast()
  const isEdit = editor !== 'new' && editor !== null
  const persistedIdRef = useRef<string | null>(null)
  const [savedProviderId, setSavedProviderId] = useState<string | null>(null)
  const [providerId, setProviderId] = useState('')
  const [modelId, setModelId] = useState('')
  const [isEnabled, setIsEnabled] = useState(true)
  const [timeoutSeconds, setTimeoutSeconds] = useState(30)
  const [parametersJson, setParametersJson] = useState('')
  const [apiKey, setApiKey] = useState('')
  const [credentialReference, setCredentialReference] = useState('')
  const [removeCredential, setRemoveCredential] = useState(false)
  const [credentialConfigured, setCredentialConfigured] = useState(false)
  const [testResult, setTestResult] = useState<AssistantProviderConnectionTestResult | null>(null)
  const [formError, setFormError] = useState('')
  const isExisting = isEdit || savedProviderId != null

  const selectedProvider = findCatalogProvider(catalog, providerId)
  const selectedModel = findCatalogModel(selectedProvider, modelId)
  const existingModel: AssistantModelCatalogItem | null = modelId && !selectedModel
    ? {
        modelId,
        displayName: modelId,
        description: 'Configuración existente',
        recommended: false,
        defaultTimeoutSeconds: timeoutSeconds,
      }
    : null
  const modelOptions = selectedProvider
    ? [...selectedProvider.models, ...(existingModel ? [existingModel] : [])]
    : existingModel
      ? [existingModel]
      : []

  useEffect(() => {
    if (!editor) return
    if (editor === 'new') {
      const firstProvider = catalog?.providers.find((provider) => provider.models.some((model) => model.recommended))
        ?? catalog?.providers[0]
      const firstModel = firstProvider?.models.find((model) => model.recommended) ?? firstProvider?.models[0]
      setProviderId(firstProvider?.providerId ?? '')
      setModelId(firstModel?.modelId ?? '')
      setIsEnabled(true)
      setTimeoutSeconds(firstModel?.defaultTimeoutSeconds ?? 30)
      setParametersJson('')
      setApiKey('')
      setCredentialReference('')
      setRemoveCredential(false)
      setCredentialConfigured(false)
      persistedIdRef.current = null
      setSavedProviderId(null)
      setTestResult(null)
      setFormError('')
      return
    }
    setProviderId(editor.providerId)
    setModelId(editor.modelId)
    setIsEnabled(editor.isEnabled)
    setTimeoutSeconds(editor.timeoutSeconds)
    setParametersJson(editor.parametersJson ?? '')
    setApiKey('')
    setCredentialReference('')
    setRemoveCredential(false)
    setCredentialConfigured(editor.hasCredential)
    persistedIdRef.current = editor.id
    setSavedProviderId(editor.id)
    setTestResult(null)
    setFormError('')
  }, [catalog, editor])

  async function persistProvider() {
    if (!modelId.trim()) {
      throw new Error('Seleccioná un modelo.')
    }
    if (!isExisting && !providerId.trim()) {
      throw new Error('Seleccioná un proveedor.')
    }
    if (credentialReference.trim() && !/^(env:|secret:)/i.test(credentialReference.trim())) {
      throw new Error('La referencia segura debe usar el formato env:NOMBRE o secret:CLAVE.')
    }
    if (apiKey.trim() && credentialReference.trim()) {
      throw new Error('Usá la API Key directa o una referencia segura, no ambas.')
    }
    if (removeCredential && apiKey.trim()) {
      throw new Error('No se puede eliminar y reemplazar la credencial al mismo tiempo.')
    }

    const targetId = persistedIdRef.current
    const base = {
      modelId,
      isEnabled,
      timeoutSeconds,
      parametersJson: parametersJson.trim() || null,
      inputCostPer1KTokens: null,
      outputCostPer1KTokens: null,
      currency: editor && editor !== 'new' ? editor.currency || 'USD' : 'USD',
      credentialReference: removeCredential ? null : credentialReference.trim() || null,
    }

    const saved = targetId
      ? await updateAssistantProvider(targetId, {
          ...base,
          clearCredentialReference: removeCredential,
        })
      : await createAssistantProvider({
          ...base,
          providerId,
        })

    persistedIdRef.current = saved.id
    setSavedProviderId(saved.id)
    setCredentialConfigured(saved.hasCredential)

    if (removeCredential) {
      await deleteAssistantProviderCredential(saved.id)
      setCredentialConfigured(false)
      setRemoveCredential(false)
    } else if (apiKey.trim()) {
      await saveAssistantProviderCredential(saved.id, apiKey.trim())
      setCredentialConfigured(true)
      setApiKey('')
    }

    return saved
  }

  const mutation = useMutation({
    mutationFn: persistProvider,
    onSuccess: () => {
      setFormError('')
      toast('Proveedor guardado.')
      onSaved()
    },
    onError: (error) => {
      const message = error instanceof Error && !('response' in error) ? error.message : getApiError(error)
      setFormError(message)
      toast(message, 'error')
    },
  })

  const testMutation = useMutation({
    mutationFn: async () => {
      if (!modelId.trim()) throw new Error('Seleccioná un modelo.')
      if (!isExisting && !apiKey.trim() && !credentialReference.trim()) {
        throw new Error('Para probar una configuración nueva, ingresá una API Key o una referencia segura.')
      }

      const saved = await persistProvider()
      onPersisted()

      return testAssistantProviderConnection({
        providerConfigurationId: saved.id,
        providerId: saved.providerId,
        modelId: saved.modelId,
      })
    },
    onSuccess: (result) => {
      setTestResult(result)
      if (result.success) {
        toast('Conexión verificada.')
      }
    },
    onError: (error) => {
      const message = error instanceof Error && !('response' in error) ? error.message : getApiError(error)
      setTestResult({ success: false, message })
      toast(message, 'error')
    },
  })

  if (!editor) return null

  if (!catalog?.providers.length) {
    return (
      <Modal open onClose={onClose} title="Proveedores de IA">
        <div className="p-5 text-sm text-slate-500 dark:text-slate-400">
          No se pudo cargar el catálogo de proveedores. Cerrá este diálogo y reintentá.
        </div>
      </Modal>
    )
  }

  function changeProvider(nextProviderId: string) {
    const nextProvider = findCatalogProvider(catalog, nextProviderId)
    const nextModel = nextProvider?.models.find((model) => model.recommended) ?? nextProvider?.models[0]
    setProviderId(nextProviderId)
    setModelId(nextModel?.modelId ?? '')
    setTimeoutSeconds(nextModel?.defaultTimeoutSeconds ?? 30)
    setTestResult(null)
  }

  function changeModel(nextModelId: string) {
    setModelId(nextModelId)
    const nextModel = findCatalogModel(selectedProvider, nextModelId)
    if (nextModel) setTimeoutSeconds(nextModel.defaultTimeoutSeconds)
    setTestResult(null)
  }

  return (
    <Modal
      open
      onClose={onClose}
      title={isEdit ? 'Editar proveedor' : 'Nuevo proveedor'}
      description="Elegí proveedor y modelo. La configuración técnica y los costos se gestionan automáticamente."
      footer={(
        <div className="flex flex-wrap justify-end gap-2">
          <Button variant="outline" size="sm" onClick={onClose}>Cancelar</Button>
          <Button
            variant="outline"
            size="sm"
            loading={testMutation.isPending}
            disabled={!modelId || (!isExisting && !apiKey.trim() && !credentialReference.trim())}
            onClick={() => testMutation.mutate()}
          >
            Probar conexión
          </Button>
          <Button
            size="sm"
            loading={mutation.isPending}
            disabled={!modelId || (!isExisting && !providerId)}
            onClick={() => mutation.mutate()}
          >
            Guardar
          </Button>
        </div>
      )}
    >
      <div className="space-y-4 p-5">
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Proveedor">
            <Select
              value={providerId}
              disabled={isExisting}
              onChange={(event) => changeProvider(event.target.value)}
            >
              {catalog.providers.map((provider) => (
                <option key={provider.providerId} value={provider.providerId}>
                  {provider.displayName}
                </option>
              ))}
              {providerId && !findCatalogProvider(catalog, providerId) && (
                <option value={providerId}>{providerId} — Configuración existente</option>
              )}
            </Select>
          </Field>
          <Field label="Modelo">
            <Select value={modelId} onChange={(event) => changeModel(event.target.value)}>
              {modelOptions.map((model) => (
                <option key={model.modelId} value={model.modelId}>
                  {modelOptionLabel(model)}
                </option>
              ))}
            </Select>
          </Field>
        </div>

        <ToggleRow
          label="Proveedor habilitado"
          description="Puede activarse para responder consultas."
          checked={isEnabled}
          onChange={setIsEnabled}
        />

        <div className="rounded-xl border border-[#DCE6F5] bg-[#F8FAFE] p-3 text-xs text-slate-600 dark:border-slate-700 dark:bg-slate-800/60 dark:text-slate-300">
          <p className="font-semibold">Credencial</p>
          <p className="mt-0.5 leading-relaxed">
            {credentialConfigured
              ? 'Ya hay una credencial utilizable. Podés reemplazarla o eliminarla.'
              : isEdit && editor.hasCredentialReference
                ? 'Hay una referencia configurada, pero no resuelve una credencial válida. Guardá una API Key directa.'
                : 'Todavía no hay una credencial configurada para este proveedor.'}
          </p>
          <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
            La API Key se guarda cifrada en el servidor y no se vuelve a mostrar.
          </p>
        </div>

        <Field
          label={credentialConfigured ? 'Reemplazar API Key' : 'API Key'}
          hint="Pegá la API Key del proveedor. Si ya existe una, dejá el campo vacío para conservarla."
        >
          <Input
            type="password"
            value={apiKey}
            onChange={(event) => setApiKey(event.target.value)}
            placeholder={credentialConfigured ? 'Dejar vacío para conservar la actual' : 'Pegá la API Key del proveedor'}
            autoComplete="new-password"
            disabled={removeCredential}
          />
        </Field>

        {credentialConfigured && (
          <label className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
            <input
              type="checkbox"
              checked={removeCredential}
              onChange={(event) => setRemoveCredential(event.target.checked)}
              className="h-4 w-4 rounded border-slate-300"
            />
            Eliminar la credencial guardada
          </label>
        )}

        {formError && (
          <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700 dark:border-red-900/60 dark:bg-red-950/30 dark:text-red-300">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <p>{formError}</p>
          </div>
        )}

        {testResult && (
          <div className={cn(
            'flex items-start gap-2 rounded-xl border p-3 text-xs',
            testResult.success
              ? 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900/60 dark:bg-emerald-950/30 dark:text-emerald-300'
              : 'border-red-200 bg-red-50 text-red-700 dark:border-red-900/60 dark:bg-red-950/30 dark:text-red-300',
          )}>
            {testResult.success
              ? <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
              : <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />}
            <div>
              <p className="font-semibold">{testResult.message}</p>
              {testResult.success && (
                <p className="mt-0.5 opacity-80">
                  {testResult.providerDisplayName} Â· {testResult.modelDisplayName}
                  {testResult.latencyMs != null ? ` Â· ${testResult.latencyMs} ms` : ''}
                </p>
              )}
            </div>
          </div>
        )}

        <details className="rounded-xl border border-slate-200 p-3 dark:border-slate-700">
          <summary className="cursor-pointer text-xs font-bold text-slate-600 dark:text-slate-300">
            Configuración avanzada
          </summary>
          <div className="mt-3 grid gap-3">
            <Field
              label="Referencia segura (avanzado)"
              hint="Opcional. Usá env:NOMBRE o secret:CLAVE si la credencial ya existe en el servidor. No la combines con la API Key directa."
            >
              <Input
                type="password"
                value={credentialReference}
                onChange={(event) => setCredentialReference(event.target.value)}
                placeholder={credentialConfigured ? 'Dejar vacío para conservar la actual' : 'env:GEMINI_API_KEY'}
                autoComplete="new-password"
                disabled={removeCredential}
              />
            </Field>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Timeout (segundos)">
                <Input
                  type="number"
                  min={1}
                  max={300}
                  value={timeoutSeconds}
                  onChange={(event) => setTimeoutSeconds(Number(event.target.value))}
                />
              </Field>
              <Field label="Costos y moneda">
                <div className="flex min-h-11 items-center rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-xs text-slate-500 dark:border-slate-700 dark:bg-slate-800/60 dark:text-slate-400">
                  Asignados automáticamente por modelo
                </div>
              </Field>
            </div>
            <Field label="Parámetros JSON" hint="Opcional. Solo parámetros admitidos por el proveedor.">
              <Textarea
                rows={3}
                value={parametersJson}
                onChange={(event) => setParametersJson(event.target.value)}
                placeholder={'{\n  "temperature": 0.2\n}'}
                className="font-mono text-xs"
              />
            </Field>
          </div>
        </details>
      </div>
    </Modal>
  )
}

function CompaniesTab() {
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

function KnowledgeTab() {
  const toast = useToast()
  const queryClient = useQueryClient()
  const [filters, setFilters] = useState({ category: 'all', domain: '', status: 'all', search: '', vertical: 'all', audience: 'all', active: 'all' })
  const [page, setPage] = useState(1)
  const [editor, setEditor] = useState<AssistantKnowledgeArticle | 'new' | null>(null)
  const [historyArticle, setHistoryArticle] = useState<AssistantKnowledgeArticle | null>(null)
  const [publishing, setPublishing] = useState(false)

  const query = useQuery({
    queryKey: ['assistant-knowledge', filters, page],
    queryFn: () => listAssistantKnowledge({
      category: filters.category === 'all' ? undefined : filters.category,
      domain: filters.domain.trim() || undefined,
      status: filters.status === 'all' ? undefined : filters.status,
      search: filters.search.trim() || undefined,
      vertical: filters.vertical === 'all' ? undefined : filters.vertical,
      audience: filters.audience === 'all' ? undefined : filters.audience,
      isActive: filters.active === 'all' ? undefined : filters.active === 'active',
      page,
      pageSize: 20,
    }),
  })

  const invalidate = () => queryClient.invalidateQueries({ queryKey: ['assistant-knowledge'] })
  const toggleMutation = useMutation({
    mutationFn: ({ id, active }: { id: string; active: boolean }) => setAssistantKnowledgeActive(id, active),
    onSuccess: () => { toast('Artículo actualizado.'); invalidate() },
    onError: (error) => toast(getApiError(error), 'error'),
  })

  async function handlePublish() {
    setPublishing(true)
    try {
      const result = await importAssistantKnowledgeSeed({ confirm: true })
      toast(
        `Catálogo publicado: ${result.published} publicados, ${result.created} creados y ${result.updated} actualizados.`,
      )
      invalidate()
    } catch (error) {
      toast(getApiError(error), 'error')
    } finally {
      setPublishing(false)
    }
  }

  function updateFilter(key: keyof typeof filters, value: string) {
    setFilters((previous) => ({ ...previous, [key]: value }))
    setPage(1)
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h2 className="text-sm font-bold">Base de conocimiento</h2>
          <p className="text-xs text-slate-400">Respuestas de ayuda que Clicky puede usar según audiencia y vertical.</p>
        </div>
        <Button size="sm" onClick={() => setEditor('new')}>
          <Plus className="h-3.5 w-3.5" />
          Nuevo artículo
        </Button>
        <Button size="sm" variant="outline" onClick={() => void handlePublish()} disabled={publishing}>
          {publishing ? <Spinner className="h-3.5 w-3.5" /> : <RefreshCw className="h-3.5 w-3.5" />}
          Publicar catálogo
        </Button>
      </div>

      <Card className="grid gap-2 p-3 sm:grid-cols-2 lg:grid-cols-7">
        <Select value={filters.category} onChange={(event) => updateFilter('category', event.target.value)}>
          <option value="all">Todas las categorías</option>
          {KNOWLEDGE_CATEGORY_OPTIONS.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
        </Select>
        <Input
          value={filters.search}
          onChange={(event) => updateFilter('search', event.target.value)}
          placeholder="Buscar título, pregunta, respuesta..."
          className="sm:col-span-2 lg:col-span-2"
        />
        <Input
          value={filters.domain}
          onChange={(event) => updateFilter('domain', event.target.value)}
          placeholder="Dominio: announcements"
        />
        <Select value={filters.status} onChange={(event) => updateFilter('status', event.target.value)}>
          <option value="all">Todos los estados</option>
          <option value="Published">Publicados</option>
          <option value="Draft">Borradores</option>
          <option value="Archived">Archivados</option>
        </Select>
        <Select value={filters.vertical} onChange={(event) => updateFilter('vertical', event.target.value)}>
          <option value="all">Todas las verticales</option>
          <option value="Deportiva">Deportiva</option>
          <option value="Educativa">Educativa</option>
          <option value="Fitness">Fitness</option>
        </Select>
        <Select value={filters.audience} onChange={(event) => updateFilter('audience', event.target.value)}>
          <option value="all">Todas las audiencias</option>
          <option value="Public">Público</option>
          <option value="Student">Alumno</option>
          <option value="Admin">Administrador</option>
        </Select>
        <Select value={filters.active} onChange={(event) => updateFilter('active', event.target.value)}>
          <option value="all">Todos los estados</option>
          <option value="active">Activos</option>
          <option value="inactive">Inactivos</option>
        </Select>
        <Button variant="outline" size="sm" onClick={() => query.refetch()} disabled={query.isFetching}>
          <RefreshCw className={cn('h-3.5 w-3.5', query.isFetching && 'animate-spin')} />
          Refrescar
        </Button>
      </Card>

      {query.isLoading ? (
        <LoadingBlock label="Cargando artículos..." />
      ) : query.isError ? (
        <ErrorBlock message={getApiError(query.error)} onRetry={() => query.refetch()} />
      ) : !query.data?.items.length ? (
        <Card><EmptyState title="Sin artículos" description="Creá contenido para que Clicky responda con información oficial." /></Card>
      ) : (
        <div className="space-y-2">
          {query.data.items.map((article) => (
            <Card key={article.id} className="p-4">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <h3 className="text-sm font-bold">{article.title}</h3>
                    <Badge variant={article.isActive ? 'success' : 'default'}>{article.isActive ? 'Activo' : 'Inactivo'}</Badge>
                    <Badge variant="info">{KNOWLEDGE_AUDIENCE_LABEL[article.audience]}</Badge>
                    <Badge variant="violet">{KNOWLEDGE_CATEGORY_LABEL[article.category] ?? article.category}</Badge>
                    <Badge variant={article.status === 'Published' ? 'success' : 'default'}>{article.status}</Badge>
                    {article.domain && <Badge>{article.domain}</Badge>}
                    {article.actionType && <Badge variant="info">{article.actionType}</Badge>}
                    {article.vertical && <Badge>{article.vertical}</Badge>}
                  </div>
                  <p className="mt-1 text-xs font-medium text-slate-600 dark:text-slate-300">{article.question}</p>
                  <p className="mt-1 line-clamp-2 text-xs text-slate-500 dark:text-slate-400">{article.answer}</p>
                  <p className="mt-1.5 text-[10px] text-slate-400">Prioridad {article.priority} Â· v{article.version} Â· {formatAssistantDate(article.updatedAtUtc)}</p>
                </div>
                <div className="flex shrink-0 flex-wrap gap-1.5">
                  <Button variant="outline" size="sm" onClick={() => setHistoryArticle(article)}>Historial</Button>
                  <Button variant="outline" size="sm" onClick={() => setEditor(article)}>Editar</Button>
                  <Button
                    size="sm"
                    variant={article.isActive ? 'outline' : 'primary'}
                    onClick={() => toggleMutation.mutate({ id: article.id, active: !article.isActive })}
                    disabled={toggleMutation.isPending}
                  >
                    {article.isActive ? 'Desactivar' : 'Activar'}
                  </Button>
                </div>
              </div>
            </Card>
          ))}
          <Pagination page={query.data.page} pageSize={query.data.pageSize} totalCount={query.data.totalCount} onPageChange={setPage} loading={query.isFetching} showPageNumbers />
        </div>
      )}

      <KnowledgeEditor editor={editor} onClose={() => setEditor(null)} onSaved={() => { setEditor(null); invalidate() }} />
      <KnowledgeHistory article={historyArticle} onClose={() => setHistoryArticle(null)} />
    </div>
  )
}

function KnowledgeEditor({
  editor,
  onClose,
  onSaved,
}: {
  editor: AssistantKnowledgeArticle | 'new' | null
  onClose: () => void
  onSaved: () => void
}) {
  const toast = useToast()
  const isEdit = editor !== 'new' && editor !== null
  const [category, setCategory] = useState('general')
  const [domain, setDomain] = useState('general')
  const [featureKey, setFeatureKey] = useState('')
  const [actionType, setActionType] = useState('overview')
  const [status, setStatus] = useState('Published')
  const [routePath, setRoutePath] = useState('')
  const [requiredModules, setRequiredModules] = useState('')
  const [requiredPermissions, setRequiredPermissions] = useState('')
  const [keywords, setKeywords] = useState('')
  const [sourceFiles, setSourceFiles] = useState('')
  const [vertical, setVertical] = useState('none')
  const [audience, setAudience] = useState<AssistantKnowledgeAudience>('Public')
  const [title, setTitle] = useState('')
  const [question, setQuestion] = useState('')
  const [answer, setAnswer] = useState('')
  const [priority, setPriority] = useState(0)
  const [isActive, setIsActive] = useState(true)

  useEffect(() => {
    if (!editor) return
    if (editor === 'new') {
      setCategory('general'); setDomain('general'); setFeatureKey(''); setActionType('overview'); setStatus('Published'); setRoutePath(''); setRequiredModules(''); setRequiredPermissions(''); setKeywords(''); setSourceFiles(''); setVertical('none'); setAudience('Public'); setTitle(''); setQuestion(''); setAnswer(''); setPriority(0); setIsActive(true)
      return
    }
    setCategory(editor.category); setDomain(editor.domain ?? 'general'); setFeatureKey(editor.featureKey ?? ''); setActionType(editor.actionType ?? 'overview'); setStatus(editor.status ?? 'Published'); setRoutePath(editor.routePath ?? ''); setRequiredModules(parseJsonArray(editor.requiredModulesJson).join(', ')); setRequiredPermissions(parseJsonArray(editor.requiredPermissionsJson).join(', ')); setKeywords(editor.keywords ?? ''); setSourceFiles(parseJsonArray(editor.sourceFilesJson).join('\n')); setVertical(editor.vertical ?? 'none'); setAudience(editor.audience)
    setTitle(editor.title); setQuestion(editor.question); setAnswer(editor.answer); setPriority(editor.priority); setIsActive(editor.isActive)
  }, [editor])

  const mutation = useMutation({
    mutationFn: () => {
      const request: AssistantKnowledgeRequest = {
        category,
        domain: domain.trim() || 'general',
        featureKey: featureKey.trim(),
        actionType,
        status,
        routePath: routePath.trim() || null,
        requiredModulesJson: toJsonArray(requiredModules),
        requiredPermissionsJson: toJsonArray(requiredPermissions),
        keywords: keywords.trim() || null,
        sourceFilesJson: toJsonArray(sourceFiles),
        vertical: vertical === 'none' ? null : vertical as 'Deportiva' | 'Educativa' | 'Fitness' | 'Natatorios',
        audience,
        title: title.trim(),
        question: question.trim(),
        answer: answer.trim(),
        isActive,
        priority,
      }
      return isEdit ? updateAssistantKnowledge(editor.id, request) : createAssistantKnowledge(request)
    },
    onSuccess: () => { toast(isEdit ? 'Artículo actualizado.' : 'Artículo creado.'); onSaved() },
    onError: (error) => toast(getApiError(error), 'error'),
  })

  if (!editor) return null

  return (
    <Modal
      open
      onClose={onClose}
      title={isEdit ? 'Editar artículo' : 'Nuevo artículo'}
      description="Las respuestas se muestran como texto y se filtran por audiencia y vertical."
      footer={(
        <div className="flex justify-end gap-2">
          <Button variant="outline" size="sm" onClick={onClose}>Cancelar</Button>
          <Button size="sm" loading={mutation.isPending} disabled={!title.trim() || !question.trim() || !answer.trim() || !domain.trim() || !featureKey.trim()} onClick={() => mutation.mutate()}>Guardar</Button>
        </div>
      )}
    >
      <div className="grid gap-3 p-5 sm:grid-cols-2">
        <Field label="Categoría">
          <Select value={category} onChange={(event) => setCategory(event.target.value)}>
            {KNOWLEDGE_CATEGORY_OPTIONS.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
          </Select>
        </Field>
        <Field label="Vertical">
          <Select value={vertical} onChange={(event) => setVertical(event.target.value)}>
            <option value="none">Todas / sin vertical</option>
            <option value="Deportiva">Deportiva</option>
            <option value="Educativa">Educativa</option>
            <option value="Fitness">Fitness</option>
            <option value="Natatorios">Natatorios</option>
          </Select>
        </Field>
        <Field label="Audiencia">
          <Select value={audience} onChange={(event) => setAudience(event.target.value as AssistantKnowledgeAudience)}>
            <option value="Public">Público</option>
            <option value="Student">Alumno</option>
            <option value="Admin">Administrador</option>
          </Select>
        </Field>
        <Field label="Dominio" hint="Ej: announcements, billing_classclick, student_charges">
          <Input value={domain} maxLength={50} onChange={(event) => setDomain(event.target.value)} />
        </Field>
        <Field label="Clave de funcionalidad" hint="Ej: announcements.create">
          <Input value={featureKey} maxLength={120} onChange={(event) => setFeatureKey(event.target.value)} />
        </Field>
        <Field label="Tipo de acción">
          <Select value={actionType} onChange={(event) => setActionType(event.target.value)}>
            <option value="overview">Descripción</option>
            <option value="how_to">Cómo se usa</option>
            <option value="requirements">Requisitos</option>
            <option value="permissions">Permisos</option>
            <option value="navigation">Navegación</option>
            <option value="validation">Validaciones</option>
            <option value="limitations">Limitaciones</option>
            <option value="troubleshooting">Problemas frecuentes</option>
          </Select>
        </Field>
        <Field label="Estado">
          <Select value={status} onChange={(event) => setStatus(event.target.value)}>
            <option value="Published">Publicado</option>
            <option value="Draft">Borrador</option>
            <option value="Archived">Archivado</option>
          </Select>
        </Field>
        <Field label="Ruta">
          <Input value={routePath} maxLength={300} onChange={(event) => setRoutePath(event.target.value)} />
        </Field>
        <Field label="Módulos requeridos" hint="Separados por coma. Ej: news, payments">
          <Input value={requiredModules} onChange={(event) => setRequiredModules(event.target.value)} />
        </Field>
        <Field label="Permisos requeridos" hint="Separados por coma. Ej: news, billing">
          <Input value={requiredPermissions} onChange={(event) => setRequiredPermissions(event.target.value)} />
        </Field>
        <Field label="Palabras de búsqueda" hint="Variantes y sinónimos">
          <Input value={keywords} maxLength={1000} onChange={(event) => setKeywords(event.target.value)} />
        </Field>
        <Field label="Archivos fuente" hint="Uno por línea">
          <Textarea rows={3} value={sourceFiles} onChange={(event) => setSourceFiles(event.target.value)} />
        </Field>
        <Field label="Prioridad" hint="0 a 10000. Mayor prioridad aparece primero.">
          <Input type="number" min={0} max={10000} value={priority} onChange={(event) => setPriority(Number(event.target.value))} />
        </Field>
        <div className="sm:col-span-2">
          <Field label="Título">
            <Input value={title} maxLength={200} onChange={(event) => setTitle(event.target.value)} />
          </Field>
        </div>
        <div className="sm:col-span-2">
          <Field label="Pregunta">
            <Input value={question} maxLength={500} onChange={(event) => setQuestion(event.target.value)} />
          </Field>
        </div>
        <div className="sm:col-span-2">
          <Field label="Respuesta">
            <Textarea rows={10} value={answer} maxLength={4000} onChange={(event) => setAnswer(event.target.value)} />
          </Field>
        </div>
        <div className="sm:col-span-2">
          <ToggleRow label="Artículo activo" description="Solo los activos se usan para responder." checked={isActive} onChange={setIsActive} />
        </div>
      </div>
    </Modal>
  )
}

function parseJsonArray(value?: string | null): string[] {
  if (!value) return []
  try {
    const parsed = JSON.parse(value)
    return Array.isArray(parsed) ? parsed.filter((item): item is string => typeof item === 'string') : []
  } catch {
    return []
  }
}

function toJsonArray(value: string): string | null {
  const items = value
    .split(/[,\n]/)
    .map((item) => item.trim())
    .filter(Boolean)
  return items.length ? JSON.stringify(items) : null
}

function KnowledgeHistory({ article, onClose }: { article: AssistantKnowledgeArticle | null; onClose: () => void }) {
  const historyQuery = useQuery({
    queryKey: ['assistant-knowledge-history', article?.id],
    queryFn: () => getAssistantKnowledgeHistory(article!.id),
    enabled: !!article,
  })

  if (!article) return null

  return (
    <Modal open onClose={onClose} title={`Historial Â· ${article.title}`} description="Versiones registradas del artículo.">
      <div className="space-y-2 p-5">
        {historyQuery.isLoading ? <LoadingBlock label="Cargando historial..." /> : historyQuery.isError ? (
          <ErrorBlock message={getApiError(historyQuery.error)} onRetry={() => historyQuery.refetch()} />
        ) : !historyQuery.data?.length ? (
          <p className="py-6 text-center text-xs text-slate-400">Sin versiones registradas.</p>
        ) : historyQuery.data.map((version) => (
          <div key={version.id} className="rounded-xl border border-slate-200 p-3 dark:border-slate-700">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold">Versión {version.versionNumber}</span>
              <span className="text-[10px] text-slate-400">{formatAssistantDate(version.createdAtUtc)}</span>
            </div>
            <p className="mt-1 text-xs font-medium">{version.title}</p>
            <p className="mt-0.5 whitespace-pre-wrap text-[11px] text-slate-500 dark:text-slate-400">{version.answer}</p>
            <div className="mt-1.5 flex gap-1.5">
              <Badge variant={version.isActive ? 'success' : 'default'}>{version.isActive ? 'Activa' : 'Inactiva'}</Badge>
              <Badge>{KNOWLEDGE_AUDIENCE_LABEL[version.audience]}</Badge>
              <Badge variant="violet">{KNOWLEDGE_CATEGORY_LABEL[version.category] ?? version.category}</Badge>
            </div>
          </div>
        ))}
      </div>
    </Modal>
  )
}

function ConversationsTab() {
  const [filters, setFilters] = useState({ status: 'all', mode: 'all', vertical: 'all', origin: 'all', search: '' })
  const [searchDraft, setSearchDraft] = useState('')
  const [page, setPage] = useState(1)
  const [selected, setSelected] = useState<AssistantAdminConversationListItem | null>(null)

  const query = useQuery({
    queryKey: ['assistant-admin-conversations', filters, page],
    queryFn: () => listAssistantAdminConversations({
      status: filters.status === 'all' ? undefined : filters.status,
      mode: filters.mode === 'all' ? undefined : filters.mode,
      vertical: filters.vertical === 'all' ? undefined : filters.vertical,
      origin: filters.origin === 'all' ? undefined : filters.origin,
      search: filters.search.trim() || undefined,
      page,
      pageSize: 20,
    }),
  })

  function updateFilter(key: keyof typeof filters, value: string) {
    setFilters((previous) => ({ ...previous, [key]: value }))
    setPage(1)
  }

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-sm font-bold">Conversaciones</h2>
        <p className="text-xs text-slate-400">Auditoría de conversaciones de todas las instituciones y del público.</p>
      </div>

      <Card className="space-y-2 p-3">
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
          <Select value={filters.status} onChange={(event) => updateFilter('status', event.target.value)}>
            <option value="all">Todos los estados</option>
            <option value="Active">Activas</option>
            <option value="PendingSupport">Con soporte</option>
            <option value="Resolved">Resueltas</option>
            <option value="Closed">Cerradas</option>
          </Select>
          <Select value={filters.mode} onChange={(event) => updateFilter('mode', event.target.value)}>
            <option value="all">Todos los modos</option>
            <option value="Anonymous">Anónimo</option>
            <option value="Student">Alumno</option>
            <option value="Admin">Administrador</option>
          </Select>
          <Select value={filters.vertical} onChange={(event) => updateFilter('vertical', event.target.value)}>
            <option value="all">Todas las verticales</option>
            <option value="Deportiva">Deportiva</option>
            <option value="Educativa">Educativa</option>
            <option value="Fitness">Fitness</option>
            <option value="Natatorios">Natatorios</option>
          </Select>
          <Select value={filters.origin} onChange={(event) => updateFilter('origin', event.target.value)}>
            <option value="all">Todos los orígenes</option>
            <option value="WebPublic">Web pública</option>
            <option value="PWA">PWA</option>
            <option value="Mobile">Mobile</option>
          </Select>
        </div>
        <form
          className="flex gap-2"
          onSubmit={(event) => {
            event.preventDefault()
            updateFilter('search', searchDraft)
          }}
        >
          <Input value={searchDraft} onChange={(event) => setSearchDraft(event.target.value)} placeholder="Buscar por título, usuario, email o empresa" maxLength={100} />
          <Button type="submit" size="sm" variant="outline"><Search className="h-3.5 w-3.5" /> Buscar</Button>
          {filters.search && (
            <Button type="button" size="sm" variant="ghost" onClick={() => { setSearchDraft(''); updateFilter('search', '') }}>Limpiar</Button>
          )}
        </form>
      </Card>

      {query.isLoading ? <LoadingBlock label="Cargando conversaciones..." /> : query.isError ? (
        <ErrorBlock message={getApiError(query.error)} onRetry={() => query.refetch()} />
      ) : !query.data?.items.length ? (
        <Card><EmptyState title="Sin conversaciones" description="No hay resultados para los filtros seleccionados." /></Card>
      ) : (
        <Card className="overflow-hidden p-0">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[860px] text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50 text-[10px] uppercase tracking-wide text-slate-400 dark:border-slate-700 dark:bg-slate-800/60">
                <tr>
                  <th className="px-4 py-3">Conversación</th>
                  <th className="px-4 py-3">Usuario / Empresa</th>
                  <th className="px-4 py-3">Modo</th>
                  <th className="px-4 py-3">Estado</th>
                  <th className="px-4 py-3">Mensajes</th>
                  <th className="px-4 py-3">Última actividad</th>
                  <th className="px-4 py-3" />
                </tr>
              </thead>
              <tbody>
                {query.data.items.map((item) => (
                  <tr key={item.id} className="border-b border-slate-100 last:border-0 hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-800/40">
                    <td className="px-4 py-3">
                      <p className="max-w-[240px] truncate font-semibold">{item.title}</p>
                      <p className="text-[10px] text-slate-400">{item.origin}</p>
                    </td>
                    <td className="px-4 py-3">
                      <p className="max-w-[220px] truncate">{item.userFullName ?? item.userEmail ?? 'Anónimo'}</p>
                      <p className="max-w-[220px] truncate text-[10px] text-slate-400">{item.companyName ?? 'Sin institución'}</p>
                    </td>
                    <td className="px-4 py-3">{item.mode}</td>
                    <td className="px-4 py-3">
                      <Badge variant={CONVERSATION_STATUS_VARIANT[item.status]}>{CONVERSATION_STATUS_LABEL[item.status]}</Badge>
                    </td>
                    <td className="px-4 py-3">{item.messageCount}</td>
                    <td className="px-4 py-3 text-slate-500 dark:text-slate-400">{formatAssistantDate(item.lastActivityAtUtc)}</td>
                    <td className="px-4 py-3 text-right">
                      <Button size="sm" variant="outline" onClick={() => setSelected(item)}>Ver</Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="border-t border-slate-200 p-3 dark:border-slate-800">
            <Pagination page={query.data.page} pageSize={query.data.pageSize} totalCount={query.data.totalCount} onPageChange={setPage} loading={query.isFetching} showPageNumbers />
          </div>
        </Card>
      )}

      <ConversationDetailModal conversation={selected} onClose={() => setSelected(null)} />
    </div>
  )
}

function ConversationDetailModal({ conversation, onClose }: { conversation: AssistantAdminConversationListItem | null; onClose: () => void }) {
  const detailQuery = useQuery({
    queryKey: ['assistant-admin-conversation', conversation?.id],
    queryFn: () => getAssistantAdminConversation(conversation!.id),
    enabled: !!conversation,
  })

  if (!conversation) return null

  return (
    <Modal open onClose={onClose} title={conversation.title} description={`${conversation.userEmail ?? 'Anónimo'} Â· ${conversation.companyName ?? 'Sin institución'}`} className="sm:max-w-3xl">
      <div className="space-y-4 p-5">
        <div className="grid grid-cols-2 gap-2 text-xs sm:grid-cols-4">
          <InfoRow label="Estado" value={CONVERSATION_STATUS_LABEL[conversation.status]} />
          <InfoRow label="Modo" value={conversation.mode} />
          <InfoRow label="Origen" value={conversation.origin} />
          <InfoRow label="Mensajes" value={String(conversation.messageCount)} />
          <InfoRow label="Creada" value={formatAssistantDate(conversation.createdAtUtc)} />
          <InfoRow label="Última actividad" value={formatAssistantDate(conversation.lastActivityAtUtc)} />
          <InfoRow label="Soporte" value={conversation.supportRequestPublicCaseId ?? '—'} />
          <InfoRow label="Caso" value={conversation.supportRequestStatus ? SUPPORT_STATUS_LABEL[conversation.supportRequestStatus] : '—'} />
        </div>

        {detailQuery.isLoading ? <LoadingBlock label="Cargando mensajes..." /> : detailQuery.isError ? (
          <ErrorBlock message={getApiError(detailQuery.error)} onRetry={() => detailQuery.refetch()} />
        ) : (
          <div className="space-y-2">
            {detailQuery.data?.messages.items.map((message) => (
              <div
                key={message.id}
                className={cn(
                  'rounded-xl border p-3',
                  message.senderType === 'User'
                    ? 'border-blue-200 bg-blue-50/60 dark:border-blue-900/60 dark:bg-blue-950/20'
                    : message.senderType === 'Support'
                      ? 'border-amber-200 bg-amber-50/60 dark:border-amber-900/60 dark:bg-amber-950/20'
                      : 'border-slate-200 dark:border-slate-700',
                )}
              >
                <div className="flex flex-wrap items-center justify-between gap-1">
                  <span className="text-[10px] font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">{MESSAGE_SENDER_LABEL[message.senderType]}</span>
                  <span className="text-[10px] text-slate-400">{formatAssistantDate(message.createdAtUtc)}</span>
                </div>
                <p className="mt-1 whitespace-pre-wrap break-words text-xs leading-relaxed text-slate-700 dark:text-slate-200">{message.content}</p>
                {message.senderType === 'Assistant' && message.totalTokens != null && (
                  <p className="mt-1 text-[9px] text-slate-400">
                    {message.providerId ?? '—'} / {message.modelId ?? '—'} Â· {message.totalTokens} tokens
                    {message.estimatedCost != null ? ` Â· ${formatMoney(message.estimatedCost, message.currency ?? 'USD')}` : ''}
                  </p>
                )}
              </div>
            ))}
            {!detailQuery.data?.messages.items.length && <p className="py-6 text-center text-xs text-slate-400">Sin mensajes.</p>}
          </div>
        )}
      </div>
    </Modal>
  )
}

function SupportTab() {
  const [filters, setFilters] = useState({ status: 'all', companyId: 'all' })
  const [page, setPage] = useState(1)
  const [selected, setSelected] = useState<AssistantAdminSupportRequest | null>(null)
  const companiesQuery = useQuery<CompanyOption[]>({
    queryKey: ['superadmin-company-options'],
    queryFn: () => apiService.get<CompanyOption[]>('/api/superadmin/companies/options'),
  })

  const query = useQuery({
    queryKey: ['assistant-admin-support', filters, page],
    queryFn: () => listAssistantAdminSupportRequests({
      status: filters.status === 'all' ? undefined : filters.status,
      companyId: filters.companyId === 'all' ? undefined : filters.companyId,
      page,
      pageSize: 20,
    }),
  })

  function updateFilter(key: keyof typeof filters, value: string) {
    setFilters((previous) => ({ ...previous, [key]: value }))
    setPage(1)
  }

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-sm font-bold">Bandeja de soporte</h2>
        <p className="text-xs text-slate-400">Solicitudes derivadas por Clicky con contexto de la conversación.</p>
      </div>

      <Card className="grid gap-2 p-3 sm:grid-cols-3">
        <Select value={filters.status} onChange={(event) => updateFilter('status', event.target.value)}>
          <option value="all">Todos los estados</option>
          <option value="Open">Abiertas</option>
          <option value="InProgress">En proceso</option>
          <option value="Resolved">Resueltas</option>
          <option value="Closed">Cerradas</option>
        </Select>
        <Select value={filters.companyId} onChange={(event) => updateFilter('companyId', event.target.value)}>
          <option value="all">Todas las empresas</option>
          {companiesQuery.data?.map((company) => <option key={company.id} value={company.id}>{company.name}</option>)}
        </Select>
        <Button variant="outline" size="sm" onClick={() => query.refetch()} disabled={query.isFetching}>
          <RefreshCw className={cn('h-3.5 w-3.5', query.isFetching && 'animate-spin')} /> Refrescar
        </Button>
      </Card>

      {query.isLoading ? <LoadingBlock label="Cargando solicitudes..." /> : query.isError ? (
        <ErrorBlock message={getApiError(query.error)} onRetry={() => query.refetch()} />
      ) : !query.data?.items.length ? (
        <Card><EmptyState title="Sin solicitudes" description="No hay casos de soporte para estos filtros." /></Card>
      ) : (
        <div className="space-y-2">
          {query.data.items.map((item) => (
            <Card key={item.id} className="p-4">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <p className="text-xs font-black">{item.publicCaseId}</p>
                    <Badge variant={SUPPORT_STATUS_VARIANT[item.status]}>{SUPPORT_STATUS_LABEL[item.status]}</Badge>
                    <Badge variant="violet">{SUPPORT_CATEGORY_LABEL[item.category] ?? item.category}</Badge>
                  </div>
                  <p className="mt-1 text-sm font-semibold">{item.summary}</p>
                  {item.description && <p className="mt-1 line-clamp-2 text-xs text-slate-500 dark:text-slate-400">{item.description}</p>}
                  <p className="mt-1.5 text-[10px] text-slate-400">
                    {item.userFullName ?? item.userEmail ?? 'Usuario'} Â· {item.companyName ?? 'Sin empresa'} Â· {formatAssistantDate(item.createdAtUtc)}
                  </p>
                </div>
                <Button size="sm" variant="outline" onClick={() => setSelected(item)}>Ver caso</Button>
              </div>
            </Card>
          ))}
          <Pagination page={query.data.page} pageSize={query.data.pageSize} totalCount={query.data.totalCount} onPageChange={setPage} loading={query.isFetching} showPageNumbers />
        </div>
      )}

      <SupportDetailModal supportRequest={selected} onClose={() => setSelected(null)} />
    </div>
  )
}

function SupportDetailModal({ supportRequest, onClose }: { supportRequest: AssistantAdminSupportRequest | null; onClose: () => void }) {
  const detailQuery = useQuery({
    queryKey: ['assistant-admin-support-detail', supportRequest?.id],
    queryFn: () => getAssistantAdminSupportRequest(supportRequest!.id),
    enabled: !!supportRequest,
  })

  if (!supportRequest) return null
  const item = detailQuery.data ?? supportRequest

  return (
    <Modal open onClose={onClose} title={`Caso ${item.publicCaseId}`} description={item.summary}>
      <div className="space-y-4 p-5">
        {detailQuery.isLoading && <LoadingBlock label="Actualizando caso..." />}
        <div className="grid grid-cols-2 gap-2 text-xs sm:grid-cols-3">
          <InfoRow label="Estado" value={SUPPORT_STATUS_LABEL[item.status]} />
          <InfoRow label="Categoría" value={SUPPORT_CATEGORY_LABEL[item.category] ?? item.category} />
          <InfoRow label="Empresa" value={item.companyName ?? 'Sin empresa'} />
          <InfoRow label="Usuario" value={item.userFullName ?? item.userEmail ?? '—'} />
          <InfoRow label="Creado" value={formatAssistantDate(item.createdAtUtc)} />
          <InfoRow label="Actualizado" value={formatAssistantDate(item.lastUpdatedAtUtc)} />
          <InfoRow label="Resuelto" value={formatAssistantDate(item.resolvedAtUtc)} />
          <InfoRow label="Conversación" value={item.conversationId} />
        </div>
        <div>
          <p className="text-[10px] font-bold uppercase tracking-wide text-slate-400">Descripción</p>
          <p className="mt-1 whitespace-pre-wrap rounded-xl border border-slate-200 p-3 text-xs leading-relaxed dark:border-slate-700">
            {item.description || 'Sin descripción adicional.'}
          </p>
        </div>
        {detailQuery.isError && <ErrorBlock message={getApiError(detailQuery.error)} onRetry={() => detailQuery.refetch()} />}
      </div>
    </Modal>
  )
}

function StatisticsTab() {
  const today = toDateInput(new Date())
  const fromDefault = toDateInput(new Date(Date.now() - 30 * 86400000))
  const [from, setFrom] = useState(fromDefault)
  const [to, setTo] = useState(today)
  const [range, setRange] = useState({ from: fromDefault, to: today })

  const query = useQuery({
    queryKey: ['assistant-stats', range],
    queryFn: () => getAssistantStatistics(
      range.from ? new Date(`${range.from}T00:00:00`).toISOString() : undefined,
      range.to ? new Date(`${range.to}T23:59:59`).toISOString() : undefined,
    ),
  })

  const data = query.data

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-sm font-bold">Estadísticas</h2>
        <p className="text-xs text-slate-400">Uso, soporte y consumo estimado del asistente.</p>
      </div>

      <Card className="flex flex-wrap items-end gap-2 p-3">
        <Field label="Desde">
          <Input type="date" value={from} onChange={(event) => setFrom(event.target.value)} />
        </Field>
        <Field label="Hasta">
          <Input type="date" value={to} onChange={(event) => setTo(event.target.value)} />
        </Field>
        <Button size="sm" onClick={() => setRange({ from, to })} disabled={query.isFetching}>
          <RefreshCw className={cn('h-3.5 w-3.5', query.isFetching && 'animate-spin')} /> Aplicar
        </Button>
      </Card>

      {query.isLoading ? <LoadingBlock label="Calculando estadísticas..." /> : query.isError ? (
        <ErrorBlock message={getApiError(query.error)} onRetry={() => query.refetch()} />
      ) : data ? (
        <>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard icon={<MessageSquareText className="h-4 w-4" />} label="Conversaciones" value={String(data.totalConversations)} tone="blue" hint={`${data.activeConversations} activas`} />
            <StatCard icon={<Bot className="h-4 w-4" />} label="Mensajes" value={String(data.totalMessages)} tone="violet" hint={`${data.userMessages} de usuarios`} />
            <StatCard icon={<LifeBuoy className="h-4 w-4" />} label="Soporte" value={String(data.supportRequestsOpen + data.supportRequestsInProgress + data.supportRequestsResolved + data.supportRequestsClosed)} tone="amber" hint={`${data.supportRequestsOpen} abiertas`} />
            <StatCard icon={<Sparkles className="h-4 w-4" />} label="Costo estimado" value={formatMoney(data.estimatedCost, data.currency)} tone="emerald" hint={`${formatNumber(data.totalTokens)} tokens`} />
          </div>

          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard icon={<Bot className="h-4 w-4" />} label="Llamadas a IA" value={formatNumber(data.aiRequests)} tone="violet" hint={`${data.averageLatencyMs} ms promedio`} />
            <StatCard icon={<Database className="h-4 w-4" />} label="Conocimiento directo" value={formatNumber(data.knowledgeDirectAnswers)} tone="emerald" hint="Sin llamada a IA" />
            <StatCard icon={<LifeBuoy className="h-4 w-4" />} label="Fallbacks" value={formatNumber(data.fallbacks)} tone="amber" hint={`${data.providerErrors} errores de proveedor`} />
            <StatCard icon={<Settings2 className="h-4 w-4" />} label="Operaciones" value={formatNumber(data.operationsConfirmed)} tone="blue" hint="Confirmadas y auditadas" />
          </div>

          <Card className="p-5">
            <h3 className="text-sm font-bold">Consumo por origen y proveedor</h3>
            <div className="mt-3 grid gap-4 lg:grid-cols-2">
              <UsageBreakdownTable title="Por origen" rows={data.usageBySource} currency={data.currency} />
              <UsageBreakdownTable title="Por proveedor" rows={data.usageByProvider} currency={data.currency} />
            </div>
          </Card>

          <div className="grid gap-4 lg:grid-cols-2">
            <Card className="p-5">
              <h3 className="text-sm font-bold">Conversaciones por estado</h3>
              <div className="mt-3 space-y-2">
                <ProgressRow label="Activas" value={data.activeConversations} total={data.totalConversations} color="bg-emerald-500" />
                <ProgressRow label="Con soporte" value={data.pendingSupportConversations} total={data.totalConversations} color="bg-amber-500" />
                <ProgressRow label="Resueltas" value={data.resolvedConversations} total={data.totalConversations} color="bg-blue-500" />
                <ProgressRow label="Cerradas" value={data.closedConversations} total={data.totalConversations} color="bg-slate-400" />
              </div>
            </Card>

            <Card className="p-5">
              <h3 className="text-sm font-bold">Solicitudes de soporte</h3>
              <div className="mt-3 space-y-2">
                <ProgressRow label="Abiertas" value={data.supportRequestsOpen} total={supportTotal(data)} color="bg-amber-500" />
                <ProgressRow label="En proceso" value={data.supportRequestsInProgress} total={supportTotal(data)} color="bg-blue-500" />
                <ProgressRow label="Resueltas" value={data.supportRequestsResolved} total={supportTotal(data)} color="bg-emerald-500" />
                <ProgressRow label="Cerradas" value={data.supportRequestsClosed} total={supportTotal(data)} color="bg-slate-400" />
              </div>
            </Card>
          </div>

          <Card className="p-5">
            <h3 className="text-sm font-bold">Detalle del período</h3>
            <p className="text-[11px] text-slate-400">{formatAssistantDate(data.fromUtc)} — {formatAssistantDate(data.toUtc)}</p>
            <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
              <InfoRow label="Mensajes usuario" value={String(data.userMessages)} />
              <InfoRow label="Mensajes Clicky" value={String(data.assistantMessages)} />
              <InfoRow label="Tokens" value={formatNumber(data.totalTokens)} />
              <InfoRow label="Moneda" value={data.currency || '—'} />
            </div>
          </Card>
        </>
      ) : null}
    </div>
  )
}

function UsageBreakdownTable({
  title,
  rows,
  currency,
}: {
  title: string
  rows: AssistantUsageBreakdown[]
  currency: string
}) {
  return (
    <div>
      <h4 className="text-xs font-bold text-slate-500">{title}</h4>
      <div className="mt-2 space-y-2">
        {rows.length === 0 ? (
          <p className="text-xs text-slate-400">Sin consumo en el período.</p>
        ) : rows.map((row) => (
          <div key={`${title}-${row.key}`} className="flex items-center justify-between gap-2 text-xs">
            <span className="truncate text-slate-500">{row.key}</span>
            <span className="shrink-0 font-semibold">
              {formatNumber(row.requests)} · {formatNumber(row.tokens)} tok · {formatMoney(row.cost, currency)}
            </span>
          </div>
        ))}
      </div>
    </div>
  )
}
function AuditTab() {
  const [filters, setFilters] = useState({ eventType: 'all' })
  const [page, setPage] = useState(1)
  const query = useQuery({
    queryKey: ['assistant-admin-audit', filters, page],
    queryFn: () => listAssistantAudit({
      eventType: filters.eventType === 'all' ? undefined : filters.eventType,
      page,
      pageSize: 50,
    }),
  })

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h2 className="text-sm font-bold">Auditoría</h2>
          <p className="text-xs text-slate-400">Eventos de configuración, seguridad y uso del asistente.</p>
        </div>
        <div className="w-full sm:w-64">
          <Select
            value={filters.eventType}
            onChange={(event) => { setFilters({ eventType: event.target.value }); setPage(1) }}
          >
            <option value="all">Todos los eventos</option>
            {Object.entries(AUDIT_EVENT_LABEL).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </Select>
        </div>
      </div>

      {query.isLoading ? <LoadingBlock label="Cargando auditoría..." /> : query.isError ? (
        <ErrorBlock message={getApiError(query.error)} onRetry={() => query.refetch()} />
      ) : !query.data?.items.length ? (
        <Card><EmptyState title="Sin eventos" description="No hay registros de auditoría para este filtro." /></Card>
      ) : (
        <Card className="overflow-hidden p-0">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px] text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50 text-[10px] uppercase tracking-wide text-slate-400 dark:border-slate-700 dark:bg-slate-800/60">
                <tr>
                  <th className="px-4 py-3">Evento</th>
                  <th className="px-4 py-3">Empresa</th>
                  <th className="px-4 py-3">Referencias</th>
                  <th className="px-4 py-3">Fecha</th>
                  <th className="px-4 py-3">Metadata</th>
                </tr>
              </thead>
              <tbody>
                {query.data.items.map((event) => (
                  <tr key={event.id} className="border-b border-slate-100 align-top last:border-0 dark:border-slate-800">
                    <td className="px-4 py-3 font-semibold">{AUDIT_EVENT_LABEL[event.eventType]}</td>
                    <td className="px-4 py-3 text-slate-500 dark:text-slate-400">{event.companyName ?? '—'}</td>
                    <td className="px-4 py-3">
                      <div className="space-y-0.5 text-[10px] text-slate-400">
                        {event.conversationId && <p className="truncate">Conv: {event.conversationId}</p>}
                        {event.userId && <p className="truncate">Usuario: {event.userId}</p>}
                        {event.actorUserId && <p className="truncate">Actor: {event.actorUserId}</p>}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-slate-500 dark:text-slate-400">{formatAssistantDate(event.createdAtUtc)}</td>
                    <td className="px-4 py-3">
                      {event.metadataJson ? (
                        <details>
                          <summary className="cursor-pointer text-[10px] font-semibold text-blue-600 dark:text-blue-400">Ver JSON</summary>
                          <pre className="mt-1 max-w-[280px] whitespace-pre-wrap break-all rounded-lg bg-slate-50 p-2 text-[9px] text-slate-500 dark:bg-slate-800 dark:text-slate-400">{event.metadataJson}</pre>
                        </details>
                      ) : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="border-t border-slate-200 p-3 dark:border-slate-800">
            <Pagination page={query.data.page} pageSize={query.data.pageSize} totalCount={query.data.totalCount} onPageChange={setPage} loading={query.isFetching} showPageNumbers />
          </div>
        </Card>
      )}
    </div>
  )
}

function QuickPanel({
  title,
  action,
  onAction,
  loading,
  empty,
  children,
}: {
  title: string
  action: string
  onAction: () => void
  loading: boolean
  empty?: string
  children: React.ReactNode
}) {
  return (
    <Card className="p-4">
      <div className="mb-3 flex items-center justify-between gap-2">
        <h2 className="text-sm font-bold">{title}</h2>
        <Button size="sm" variant="outline" onClick={onAction}>{action}</Button>
      </div>
      {loading ? <div className="flex justify-center py-8"><Spinner className="h-5 w-5 text-slate-400" /></div> : empty ? (
        <p className="py-8 text-center text-xs text-slate-400">{empty}</p>
      ) : (
        <div className="space-y-1.5">{children}</div>
      )}
    </Card>
  )
}

function StatCard({
  icon,
  label,
  value,
  hint,
  tone,
}: {
  icon: React.ReactNode
  label: string
  value: string
  hint: string
  tone: 'emerald' | 'amber' | 'blue' | 'violet' | 'slate'
}) {
  const styles = {
    emerald: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/30 dark:text-emerald-300',
    amber: 'bg-amber-50 text-amber-600 dark:bg-amber-950/30 dark:text-amber-300',
    blue: 'bg-blue-50 text-blue-600 dark:bg-blue-950/30 dark:text-blue-300',
    violet: 'bg-violet-50 text-violet-600 dark:bg-violet-950/30 dark:text-violet-300',
    slate: 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-300',
  }
  return (
    <Card className="flex items-start gap-3 p-4">
      <div className={cn('flex h-10 w-10 shrink-0 items-center justify-center rounded-xl', styles[tone])}>{icon}</div>
      <div className="min-w-0">
        <p className="text-[10px] font-bold uppercase tracking-wide text-slate-400">{label}</p>
        <p className="mt-0.5 truncate text-xl font-black">{value}</p>
        <p className="truncate text-[10px] text-slate-400">{hint}</p>
      </div>
    </Card>
  )
}

function ToggleRow({
  label,
  description,
  checked,
  onChange,
}: {
  label: string
  description: string
  checked: boolean
  onChange: (checked: boolean) => void
}) {
  return (
    <div className="flex items-start justify-between gap-3 rounded-xl border border-slate-200 p-3 dark:border-slate-700">
      <div>
        <p className="text-xs font-bold">{label}</p>
        <p className="mt-0.5 text-[11px] leading-relaxed text-slate-400">{description}</p>
      </div>
      <Switch aria-label={label} checked={checked} onCheckedChange={onChange} />
    </div>
  )
}

function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1 block text-[11px] font-bold text-slate-600 dark:text-slate-300">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-[10px] leading-relaxed text-slate-400">{hint}</span>}
    </label>
  )
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0 rounded-xl bg-slate-50 p-2.5 dark:bg-slate-800/60">
      <p className="text-[9px] font-bold uppercase tracking-wide text-slate-400">{label}</p>
      <p className="mt-0.5 truncate text-xs font-semibold text-slate-700 dark:text-slate-200">{value}</p>
    </div>
  )
}

function ProgressRow({ label, value, total, color }: { label: string; value: number; total: number; color: string }) {
  const percent = total > 0 ? Math.min(100, Math.round((value / total) * 100)) : 0
  return (
    <div>
      <div className="mb-1 flex items-center justify-between text-[11px]">
        <span className="font-medium text-slate-600 dark:text-slate-300">{label}</span>
        <span className="text-slate-400">{value}</span>
      </div>
      <div className="h-1.5 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
        <div className={cn('h-full rounded-full transition-all', color)} style={{ width: `${percent}%` }} />
      </div>
    </div>
  )
}

function LoadingBlock({ label }: { label: string }) {
  return (
    <Card className="flex items-center justify-center gap-2 py-12 text-xs text-slate-400">
      <Spinner className="h-5 w-5" />
      {label}
    </Card>
  )
}

function ErrorBlock({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <Card className="flex flex-col items-center gap-3 py-10 text-center">
      <p className="text-xs font-semibold text-red-500">{message}</p>
      <Button size="sm" variant="outline" onClick={onRetry}><RefreshCw className="h-3.5 w-3.5" /> Reintentar</Button>
    </Card>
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

function toDateInput(date: Date) {
  const pad = (value: number) => String(value).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

function formatMoney(value: number, currency?: string | null) {
  try {
    return new Intl.NumberFormat('es-AR', { style: 'currency', currency: currency || 'USD', maximumFractionDigits: 4 }).format(value)
  } catch {
    return `${currency ?? 'USD'} ${value}`
  }
}

function formatNumber(value: number) {
  return new Intl.NumberFormat('es-AR').format(value)
}

function supportTotal(data: {
  supportRequestsOpen: number
  supportRequestsInProgress: number
  supportRequestsResolved: number
  supportRequestsClosed: number
}) {
  return data.supportRequestsOpen + data.supportRequestsInProgress + data.supportRequestsResolved + data.supportRequestsClosed
}
