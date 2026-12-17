import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useParams } from 'react-router-dom'
import { useAuth } from '@/stores/auth'
import { apiService } from '@/lib/api'
import { Card } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select } from '@/components/ui/select'
import { Spinner } from '@/components/ui/spinner'
import { EmptyState } from '@/components/ui/empty-state'
import { DatePicker } from '@/components/ui/date-picker'
import { ConfirmModal } from '@/components/ui/confirm-modal'
import { usePermission } from '@/hooks/usePermission'

interface Assignment {
  id: string
  title: string
  status: string
  dueDateUtc?: string | null
  maxScore?: number | null
  maxResubmissions?: number | null
  commissionId: string
  commissionName: string
  subjectName?: string | null
  submissionCount: number
  pendingReview: number
}
interface Submission {
  id: string
  studentUserId: string
  studentName: string
  status: string
  submittedAtUtc: string
  isLate: boolean
  score?: number | null
  feedback?: string | null
  fileName?: string | null
}
interface Commission { id: string; name: string; trainingName?: string | null }
interface AssignmentDetail {
  id: string
  title: string
  instructions?: string | null
  maxScore?: number | null
  submissions: Submission[]
}

const badge = (status: string) => {
  const s = status.toLowerCase()
  if (s.includes('publish') || s.includes('review') || s.includes('returned')) return <Badge variant="success">{status}</Badge>
  if (s.includes('draft')) return <Badge variant="warning">{status}</Badge>
  if (s.includes('cancel')) return <Badge variant="danger">{status}</Badge>
  return <Badge variant="info">{status}</Badge>
}

export function EducativaAssignmentsPage({ basePath }: { basePath?: string }) {
  const { companySlug } = useParams<{ companySlug: string }>()
  const authSlug = useAuth((s) => s.activeCompanySlug ?? '')
  const slug = companySlug ?? authSlug
  const root = basePath ?? `/api/educativa/${slug}/assignments`
  const qc = useQueryClient()
  const canReopen = usePermission('assignments-reopen')
  const [reopenTarget, setReopenTarget] = useState<Submission | null>(null)
  const [page, setPage] = useState(1)
  const [commissionId, setCommissionId] = useState('')
  const [title, setTitle] = useState('')
  const [instructions, setInstructions] = useState('')
  const [dueDate, setDueDate] = useState('')
  const [maxScore, setMaxScore] = useState('10')
  const [allowLate, setAllowLate] = useState(true)
  const [maxResubmissions, setMaxResubmissions] = useState('')
  const [resubmissionDeadline, setResubmissionDeadline] = useState('')
  const [correctionDeadline, setCorrectionDeadline] = useState('')
  const [detailId, setDetailId] = useState<string | null>(null)
  const [scores, setScores] = useState<Record<string, string>>({})
  const [feedback, setFeedback] = useState<Record<string, string>>({})
  const [versions, setVersions] = useState<Record<string, Array<{ id: string; version: number; fileName?: string | null; submittedAtUtc: string; isLate: boolean; score?: number | null; feedback?: string | null }>>>({})
  const [publishGrade, setPublishGrade] = useState<Record<string, boolean>>({})
  const [message, setMessage] = useState<string | null>(null)

  const commissionsQuery = useQuery({
    queryKey: ['assignments-commissions', slug],
    queryFn: () => apiService.get<Commission[]>(`/api/educativa/${slug}/commissions`),
    enabled: !!slug,
  })
  const assignmentsQuery = useQuery({
    queryKey: ['assignments', slug, page, commissionId],
    queryFn: () => apiService.get<{ total: number; items: Assignment[] }>(
      `${root}?page=${page}&pageSize=20${commissionId ? `&commissionId=${commissionId}` : ''}`),
    enabled: !!slug,
  })
  const detailQuery = useQuery({
    queryKey: ['assignment-detail', slug, detailId],
    queryFn: () => apiService.get<AssignmentDetail>(`${root}/${detailId}`),
    enabled: !!slug && !!detailId,
  })

  const invalidate = () => qc.invalidateQueries({ queryKey: ['assignments', slug] })

  const create = useMutation({
    mutationFn: async () => {
      if (!commissionId) throw new Error('Elegí una comisión.')
      if (!title.trim()) throw new Error('El título es obligatorio.')
      return apiService.post<{ id: string }>(root, {
        commissionId,
        title,
        instructions: instructions || null,
        dueDateUtc: dueDate ? `${dueDate}T23:59:59Z` : null,
        maxScore: maxScore ? Number(maxScore) : null,
        allowLateSubmission: allowLate,
        maxResubmissions: maxResubmissions === '' ? null : Number(maxResubmissions),
        resubmissionDeadlineUtc: resubmissionDeadline ? `${resubmissionDeadline}T23:59:59Z` : null,
        correctionDeadlineUtc: correctionDeadline ? `${correctionDeadline}T23:59:59Z` : null,
      })
    },
    onSuccess: async () => {
      setTitle(''); setInstructions(''); setDueDate('')
      setMessage('Tarea creada como borrador.')
      await invalidate()
    },
    onError: (err) => setMessage(err instanceof Error ? err.message : 'No se pudo crear la tarea.'),
  })
  const publish = useMutation({
    mutationFn: ({ id, publish }: { id: string; publish: boolean }) => apiService.post(`${root}/${id}/publish?publish=${publish}`),
    onSuccess: () => invalidate(),
  })
  const review = useMutation({
    mutationFn: ({ id }: { id: string }) => apiService.post(`${root}/submissions/${id}/review`, {
      score: scores[id] ? Number(scores[id]) : null,
      feedback: feedback[id] || null,
      returnToStudent: true,
      publishGrade: !!publishGrade[id],
    }),
    onSuccess: async () => {
      setMessage('Entrega corregida y devuelta.')
      await qc.invalidateQueries({ queryKey: ['assignment-detail', slug, detailId] })
      await invalidate()
    },
    onError: (err) => setMessage(err instanceof Error ? err.message : 'No se pudo corregir la entrega.'),
  })

  async function loadVersions(submissionId: string) {
    try {
      const rows = await apiService.get<Array<{ id: string; version: number; fileName?: string | null; submittedAtUtc: string; isLate: boolean; score?: number | null; feedback?: string | null }>>(`${root}/submissions/${submissionId}/versions`)
      setVersions((prev) => ({ ...prev, [submissionId]: rows }))
    } catch (err) {
      setMessage(err instanceof Error ? err.message : 'No se pudo cargar el historial.')
    }
  }

  const reopen = useMutation({
    mutationFn: (id: string) => apiService.post(`${root}/submissions/${id}/reopen`, {}),
    onSuccess: async () => {
      setReopenTarget(null)
      setMessage('Entrega reabierta para nueva corrección. Volvió al estado Enviada.')
      await qc.invalidateQueries({ queryKey: ['assignment-detail', slug, detailId] })
      await invalidate()
    },
    onError: (err) => setMessage(err instanceof Error ? err.message : 'No se pudo reabrir la entrega.'),
  })

  const total = assignmentsQuery.data?.total ?? 0
  const items = assignmentsQuery.data?.items ?? []

  return (
    <div className="space-y-5">
      <div className="rounded-2xl border border-slate-200 bg-white text-slate-900 shadow-sm dark:border-slate-700 dark:bg-slate-900 dark:text-white p-5 sm:p-6">
        <h1 className="text-xl font-black sm:text-2xl">Tareas y entregas</h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Consignas, entregas, corrección y publicación de notas.</p>
      </div>
      {message && <Card className="p-4 text-sm text-violet-700 dark:text-violet-300">{message}</Card>}

      <Card className="p-4">
        <h2 className="font-black text-slate-900 dark:text-white">Nueva tarea</h2>
        <div className="mt-3 grid gap-2 md:grid-cols-4">
          <Select value={commissionId} onChange={(e) => setCommissionId(e.target.value)}>
            <option value="">Comisión</option>
            {(commissionsQuery.data ?? []).map((c) => <option key={c.id} value={c.id}>{c.trainingName ? `${c.trainingName} · ` : ''}{c.name}</option>)}
          </Select>
          <Input placeholder="Título" value={title} onChange={(e) => setTitle(e.target.value)} />
          <DatePicker value={dueDate} onChange={setDueDate} />
          <Input type="number" placeholder="Nota máxima" value={maxScore} onChange={(e) => setMaxScore(e.target.value)} />
          <Input type="number" min={0} placeholder="Reentregas" value={maxResubmissions} onChange={(e) => setMaxResubmissions(e.target.value)} />
          <DatePicker value={resubmissionDeadline} onChange={setResubmissionDeadline} />
          <DatePicker value={correctionDeadline} onChange={setCorrectionDeadline} />
        </div>
        <div className="mt-2 grid gap-2 md:grid-cols-[1fr_auto_auto]">
          <Input placeholder="Consigna" value={instructions} onChange={(e) => setInstructions(e.target.value)} />
          <label className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
            <input type="checkbox" checked={allowLate} onChange={(e) => setAllowLate(e.target.checked)} /> Permitir entrega tardía
          </label>
          <Button size="sm" variant="primary" loading={create.isPending} onClick={() => create.mutate()}>Crear tarea</Button>
        </div>
      </Card>

      <div className="grid gap-5 lg:grid-cols-[1fr_1.2fr]">
        <Card className="overflow-hidden">
          <div className="flex items-center gap-2 border-b border-slate-200 p-4 dark:border-slate-800">
            <Select value={commissionId} onChange={(e) => { setCommissionId(e.target.value); setPage(1) }} className="max-w-xs">
              <option value="">Todas las comisiones</option>
              {(commissionsQuery.data ?? []).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </Select>
            <span className="ml-auto text-xs text-slate-500 dark:text-slate-400">{total} tareas</span>
          </div>
          {assignmentsQuery.isLoading ? <div className="flex justify-center p-8"><Spinner /></div> : items.length === 0 ? <EmptyState icon="📝" title="Sin tareas" description="Creá una tarea para empezar." /> : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {items.map((a) => (
                <button key={a.id} onClick={() => setDetailId(a.id)} className={`w-full px-4 py-3 text-left hover:bg-slate-50 dark:hover:bg-slate-800/50 ${detailId === a.id ? 'bg-violet-50 dark:bg-violet-950/30' : ''}`}>
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-bold text-slate-800 dark:text-slate-100">{a.title}</p>
                    {badge(a.status)}
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400">{a.commissionName}{a.subjectName ? ` · ${a.subjectName}` : ''} · vence {a.dueDateUtc ? new Date(a.dueDateUtc).toLocaleDateString('es-AR') : '—'}</p>
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{a.submissionCount} entregas · {a.pendingReview} pendientes de corrección</p>
                </button>
              ))}
            </div>
          )}
          <div className="flex items-center justify-between border-t border-slate-200 p-4 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
            <span>{total} tareas</span>
            <div className="flex gap-2">
              <Button size="sm" variant="outline" disabled={page <= 1} onClick={() => setPage((p) => Math.max(1, p - 1))}>Anterior</Button>
              <span className="self-center">Página {page}</span>
              <Button size="sm" variant="outline" disabled={page * 20 >= total} onClick={() => setPage((p) => p + 1)}>Siguiente</Button>
            </div>
          </div>
        </Card>

        <Card className="overflow-hidden">
          {!detailId ? <EmptyState icon="📝" title="Elegí una tarea" description="Seleccioná una tarea para ver entregas." /> : detailQuery.isLoading ? <div className="flex justify-center p-8"><Spinner /></div> : !detailQuery.data ? <EmptyState icon="📝" title="Sin datos" description="No se pudo cargar la tarea." /> : (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 p-4 dark:border-slate-800">
                <div>
                  <h2 className="font-black text-slate-900 dark:text-white">{detailQuery.data.title}</h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">{detailQuery.data.instructions ?? 'Sin consigna'}</p>
                </div>
                <Button size="sm" variant="outline" onClick={() => publish.mutate({ id: detailQuery.data!.id, publish: true })}>Publicar</Button>
              </div>
              {detailQuery.data.submissions.length === 0 ? <EmptyState icon="📥" title="Sin entregas" description="Todavía no hay entregas." /> : (
                <div className="divide-y divide-slate-100 dark:divide-slate-800">
                  {detailQuery.data.submissions.map((s) => (
                    <div key={s.id} className="p-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <p className="font-bold text-slate-800 dark:text-slate-100">{s.studentName}</p>
                          <p className="text-xs text-slate-500 dark:text-slate-400">{s.fileName ?? 'Sin archivo'}{s.isLate ? ' · fuera de término' : ''} · {new Date(s.submittedAtUtc).toLocaleString('es-AR')}</p>
                        </div>
                        {badge(s.status)}
                      </div>
                      {s.status === 'Submitted' && (
                        <div className="mt-2 flex flex-wrap items-center gap-2">
                          <Input type="number" placeholder="Nota" className="max-w-[100px]" value={scores[s.id] ?? ''} onChange={(e) => setScores((prev) => ({ ...prev, [s.id]: e.target.value }))} />
                          <Input placeholder="Devolución" className="max-w-xs" value={feedback[s.id] ?? ''} onChange={(e) => setFeedback((prev) => ({ ...prev, [s.id]: e.target.value }))} />
                          <label className="flex items-center gap-1 text-xs text-slate-600 dark:text-slate-300">
                            <input type="checkbox" checked={!!publishGrade[s.id]} onChange={(e) => setPublishGrade((prev) => ({ ...prev, [s.id]: e.target.checked }))} /> Publicar nota
                          </label>
                          <Button size="sm" variant="primary" onClick={() => review.mutate({ id: s.id })}>Corregir</Button>
                        </div>
                      )}
                      {s.score != null && <p className="mt-1 text-xs font-semibold text-slate-600 dark:text-slate-300">Nota: {s.score}{s.feedback ? ` · ${s.feedback}` : ''}</p>}
                      {(s.status === 'Reviewed' || s.status === 'Returned') && canReopen && (
                        <div className="mt-2">
                          <Button size="sm" variant="outline" onClick={() => setReopenTarget(s)}>Reabrir entrega</Button>
                        </div>
                      )}
                      <div className="mt-2">
                        <Button size="sm" variant="outline" onClick={() => loadVersions(s.id)}>Historial de versiones</Button>
                        {versions[s.id] && (
                          <div className="mt-1 space-y-1 text-xs text-slate-600 dark:text-slate-300">
                            {versions[s.id].map((v) => (
                              <p key={v.id}>v{v.version} · {v.fileName ?? 'archivo'} · {new Date(v.submittedAtUtc).toLocaleString('es-AR')}{v.isLate ? ' · fuera de término' : ''}{v.score != null ? ` · nota ${v.score}` : ''}{v.feedback ? ` · ${v.feedback}` : ''}</p>
                            ))}
                            {versions[s.id].length === 0 && <p>Sin versiones registradas.</p>}
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}
        </Card>
      </div>

      <ConfirmModal
        open={!!reopenTarget}
        onClose={() => setReopenTarget(null)}
        title="Reabrir entrega"
        message={reopenTarget
          ? `Se reabrirá la entrega de ${reopenTarget.studentName}. Se borran la nota, la devolución y la revisión para que vuelva a corregirse.`
          : ''}
        confirmText="Reabrir"
        variant="primary"
        loading={reopen.isPending}
        onConfirm={() => reopenTarget && reopen.mutate(reopenTarget.id)}
      />
    </div>
  )
}
