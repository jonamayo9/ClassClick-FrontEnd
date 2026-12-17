import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useParams } from 'react-router-dom'
import { apiService } from '@/lib/api'
import { Card } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select } from '@/components/ui/select'
import { Spinner } from '@/components/ui/spinner'
import { EmptyState } from '@/components/ui/empty-state'
import { DatePicker } from '@/components/ui/date-picker'
import { Modal } from '@/components/ui/modal'
import { Pagination } from '@/components/ui/pagination'

type Tab = 'communications' | 'messages' | 'settings'

interface Communication {
  id: string
  title: string
  body: string
  priority: string
  status: string
  scheduledAtUtc?: string | null
  publishedAtUtc?: string | null
  expiresAtUtc?: string | null
  attachmentName?: string | null
  createdAtUtc: string
  recipientCount: number
  readCount: number
  recipientsTotal?: number
  unreadCount?: number
}
interface CommunicationRecipient {
  userId: string
  name: string
  role: string
  notifiedAtUtc?: string | null
  readAtUtc?: string | null
  isRead: boolean
}
interface RecipientPage {
  total: number
  page: number
  pageSize: number
  items: CommunicationRecipient[]
}
interface Thread {
  id: string
  subject: string
  isClosed: boolean
  updatedAtUtc: string
  participants: Array<{ userId: string; name: string; role: string }>
  lastMessage?: { body: string; createdAtUtc: string } | null
  unread: number
}
interface Contact { userId: string; name: string; email: string; role: string }
interface ThreadDetail {
  id: string
  subject: string
  participants: Array<{ userId: string; name: string; role: string }>
  messages: Array<{ id: string; senderUserId: string; senderName: string; body: string; attachmentName?: string | null; createdAtUtc: string }>
}
interface NotificationSetting {
  type: string
  label: string
  isOperational: boolean
  isEnabled: boolean
}
interface NotificationPreference { type: string; channel: string; isEnabled: boolean }

const CHANNELS: Array<[string, string]> = [['InApp', 'App'], ['Push', 'Push'], ['Email', 'Email']]

const statusBadge = (status: string) => {
  const s = status.toLowerCase()
  if (s.includes('publish') || s.includes('approved')) return <Badge variant="success">{status}</Badge>
  if (s.includes('scheduled') || s.includes('draft') || s.includes('pending')) return <Badge variant="warning">{status}</Badge>
  if (s.includes('cancel') || s.includes('reject')) return <Badge variant="danger">{status}</Badge>
  return <Badge variant="info">{status}</Badge>
}

const roleLabel: Record<string, string> = {
  Student: 'Alumno',
  Teacher: 'Docente',
  Guardian: 'Responsable',
  Admin: 'Administrador',
  Delegate: 'Delegado',
  SuperAdmin: 'SuperAdmin',
}

const fmtDateTime = (value?: string | null) => {
  if (!value) return '—'
  const parsed = new Date(value)
  return Number.isNaN(parsed.getTime()) ? '—' : parsed.toLocaleString('es-AR')
}

const readProgress = (c: Communication) => {
  const total = c.recipientsTotal ?? c.recipientCount ?? 0
  const read = Math.min(c.readCount ?? 0, total)
  const percent = total > 0 ? Math.round((read / total) * 100) : 0
  return { total, read, percent, unread: Math.max(total - read, c.unreadCount ?? 0) }
}

export function EducativaCommunicationsPage() {
  const { companySlug } = useParams<{ companySlug: string }>()
  const slug = companySlug ?? ''
  const qc = useQueryClient()
  const [tab, setTab] = useState<Tab>('communications')

  const [title, setTitle] = useState('')
  const [body, setBody] = useState('')
  const [priority, setPriority] = useState('Normal')
  const [scheduledAt, setScheduledAt] = useState('')
  const [targetType, setTargetType] = useState('Institution')
  const [targetId, setTargetId] = useState('')
  const [attachment, setAttachment] = useState<File | null>(null)

  const [contactSearch, setContactSearch] = useState('')
  const [selectedContact, setSelectedContact] = useState('')
  const [threadSubject, setThreadSubject] = useState('')
  const [threadBody, setThreadBody] = useState('')
  const [activeThread, setActiveThread] = useState<string | null>(null)
  const [messageBody, setMessageBody] = useState('')
  const [recipientsFor, setRecipientsFor] = useState<Communication | null>(null)
  const [recipientsPage, setRecipientsPage] = useState(1)

  const communicationsQuery = useQuery({
    queryKey: ['edu-communications', slug],
    queryFn: () => apiService.get<{ items: Communication[] }>(`/api/educativa/${slug}/communications?page=1&pageSize=20`),
    enabled: !!slug && tab === 'communications',
  })
  const recipientsQuery = useQuery({
    queryKey: ['edu-communication-recipients', slug, recipientsFor?.id, recipientsPage],
    queryFn: () => apiService.get<RecipientPage>(
      `/api/educativa/${slug}/communications/${recipientsFor?.id}/recipients?page=${recipientsPage}&pageSize=10`),
    enabled: !!slug && !!recipientsFor,
  })
  const threadsQuery = useQuery({
    queryKey: ['edu-threads', slug],
    queryFn: () => apiService.get<{ items: Thread[] }>(`/api/educativa/${slug}/messages/threads?page=1&pageSize=20`),
    enabled: !!slug && tab === 'messages',
  })
  const contactsQuery = useQuery({
    queryKey: ['edu-contacts', slug, contactSearch],
    queryFn: () => apiService.get<Contact[]>(`/api/educativa/${slug}/messages/contacts?search=${encodeURIComponent(contactSearch)}`),
    enabled: !!slug && tab === 'messages',
  })
  const threadDetailQuery = useQuery({
    queryKey: ['edu-thread', slug, activeThread],
    queryFn: () => apiService.get<ThreadDetail>(`/api/educativa/${slug}/messages/threads/${activeThread}`),
    enabled: !!slug && !!activeThread,
  })
  const settingsQuery = useQuery({
    queryKey: ['edu-notification-settings', slug],
    queryFn: () => apiService.get<NotificationSetting[]>(`/api/educativa/${slug}/notification-settings`),
    enabled: !!slug && tab === 'settings',
  })
  const preferencesQuery = useQuery({
    queryKey: ['edu-notification-preferences', slug],
    queryFn: () => apiService.get<NotificationPreference[]>(`/api/educativa/${slug}/notification-preferences`),
    enabled: !!slug && tab === 'settings',
  })

  const invalidate = (keys: string[]) => Promise.all(keys.map((key) => qc.invalidateQueries({ queryKey: [key, slug] })))

  const createCommunication = useMutation({
    mutationFn: async () => {
      const created = await apiService.post<{ id: string }>(`/api/educativa/${slug}/communications`, {
        title,
        body,
        priority,
        scheduledAtUtc: scheduledAt ? `${scheduledAt}T12:00:00Z` : null,
        targets: [{ targetType, targetId: targetId || null }],
      })
      if (attachment && created?.id) {
        const form = new FormData()
        form.append('file', attachment)
        await apiService.postForm(`/api/educativa/${slug}/communications/${created.id}/attachment`, form)
      }
      return created
    },
    onSuccess: async () => {
      setTitle(''); setBody(''); setAttachment(null); setScheduledAt('')
      await invalidate(['edu-communications'])
    },
  })
  const publishCommunication = useMutation({
    mutationFn: (id: string) => apiService.post(`/api/educativa/${slug}/communications/${id}/publish`),
    onSuccess: () => invalidate(['edu-communications']),
  })
  const cancelCommunication = useMutation({
    mutationFn: (id: string) => apiService.post(`/api/educativa/${slug}/communications/${id}/cancel`),
    onSuccess: () => invalidate(['edu-communications']),
  })

  const createThread = useMutation({
    mutationFn: () => apiService.post<{ threadId: string }>(`/api/educativa/${slug}/messages/threads`, {
      subject: threadSubject,
      body: threadBody,
      participantUserIds: [selectedContact],
    }),
    onSuccess: async (data) => {
      setThreadSubject(''); setThreadBody('')
      await invalidate(['edu-threads'])
      if (data?.threadId) setActiveThread(data.threadId)
    },
  })
  const sendMessage = useMutation({
    mutationFn: () => apiService.post(`/api/educativa/${slug}/messages/threads/${activeThread}/messages`, { body: messageBody }),
    onSuccess: async () => {
      setMessageBody('')
      await Promise.all([
        qc.invalidateQueries({ queryKey: ['edu-thread', slug, activeThread] }),
        qc.invalidateQueries({ queryKey: ['edu-threads', slug] }),
      ])
    },
  })
  const toggleSetting = useMutation({
    mutationFn: (setting: NotificationSetting) => apiService.put(`/api/educativa/${slug}/notification-settings`, [{
      type: setting.type, label: setting.label, isOperational: setting.isOperational, isEnabled: !setting.isEnabled,
    }]),
    onSuccess: () => invalidate(['edu-notification-settings']),
  })
  const togglePreference = useMutation({
    mutationFn: ({ type, channel, isEnabled }: { type: string; channel: string; isEnabled: boolean }) => apiService.put(`/api/educativa/${slug}/notification-preferences`, [{
      type, channel, isEnabled,
    }]),
    onSuccess: () => invalidate(['edu-notification-preferences']),
  })

  return (
    <div className="space-y-5">
      <div className="rounded-2xl border border-slate-200 bg-white text-slate-900 shadow-sm dark:border-slate-700 dark:bg-slate-900 dark:text-white p-5 sm:p-6">
        <h1 className="text-xl font-black sm:text-2xl">Comunicaciones y mensajería</h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Comunicados, conversaciones internas y preferencias de notificación.</p>
      </div>

      <div className="flex gap-2 overflow-x-auto pb-1">
        {([['communications', 'Comunicados'], ['messages', 'Mensajería'], ['settings', 'Notificaciones']] as [Tab, string][]).map(([id, label]) => (
          <button key={id} onClick={() => setTab(id)}
            className={`whitespace-nowrap rounded-xl px-4 py-2 text-sm font-bold transition ${tab === id ? 'bg-violet-600 text-white' : 'bg-white text-slate-600 ring-1 ring-slate-200 dark:bg-slate-900 dark:text-slate-300 dark:ring-slate-700'}`}>
            {label}
          </button>
        ))}
      </div>

      {tab === 'communications' && (
        <div className="space-y-5">
          <Card className="p-4">
            <div className="grid gap-2 md:grid-cols-6">
              <Input placeholder="Título" value={title} onChange={(e) => setTitle(e.target.value)} />
              <Input placeholder="Contenido" value={body} onChange={(e) => setBody(e.target.value)} />
              <Select value={priority} onChange={(e) => setPriority(e.target.value)}>
                <option value="Normal">Normal</option>
                <option value="High">Alta</option>
                <option value="Urgent">Urgente</option>
              </Select>
              <Select value={targetType} onChange={(e) => setTargetType(e.target.value)}>
                <option value="Institution">Toda la institución</option>
                <option value="Site">Sede (ID)</option>
                <option value="Commission">Comisión (ID)</option>
                <option value="Training">Formación (ID)</option>
                <option value="Student">Alumno (ID)</option>
                <option value="Guardian">Responsables</option>
                <option value="Teacher">Docentes</option>
                <option value="Admin">Administradores</option>
              </Select>
              <Input placeholder="ID destino (si aplica)" value={targetId} onChange={(e) => setTargetId(e.target.value)} />
              <DatePicker value={scheduledAt} onChange={setScheduledAt} />
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-3">
              <input type="file" accept=".pdf,.jpg,.jpeg,.png" onChange={(e) => setAttachment(e.target.files?.[0] ?? null)} className="text-xs text-slate-500 dark:text-slate-400" />
              <Button size="sm" variant="primary" disabled={!title || !body} loading={createCommunication.isPending} onClick={() => createCommunication.mutate()}>
                {scheduledAt ? 'Programar comunicado' : 'Crear borrador'}
              </Button>
            </div>
          </Card>

          <Card className="overflow-hidden">
            <div className="border-b border-slate-200 p-4 dark:border-slate-800"><h2 className="font-black text-slate-900 dark:text-white">Comunicados</h2></div>
            {communicationsQuery.isLoading ? <div className="flex justify-center p-8"><Spinner /></div> : (communicationsQuery.data?.items ?? []).length === 0 ? <EmptyState icon="📣" title="Sin comunicados" description="Creá el primero." /> : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {(communicationsQuery.data?.items ?? []).map((c) => {
                  const progress = readProgress(c)
                  return (
                    <div key={c.id} className="min-w-0 p-4">
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="break-words font-bold text-slate-800 dark:text-slate-100">{c.title}</p>
                          <p className="mt-0.5 break-words text-xs text-slate-500 dark:text-slate-400">
                            {c.priority} · {progress.total} destinatario{progress.total === 1 ? '' : 's'}
                            {progress.unread > 0 ? ` · ${progress.unread} sin leer` : ''}
                          </p>
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                          {statusBadge(c.status)}
                          <Button size="sm" variant="outline" onClick={() => { setRecipientsFor(c); setRecipientsPage(1) }}>
                            Destinatarios
                          </Button>
                          {c.status === 'Draft' && <Button size="sm" variant="primary" onClick={() => publishCommunication.mutate(c.id)}>Publicar</Button>}
                          {c.status === 'Scheduled' && <Button size="sm" variant="primary" onClick={() => publishCommunication.mutate(c.id)}>Publicar ahora</Button>}
                          {c.status !== 'Cancelled' && <Button size="sm" variant="danger" onClick={() => cancelCommunication.mutate(c.id)}>Cancelar</Button>}
                        </div>
                      </div>
                      <p className="mt-2 line-clamp-2 break-words text-sm text-slate-600 dark:text-slate-300">{c.body}</p>

                      <div className="mt-3 min-w-0">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">Progreso de lectura</span>
                          <Badge variant={progress.total > 0 && progress.read === progress.total ? 'success' : progress.read > 0 ? 'info' : 'default'}>
                            {progress.read}/{progress.total} leídos
                          </Badge>
                        </div>
                        {progress.total > 0 ? (
                          <div
                            className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800"
                            role="progressbar"
                            aria-label={`Lecturas de ${c.title}`}
                            aria-valuemin={0}
                            aria-valuemax={100}
                            aria-valuenow={progress.percent}
                          >
                            <div
                              className={`h-full rounded-full transition-all ${progress.read === progress.total ? 'bg-emerald-500' : 'bg-blue-500'}`}
                              style={{ width: `${progress.percent}%` }}
                            />
                          </div>
                        ) : (
                          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Sin destinatarios asignados.</p>
                        )}
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </Card>
        </div>
      )}

      {tab === 'messages' && (
        <div className="grid gap-5 lg:grid-cols-[1fr_1.4fr]">
          <Card className="overflow-hidden">
            <div className="space-y-2 border-b border-slate-200 p-4 dark:border-slate-800">
              <h2 className="font-black text-slate-900 dark:text-white">Nueva conversación</h2>
              <Input placeholder="Buscar contacto por nombre o correo" value={contactSearch} onChange={(e) => setContactSearch(e.target.value)} />
              <Select value={selectedContact} onChange={(e) => setSelectedContact(e.target.value)}>
                <option value="">Contacto</option>
                {(contactsQuery.data ?? []).map((c) => <option key={c.userId} value={c.userId}>{c.name} · {c.role}</option>)}
              </Select>
              <Input placeholder="Asunto" value={threadSubject} onChange={(e) => setThreadSubject(e.target.value)} />
              <Input placeholder="Mensaje" value={threadBody} onChange={(e) => setThreadBody(e.target.value)} />
              <Button size="sm" variant="primary" disabled={!selectedContact || !threadSubject || !threadBody} loading={createThread.isPending} onClick={() => createThread.mutate()}>Iniciar</Button>
            </div>
            <div className="border-b border-slate-200 p-4 dark:border-slate-800"><h3 className="font-black text-slate-900 dark:text-white">Conversaciones</h3></div>
            {threadsQuery.isLoading ? <div className="flex justify-center p-6"><Spinner /></div> : (threadsQuery.data?.items ?? []).length === 0 ? <EmptyState icon="💬" title="Sin conversaciones" description="Iniciá una conversación." /> : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {(threadsQuery.data?.items ?? []).map((t) => (
                  <button key={t.id} onClick={() => setActiveThread(t.id)} className={`w-full px-4 py-3 text-left hover:bg-slate-50 dark:hover:bg-slate-800/50 ${activeThread === t.id ? 'bg-violet-50 dark:bg-violet-950/30' : ''}`}>
                    <div className="flex justify-between gap-2"><p className="font-bold text-slate-800 dark:text-slate-100">{t.subject}</p>{t.unread > 0 && <Badge variant="warning">{t.unread}</Badge>}</div>
                    <p className="text-xs text-slate-500 dark:text-slate-400">{t.participants.map((p) => p.name).join(', ')}</p>
                    {t.lastMessage && <p className="mt-1 line-clamp-1 text-xs text-slate-500 dark:text-slate-400">{t.lastMessage.body}</p>}
                  </button>
                ))}
              </div>
            )}
          </Card>

          <Card className="overflow-hidden">
            {!activeThread ? <EmptyState icon="💬" title="Elegí una conversación" description="Seleccioná un hilo para responder." /> : threadDetailQuery.isLoading ? <div className="flex justify-center p-10"><Spinner /></div> : (
              <>
                <div className="border-b border-slate-200 p-4 dark:border-slate-800">
                  <h2 className="font-black text-slate-900 dark:text-white">{threadDetailQuery.data?.subject}</h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">{threadDetailQuery.data?.participants.map((p) => p.name).join(', ')}</p>
                </div>
                <div className="max-h-[420px] space-y-3 overflow-y-auto p-4">
                  {(threadDetailQuery.data?.messages ?? []).map((m) => (
                    <div key={m.id} className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800/60">
                      <div className="flex justify-between gap-2"><p className="text-xs font-bold text-slate-700 dark:text-slate-200">{m.senderName}</p><span className="text-[10px] text-slate-500">{new Date(m.createdAtUtc).toLocaleString('es-AR')}</span></div>
                      <p className="mt-1 whitespace-pre-line text-sm text-slate-600 dark:text-slate-300">{m.body}</p>
                    </div>
                  ))}
                </div>
                <div className="flex gap-2 border-t border-slate-200 p-4 dark:border-slate-800">
                  <Input placeholder="Responder…" value={messageBody} onChange={(e) => setMessageBody(e.target.value)} />
                  <Button size="sm" variant="primary" disabled={!messageBody.trim()} loading={sendMessage.isPending} onClick={() => sendMessage.mutate()}>Enviar</Button>
                </div>
              </>
            )}
          </Card>
        </div>
      )}

      {tab === 'settings' && (
        <div className="space-y-5">
          <Card className="overflow-hidden">
            <div className="border-b border-slate-200 p-4 dark:border-slate-800"><h2 className="font-black text-slate-900 dark:text-white">Tipos de notificación</h2></div>
            {settingsQuery.isLoading ? <div className="flex justify-center p-8"><Spinner /></div> : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {(settingsQuery.data ?? []).map((s) => (
                  <div key={s.type} className="flex items-center justify-between gap-3 px-4 py-3">
                    <div><p className="font-bold text-slate-800 dark:text-slate-100">{s.label}</p><p className="text-xs text-slate-500 dark:text-slate-400">{s.type}{s.isOperational ? ' · operativa' : ''}</p></div>
                    <Button size="sm" variant={s.isEnabled ? 'outline' : 'primary'} onClick={() => toggleSetting.mutate(s)}>{s.isEnabled ? 'Desactivar' : 'Activar'}</Button>
                  </div>
                ))}
              </div>
            )}
          </Card>

          <Card className="overflow-hidden">
            <div className="border-b border-slate-200 p-4 dark:border-slate-800">
              <h2 className="font-black text-slate-900 dark:text-white">Mis preferencias</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">Las notificaciones operativas se envían igualmente.</p>
            </div>
            {settingsQuery.isLoading ? <div className="flex justify-center p-8"><Spinner /></div> : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {(settingsQuery.data ?? []).map((s) => (
                  <div key={`pref-${s.type}`} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
                    <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">{s.label}</p>
                    <div className="flex gap-1">
                      {CHANNELS.map(([channel, label]) => {
                        const pref = (preferencesQuery.data ?? []).find((p) => p.type === s.type && p.channel === channel)
                        const enabled = pref ? pref.isEnabled : true
                        return (
                          <Button
                            key={channel}
                            size="sm"
                            variant={enabled ? 'outline' : 'ghost'}
                            disabled={s.isOperational}
                            onClick={() => togglePreference.mutate({ type: s.type, channel, isEnabled: !enabled })}
                          >
                            {label}{enabled ? '' : ' (off)'}
                          </Button>
                        )
                      })}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      )}

      <Modal
        open={!!recipientsFor}
        onClose={() => setRecipientsFor(null)}
        title={recipientsFor ? `Destinatarios · ${recipientsFor.title}` : 'Destinatarios'}
      >
        <div className="space-y-3 px-4 pb-4 sm:px-5 sm:pb-5">
          {recipientsQuery.isLoading ? (
            <div className="flex justify-center py-8"><Spinner /></div>
          ) : recipientsQuery.isError ? (
            <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-300">
              <p>No se pudo cargar el detalle de destinatarios.</p>
              <Button size="sm" variant="outline" className="mt-2" onClick={() => recipientsQuery.refetch()}>Reintentar</Button>
            </div>
          ) : (recipientsQuery.data?.items ?? []).length === 0 ? (
            <EmptyState icon="👥" title="Sin destinatarios" description="Este comunicado todavía no tiene destinatarios." />
          ) : (
            <>
              <div className="divide-y divide-slate-100 overflow-hidden rounded-xl border border-slate-200 dark:divide-slate-800 dark:border-slate-700">
                {(recipientsQuery.data?.items ?? []).map((r) => (
                  <div key={r.userId} className="min-w-0 p-3">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="break-words text-sm font-bold text-slate-800 dark:text-slate-100">{r.name || 'Sin nombre'}</p>
                        <p className="text-xs text-slate-500 dark:text-slate-400">{roleLabel[r.role] ?? r.role ?? '—'}</p>
                      </div>
                      <Badge variant={r.isRead ? 'success' : 'warning'}>{r.isRead ? 'Leído' : 'Sin leer'}</Badge>
                    </div>
                    <dl className="mt-2 grid gap-1 text-xs text-slate-500 dark:text-slate-400 sm:grid-cols-2">
                      <div className="min-w-0">
                        <dt className="font-semibold text-slate-500 dark:text-slate-400">Notificado</dt>
                        <dd className="break-words">{fmtDateTime(r.notifiedAtUtc)}</dd>
                      </div>
                      <div className="min-w-0">
                        <dt className="font-semibold text-slate-500 dark:text-slate-400">Lectura</dt>
                        <dd className="break-words">{r.isRead ? fmtDateTime(r.readAtUtc) : 'Sin leer'}</dd>
                      </div>
                    </dl>
                  </div>
                ))}
              </div>
              <Pagination
                page={recipientsQuery.data?.page ?? recipientsPage}
                pageSize={recipientsQuery.data?.pageSize ?? 10}
                totalCount={recipientsQuery.data?.total ?? 0}
                onPageChange={setRecipientsPage}
                loading={recipientsQuery.isFetching}
              />
            </>
          )}
        </div>
      </Modal>
    </div>
  )
}
