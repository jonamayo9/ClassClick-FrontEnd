import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { apiService, getApiError } from '@/lib/api'
import { Card } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select } from '@/components/ui/select'
import { EmptyState } from '@/components/ui/empty-state'
import { Pin } from 'lucide-react'
import { ToastProvider, useToast } from '@/components/ui/toast'
import type { EducativaCommission, PagedResult } from '../types'

interface UnitContent { id: string; kind: string; title: string; body?: string | null; url?: string | null; educationalMaterialId?: string | null; isPublished: boolean }
interface Unit { id: string; title: string; description?: string | null; sortOrder: number; isPublished: boolean; contents: UnitContent[] }
interface Quiz { id: string; title: string; description?: string | null; status: string; closesAtUtc?: string | null; attemptLimit?: number | null; maxScore: number }
interface Thread { id: string; title: string; body: string; isPinned: boolean; isClosed: boolean; createdAtUtc: string; posts: Array<{ id: string; body: string; authorUser?: { firstName: string; lastName: string } | null }> }
interface Session { id: string; title: string; startsAtUtc: string; endsAtUtc: string; joinUrl?: string | null; roomId?: string | null; status: string }

function extractVideoRoomId(value?: string | null): string | null {
  if (!value) return null
  const match = value.match(/\/video\/([0-9a-f-]{36})/i)
  return match?.[1] ?? null
}
interface ChatMessage { id: string; sender: string; body: string; createdAtUtc: string }
interface Assignment { id: string; title: string; classroomUnitId?: string | null; status: string; dueDateUtc?: string | null; maxScore?: number | null; submissionCount: number }
interface Classroom { units: Unit[]; assignments: Assignment[]; quizzes: Quiz[]; threads: Thread[]; sessions: Session[] }

function AulaInner() {
  const { companySlug } = useParams<{ companySlug: string }>()
  const slug = companySlug ?? ''
  const qc = useQueryClient()
  const toast = useToast()
  const [commissionId, setCommissionId] = useState('')
  const [tab, setTab] = useState<'units' | 'quizzes' | 'forum' | 'chat' | 'classes'>('units')
  const [unitTitle, setUnitTitle] = useState('')
  const [contentTitle, setContentTitle] = useState('')
  const [contentBody, setContentBody] = useState('')
  const [visibleStudents, setVisibleStudents] = useState(true)
  const [visibleGuardians, setVisibleGuardians] = useState(true)
  const [contentUnitId, setContentUnitId] = useState('')
  const [threadTitle, setThreadTitle] = useState('')
  const [threadBody, setThreadBody] = useState('')
  const [postBody, setPostBody] = useState('')
  const [chatBody, setChatBody] = useState('')
  const [saving, setSaving] = useState(false)

  const commissionsQuery = useQuery({
    queryKey: ['lms-commissions', slug],
    queryFn: () => apiService.get<PagedResult<EducativaCommission>>(`/api/educativa/${slug}/commissions?page=1&pageSize=200`),
    enabled: !!slug,
  })
  const classroomQuery = useQuery({
    queryKey: ['lms-classroom', slug, commissionId],
    queryFn: () => apiService.get<Classroom>(`/api/educativa/${slug}/classroom?commissionId=${commissionId}`),
    enabled: !!slug && !!commissionId,
  })
  const chatQuery = useQuery({
    queryKey: ['lms-chat', slug, commissionId],
    queryFn: () => apiService.get<ChatMessage[]>(`/api/educativa/${slug}/classroom/chat?commissionId=${commissionId}`),
    enabled: !!slug && !!commissionId && tab === 'chat',
    refetchInterval: 5000,
  })

  const commissions = commissionsQuery.data?.items ?? []
  const classroom = classroomQuery.data
  const chat = chatQuery.data ?? []

  async function run(action: () => Promise<unknown>, success: string) {
    setSaving(true)
    try {
      await action()
      await qc.invalidateQueries({ queryKey: ['lms-classroom', slug, commissionId] })
      await qc.invalidateQueries({ queryKey: ['lms-chat', slug, commissionId] })
      toast(success, 'success')
      return true
    } catch (err) {
      toast(getApiError(err) || 'No se pudo completar la operación.', 'error')
      return false
    } finally {
      setSaving(false)
    }
  }

  async function createUnit() {
    if (!unitTitle.trim()) return
    if (await run(() => apiService.post(`/api/educativa/${slug}/classroom/units`, { commissionId, title: unitTitle, sortOrder: (classroom?.units.length ?? 0) + 1, isPublished: true }), 'Unidad creada.')) setUnitTitle('')
  }

  async function createContent() {
    if (!contentUnitId || !contentTitle.trim()) return
    if (await run(() => apiService.post(`/api/educativa/${slug}/classroom/units/${contentUnitId}/contents`, { kind: 1, title: contentTitle, body: contentBody, sortOrder: 1, isPublished: true, visibleToStudents: visibleStudents, visibleToGuardians: visibleGuardians }), 'Contenido creado.')) {
      setContentTitle(''); setContentBody('')
    }
  }

  async function createThread() {
    if (!threadTitle.trim() || !threadBody.trim()) return
    if (await run(() => apiService.post(`/api/educativa/${slug}/classroom/forums`, { commissionId, title: threadTitle, body: threadBody }), 'Hilo creado.')) {
      setThreadTitle(''); setThreadBody('')
    }
  }

  async function addPost(threadId: string) {
    if (!postBody.trim()) return
    if (await run(() => apiService.post(`/api/educativa/${slug}/classroom/forums/${threadId}/posts`, { body: postBody }), 'Respuesta publicada.')) setPostBody('')
  }

  async function sendChat() {
    if (!chatBody.trim()) return
    if (await run(() => apiService.post(`/api/educativa/${slug}/classroom/chat`, { commissionId, body: chatBody }), 'Mensaje enviado.')) setChatBody('')
  }

  async function createSession() {
    const start = new Date(Date.now() + 3600000)
    const end = new Date(start.getTime() + 3600000)
    await run(() => apiService.post(`/api/educativa/${slug}/classroom/sessions`, {
      commissionId, title: 'Clase virtual', startsAtUtc: start.toISOString(), endsAtUtc: end.toISOString(),
    }), 'Clase virtual creada.')
  }

  return (
    <div className="space-y-5">
      <div className="rounded-2xl border border-slate-200 bg-white text-slate-900 shadow-sm dark:border-slate-700 dark:bg-slate-900 dark:text-white p-5 sm:p-6">
        <h1 className="text-xl font-black sm:text-2xl">Aula virtual</h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Unidades, contenidos, cuestionarios, foro, chat y clases sobre la comisión existente.</p>
      </div>

      <Card className="p-4">
        <div className="grid gap-3 sm:grid-cols-[1fr_auto]">
          <Select value={commissionId} onChange={(e) => { setCommissionId(e.target.value); setTab('units') }}>
            <option value="">Seleccionar comisión…</option>
            {commissions.map((c) => <option key={c.id} value={c.id}>{c.name} · {c.trainingName}</option>)}
          </Select>
          <Badge variant="info">{classroom?.units.length ?? 0} unidades</Badge>
        </div>
      </Card>

      {!commissionId ? <EmptyState title="Elegí una comisión" description="El aula se apoya en la comisión y sus materias existentes." /> : (
        <>
          <div className="flex flex-wrap gap-2">
            {([['units', 'Unidades'], ['quizzes', 'Cuestionarios'], ['forum', 'Foro'], ['chat', 'Chat'], ['classes', 'Clases virtuales']] as const).map(([key, label]) => (
              <Button key={key} variant={tab === key ? 'primary' : 'outline'} size="sm" onClick={() => setTab(key)}>{label}</Button>
            ))}
          </div>

          {tab === 'units' && (
            <div className="grid gap-4 lg:grid-cols-[1.4fr_1fr]">
              <Card className="p-4">
                <h2 className="font-black text-slate-800 dark:text-white">Unidades y contenidos</h2>
                {classroom?.units.length === 0 ? <EmptyState title="Sin unidades" description="Creá la primera unidad." /> : (
                  <div className="mt-3 space-y-3">
                    {classroom?.units.map((u) => (
                      <div key={u.id} className="rounded-xl border border-slate-200 p-3 dark:border-slate-700">
                        <div className="flex items-center justify-between gap-2">
                          <p className="font-bold">{u.sortOrder}. {u.title}</p>
                          <Badge variant={u.isPublished ? 'success' : 'default'}>{u.isPublished ? 'Publicada' : 'Borrador'}</Badge>
                        </div>
                        {u.description && <p className="text-xs text-slate-500 dark:text-slate-400">{u.description}</p>}
                        <div className="mt-2 space-y-1">
                          {u.contents.map((c) => (
                            <div key={c.id} className="flex items-center justify-between gap-2 rounded bg-slate-50 px-2 py-1 text-sm dark:bg-slate-800/60">
                              <span>{c.title} <span className="text-xs text-slate-500 dark:text-slate-400">{c.kind}</span></span>
                              <Badge variant={c.isPublished ? 'success' : 'default'}>{c.isPublished ? 'Visible' : 'Oculto'}</Badge>
                            </div>
                          ))}
                        </div>
                        <Button className="mt-2" size="sm" variant="outline" onClick={() => setContentUnitId(u.id)}>Agregar contenido</Button>
                      </div>
                    ))}
                  </div>
                )}
              </Card>

              <Card className="p-4">
                <h2 className="font-black text-slate-800 dark:text-white">Tareas</h2>
                {classroom?.assignments.length === 0 ? <EmptyState title="Sin tareas" description="Creá tareas desde el módulo de Tareas." /> : (
                  <div className="mt-3 divide-y dark:divide-slate-800">
                    {classroom?.assignments.map((a) => (
                      <div key={a.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                        <div><p className="font-bold">{a.title}</p><p className="text-xs text-slate-500 dark:text-slate-400">{a.submissionCount} entregas · vence {a.dueDateUtc ? new Date(a.dueDateUtc).toLocaleDateString('es-AR') : 'sin fecha'}</p></div>
                        <div className="flex items-center gap-2"><Badge variant={a.status === 'Published' ? 'success' : 'default'}>{a.status}</Badge><a href={`/educativa/${slug}/tareas`}><Button size="sm" variant="outline">Gestionar</Button></a></div>
                      </div>
                    ))}
                  </div>
                )}
              </Card>

              <Card className="p-4">
                <h2 className="font-black text-slate-800 dark:text-white">Crear</h2>
                <label className="mt-2 block text-xs font-semibold text-slate-600 dark:text-slate-300">Nueva unidad
                  <Input className="mt-1" value={unitTitle} onChange={(e) => setUnitTitle(e.target.value)} placeholder="Unidad 1" />
                </label>
                <Button className="mt-2" size="sm" loading={saving} onClick={createUnit}>Crear unidad</Button>
                <hr className="my-4 border-slate-200 dark:border-slate-700" />
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300">Unidad destino
                  <Select className="mt-1" value={contentUnitId} onChange={(e) => setContentUnitId(e.target.value)}>
                    <option value="">Seleccionar…</option>
                    {classroom?.units.map((u) => <option key={u.id} value={u.id}>{u.title}</option>)}
                  </Select>
                </label>
                <label className="mt-2 block text-xs font-semibold text-slate-600 dark:text-slate-300">Título del contenido
                  <Input className="mt-1" value={contentTitle} onChange={(e) => setContentTitle(e.target.value)} />
                </label>
                <label className="mt-2 block text-xs font-semibold text-slate-600 dark:text-slate-300">Texto
                  <textarea className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900" rows={3} value={contentBody} onChange={(e) => setContentBody(e.target.value)} />
                </label>
                <Button className="mt-2" size="sm" loading={saving} disabled={!contentUnitId} onClick={createContent}>Agregar contenido</Button>
                <div className="mt-2 flex flex-wrap gap-3 text-xs text-slate-600 dark:text-slate-300">
                  <label className="flex items-center gap-1"><input type="checkbox" checked={visibleStudents} onChange={(e) => setVisibleStudents(e.target.checked)} /> Visible alumnos</label>
                  <label className="flex items-center gap-1"><input type="checkbox" checked={visibleGuardians} onChange={(e) => setVisibleGuardians(e.target.checked)} /> Visible responsables</label>
                </div>
              </Card>
            </div>
          )}

          {tab === 'quizzes' && (
            <Card className="overflow-hidden p-0">
              <div className="border-b p-4 dark:border-slate-800"><h2 className="font-black">Cuestionarios</h2></div>
              {classroom?.quizzes.length === 0 ? <EmptyState title="Sin cuestionarios" description="Creá cuestionarios desde la API o la pantalla de materias." /> : (
                <div className="divide-y dark:divide-slate-800">
                  {classroom?.quizzes.map((q) => (
                    <div key={q.id} className="flex flex-wrap items-center justify-between gap-2 p-3">
                      <div><p className="font-bold">{q.title}</p><p className="text-xs text-slate-500 dark:text-slate-400">{q.description ?? 'Sin descripción'}</p></div>
                      <div className="flex items-center gap-2">
                        <Badge variant={q.status === 'Published' ? 'success' : 'warning'}>{q.status}</Badge>
                        {q.status !== 'Published' && <Button size="sm" onClick={() => run(() => apiService.post(`/api/educativa/${slug}/classroom/quizzes/${q.id}/publish`, {}), 'Cuestionario publicado.')}>Publicar</Button>}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          )}

          {tab === 'forum' && (
            <div className="grid gap-4 lg:grid-cols-[1.4fr_1fr]">
              <Card className="p-4">
                <h2 className="font-black">Foro</h2>
                {classroom?.threads.length === 0 ? <EmptyState title="Sin hilos" description="Creá el primer tema." /> : classroom?.threads.map((t) => (
                  <div key={t.id} className="mt-3 rounded-xl border border-slate-200 p-3 dark:border-slate-700">
                    <p className="font-bold">{t.isPinned && <Pin className="mr-1 inline h-3.5 w-3.5 text-blue-600 dark:text-blue-400" aria-label="Fijado" />}{t.title}</p>
                    <p className="text-sm text-slate-600 dark:text-slate-300">{t.body}</p>
                    <div className="mt-2 space-y-1">
                      {t.posts.map((p) => <p key={p.id} className="rounded bg-slate-50 px-2 py-1 text-sm dark:bg-slate-800/60">{p.authorUser ? `${p.authorUser.firstName} ${p.authorUser.lastName}: ` : ''}{p.body}</p>)}
                    </div>
                    <div className="mt-2 flex gap-2">
                      <Input value={postBody} onChange={(e) => setPostBody(e.target.value)} placeholder="Responder…" />
                      <Button size="sm" loading={saving} onClick={() => addPost(t.id)}>Enviar</Button>
                    </div>
                  </div>
                ))}
              </Card>
              <Card className="p-4">
                <h2 className="font-black">Nuevo hilo</h2>
                <Input className="mt-2" value={threadTitle} onChange={(e) => setThreadTitle(e.target.value)} placeholder="Título" />
                <textarea className="mt-2 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900" rows={4} value={threadBody} onChange={(e) => setThreadBody(e.target.value)} placeholder="Mensaje" />
                <Button className="mt-2" size="sm" loading={saving} onClick={createThread}>Crear hilo</Button>
              </Card>
            </div>
          )}

          {tab === 'chat' && (
            <Card className="p-4">
              <h2 className="font-black">Chat del aula</h2>
              <div className="mt-3 max-h-80 space-y-2 overflow-y-auto rounded border border-slate-200 p-2 dark:border-slate-700">
                {chat.length === 0 ? <p className="text-sm text-slate-500 dark:text-slate-400">Sin mensajes.</p> : chat.map((m) => (
                  <div key={m.id} className="text-sm"><b>{m.sender}</b> <span className="text-xs text-slate-500 dark:text-slate-400">{new Date(m.createdAtUtc).toLocaleTimeString('es-AR')}</span><p>{m.body}</p></div>
                ))}
              </div>
              <div className="mt-2 flex gap-2">
                <Input value={chatBody} onChange={(e) => setChatBody(e.target.value)} placeholder="Escribí un mensaje…" onKeyDown={(e) => { if (e.key === 'Enter') sendChat() }} />
                <Button size="sm" loading={saving} onClick={sendChat}>Enviar</Button>
              </div>
            </Card>
          )}

          {tab === 'classes' && (
            <Card className="p-4">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-black">Clases virtuales</h2>
                <Button size="sm" loading={saving} onClick={createSession}>Programar clase</Button>
              </div>
              {classroom?.sessions.length === 0 ? <EmptyState title="Sin clases" description="Programá una sesión con enlace externo." /> : (
                <div className="mt-3 divide-y dark:divide-slate-800">
                  {classroom?.sessions.map((s) => {
                    const sessionRoomId = s.roomId ?? extractVideoRoomId(s.joinUrl)
                    const internalJoinPath = s.joinUrl && s.joinUrl.startsWith('/') ? s.joinUrl : null
                    return (
                      <div key={s.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                        <div><p className="font-bold">{s.title}</p><p className="text-xs text-slate-500 dark:text-slate-400">{new Date(s.startsAtUtc).toLocaleString('es-AR')} → {new Date(s.endsAtUtc).toLocaleTimeString('es-AR')}</p></div>
                        <div className="flex items-center gap-2">
                          <Badge variant="info">{s.status}</Badge>
                          {sessionRoomId ? (
                            <Link to={`/educativa/${slug}/video/${sessionRoomId}`}><Button size="sm" variant="outline">Ingresar</Button></Link>
                          ) : internalJoinPath ? (
                            <Link to={internalJoinPath}><Button size="sm" variant="outline">Ingresar</Button></Link>
                          ) : s.joinUrl ? (
                            <a href={s.joinUrl} target="_blank" rel="noreferrer"><Button size="sm" variant="outline">Ingresar</Button></a>
                          ) : null}
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}
            </Card>
          )}
        </>
      )}
    </div>
  )
}

export function EducativaAulaPage() {
  return <ToastProvider><AulaInner /></ToastProvider>
}
