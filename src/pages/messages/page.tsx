import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useAuth } from '@/stores/auth'
import { apiService } from '@/lib/api'
import { Card } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select } from '@/components/ui/select'
import { Spinner } from '@/components/ui/spinner'
import { EmptyState } from '@/components/ui/empty-state'

interface Thread {
  id: string
  subject: string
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
  messages: Array<{ id: string; senderName: string; body: string; createdAtUtc: string }>
}

const date = (v?: string | null) => v ? new Date(v).toLocaleString('es-AR') : '—'

export function MessagesPage() {
  const slug = useAuth((s) => s.activeCompanySlug ?? '')
  const qc = useQueryClient()
  const [search, setSearch] = useState('')
  const [contactId, setContactId] = useState('')
  const [subject, setSubject] = useState('')
  const [body, setBody] = useState('')
  const [active, setActive] = useState<string | null>(null)
  const [reply, setReply] = useState('')

  const threadsQuery = useQuery({
    queryKey: ['messages-threads', slug],
    queryFn: () => apiService.get<{ items: Thread[] }>(`/api/educativa/${slug}/messages/threads?page=1&pageSize=20`),
    enabled: !!slug,
  })
  const contactsQuery = useQuery({
    queryKey: ['messages-contacts', slug, search],
    queryFn: () => apiService.get<Contact[]>(`/api/educativa/${slug}/messages/contacts?search=${encodeURIComponent(search)}`),
    enabled: !!slug,
  })
  const detailQuery = useQuery({
    queryKey: ['messages-thread', slug, active],
    queryFn: () => apiService.get<ThreadDetail>(`/api/educativa/${slug}/messages/threads/${active}`),
    enabled: !!slug && !!active,
  })

  const create = useMutation({
    mutationFn: () => apiService.post<{ threadId: string }>(`/api/educativa/${slug}/messages/threads`, {
      subject, body, participantUserIds: [contactId],
    }),
    onSuccess: async (data) => {
      setSubject(''); setBody('')
      await qc.invalidateQueries({ queryKey: ['messages-threads', slug] })
      if (data?.threadId) setActive(data.threadId)
    },
  })
  const send = useMutation({
    mutationFn: () => apiService.post(`/api/educativa/${slug}/messages/threads/${active}/messages`, { body: reply }),
    onSuccess: async () => {
      setReply('')
      await Promise.all([
        qc.invalidateQueries({ queryKey: ['messages-thread', slug, active] }),
        qc.invalidateQueries({ queryKey: ['messages-threads', slug] }),
      ])
    },
  })

  return (
    <div className="grid gap-5 lg:grid-cols-[1fr_1.4fr]">
      <Card className="overflow-hidden">
        <div className="space-y-2 border-b border-slate-200 p-4 dark:border-slate-800">
          <h1 className="font-black text-slate-900 dark:text-white">Mensajes</h1>
          <Input placeholder="Buscar contacto" value={search} onChange={(e) => setSearch(e.target.value)} />
          <Select value={contactId} onChange={(e) => setContactId(e.target.value)}>
            <option value="">Contacto</option>
            {(contactsQuery.data ?? []).map((c) => <option key={c.userId} value={c.userId}>{c.name} · {c.role}</option>)}
          </Select>
          <Input placeholder="Asunto" value={subject} onChange={(e) => setSubject(e.target.value)} />
          <Input placeholder="Mensaje" value={body} onChange={(e) => setBody(e.target.value)} />
          <Button size="sm" variant="primary" disabled={!contactId || !subject || !body} loading={create.isPending} onClick={() => create.mutate()}>Iniciar conversación</Button>
        </div>
        {threadsQuery.isLoading ? <div className="flex justify-center p-8"><Spinner /></div> : (threadsQuery.data?.items ?? []).length === 0 ? <EmptyState icon="💬" title="Sin conversaciones" description="Iniciá una conversación." /> : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {(threadsQuery.data?.items ?? []).map((t) => (
              <button key={t.id} onClick={() => setActive(t.id)} className={`w-full px-4 py-3 text-left hover:bg-slate-50 dark:hover:bg-slate-800/50 ${active === t.id ? 'bg-violet-50 dark:bg-violet-950/30' : ''}`}>
                <div className="flex justify-between gap-2"><p className="font-bold text-slate-800 dark:text-slate-100">{t.subject}</p>{t.unread > 0 && <Badge variant="warning">{t.unread}</Badge>}</div>
                <p className="text-xs text-slate-500 dark:text-slate-400">{t.participants.map((p) => p.name).join(', ')}</p>
                {t.lastMessage && <p className="mt-1 line-clamp-1 text-xs text-slate-500 dark:text-slate-400">{t.lastMessage.body}</p>}
              </button>
            ))}
          </div>
        )}
      </Card>

      <Card className="overflow-hidden">
        {!active ? <EmptyState icon="💬" title="Elegí una conversación" description="No se muestran cuentas de otras instituciones." /> : detailQuery.isLoading ? <div className="flex justify-center p-10"><Spinner /></div> : (
          <>
            <div className="border-b border-slate-200 p-4 dark:border-slate-800">
              <h2 className="font-black text-slate-900 dark:text-white">{detailQuery.data?.subject}</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">{detailQuery.data?.participants.map((p) => p.name).join(', ')}</p>
            </div>
            <div className="max-h-[440px] space-y-3 overflow-y-auto p-4">
              {(detailQuery.data?.messages ?? []).map((m) => (
                <div key={m.id} className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800/60">
                  <div className="flex justify-between gap-2"><p className="text-xs font-bold text-slate-700 dark:text-slate-200">{m.senderName}</p><span className="text-[10px] text-slate-500">{date(m.createdAtUtc)}</span></div>
                  <p className="mt-1 whitespace-pre-line text-sm text-slate-600 dark:text-slate-300">{m.body}</p>
                </div>
              ))}
            </div>
            <div className="flex gap-2 border-t border-slate-200 p-4 dark:border-slate-800">
              <Input placeholder="Responder…" value={reply} onChange={(e) => setReply(e.target.value)} />
              <Button size="sm" variant="primary" disabled={!reply.trim()} loading={send.isPending} onClick={() => send.mutate()}>Enviar</Button>
            </div>
          </>
        )}
      </Card>
    </div>
  )
}
