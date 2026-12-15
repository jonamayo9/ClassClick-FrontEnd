import { useEffect, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Plus, RefreshCw } from 'lucide-react'
import { getApiError } from '@/lib/api'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { EmptyState } from '@/components/ui/empty-state'
import { Input } from '@/components/ui/input'
import { Modal } from '@/components/ui/modal'
import { Pagination } from '@/components/ui/pagination'
import { Select } from '@/components/ui/select'
import { Spinner } from '@/components/ui/spinner'
import { Textarea } from '@/components/ui/textarea'
import { useToast } from '@/components/ui/toast'
import {
  createAssistantKnowledge,
  getAssistantKnowledgeHistory,
  importAssistantKnowledgeSeed,
  listAssistantKnowledge,
  setAssistantKnowledgeActive,
  updateAssistantKnowledge,
} from '@/features/assistant/assistant-api'
import {
  KNOWLEDGE_AUDIENCE_LABEL,
  KNOWLEDGE_CATEGORY_LABEL,
  KNOWLEDGE_CATEGORY_OPTIONS,
  formatAssistantDate,
} from '@/features/assistant/assistant-labels'
import type {
  AssistantKnowledgeArticle,
  AssistantKnowledgeAudience,
  AssistantKnowledgeRequest,
} from '@/types/assistant'
import { cn } from '@/lib/utils'
import { ErrorBlock, Field, LoadingBlock, ToggleRow } from './shared'

export function KnowledgeTab() {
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
