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

  const communicationsQuery = useQuery({
    queryKey: ['edu-communications', slug],
    queryFn: () => apiService.get<{ items: Communication[] }>(`/api/educativa/${slug}/communications?page=1&pageSize=20`),
    enabled: !!slug && tab === 'communications',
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
      <div>
        <h1 className="text-2xl font-black text-slate-900 dark:text-white">Comunicaciones y mensajería</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">Comunicados, conversaciones internas y preferencias de notificación.</p>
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
              <Input type="date" value={scheduledAt} onChange={(e) => setScheduledAt(e.target.value)} />
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-3">
              <input type="file" accept=".pdf,.jpg,.jpeg,.png" onChange={(e) => setAttachment(e.target.files?.[0] ?? null)} className="text-xs text-slate-500" />
              <Button size="sm" variant="primary" disabled={!title || !body} loading={createCommunication.isPending} onClick={() => createCommunication.mutate()}>
                {scheduledAt ? 'Programar comunicado' : 'Crear borrador'}
              </Button>
            </div>
          </Card>

          <Card className="overflow-hidden">
            <div className="border-b border-slate-200 p-4 dark:border-slate-800"><h2 className="font-black text-slate-900 dark:text-white">Comunicados</h2></div>
            {communicationsQuery.isLoading ? <div className="flex justify-center p-8"><Spinner /></div> : (communicationsQuery.data?.items ?? []).length === 0 ? <EmptyState icon="📣" title="Sin comunicados" description="Creá el primero." /> : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {(communicationsQuery.data?.items ?? []).map((c) => (
                  <div key={c.id} className="p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="font-bold text-slate-800 dark:text-slate-100">{c.title}</p>
                        <p className="text-xs text-slate-500">{c.priority} · {c.recipientCount} destinatarios · {c.readCount} lecturas</p>
                      </div>
                      <div className="flex items-center gap-2">
                        {statusBadge(c.status)}
                        {c.status === 'Draft' && <Button size="sm" variant="primary" onClick={() => publishCommunication.mutate(c.id)}>Publicar</Button>}
                        {c.status === 'Scheduled' && <Button size="sm" variant="primary" onClick={() => publishCommunication.mutate(c.id)}>Publicar ahora</Button>}
                        {c.status !== 'Cancelled' && <Button size="sm" variant="danger" onClick={() => cancelCommunication.mutate(c.id)}>Cancelar</Button>}
                      </div>
                    </div>
                    <p className="mt-2 line-clamp-2 text-sm text-slate-600 dark:text-slate-300">{c.body}</p>
                  </div>
                ))}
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
                    <p className="text-xs text-slate-500">{t.participants.map((p) => p.name).join(', ')}</p>
                    {t.lastMessage && <p className="mt-1 line-clamp-1 text-xs text-slate-400">{t.lastMessage.body}</p>}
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
                  <p className="text-xs text-slate-500">{threadDetailQuery.data?.participants.map((p) => p.name).join(', ')}</p>
                </div>
                <div className="max-h-[420px] space-y-3 overflow-y-auto p-4">
                  {(threadDetailQuery.data?.messages ?? []).map((m) => (
                    <div key={m.id} className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800/60">
                      <div className="flex justify-between gap-2"><p className="text-xs font-bold text-slate-700 dark:text-slate-200">{m.senderName}</p><span className="text-[10px] text-slate-400">{new Date(m.createdAtUtc).toLocaleString('es-AR')}</span></div>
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
                    <div><p className="font-bold text-slate-800 dark:text-slate-100">{s.label}</p><p className="text-xs text-slate-500">{s.type}{s.isOperational ? ' · operativa' : ''}</p></div>
                    <Button size="sm" variant={s.isEnabled ? 'outline' : 'primary'} onClick={() => toggleSetting.mutate(s)}>{s.isEnabled ? 'Desactivar' : 'Activar'}</Button>
                  </div>
                ))}
              </div>
            )}
          </Card>

          <Card className="overflow-hidden">
            <div className="border-b border-slate-200 p-4 dark:border-slate-800">
              <h2 className="font-black text-slate-900 dark:text-white">Mis preferencias</h2>
              <p className="text-xs text-slate-500">Las notificaciones operativas se envían igualmente.</p>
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
    </div>
  )
}
