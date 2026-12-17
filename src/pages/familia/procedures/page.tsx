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
interface ProcedureRow { id: string; title: string; description?: string | null; type: string; status: string; resolutionNote?: string | null; createdAtUtc: string }
const date = (v?: string | null) => v ? new Date(v).toLocaleDateString('es-AR') : '—'
const badge = (status: string) => {
  const s = status.toLowerCase()
  if (s.includes('approved')) return <Badge variant="success">{status}</Badge>
  if (s.includes('reject')) return <Badge variant="danger">{status}</Badge>
  if (s.includes('information') || s.includes('review') || s.includes('pending')) return <Badge variant="warning">{status}</Badge>
  return <Badge variant="info">{status}</Badge>
}

export function FamiliaProceduresPage() {
  const { companySlug } = useParams<{ companySlug: string }>()
  const slug = companySlug ?? ''
  const qc = useQueryClient()
  const [studentId, setStudentId] = useState('')
  const [type, setType] = useState('Certificate')
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [comment, setComment] = useState<Record<string, string>>({})

  const childrenQuery = useQuery({
    queryKey: ['familia-children', slug],
    queryFn: () => apiService.get<Child[]>(`/api/educativa/family/${slug}/children`),
    enabled: !!slug,
  })
  const children = childrenQuery.data ?? []
  const selected = studentId || children[0]?.studentUserId || ''

  const proceduresQuery = useQuery({
    queryKey: ['familia-procedures', slug, selected],
    queryFn: () => apiService.get<ProcedureRow[]>(`/api/educativa/family/${slug}/children/${selected}/procedures`),
    enabled: !!slug && !!selected,
  })

  const create = useMutation({
    mutationFn: () => apiService.post(`/api/educativa/family/${slug}/children/${selected}/procedures`, { type, title, description: description || null }),
    onSuccess: async () => { setTitle(''); setDescription(''); await qc.invalidateQueries({ queryKey: ['familia-procedures', slug, selected] }) },
  })
  const addComment = useMutation({
    mutationFn: (procedureId: string) => apiService.post(`/api/educativa/family/${slug}/children/${selected}/procedures/${procedureId}/comments`, { body: comment[procedureId], isInternal: false }),
    onSuccess: async (_d, id) => { setComment((prev) => ({ ...prev, [id]: '' })); await qc.invalidateQueries({ queryKey: ['familia-procedures', slug, selected] }) },
  })

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-black text-slate-900 dark:text-white">Trámites y solicitudes</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">Solicitá certificados, constancias o cambios y seguí su estado.</p>
      </div>

      <Card className="p-4">
        <div className="grid gap-2 md:grid-cols-3">
          <Select value={selected} onChange={(e) => setStudentId(e.target.value)}>
            {children.map((c) => <option key={c.studentUserId} value={c.studentUserId}>{c.fullName}</option>)}
          </Select>
          <Select value={type} onChange={(e) => setType(e.target.value)}>
            <option value="Certificate">Certificado</option>
            <option value="Constancia">Constancia</option>
            <option value="DataUpdate">Actualización de datos</option>
            <option value="CommissionChange">Cambio de comisión</option>
            <option value="SiteChange">Cambio de sede</option>
            <option value="DocumentSubmission">Presentación documental</option>
            <option value="Custom">Otro</option>
          </Select>
          <Input placeholder="Título" value={title} onChange={(e) => setTitle(e.target.value)} />
        </div>
        <div className="mt-2 grid gap-2 md:grid-cols-[1fr_auto]">
          <Input placeholder="Descripción / detalle" value={description} onChange={(e) => setDescription(e.target.value)} />
          <Button size="sm" variant="primary" disabled={!selected || !title} loading={create.isPending} onClick={() => create.mutate()}>Crear solicitud</Button>
        </div>
      </Card>

      {proceduresQuery.isLoading ? <div className="flex justify-center p-8"><Spinner /></div> : (proceduresQuery.data ?? []).length === 0 ? <Card><EmptyState icon="📋" title="Sin trámites" description="No hay solicitudes para este alumno." /></Card> : (
        <div className="space-y-3">
          {(proceduresQuery.data ?? []).map((p) => (
            <Card key={p.id} className="p-4">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <p className="font-bold text-slate-800 dark:text-slate-100">{p.title}</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">{p.type} · {date(p.createdAtUtc)}</p>
                  {p.description && <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">{p.description}</p>}
                  {p.resolutionNote && <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Resolución: {p.resolutionNote}</p>}
                </div>
                {badge(p.status)}
              </div>
              <div className="mt-2 flex gap-2">
                <Input placeholder="Agregar comentario…" value={comment[p.id] ?? ''} onChange={(e) => setComment((prev) => ({ ...prev, [p.id]: e.target.value }))} />
                <Button size="sm" variant="outline" disabled={!comment[p.id]} onClick={() => addComment.mutate(p.id)}>Enviar</Button>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}
