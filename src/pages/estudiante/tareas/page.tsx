import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useParams } from 'react-router-dom'
import { useAuth } from '@/stores/auth'
import { apiService } from '@/lib/api'
import { Card } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Spinner } from '@/components/ui/spinner'
import { EmptyState } from '@/components/ui/empty-state'

interface Submission {
  id: string
  status: string
  submittedAtUtc: string
  isLate: boolean
  score?: number | null
  feedback?: string | null
  fileName?: string | null
}
interface Assignment {
  id: string
  title: string
  instructions?: string | null
  status: string
  dueDateUtc?: string | null
  allowLateSubmission: boolean
  maxScore?: number | null
  commissionName: string
  subjectName?: string | null
  attachmentName?: string | null
  submission?: Submission | null
}

const submissionBadge = (s?: Submission | null) => {
  if (!s) return <Badge variant="warning">Sin entregar</Badge>
  if (s.status === 'Returned' || s.status === 'Reviewed') return <Badge variant="success">Corregida</Badge>
  return <Badge variant="info">Entregada</Badge>
}

export function EstudianteAssignmentsPage() {
  const { companySlug } = useParams<{ companySlug: string }>()
  const authSlug = useAuth((s) => s.activeCompanySlug ?? '')
  const slug = companySlug ?? authSlug
  const qc = useQueryClient()
  const [page, setPage] = useState(1)
  const [files, setFiles] = useState<Record<string, File | null>>({})
  const [message, setMessage] = useState<string | null>(null)

  const query = useQuery({
    queryKey: ['student-assignments', slug, page],
    queryFn: () => apiService.get<{ total: number; items: Assignment[] }>(`/api/educativa/student/${slug}/assignments?page=${page}&pageSize=20`),
    enabled: !!slug,
  })

  const submit = useMutation({
    mutationFn: async (assignment: Assignment) => {
      const file = files[assignment.id]
      if (!file) throw new Error('Seleccioná un archivo.')
      const form = new FormData()
      form.append('file', file)
      return apiService.postForm(`/api/educativa/student/${slug}/assignments/${assignment.id}/submission`, form)
    },
    onSuccess: async (_data, assignment) => {
      setFiles((prev) => ({ ...prev, [assignment.id]: null }))
      setMessage('Entrega enviada correctamente.')
      await qc.invalidateQueries({ queryKey: ['student-assignments', slug] })
    },
    onError: (err) => setMessage(err instanceof Error ? err.message : 'No se pudo enviar la entrega.'),
  })

  const download = useMutation({
    mutationFn: (url: string) => apiService.get<{ url?: string }>(url),
    onSuccess: (data) => { if (data?.url) window.open(data.url, '_blank', 'noopener,noreferrer') },
    onError: () => setMessage('No se pudo descargar el archivo.'),
  })

  const total = query.data?.total ?? 0
  const items = query.data?.items ?? []

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-black text-slate-900 dark:text-white">Tareas y actividades</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">Consignas, entregas y devoluciones de tus comisiones.</p>
      </div>
      {message && <Card className="p-4 text-sm text-violet-700 dark:text-violet-300">{message}</Card>}
      {query.isLoading ? <div className="flex justify-center p-10"><Spinner /></div> : items.length === 0 ? <Card><EmptyState icon="📝" title="Sin tareas" description="No hay tareas publicadas." /></Card> : (
        <div className="space-y-3">
          {items.map((a) => {
            const canSubmit = a.status === 'Published' && (!a.submission || a.submission.status === 'Submitted')
            return (
              <Card key={a.id} className="p-4">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p className="font-bold text-slate-800 dark:text-slate-100">{a.title}</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">{a.commissionName}{a.subjectName ? ` · ${a.subjectName}` : ''} · vence {a.dueDateUtc ? new Date(a.dueDateUtc).toLocaleString('es-AR') : '—'}{a.maxScore ? ` · nota máxima ${a.maxScore}` : ''}</p>
                    {a.instructions && <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">{a.instructions}</p>}
                    {a.submission && (
                      <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                        Entrega {new Date(a.submission.submittedAtUtc).toLocaleString('es-AR')}{a.submission.isLate ? ' (tarde)' : ''}
                        {a.submission.score != null ? ` · nota ${a.submission.score}` : ''}
                        {a.submission.feedback ? ` · ${a.submission.feedback}` : ''}
                      </p>
                    )}
                  </div>
                  {submissionBadge(a.submission)}
                </div>
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  {a.attachmentName && (
                    <Button size="sm" variant="outline" onClick={() => download.mutate(`/api/educativa/student/${slug}/assignments/${a.id}/attachment`)}>Descargar consigna</Button>
                  )}
                  {a.submission?.fileName && (
                    <Button size="sm" variant="outline" onClick={() => download.mutate(`/api/educativa/student/${slug}/assignments/${a.id}/submission/download`)}>Ver mi entrega</Button>
                  )}
                  {canSubmit && (
                    <>
                      <input type="file" accept=".pdf,.jpg,.jpeg,.png,.webp" onChange={(e) => setFiles((prev) => ({ ...prev, [a.id]: e.target.files?.[0] ?? null }))} className="text-xs text-slate-500 dark:text-slate-400" />
                      <Button size="sm" variant="primary" disabled={!files[a.id]} loading={submit.isPending} onClick={() => submit.mutate(a)}>Entregar</Button>
                    </>
                  )}
                </div>
              </Card>
            )
          })}
        </div>
      )}
      <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
        <span>{total} tareas</span>
        <div className="flex gap-2">
          <Button size="sm" variant="outline" disabled={page <= 1} onClick={() => setPage((p) => Math.max(1, p - 1))}>Anterior</Button>
          <span className="self-center">Página {page}</span>
          <Button size="sm" variant="outline" disabled={page * 20 >= total} onClick={() => setPage((p) => p + 1)}>Siguiente</Button>
        </div>
      </div>
    </div>
  )
}
