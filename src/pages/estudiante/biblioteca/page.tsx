import { useState } from 'react'
import { useMutation, useQuery } from '@tanstack/react-query'
import { useParams } from 'react-router-dom'
import { useAuth } from '@/stores/auth'
import { apiService } from '@/lib/api'
import { Card } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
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
  commissionName?: string | null
  subjectName?: string | null
}

export function EstudianteLibraryPage() {
  const { companySlug } = useParams<{ companySlug: string }>()
  const authSlug = useAuth((s) => s.activeCompanySlug ?? '')
  const slug = companySlug ?? authSlug
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [message, setMessage] = useState<string | null>(null)

  const query = useQuery({
    queryKey: ['student-materials', slug, page, search],
    queryFn: () => apiService.get<{ total: number; items: Material[] }>(
      `/api/educativa/student/${slug}/materials?page=${page}&pageSize=20&search=${encodeURIComponent(search)}`),
    enabled: !!slug,
  })

  const download = useMutation({
    mutationFn: (id: string) => apiService.get<{ url?: string; fileName?: string }>(`/api/educativa/student/${slug}/materials/${id}/download`),
    onSuccess: (data) => {
      if (data?.url) window.open(data.url, '_blank', 'noopener,noreferrer')
      else setMessage('El material no tiene archivo descargable.')
    },
    onError: () => setMessage('No se pudo descargar el material.'),
  })

  const total = query.data?.total ?? 0
  const items = query.data?.items ?? []

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-black text-slate-900 dark:text-white">Biblioteca</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">Materiales habilitados para tus comisiones.</p>
      </div>
      {message && <Card className="p-4 text-sm text-violet-700 dark:text-violet-300">{message}</Card>}
      <Card className="p-4">
        <Input placeholder="Buscar material" value={search} onChange={(e) => { setSearch(e.target.value); setPage(1) }} className="max-w-sm" />
      </Card>
      {query.isLoading ? <div className="flex justify-center p-10"><Spinner /></div> : items.length === 0 ? <Card><EmptyState icon="📚" title="Sin materiales" description="No hay materiales publicados." /></Card> : (
        <div className="grid gap-3 md:grid-cols-2">
          {items.map((m) => (
            <Card key={m.id} className="p-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="font-bold text-slate-800 dark:text-slate-100">{m.title}</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">{m.commissionName ?? 'Institucional'}{m.subjectName ? ` · ${m.subjectName}` : ''} · v{m.version}</p>
                  {m.description && <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">{m.description}</p>}
                </div>
                <Badge variant={m.kind === 'Link' ? 'info' : 'default'}>{m.kind === 'Link' ? 'Enlace' : 'Archivo'}</Badge>
              </div>
              <Button size="sm" variant="outline" className="mt-3" onClick={() => download.mutate(m.id)}>Abrir material</Button>
            </Card>
          ))}
        </div>
      )}
      <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
        <span>{total} materiales</span>
        <div className="flex gap-2">
          <Button size="sm" variant="outline" disabled={page <= 1} onClick={() => setPage((p) => Math.max(1, p - 1))}>Anterior</Button>
          <span className="self-center">Página {page}</span>
          <Button size="sm" variant="outline" disabled={page * 20 >= total} onClick={() => setPage((p) => p + 1)}>Siguiente</Button>
        </div>
      </div>
    </div>
  )
}
