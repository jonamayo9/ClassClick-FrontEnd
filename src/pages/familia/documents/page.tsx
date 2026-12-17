import { useState } from 'react'
import { useMutation, useQueries, useQuery, useQueryClient } from '@tanstack/react-query'
import { useParams } from 'react-router-dom'
import { apiService } from '@/lib/api'
import { Card } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Spinner } from '@/components/ui/spinner'
import { EmptyState } from '@/components/ui/empty-state'

interface Child { studentUserId: string; fullName: string; canViewDocuments: boolean; canUploadDocuments: boolean }
interface DocumentRow {
  assignmentId: string
  fileId?: string | null
  documentTypeName: string
  fileName?: string | null
  status: string
  dueDateUtc?: string | null
  expirationDateUtc?: string | null
  assignedAtUtc: string
}
interface HistoryRow { id: string; fromStatus: string; toStatus: string; note?: string | null; createdAtUtc: string }

const date = (value?: string | null) => value ? new Date(value).toLocaleDateString('es-AR') : '—'
const badge = (status: string) => {
  const s = status.toLowerCase()
  if (s.includes('approved')) return <Badge variant="success">{status}</Badge>
  if (s.includes('reject')) return <Badge variant="danger">{status}</Badge>
  if (s.includes('submit') || s.includes('pending')) return <Badge variant="warning">{status}</Badge>
  return <Badge variant="default">{status}</Badge>
}

export function FamiliaDocumentsPage() {
  const { companySlug } = useParams<{ companySlug: string }>()
  const slug = companySlug ?? ''
  const qc = useQueryClient()
  const [files, setFiles] = useState<Record<string, File | null>>({})
  const [expirations, setExpirations] = useState<Record<string, string>>({})
  const [historyFor, setHistoryFor] = useState<string | null>(null)
  const [message, setMessage] = useState<string | null>(null)

  const childrenQuery = useQuery({
    queryKey: ['familia-children', slug],
    queryFn: () => apiService.get<Child[]>(`/api/educativa/family/${slug}/children`),
    enabled: !!slug,
  })
  const children = childrenQuery.data ?? []

  const documentQueries = useQueries({
    queries: children.map((child) => ({
      queryKey: ['familia-docs', slug, child.studentUserId],
      queryFn: () => apiService.get<DocumentRow[]>(`/api/educativa/family/${slug}/children/${child.studentUserId}/documents`),
      enabled: !!slug && child.canViewDocuments,
    })),
  })

  const historyQuery = useQuery({
    queryKey: ['familia-doc-history', slug, historyFor],
    queryFn: async () => {
      const child = children.find((c) => (documentQueries[children.indexOf(c)]?.data ?? []).some((d) => d.assignmentId === historyFor))
      if (!child) return []
      return apiService.get<HistoryRow[]>(`/api/educativa/family/${slug}/children/${child.studentUserId}/documents/${historyFor}/history`)
    },
    enabled: !!slug && !!historyFor,
  })

  const upload = useMutation({
    mutationFn: async ({ child, document }: { child: Child; document: DocumentRow }) => {
      const file = files[document.assignmentId]
      if (!file) throw new Error('Seleccioná un archivo.')
      const form = new FormData()
      form.append('files', file)
      if (expirations[document.assignmentId]) form.append('expirationDate', expirations[document.assignmentId])
      return apiService.postForm(`/api/educativa/family/${slug}/children/${child.studentUserId}/documents/${document.assignmentId}/upload`, form)
    },
    onSuccess: async (_data, variables) => {
      setFiles((prev) => ({ ...prev, [variables.document.assignmentId]: null }))
      setMessage('Documento presentado. Queda pendiente de revisión.')
      await qc.invalidateQueries({ queryKey: ['familia-docs', slug, variables.child.studentUserId] })
    },
    onError: (err) => setMessage(err instanceof Error ? err.message : 'No se pudo subir el documento.'),
  })

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-black text-slate-900 dark:text-white">Documentación familiar</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">Cargá, reemplazá y consultá el estado de la documentación de tus alumnos.</p>
      </div>
      {message && <Card className="p-4 text-sm text-violet-700 dark:text-violet-300">{message}</Card>}
      {childrenQuery.isLoading ? <div className="flex justify-center p-10"><Spinner /></div> : children.length === 0 ? <Card><EmptyState icon="📄" title="Sin alumnos" description="No hay alumnos vinculados." /></Card> : (
        <div className="space-y-4">
          {children.map((child, index) => {
            const documents = (documentQueries[index]?.data ?? []) as DocumentRow[]
            return (
              <Card key={child.studentUserId} className="overflow-hidden">
                <div className="border-b border-slate-200 p-4 dark:border-slate-800"><h2 className="font-black text-slate-900 dark:text-white">{child.fullName}</h2></div>
                {!child.canViewDocuments ? <p className="p-4 text-sm text-slate-500 dark:text-slate-400">No tenés permiso para ver documentos.</p> : documents.length === 0 ? <EmptyState icon="📄" title="Sin documentos" description="No hay documentación solicitada." /> : (
                  <div className="divide-y divide-slate-100 dark:divide-slate-800">
                    {documents.map((doc) => (
                      <div key={doc.assignmentId} className="p-4">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <p className="font-bold text-slate-800 dark:text-slate-100">{doc.documentTypeName}</p>
                            <p className="text-xs text-slate-500 dark:text-slate-400">{doc.fileName ?? 'Sin archivo'}{doc.dueDateUtc ? ` · vence ${date(doc.dueDateUtc)}` : ''}{doc.expirationDateUtc ? ` · vence ${date(doc.expirationDateUtc)}` : ''}</p>
                          </div>
                          {badge(doc.status)}
                        </div>
                        {(doc.status === 'Pending' || doc.status === 'Rejected' || doc.status === 'Vencido') && child.canUploadDocuments && (
                          <div className="mt-2 flex flex-wrap items-center gap-2">
                            <input type="file" accept=".pdf,.jpg,.jpeg,.png" onChange={(e) => setFiles((prev) => ({ ...prev, [doc.assignmentId]: e.target.files?.[0] ?? null }))} className="text-xs text-slate-500 dark:text-slate-400" />
                            <Input type="date" value={expirations[doc.assignmentId] ?? ''} onChange={(e) => setExpirations((prev) => ({ ...prev, [doc.assignmentId]: e.target.value }))} className="max-w-[150px]" />
                            <Button size="sm" variant="primary" disabled={!files[doc.assignmentId]} loading={upload.isPending} onClick={() => upload.mutate({ child, document: doc })}>Presentar</Button>
                          </div>
                        )}
                        <Button size="sm" variant="ghost" className="mt-1" onClick={() => setHistoryFor(doc.assignmentId)}>Ver historial</Button>
                      </div>
                    ))}
                  </div>
                )}
              </Card>
            )
          })}
        </div>
      )}

      {historyFor && (
        <Card className="overflow-hidden">
          <div className="flex items-center justify-between border-b border-slate-200 p-4 dark:border-slate-800">
            <h3 className="font-black text-slate-900 dark:text-white">Historial de presentaciones</h3>
            <Button size="sm" variant="outline" onClick={() => setHistoryFor(null)}>Cerrar</Button>
          </div>
          {historyQuery.isLoading ? <div className="flex justify-center p-6"><Spinner /></div> : (historyQuery.data ?? []).length === 0 ? <EmptyState icon="🕘" title="Sin historial" description="No hay cambios registrados." /> : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {(historyQuery.data ?? []).map((h) => (
                <div key={h.id} className="px-4 py-3">
                  <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">{h.fromStatus} → {h.toStatus}</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">{date(h.createdAtUtc)} {h.note ? `· ${h.note}` : ''}</p>
                </div>
              ))}
            </div>
          )}
        </Card>
      )}
    </div>
  )
}
