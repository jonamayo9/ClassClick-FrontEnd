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

interface Child { studentUserId: string; fullName: string }
interface Authorization {
  id: string
  title: string
  description?: string | null
  category: string
  text?: string | null
  version: number
  evidenceUrl?: string | null
  status: string
  dueDateUtc?: string | null
  expiresAtUtc?: string | null
  respondedAtUtc?: string | null
  responseNote?: string | null
  createdAtUtc: string
}

const date = (v?: string | null) => v ? new Date(v).toLocaleDateString('es-AR') : '—'
const badge = (status: string) => {
  const s = status.toLowerCase()
  if (s.includes('approved')) return <Badge variant="success">Aprobada</Badge>
  if (s.includes('rejected')) return <Badge variant="danger">Rechazada</Badge>
  if (s.includes('cancel')) return <Badge variant="default">Cancelada</Badge>
  return <Badge variant="warning">Pendiente</Badge>
}

export function FamiliaAuthorizationsPage() {
  const { companySlug } = useParams<{ companySlug: string }>()
  const slug = companySlug ?? ''
  const qc = useQueryClient()
  const [studentId, setStudentId] = useState('')
  const [notes, setNotes] = useState<Record<string, string>>({})
  const [message, setMessage] = useState<string | null>(null)

  const childrenQuery = useQuery({
    queryKey: ['familia-children', slug],
    queryFn: () => apiService.get<Child[]>(`/api/educativa/family/${slug}/children`),
    enabled: !!slug,
  })
  const children = childrenQuery.data ?? []
  const selected = studentId || children[0]?.studentUserId || ''

  const authorizationsQuery = useQuery({
    queryKey: ['familia-authorizations', slug, selected],
    queryFn: () => apiService.get<Authorization[]>(`/api/educativa/family/${slug}/children/${selected}/authorizations`),
    enabled: !!slug && !!selected,
  })

  const respond = useMutation({
    mutationFn: ({ id, approve }: { id: string; approve: boolean }) => apiService.post(`/api/educativa/family/${slug}/children/${selected}/authorizations/${id}/respond`, {
      approve,
      note: notes[id] || null,
    }),
    onSuccess: async (_d, variables) => {
      setMessage(variables.approve ? 'Autorización aprobada.' : 'Autorización rechazada.')
      setNotes((prev) => ({ ...prev, [variables.id]: '' }))
      await qc.invalidateQueries({ queryKey: ['familia-authorizations', slug, selected] })
    },
    onError: (err) => setMessage(err instanceof Error ? err.message : 'No se pudo responder la autorización.'),
  })

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-black text-slate-900 dark:text-white">Autorizaciones</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">Respondé las autorizaciones solicitadas por la institución. Cada respuesta queda registrada.</p>
      </div>

      {message && <Card className="p-4 text-sm text-violet-700 dark:text-violet-300">{message}</Card>}

      {childrenQuery.isLoading ? <div className="flex justify-center p-10"><Spinner /></div> : children.length === 0 ? <Card><EmptyState icon="✍️" title="Sin alumnos" description="No hay alumnos vinculados." /></Card> : (
        <>
          <Card className="p-4">
            <Select value={selected} onChange={(e) => setStudentId(e.target.value)}>
              {children.map((c) => <option key={c.studentUserId} value={c.studentUserId}>{c.fullName}</option>)}
            </Select>
          </Card>

          {authorizationsQuery.isLoading ? <div className="flex justify-center p-8"><Spinner /></div> : (authorizationsQuery.data ?? []).length === 0 ? <Card><EmptyState icon="✍️" title="Sin autorizaciones" description="No hay autorizaciones para este alumno." /></Card> : (
            <div className="space-y-3">
              {(authorizationsQuery.data ?? []).map((a) => (
                <Card key={a.id} className="p-4">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <p className="font-bold text-slate-800 dark:text-slate-100">{a.title}</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">{a.category} · v{a.version} · Vence {date(a.dueDateUtc ?? a.expiresAtUtc)}</p>
                      {a.description && <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">{a.description}</p>}
                      {a.text && <p className="mt-1 whitespace-pre-line rounded-lg bg-slate-50 p-2 text-xs text-slate-600 dark:bg-slate-800/60 dark:text-slate-300">{a.text}</p>}
                      {a.evidenceUrl && <a href={a.evidenceUrl} target="_blank" rel="noreferrer" className="mt-1 inline-block text-xs font-semibold text-violet-600 underline">Ver evidencia</a>}
                      {a.responseNote && <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Respuesta: {a.responseNote}</p>}
                    </div>
                    {badge(a.status)}
                  </div>
                  {a.status === 'Pending' && (
                    <div className="mt-3 flex flex-wrap items-center gap-2">
                      <Input placeholder="Observación (opcional)" value={notes[a.id] ?? ''} onChange={(e) => setNotes((prev) => ({ ...prev, [a.id]: e.target.value }))} className="max-w-sm" />
                      <Button size="sm" variant="primary" loading={respond.isPending} onClick={() => respond.mutate({ id: a.id, approve: true })}>Aprobar</Button>
                      <Button size="sm" variant="danger" loading={respond.isPending} onClick={() => respond.mutate({ id: a.id, approve: false })}>Rechazar</Button>
                    </div>
                  )}
                </Card>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  )
}
