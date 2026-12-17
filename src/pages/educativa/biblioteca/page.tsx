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

interface Material {
  id: string
  title: string
  description?: string | null
  kind: string
  url?: string | null
  fileName?: string | null
  version: number
  isPublished: boolean
  publishedAtUtc?: string | null
  commissionName?: string | null
  subjectName?: string | null
  createdAtUtc: string
}
interface Commission { id: string; name: string; trainingName?: string | null }

export function EducativaLibraryPage({ basePath }: { basePath?: string }) {
  const { companySlug } = useParams<{ companySlug: string }>()
  const authSlug = useAuth((s) => s.activeCompanySlug ?? '')
  const slug = companySlug ?? authSlug
  const root = basePath ?? `/api/educativa/${slug}/materials`
  const qc = useQueryClient()
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [commissionId, setCommissionId] = useState('')
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [kind, setKind] = useState('Document')
  const [url, setUrl] = useState('')
  const [file, setFile] = useState<File | null>(null)
  const [message, setMessage] = useState<string | null>(null)

  const commissionsQuery = useQuery({
    queryKey: ['library-commissions', slug],
    queryFn: () => apiService.get<Commission[]>(`/api/educativa/${slug}/commissions`),
    enabled: !!slug,
  })
  const materialsQuery = useQuery({
    queryKey: ['library-materials', slug, page, search, commissionId],
    queryFn: () => apiService.get<{ total: number; items: Material[] }>(
      `${root}?page=${page}&pageSize=20&search=${encodeURIComponent(search)}${commissionId ? `&commissionId=${commissionId}` : ''}`),
    enabled: !!slug,
  })

  const invalidate = () => qc.invalidateQueries({ queryKey: ['library-materials', slug] })

  const create = useMutation({
    mutationFn: async () => {
      if (!title.trim()) throw new Error('El título es obligatorio.')
      if (kind === 'Link' && !url.trim()) throw new Error('El enlace es obligatorio.')
      if (kind === 'Document' && !file) throw new Error('Seleccioná un archivo.')
      const created = await apiService.post<{ id: string }>(root, {
        title,
        description: description || null,
        kind,
        commissionId: commissionId || null,
        url: kind === 'Link' ? url : null,
      })
      if (kind === 'Document' && file) {
        const form = new FormData()
        form.append('file', file)
        await apiService.postForm(`${root}/${created.id}/file`, form)
      }
      return created
    },
    onSuccess: async () => {
      setTitle(''); setDescription(''); setUrl(''); setFile(null)
      setMessage('Material creado. Podés publicarlo cuando esté listo.')
      await invalidate()
    },
    onError: (err) => setMessage(err instanceof Error ? err.message : 'No se pudo crear el material.'),
  })
  const publish = useMutation({
    mutationFn: ({ id, publish }: { id: string; publish: boolean }) => apiService.post(`${root}/${id}/publish?publish=${publish}`),
    onSuccess: () => invalidate(),
  })
  const remove = useMutation({
    mutationFn: (id: string) => apiService.del(`${root}/${id}`),
    onSuccess: () => invalidate(),
  })

  const total = materialsQuery.data?.total ?? 0
  const items = materialsQuery.data?.items ?? []

  return (
    <div className="space-y-5">
      <div className="rounded-2xl border border-slate-200 bg-white text-slate-900 shadow-sm dark:border-slate-700 dark:bg-slate-900 dark:text-white p-5 sm:p-6">
        <h1 className="text-xl font-black sm:text-2xl">Biblioteca educativa</h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Materiales por comisión, archivos y enlaces con publicación controlada.</p>
      </div>

      {message && <Card className="p-4 text-sm text-violet-700 dark:text-violet-300">{message}</Card>}

      <Card className="p-4">
        <h2 className="font-black text-slate-900 dark:text-white">Nuevo material</h2>
        <div className="mt-3 grid gap-2 md:grid-cols-3">
          <Input placeholder="Título" value={title} onChange={(e) => setTitle(e.target.value)} />
          <Select value={commissionId} onChange={(e) => setCommissionId(e.target.value)}>
            <option value="">Toda la institución</option>
            {(commissionsQuery.data ?? []).map((c) => <option key={c.id} value={c.id}>{c.trainingName ? `${c.trainingName} · ` : ''}{c.name}</option>)}
          </Select>
          <Select value={kind} onChange={(e) => setKind(e.target.value)}>
            <option value="Document">Archivo</option>
            <option value="Link">Enlace</option>
          </Select>
          <Input placeholder="Descripción (opcional)" value={description} onChange={(e) => setDescription(e.target.value)} />
          {kind === 'Link'
            ? <Input placeholder="https://…" value={url} onChange={(e) => setUrl(e.target.value)} />
            : <input type="file" accept=".pdf,.jpg,.jpeg,.png,.webp" onChange={(e) => setFile(e.target.files?.[0] ?? null)} className="text-xs text-slate-500 dark:text-slate-400" />}
          <Button size="sm" variant="primary" loading={create.isPending} onClick={() => create.mutate()}>Crear material</Button>
        </div>
      </Card>

      <Card className="overflow-hidden">
        <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 p-4 dark:border-slate-800">
          <Input placeholder="Buscar material" value={search} onChange={(e) => { setSearch(e.target.value); setPage(1) }} className="max-w-sm" />
          <Select value={commissionId} onChange={(e) => { setCommissionId(e.target.value); setPage(1) }} className="max-w-xs">
            <option value="">Todas las comisiones</option>
            {(commissionsQuery.data ?? []).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </Select>
          <span className="ml-auto text-xs text-slate-500 dark:text-slate-400">{total} materiales</span>
        </div>
        {materialsQuery.isLoading ? <div className="flex justify-center p-8"><Spinner /></div> : items.length === 0 ? <EmptyState icon="📚" title="Sin materiales" description="Creá el primer material de la biblioteca." /> : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {items.map((m) => (
              <div key={m.id} className="flex flex-wrap items-start justify-between gap-3 p-4">
                <div>
                  <div className="flex items-center gap-2">
                    <p className="font-bold text-slate-800 dark:text-slate-100">{m.title}</p>
                    <Badge variant={m.kind === 'Link' ? 'info' : 'default'}>{m.kind === 'Link' ? 'Enlace' : 'Archivo'}</Badge>
                    <Badge variant={m.isPublished ? 'success' : 'warning'}>{m.isPublished ? 'Publicado' : 'Borrador'}</Badge>
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400">{m.commissionName ?? 'Institucional'}{m.subjectName ? ` · ${m.subjectName}` : ''} · v{m.version} · {m.fileName ?? m.url ?? ''}</p>
                  {m.description && <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">{m.description}</p>}
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button size="sm" variant={m.isPublished ? 'outline' : 'primary'} onClick={() => publish.mutate({ id: m.id, publish: !m.isPublished })}>
                    {m.isPublished ? 'Despublicar' : 'Publicar'}
                  </Button>
                  <Button size="sm" variant="danger" onClick={() => remove.mutate(m.id)}>Eliminar</Button>
                </div>
              </div>
            ))}
          </div>
        )}
        <div className="flex items-center justify-between border-t border-slate-200 p-4 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
          <span>{total} materiales</span>
          <div className="flex gap-2">
            <Button size="sm" variant="outline" disabled={page <= 1} onClick={() => setPage((p) => Math.max(1, p - 1))}>Anterior</Button>
            <span className="self-center">Página {page}</span>
            <Button size="sm" variant="outline" disabled={page * 20 >= total} onClick={() => setPage((p) => p + 1)}>Siguiente</Button>
          </div>
        </div>
      </Card>
    </div>
  )
}
