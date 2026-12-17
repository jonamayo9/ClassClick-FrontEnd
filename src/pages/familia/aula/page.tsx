import { useState } from 'react'
import { useParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { apiService } from '@/lib/api'
import { Card } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Modal } from '@/components/ui/modal'
import { EmptyState } from '@/components/ui/empty-state'

interface Content { id: string; kind: string; title: string; body?: string | null; url?: string | null; materialUrl?: string | null }
interface Unit { id: string; title: string; description?: string | null; contents: Content[] }
interface Quiz { id: string; title: string; description?: string | null; opensAtUtc?: string | null; questionCount: number }
interface Session { id: string; title: string; startsAtUtc: string; joinUrl?: string | null; status: string }
interface Assignment { id: string; title: string; dueDateUtc?: string | null; maxScore?: number | null; submission?: { status: string; score?: number | null; feedback?: string | null } | null }
interface Classroom { commissionId: string; trainingName?: string | null; commissionName: string; units: Unit[]; assignments: Assignment[]; quizzes: Quiz[]; sessions: Session[] }

export function FamiliaAulaPage() {
  const { companySlug, studentId } = useParams<{ companySlug: string; studentId: string }>()
  const slug = companySlug ?? ''
  const child = studentId ?? ''
  const [viewing, setViewing] = useState<Content | null>(null)

  const query = useQuery({
    queryKey: ['family-aula', slug, child],
    queryFn: () => apiService.get<Classroom[]>(`/api/educativa/family/${slug}/children/${child}/classroom`),
    enabled: !!slug && !!child,
  })
  const classrooms = query.data ?? []

  return (
    <div className="space-y-5">
      <div className="rounded-2xl border border-slate-200 bg-white text-slate-900 shadow-sm dark:border-slate-700 dark:bg-slate-900 dark:text-white p-5 sm:p-6">
        <h1 className="text-xl font-black sm:text-2xl">Aula virtual</h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Consulta de contenidos, cuestionarios y clases del alumno. No permite entregar en su nombre.</p>
      </div>

      {classrooms.length === 0 ? <EmptyState title="Sin aulas" description="El alumno no tiene comisiones activas con aula publicada." /> : classrooms.map((c) => (
        <Card key={c.commissionId} className="p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div><h2 className="font-black">{c.trainingName ?? 'Formación'} · {c.commissionName}</h2><p className="text-xs text-slate-500 dark:text-slate-400">{c.units.length} unidades · {c.quizzes.length} cuestionarios</p></div>
            <Badge variant="info">{c.sessions.length} clases</Badge>
          </div>

          <div className="mt-3 space-y-2">
            {c.units.map((u) => (
              <div key={u.id} className="rounded-lg border border-slate-200 p-2 dark:border-slate-700">
                <p className="font-bold">{u.title}</p>
                {u.contents.map((content) => (
                  <div key={content.id} className="mt-1 flex items-center justify-between gap-2 text-sm">
                    <span>{content.title} <span className="text-xs text-slate-500 dark:text-slate-400">{content.kind}</span></span>
                    <Button size="sm" variant="outline" onClick={() => setViewing(content)}>👁 Ver</Button>
                  </div>
                ))}
              </div>
            ))}
          </div>

          {c.assignments.length > 0 && (
            <div className="mt-3">
              <p className="text-xs font-bold uppercase text-slate-500 dark:text-slate-400">Tareas</p>
              {c.assignments.map((a) => (
                <div key={a.id} className="flex flex-wrap items-center justify-between gap-2 py-1 text-sm">
                  <span>{a.title} · vence {a.dueDateUtc ? new Date(a.dueDateUtc).toLocaleDateString('es-AR') : 'sin fecha'}</span>
                  <Badge variant={a.submission?.status === 'Returned' ? 'success' : a.submission ? 'info' : 'warning'}>
                    {a.submission?.status ?? 'Pendiente'}{a.submission?.score != null ? ` · ${a.submission.score}` : ''}
                  </Badge>
                </div>
              ))}
            </div>
          )}

          {c.quizzes.length > 0 && (
            <div className="mt-3">
              <p className="text-xs font-bold uppercase text-slate-500 dark:text-slate-400">Cuestionarios</p>
              {c.quizzes.map((q) => <div key={q.id} className="flex justify-between py-1 text-sm"><span>{q.title} ({q.questionCount} preguntas)</span><span className="text-xs text-slate-500 dark:text-slate-400">{q.opensAtUtc ? new Date(q.opensAtUtc).toLocaleDateString('es-AR') : ''}</span></div>)}
            </div>
          )}

          {c.sessions.length > 0 && (
            <div className="mt-3">
              <p className="text-xs font-bold uppercase text-slate-500 dark:text-slate-400">Clases virtuales</p>
              {c.sessions.map((s) => <div key={s.id} className="flex justify-between py-1 text-sm"><span>{s.title} · {new Date(s.startsAtUtc).toLocaleString('es-AR')}</span>{s.joinUrl && <a href={s.joinUrl} target="_blank" rel="noreferrer" className="text-blue-600 underline">Ingresar</a>}</div>)}
            </div>
          )}
        </Card>
      ))}

      <Modal open={!!viewing} onClose={() => setViewing(null)} title={viewing?.title ?? ''} className="sm:max-w-2xl">
        {viewing && (
          <div className="space-y-3 text-sm">
            {viewing.body && <p className="whitespace-pre-wrap">{viewing.body}</p>}
            {(viewing.materialUrl || viewing.url) && (
              <div className="overflow-hidden rounded-lg border border-slate-200 dark:border-slate-700">
                <iframe title={viewing.title} src={viewing.materialUrl ?? viewing.url ?? ''} className="h-[70vh] w-full" />
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  )
}
