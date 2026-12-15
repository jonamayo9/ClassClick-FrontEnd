import { useEffect, useRef, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { AlertCircle, CheckCircle2, Plus } from 'lucide-react'
import { getApiError } from '@/lib/api'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { EmptyState } from '@/components/ui/empty-state'
import { Input } from '@/components/ui/input'
import { Modal } from '@/components/ui/modal'
import { Select } from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { Textarea } from '@/components/ui/textarea'
import { useToast } from '@/components/ui/toast'
import {
  activateAssistantProvider,
  createAssistantProvider,
  deleteAssistantProviderCredential,
  getAssistantProviderCatalog,
  getAssistantSettings,
  listAssistantProviders,
  saveAssistantProviderCredential,
  setAssistantProviderEnabled,
  testAssistantProviderConnection,
  updateAssistantProvider,
} from '@/features/assistant/assistant-api'
import type {
  AssistantModelCatalogItem,
  AssistantProviderCatalog,
  AssistantProviderCatalogItem,
  AssistantProviderConfiguration,
  AssistantProviderConnectionTestResult,
} from '@/types/assistant'
import { cn } from '@/lib/utils'
import { ErrorBlock, Field, LoadingBlock, ToggleRow } from './shared'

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

export function ProvidersTab() {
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
