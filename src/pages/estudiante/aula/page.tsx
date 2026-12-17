import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { apiService, getApiError } from '@/lib/api'
import { useAuth } from '@/stores/auth'
import { Card } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Select } from '@/components/ui/select'
import { Modal } from '@/components/ui/modal'
import { CheckCircle2, Eye } from 'lucide-react'
import { EmptyState } from '@/components/ui/empty-state'
import { ToastProvider, useToast } from '@/components/ui/toast'

interface Enrollment { id: string; commissionId: string; trainingName: string; commissionName: string; status: string }
interface Content { id: string; kind: string; title: string; body?: string | null; url?: string | null; materialUrl?: string | null; viewed: boolean; completed: boolean }
interface Unit { id: string; title: string; description?: string | null; contents: Content[] }
interface Question { id: string; text: string; points: number; options: Array<{ id: string; text: string }> }
interface Quiz { id: string; title: string; description?: string | null; opensAtUtc?: string | null; closesAtUtc?: string | null; questions: Question[] }
interface Session { id: string; title: string; startsAtUtc: string; endsAtUtc: string; joinUrl?: string | null; roomId?: string | null; status: string }

function extractVideoRoomId(value?: string | null): string | null {
  if (!value) return null
  const match = value.match(/\/video\/([0-9a-f-]{36})/i)
  return match?.[1] ?? null
}
interface Assignment { id: string; title: string; classroomUnitId?: string | null; dueDateUtc?: string | null; maxScore?: number | null; allowLateSubmission: boolean; mySubmission?: { id: string; status: string; score?: number | null; feedback?: string | null; submittedAtUtc: string } | null }
interface Classroom { units: Unit[]; quizzes: Quiz[]; assignments: Assignment[]; sessions: Session[] }

function AulaEstudianteInner() {
  const slug = useAuth((s) => s.activeCompanySlug) ?? ''
  const qc = useQueryClient()
  const toast = useToast()
  const [commissionId, setCommissionId] = useState('')
  const [viewing, setViewing] = useState<Content | null>(null)
  const [attempt, setAttempt] = useState<{ id: string; quiz: Quiz } | null>(null)
  const [answers, setAnswers] = useState<Record<string, string>>({})
  const [saving, setSaving] = useState(false)

  const enrollmentsQuery = useQuery({ queryKey: ['student-aula-enrollments', slug], queryFn: () => apiService.get<Enrollment[]>(`/api/educativa/student/${slug}/enrollments`), enabled: !!slug })
  const classroomQuery = useQuery({ queryKey: ['student-aula', slug, commissionId], queryFn: () => apiService.get<Classroom>(`/api/educativa/student/${slug}/classroom/${commissionId}`), enabled: !!slug && !!commissionId })

  const enrollments = (enrollmentsQuery.data ?? []).filter((e) => e.status !== 'Cancelled')
  const classroom = classroomQuery.data

  async function view(content: Content) {
    setViewing(content)
    if (!content.viewed) {
      try {
        await apiService.post(`/api/educativa/student/${slug}/classroom/contents/${content.id}/progress?completed=false`)
        await qc.invalidateQueries({ queryKey: ['student-aula', slug, commissionId] })
      } catch { /* no bloquea la lectura */ }
    }
  }

  async function complete(content: Content) {
    try {
      await apiService.post(`/api/educativa/student/${slug}/classroom/contents/${content.id}/progress?completed=true`)
      await qc.invalidateQueries({ queryKey: ['student-aula', slug, commissionId] })
      toast('Contenido marcado como completado.', 'success')
    } catch (err) { toast(getApiError(err) || 'No se pudo guardar el progreso.', 'error') }
  }

  async function startQuiz(quiz: Quiz) {
    setSaving(true)
    try {
      const created = await apiService.post<{ id: string }>(`/api/educativa/student/${slug}/classroom/quizzes/${quiz.id}/attempts`)
      setAttempt({ id: created.id, quiz })
      setAnswers({})
    } catch (err) { toast(getApiError(err) || 'No se pudo iniciar el cuestionario.', 'error') }
    finally { setSaving(false) }
  }

  async function submitQuiz() {
    if (!attempt) return
    setSaving(true)
    try {
      const payload = Object.entries(answers).map(([questionId, optionId]) => ({ questionId, optionId }))
      const result = await apiService.post<{ score: number; status: string }>(`/api/educativa/student/${slug}/classroom/attempts/${attempt.id}/submit`, payload)
      toast(`Cuestionario enviado. Puntaje: ${result.score}`, 'success')
      setAttempt(null)
      await qc.invalidateQueries({ queryKey: ['student-aula', slug, commissionId] })
    } catch (err) { toast(getApiError(err) || 'No se pudo enviar.', 'error') }
    finally { setSaving(false) }
  }

  return (
    <div className="space-y-5">
      <div className="rounded-2xl border border-slate-200 bg-white text-slate-900 shadow-sm dark:border-slate-700 dark:bg-slate-900 dark:text-white p-5 sm:p-6">
        <h1 className="text-xl font-black sm:text-2xl">Aula virtual</h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Contenidos, progreso, cuestionarios y clases de tus comisiones.</p>
      </div>

      <Card className="p-4">
        <Select value={commissionId} onChange={(e) => setCommissionId(e.target.value)}>
          <option value="">Seleccionar comisión…</option>
          {enrollments.map((e) => <option key={e.commissionId} value={e.commissionId}>{e.trainingName} · {e.commissionName}</option>)}
        </Select>
      </Card>

      {!commissionId ? <EmptyState title="Elegí una comisión" description="Vas a ver el material publicado por tus docentes." /> : (
        <>
          <Card className="p-4">
            <h2 className="font-black">Contenidos</h2>
            {classroom?.units.length === 0 ? <EmptyState title="Sin contenidos" description="Todavía no hay unidades publicadas." /> : (
              <div className="mt-3 space-y-3">
                {classroom?.units.map((u) => (
                  <div key={u.id} className="rounded-xl border border-slate-200 p-3 dark:border-slate-700">
                    <p className="font-bold">{u.title}</p>
                    {u.description && <p className="text-xs text-slate-500 dark:text-slate-400">{u.description}</p>}
                    <div className="mt-2 space-y-1">
                      {u.contents.map((c) => (
                        <div key={c.id} className="flex flex-wrap items-center justify-between gap-2 rounded bg-slate-50 px-2 py-1 text-sm dark:bg-slate-800/60">
                          <span>{c.completed ? <CheckCircle2 className="mr-1 inline h-4 w-4 text-emerald-700 dark:text-emerald-400" aria-hidden="true" /> : c.viewed ? <Eye className="mr-1 inline h-4 w-4 text-slate-500 dark:text-slate-400" aria-hidden="true" /> : null}{c.title} <span className="text-xs text-slate-500 dark:text-slate-400">{c.kind}</span></span>
                          <div className="flex gap-1">
                            <Button size="sm" variant="outline" onClick={() => view(c)}><Eye className="h-3.5 w-3.5" aria-hidden="true" /> Ver</Button>
                            {!c.completed && <Button size="sm" onClick={() => complete(c)}>Completar</Button>}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>

          <Card className="p-4">
            <h2 className="font-black">Cuestionarios</h2>
            {classroom?.quizzes.length === 0 ? <EmptyState title="Sin cuestionarios" description="No hay evaluaciones publicadas." /> : (
              <div className="mt-3 divide-y dark:divide-slate-800">
                {classroom?.quizzes.map((q) => (
                  <div key={q.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                    <div><p className="font-bold">{q.title}</p><p className="text-xs text-slate-500 dark:text-slate-400">{q.questions.length} preguntas</p></div>
                    <Button size="sm" loading={saving} onClick={() => startQuiz(q)}>Comenzar</Button>
                  </div>
                ))}
              </div>
            )}
          </Card>

          <Card className="p-4">
            <h2 className="font-black">Tareas</h2>
            {classroom?.assignments.length === 0 ? <EmptyState title="Sin tareas" description="No hay tareas publicadas." /> : (
              <div className="mt-3 divide-y dark:divide-slate-800">
                {classroom?.assignments.map((a) => (
                  <div key={a.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                    <div>
                      <p className="font-bold">{a.title}</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">Vence {a.dueDateUtc ? new Date(a.dueDateUtc).toLocaleDateString('es-AR') : 'sin fecha'} · {a.maxScore ?? 'sin nota'}</p>
                      {a.mySubmission?.feedback && <p className="text-xs text-slate-500 dark:text-slate-400">Devolución: {a.mySubmission.feedback}</p>}
                    </div>
                    <div className="flex items-center gap-2">
                      {a.mySubmission ? <Badge variant={a.mySubmission.status === 'Returned' ? 'success' : 'info'}>{a.mySubmission.status}{a.mySubmission.score != null ? ` · ${a.mySubmission.score}` : ''}</Badge> : <Badge variant="warning">Pendiente</Badge>}
                      <a href="/estudiante/tareas"><Button size="sm" variant="outline">Ir a tareas</Button></a>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>

          <Card className="p-4">
            <h2 className="font-black">Clases virtuales</h2>
            {classroom?.sessions.length === 0 ? <EmptyState title="Sin clases" description="No hay clases programadas." /> : (
              <div className="mt-3 divide-y dark:divide-slate-800">
                {classroom?.sessions.map((s) => {
                  const sessionRoomId = s.roomId ?? extractVideoRoomId(s.joinUrl)
                  const internalJoinPath = s.joinUrl && s.joinUrl.startsWith('/') ? s.joinUrl : null
                  return (
                    <div key={s.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                      <div><p className="font-bold">{s.title}</p><p className="text-xs text-slate-500 dark:text-slate-400">{new Date(s.startsAtUtc).toLocaleString('es-AR')}</p></div>
                      <div className="flex items-center gap-2">
                        <Badge variant="info">{s.status}</Badge>
                        {sessionRoomId ? (
                          <Link to={`/estudiante/video/${sessionRoomId}`}><Button size="sm">Ingresar</Button></Link>
                        ) : internalJoinPath ? (
                          <Link to={internalJoinPath}><Button size="sm">Ingresar</Button></Link>
                        ) : s.joinUrl ? (
                          <a href={s.joinUrl} target="_blank" rel="noreferrer"><Button size="sm">Ingresar</Button></a>
                        ) : null}
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </Card>
        </>
      )}

      <Modal open={!!viewing} onClose={() => setViewing(null)} title={viewing?.title ?? ''} className="sm:max-w-2xl">
        {viewing && (
          <div className="space-y-3 text-sm">
            {viewing.body && <p className="whitespace-pre-wrap">{viewing.body}</p>}
            {(viewing.materialUrl || viewing.url) && (
              <div className="overflow-hidden rounded-lg border border-slate-200 dark:border-slate-700">
                <iframe title={viewing.title} src={viewing.materialUrl ?? viewing.url ?? ''} className="h-[70vh] w-full" />
              </div>
            )}
            {!viewing.completed && <Button onClick={() => { complete(viewing); setViewing(null) }}>Marcar como completado</Button>}
          </div>
        )}
      </Modal>

      <Modal open={!!attempt} onClose={() => setAttempt(null)} title={attempt?.quiz.title ?? ''} className="sm:max-w-2xl">
        {attempt && (
          <div className="space-y-4">
            {attempt.quiz.questions.map((q) => (
              <div key={q.id}>
                <p className="font-semibold">{q.text}</p>
                <div className="mt-1 space-y-1">
                  {q.options.map((o) => (
                    <label key={o.id} className="flex items-center gap-2 text-sm">
                      <input type="radio" name={q.id} checked={answers[q.id] === o.id} onChange={() => setAnswers((prev) => ({ ...prev, [q.id]: o.id }))} />
                      {o.text}
                    </label>
                  ))}
                </div>
              </div>
            ))}
            <div className="flex justify-end"><Button loading={saving} disabled={Object.keys(answers).length !== attempt.quiz.questions.length} onClick={submitQuiz}>Enviar cuestionario</Button></div>
          </div>
        )}
      </Modal>
    </div>
  )
}

export function EstudianteAulaPage() {
  return <ToastProvider><AulaEstudianteInner /></ToastProvider>
}
