import { useEffect, useMemo, useRef } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Clock3, LifeBuoy, MessageSquareText, Plus, ShieldCheck, Sparkles } from 'lucide-react'
import { useAuth } from '@/stores/auth'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Spinner } from '@/components/ui/spinner'
import { ClickMascot } from '@/features/assistant/components/click-mascot'
import { AssistantChatView } from '@/features/assistant/components/assistant-chat-view'
import { useAssistantConversation } from '@/features/assistant/use-assistant-conversation'
import {
  getAssistantCompanyContext,
  getAssistantCompanyConversationCounts,
  listAssistantCompanyConversations,
} from '@/features/assistant/assistant-api'
import {
  CONVERSATION_STATUS_LABEL,
  CONVERSATION_STATUS_VARIANT,
  SUPPORT_STATUS_LABEL,
  formatAssistantDate,
} from '@/features/assistant/assistant-labels'
import { getApiError } from '@/lib/api'
import { cn } from '@/lib/utils'

export function AssistantPage() {
  const { conversationId } = useParams<{ conversationId?: string }>()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const { activeCompanySlug, activeRole, user, companies } = useAuth()
  const role = (activeRole ?? user?.systemRole ?? '').toLowerCase()
  const company = useMemo(
    () => (companies ?? []).find((item) => (item.slug ?? item.companySlug) === activeCompanySlug) ?? null,
    [activeCompanySlug, companies],
  )
  const isAdmin = role === 'admin' || role === 'superadmin'

  const contextQuery = useQuery({
    queryKey: ['assistant-context', activeCompanySlug],
    queryFn: () => getAssistantCompanyContext(activeCompanySlug!),
    enabled: !!activeCompanySlug,
    retry: false,
  })

  const conversationsQuery = useQuery({
    queryKey: ['assistant-conversations', activeCompanySlug],
    queryFn: () => listAssistantCompanyConversations(activeCompanySlug!, undefined, 1, 30),
    enabled: !!activeCompanySlug,
  })

  const countsQuery = useQuery({
    queryKey: ['assistant-counts', activeCompanySlug],
    queryFn: () => getAssistantCompanyConversationCounts(activeCompanySlug!),
    enabled: !!activeCompanySlug,
  })

  const chat = useAssistantConversation({
    mode: 'company',
    companySlug: activeCompanySlug,
    initialConversationId: conversationId ?? null,
    resetKey: `${activeCompanySlug ?? ''}:${role}`,
    onConversationCreated: (id) => {
      navigate(`/assistant/${id}`, { replace: true })
      queryClient.invalidateQueries({ queryKey: ['assistant-conversations', activeCompanySlug] })
      queryClient.invalidateQueries({ queryKey: ['assistant-counts', activeCompanySlug] })
    },
  })

  const contextRef = useRef(`${activeCompanySlug ?? ''}:${role}`)
  useEffect(() => {
    const nextContext = `${activeCompanySlug ?? ''}:${role}`
    if (contextRef.current === nextContext) return
    contextRef.current = nextContext
    navigate('/assistant', { replace: true })
  }, [activeCompanySlug, navigate, role])

  function startNewConversation() {
    chat.resetConversation()
    navigate('/assistant')
  }

  function openConversation(id: string) {
    if (id === chat.conversationId) return
    navigate(`/assistant/${id}`)
  }

  const conversations = conversationsQuery.data?.items ?? []
  const counts = countsQuery.data

  return (
    <div className="mx-auto w-full max-w-[1320px] space-y-5 pb-8">
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#071B34] via-[#0A2D66] to-[#1762FF] p-5 text-white shadow-xl sm:p-7">
        <div className="absolute -right-16 -top-24 h-64 w-64 rounded-full bg-[#59E5F7]/20 blur-3xl" />
        <div className="absolute -bottom-28 left-1/3 h-64 w-64 rounded-full bg-[#3478FF]/30 blur-3xl" />
        <div className="relative flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-4">
            <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full border border-white/70 bg-[#F8FBFF] p-1 shadow-lg">
              <ClickMascot variant="face" size={52} animated />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-2xl font-black tracking-tight sm:text-3xl">Centro de ayuda Clicky</h1>
                <Badge variant="info" className="border border-white/10 bg-white/10 text-blue-100">IA + soporte</Badge>
              </div>
              <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-blue-100/80">
                Consultá sobre tu cuenta, pagos, cursos y trámites. Clicky solo lee la información que tu rol tiene permitida.
              </p>
              <div className="mt-3 flex flex-wrap items-center gap-2 text-[11px] text-blue-100/70">
                <span className="inline-flex items-center gap-1 rounded-full bg-white/10 px-2.5 py-1">
                  <ShieldCheck className="h-3 w-3" /> Acceso por permisos
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-white/10 px-2.5 py-1">
                  <Sparkles className="h-3 w-3" /> Respuestas con contexto
                </span>
                {contextQuery.data && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-white/10 px-2.5 py-1">
                    {contextQuery.data.companyName} · {contextQuery.data.mode === 'Admin' ? 'Administrador' : 'Alumno'}
                  </span>
                )}
              </div>
            </div>
          </div>
          <Button
            onClick={startNewConversation}
            className="shrink-0 bg-white text-slate-900 hover:bg-blue-50"
          >
            <Plus className="h-4 w-4" />
            Nueva conversación
          </Button>
        </div>
      </section>

      {contextQuery.isError && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800 dark:border-amber-900/60 dark:bg-amber-950/20 dark:text-amber-300">
          {getApiError(contextQuery.error)}
        </div>
      )}

      <div className="grid min-h-0 gap-4 lg:grid-cols-[320px_minmax(0,1fr)]">
        <aside className="min-w-0 space-y-3">
          <div className="grid grid-cols-3 gap-2">
            <MiniStat label="Activas" value={counts?.active ?? 0} tone="emerald" />
            <MiniStat label="Con soporte" value={counts?.pendingSupport ?? 0} tone="amber" />
            <MiniStat label="Totales" value={counts?.total ?? 0} tone="blue" />
          </div>

          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3 dark:border-slate-800">
              <div>
                <p className="text-sm font-bold text-slate-900 dark:text-white">Conversaciones</p>
                <p className="text-[11px] text-slate-400">Tu historial con Clicky</p>
              </div>
              <MessageSquareText className="h-4 w-4 text-slate-400" />
            </div>

            <div className="scrollbar-hide max-h-[420px] overflow-y-auto p-2 lg:max-h-[520px]">
              {conversationsQuery.isLoading ? (
                <div className="flex items-center justify-center py-10">
                  <Spinner className="h-5 w-5 text-slate-400" />
                </div>
              ) : conversations.length === 0 ? (
                <div className="px-3 py-8 text-center">
                  <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border border-[#DCE6F5] bg-white p-1 shadow-sm dark:border-slate-700 dark:bg-slate-800">
                    <ClickMascot variant="face" size={40} className="h-full w-full" />
                  </div>
                  <p className="mt-2 text-xs font-semibold text-slate-500 dark:text-slate-400">Todavía no hay conversaciones</p>
                  <p className="mt-1 text-[11px] leading-relaxed text-slate-400">
                    Escribí tu primera consulta para empezar.
                  </p>
                </div>
              ) : conversations.map((item) => {
                const active = item.id === chat.conversationId
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => openConversation(item.id)}
                    className={cn(
                      'mb-1 w-full rounded-xl border p-2.5 text-left transition',
                      active
                        ? 'border-blue-200 bg-blue-50 dark:border-blue-900/70 dark:bg-blue-950/30'
                        : 'border-transparent hover:border-slate-200 hover:bg-slate-50 dark:hover:border-slate-700 dark:hover:bg-slate-800/60',
                    )}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="truncate text-xs font-bold text-slate-800 dark:text-slate-100">{item.title}</p>
                      <Badge variant={CONVERSATION_STATUS_VARIANT[item.status]} className="shrink-0 px-2 py-0 text-[9px]">
                        {CONVERSATION_STATUS_LABEL[item.status]}
                      </Badge>
                    </div>
                    {item.lastMessagePreview && (
                      <p className="mt-1 line-clamp-2 text-[11px] leading-snug text-slate-500 dark:text-slate-400">{item.lastMessagePreview}</p>
                    )}
                    <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-[9px] text-slate-400">
                      <span className="inline-flex items-center gap-0.5"><Clock3 className="h-2.5 w-2.5" />{formatAssistantDate(item.lastActivityAtUtc)}</span>
                      <span>{item.messageCount} mensajes</span>
                      {item.supportRequestStatus && (
                        <span className={cn(
                          'inline-flex items-center gap-0.5 font-semibold',
                          item.supportRequestStatus === 'Open' || item.supportRequestStatus === 'InProgress'
                            ? 'text-amber-600 dark:text-amber-400'
                            : 'text-emerald-600 dark:text-emerald-400',
                        )}>
                          <LifeBuoy className="h-2.5 w-2.5" />
                          {SUPPORT_STATUS_LABEL[item.supportRequestStatus]}
                        </span>
                      )}
                    </div>
                  </button>
                )
              })}
            </div>
          </div>

          {contextQuery.data?.allowedReadOnlyScopes?.length ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-3.5 dark:border-slate-800 dark:bg-slate-900">
              <p className="text-[11px] font-bold uppercase tracking-widest text-slate-400">Puedo consultar</p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {contextQuery.data.allowedReadOnlyScopes.map((scope) => (
                  <span key={scope.id} className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                    {scope.displayName}
                  </span>
                ))}
              </div>
            </div>
          ) : null}

          {isAdmin && company?.vertical === 'Educativa' && (
            <p className="px-1 text-[10px] leading-relaxed text-slate-400">
              Clicky no reemplaza los módulos de gestión. Las consultas son de solo lectura.
            </p>
          )}
        </aside>

        <section className="min-h-[560px] lg:h-[calc(100dvh-12.5rem)]">
          <AssistantChatView
            mode="company"
            audience={isAdmin ? 'admin' : 'student'}
            chat={chat}
            variant="page"
            onNewConversation={startNewConversation}
            className="h-full"
          />
        </section>
      </div>

      {conversationsQuery.isError && (
        <p className="text-xs text-red-500">{getApiError(conversationsQuery.error)}</p>
      )}
    </div>
  )
}

function MiniStat({ label, value, tone }: { label: string; value: number; tone: 'emerald' | 'amber' | 'blue' }) {
  const styles = {
    emerald: 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900/60 dark:bg-emerald-950/20 dark:text-emerald-300',
    amber: 'border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-900/60 dark:bg-amber-950/20 dark:text-amber-300',
    blue: 'border-blue-200 bg-blue-50 text-blue-700 dark:border-blue-900/60 dark:bg-blue-950/20 dark:text-blue-300',
  }
  return (
    <div className={cn('rounded-2xl border p-3', styles[tone])}>
      <p className="text-lg font-black leading-none">{value}</p>
      <p className="mt-1 text-[9px] font-bold uppercase tracking-wide opacity-70">{label}</p>
    </div>
  )
}
