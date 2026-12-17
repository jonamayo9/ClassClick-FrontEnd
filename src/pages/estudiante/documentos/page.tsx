import { lazy, Suspense, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { apiService, getApiError } from '@/lib/api'
import { useAuth } from '@/stores/auth'
import { Card } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Modal } from '@/components/ui/modal'
import { Spinner } from '@/components/ui/spinner'
import { EmptyState } from '@/components/ui/empty-state'
import { ToastProvider, useToast } from '@/components/ui/toast'
import { fmtDate } from '../types'

const PdfViewer = lazy(() => import('@/components/pdf-viewer'))

interface StudentDocument {
  assignmentId: string
  fileId?: string | null
  documentTypeId: string
  documentTypeName: string
  description?: string | null
  fileName?: string | null
  mimeType?: string | null
  sizeBytes?: number | null
  status: string | number
  statusCode: string
  statusLabel: string
  dueDateUtc?: string | null
  expirationDateUtc?: string | null
  assignedAtUtc: string
  submittedAtUtc?: string | null
  uploadedAtUtc?: string | null
  reviewedAtUtc?: string | null
  reviewNote?: string | null
  requestNote?: string | null
  version: number
  allowMultipleFiles: boolean
  allowStudentUploadWithoutRequest: boolean
  canUpload: boolean
}

interface RequirementItem {
  documentTypeId: string
  documentTypeName: string
  isRequired: boolean
  status: string
  isBlocking: boolean
  hasException: boolean
  notes?: string | null
  trainingName?: string | null
  commissionName?: string | null
  assignmentId?: string | null
  assignmentStatus?: string | number | null
  expirationDateUtc?: string | null
  dueDateUtc?: string | null
}

interface UploadableDocumentType {
  id: string
  name: string
  description?: string | null
  allowStudentUploadWithoutRequest: boolean
  allowMultipleFiles: boolean
  maxFiles: number
  maxFileSizeMb: number
  allowedExtensions?: string | null
  requiresReview: boolean
  hasExpiration: boolean
  appliesTo?: string
}

interface RequirementsResponse {
  total: number
  required: number
  optional: number
  approved: number
  pending: number
  missing: number
  rejected: number
  expired: number
  blockingCount: number
  exceptionCount: number
  allowStudentUploadWithoutRequest: boolean
  documentTypes: UploadableDocumentType[]
  items: RequirementItem[]
}

interface HistoryRow {
  id: string
  fromStatus: string
  toStatus: string
  note?: string | null
  createdAtUtc: string
}

const statusVariant = (status: string): 'success' | 'danger' | 'warning' | 'default' => {
  const s = status.toLowerCase()
  if (s.includes('aprob') || s.includes('approved')) return 'success'
  if (s.includes('rechaz') || s.includes('reject')) return 'danger'
  if (s.includes('pend') || s.includes('revis') || s.includes('pending') || s.includes('submit')) return 'warning'
  return 'default'
}

const extensionsToAccept = (value?: string | null) => {
  const list = (value || '.pdf,.jpg,.jpeg,.png')
    .split(',')
    .map((item) => item.trim().toLowerCase())
    .filter(Boolean)
    .map((item) => (item.startsWith('.') ? item : `.${item}`))
  return list.join(',')
}

function DocumentosPageInner() {
  const slug = useAuth((s) => s.activeCompanySlug ?? '')
  const toast = useToast()
  const qc = useQueryClient()

  const [uploadTarget, setUploadTarget] = useState<StudentDocument | null>(null)
  const [files, setFiles] = useState<File[]>([])
  const [expiration, setExpiration] = useState('')
  const [uploadError, setUploadError] = useState('')

  const [showVoluntary, setShowVoluntary] = useState(false)
  const [voluntaryTypeId, setVoluntaryTypeId] = useState('')
  const [voluntaryFiles, setVoluntaryFiles] = useState<File[]>([])
  const [voluntaryExpiration, setVoluntaryExpiration] = useState('')
  const [voluntaryError, setVoluntaryError] = useState('')

  const [historyFor, setHistoryFor] = useState<StudentDocument | null>(null)
  const [viewer, setViewer] = useState<{ url: string; fileName: string; mimeType: string } | null>(null)
  const [viewLoading, setViewLoading] = useState(false)

  const documentsQuery = useQuery({
    queryKey: ['estudiante-documents', slug],
    queryFn: () => apiService.get<StudentDocument[]>(`/api/educativa/student/${slug}/documents`),
    enabled: !!slug,
    retry: false,
  })

  const requirementsQuery = useQuery({
    queryKey: ['estudiante-document-requirements', slug],
    queryFn: () => apiService.get<RequirementsResponse>(`/api/educativa/student/${slug}/document-requirements`),
    enabled: !!slug,
    retry: false,
  })

  const historyQuery = useQuery({
    queryKey: ['estudiante-document-history', slug, historyFor?.assignmentId],
    queryFn: () =>
      apiService.get<HistoryRow[]>(
        `/api/educativa/student/${slug}/documents/${historyFor!.assignmentId}/history`,
      ),
    enabled: !!slug && !!historyFor,
    retry: false,
  })

  const documents = documentsQuery.data ?? []
  const requirements = requirementsQuery.data
  const uploadableTypes = requirements?.documentTypes ?? []
  const voluntaryType = uploadableTypes.find((t) => t.id === voluntaryTypeId) ?? null

  const invalidate = async () => {
    await Promise.all([
      qc.invalidateQueries({ queryKey: ['estudiante-documents', slug] }),
      qc.invalidateQueries({ queryKey: ['estudiante-document-requirements', slug] }),
      qc.invalidateQueries({ queryKey: ['estudiante-document-history', slug] }),
    ])
  }

  const uploadAssignment = useMutation({
    mutationFn: async (doc: StudentDocument) => {
      if (files.length === 0) throw new Error('Seleccioná al menos un archivo.')
      const fd = new FormData()
      files.forEach((file) => fd.append('files', file))
      if (expiration) fd.append('expirationDate', expiration)
      return apiService.postForm(`/api/educativa/student/${slug}/documents/${doc.assignmentId}/upload`, fd)
    },
    onSuccess: async () => {
      toast('Documento presentado. Queda pendiente de revisión.')
      setUploadTarget(null)
      setFiles([])
      setExpiration('')
      setUploadError('')
      await invalidate()
    },
    onError: (err) => {
      const message = getApiError(err)
      setUploadError(message)
      toast(message, 'error')
    },
  })

  const uploadVoluntary = useMutation({
    mutationFn: async () => {
      if (!voluntaryType) throw new Error('Elegí un tipo documental.')
      if (voluntaryFiles.length === 0) throw new Error('Seleccioná al menos un archivo.')
      const fd = new FormData()
      fd.append('documentTypeId', voluntaryType.id)
      voluntaryFiles.forEach((file) => fd.append('files', file))
      if (voluntaryType.hasExpiration && voluntaryExpiration) fd.append('expirationDate', voluntaryExpiration)
      return apiService.postForm(`/api/educativa/student/${slug}/documents`, fd)
    },
    onSuccess: async () => {
      toast('Documento enviado. Queda pendiente de revisión administrativa.')
      setShowVoluntary(false)
      setVoluntaryFiles([])
      setVoluntaryExpiration('')
      setVoluntaryTypeId('')
      setVoluntaryError('')
      await invalidate()
    },
    onError: (err) => {
      const message = getApiError(err)
      setVoluntaryError(message)
      toast(message, 'error')
    },
  })

  async function openViewer(doc: StudentDocument) {
    const id = doc.fileId ?? doc.assignmentId
    setViewLoading(true)
    try {
      const res = await apiService.get<{ url: string; fileName?: string; mimeType?: string }>(
        `/api/educativa/student/${slug}/documents/${id}/download`,
      )
      if (res?.url) {
        setViewer({
          url: res.url,
          fileName: res.fileName || doc.fileName || doc.documentTypeName,
          mimeType: res.mimeType || doc.mimeType || 'application/octet-stream',
        })
      }
    } catch (err) {
      toast(getApiError(err), 'error')
    } finally {
      setViewLoading(false)
    }
  }

  function handleAssignmentFiles(chosen: File[]) {
    if (!uploadTarget) return
    if (!uploadTarget.allowMultipleFiles && chosen.length > 1) {
      toast('Este documento admite un solo archivo.', 'error')
      setFiles(chosen.slice(0, 1))
      return
    }
    setFiles(chosen)
  }

  function handleVoluntaryFiles(chosen: File[]) {
    if (!voluntaryType) return
    const maxFiles = Math.max(1, voluntaryType.maxFiles)
    const valid = chosen.filter((file) => file.size <= voluntaryType.maxFileSizeMb * 1024 * 1024)
    if (valid.length < chosen.length) {
      toast(`Algunos archivos superan los ${voluntaryType.maxFileSizeMb} MB permitidos.`, 'error')
    }
    const limited = valid.slice(0, maxFiles)
    if (limited.length < valid.length) {
      toast(`Este tipo admite hasta ${maxFiles} archivo(s).`, 'error')
    }
    setVoluntaryFiles(limited)
  }

  const summary = requirements
    ? {
        total: requirements.total ?? 0,
        approved: requirements.approved ?? 0,
        pending: (requirements.pending ?? 0) + (requirements.missing ?? 0),
        rejected: requirements.rejected ?? 0,
        expired: requirements.expired ?? 0,
      }
    : null

  if (documentsQuery.isLoading) {
    return (
      <div className="w-full max-w-none space-y-4">
        <h1 className="text-2xl font-black text-slate-900 dark:text-white">Mis documentos</h1>
        <div className="flex justify-center py-12"><Spinner /></div>
      </div>
    )
  }

  return (
    <div className="w-full max-w-none space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-black tracking-tight text-slate-900 dark:text-white">Mis documentos</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">Documentación personal y requisitos de tus formaciones.</p>
        </div>
        {requirements?.allowStudentUploadWithoutRequest && uploadableTypes.length > 0 && (
          <Button
            onClick={() => {
              setVoluntaryTypeId(uploadableTypes[0]?.id ?? '')
              setVoluntaryFiles([])
              setVoluntaryExpiration('')
              setVoluntaryError('')
              setShowVoluntary(true)
            }}
          >
            + Subir documento
          </Button>
        )}
      </div>

      {summary && (
        <section className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <Card className="p-4"><p className="text-xs font-semibold text-slate-500 dark:text-slate-400">Aprobados</p><p className="mt-1 text-2xl font-black text-emerald-700 dark:text-emerald-400">{summary.approved}</p></Card>
          <Card className="p-4"><p className="text-xs font-semibold text-slate-500 dark:text-slate-400">Pendientes</p><p className="mt-1 text-2xl font-black text-amber-700 dark:text-amber-400">{summary.pending}</p></Card>
          <Card className="p-4"><p className="text-xs font-semibold text-slate-500 dark:text-slate-400">Rechazados</p><p className="mt-1 text-2xl font-black text-red-600 dark:text-red-400">{summary.rejected}</p></Card>
          <Card className="p-4"><p className="text-xs font-semibold text-slate-500 dark:text-slate-400">Total requisitos</p><p className="mt-1 text-2xl font-black text-slate-900 dark:text-white">{summary.total}</p></Card>
        </section>
      )}

      {documentsQuery.error ? (
        <Card className="p-8 text-center">
          <p className="text-sm text-red-500 dark:text-red-400">Error al cargar los documentos.</p>
          <Button variant="outline" size="sm" className="mt-3" onClick={() => void documentsQuery.refetch()}>Reintentar</Button>
        </Card>
      ) : documents.length === 0 ? (
        <Card><EmptyState icon="📄" title="Sin documentos" description="No tenés documentación asignada ni presentada." /></Card>
      ) : (
        <div className="space-y-3">
          {documents.map((doc) => (
            <Card key={doc.assignmentId} className="space-y-3 p-4">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <h2 className="truncate text-sm font-bold text-slate-900 dark:text-white">{doc.documentTypeName || 'Documento'}</h2>
                  <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                    Asignado {fmtDate(doc.assignedAtUtc)} · v{doc.version}
                    {doc.fileName ? ` · ${doc.fileName}` : ''}
                  </p>
                  {doc.dueDateUtc && <p className="text-xs text-slate-500 dark:text-slate-400">Vence {fmtDate(doc.dueDateUtc)}</p>}
                  {doc.expirationDateUtc && <p className="text-xs text-slate-500 dark:text-slate-400">Vencimiento {fmtDate(doc.expirationDateUtc)}</p>}
                </div>
                <Badge variant={statusVariant(doc.statusLabel)}>{doc.statusLabel}</Badge>
              </div>

              {(doc.description || doc.requestNote) && (
                <p className="rounded-xl bg-slate-50 p-2.5 text-xs text-slate-600 dark:bg-slate-800/50 dark:text-slate-300">
                  {doc.requestNote || doc.description}
                </p>
              )}
              {doc.reviewNote && (
                <p className="rounded-xl bg-amber-50 p-2.5 text-xs text-amber-700 dark:bg-amber-950/30 dark:text-amber-300">
                  {doc.reviewNote}
                </p>
              )}

              <div className="flex flex-wrap gap-2">
                {(doc.fileId || doc.uploadedAtUtc || doc.submittedAtUtc) && (
                  <Button variant="outline" size="sm" loading={viewLoading} onClick={() => void openViewer(doc)}>
                    Ver archivo
                  </Button>
                )}
                {doc.canUpload && (
                  <Button
                    size="sm"
                    onClick={() => {
                      setUploadTarget(doc)
                      setFiles([])
                      setExpiration('')
                      setUploadError('')
                    }}
                  >
                    Presentar documento
                  </Button>
                )}
                <Button variant="ghost" size="sm" onClick={() => setHistoryFor(doc)}>
                  Ver historial
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}

      {requirements && (requirements.items ?? []).length > 0 && (
        <Card className="overflow-hidden">
          <div className="border-b border-slate-200 p-4 dark:border-slate-800">
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">Requisitos de tus formaciones</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">Estado consolidado según tus inscripciones vigentes.</p>
          </div>
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {requirements.items.map((item, index) => (
              <div key={`${item.documentTypeId}-${item.commissionName ?? ''}-${index}`} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3">
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-slate-800 dark:text-slate-100">{item.documentTypeName}</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {item.isRequired ? 'Obligatorio' : 'Opcional'}
                    {item.commissionName ? ` · ${item.commissionName}` : ''}
                    {item.hasException ? ' · Excepción' : ''}
                  </p>
                  {item.notes && <p className="text-xs text-slate-500 dark:text-slate-400">{item.notes}</p>}
                </div>
                <Badge variant={statusVariant(item.status)}>{item.status}</Badge>
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* Presentar documento asignado */}
      {uploadTarget && (
        <Modal
          open={!!uploadTarget}
          onClose={() => { setUploadTarget(null); setFiles([]); setExpiration(''); setUploadError('') }}
          title={uploadTarget.documentTypeName || 'Documento'}
          className="sm:max-w-lg"
        >
          <div className="max-h-[85vh] space-y-4 overflow-y-auto px-5 py-4 sm:px-6">
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Adjuntá {uploadTarget.allowMultipleFiles ? 'los archivos' : 'el archivo'} y, si corresponde, la fecha de vencimiento.
            </p>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400" htmlFor="doc-upload-files">
                Archivo{uploadTarget.allowMultipleFiles ? 's' : ''} *
              </label>
              <input
                id="doc-upload-files"
                type="file"
                multiple={uploadTarget.allowMultipleFiles}
                accept=".pdf,.jpg,.jpeg,.png"
                onChange={(e) => handleAssignmentFiles(Array.from(e.target.files ?? []))}
                className="block w-full rounded-xl border border-slate-200 p-2 text-xs text-slate-600 dark:border-slate-700 dark:text-slate-300"
              />
              {files.length > 0 && <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{files.length} archivo(s) seleccionado(s).</p>}
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400" htmlFor="doc-upload-expiration">
                Fecha de vencimiento (si el documento la requiere)
              </label>
              <Input id="doc-upload-expiration" type="date" value={expiration} onChange={(e) => setExpiration(e.target.value)} />
            </div>
            {uploadError && (
              <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-300">
                {uploadError}
              </div>
            )}
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setUploadTarget(null)}>Cancelar</Button>
              <Button
                disabled={files.length === 0}
                loading={uploadAssignment.isPending}
                onClick={() => void uploadAssignment.mutateAsync(uploadTarget).catch(() => undefined)}
              >
                Subir documento
              </Button>
            </div>
          </div>
        </Modal>
      )}

      {/* Carga voluntaria */}
      {showVoluntary && (
        <Modal
          open={showVoluntary}
          onClose={() => { setShowVoluntary(false); setVoluntaryFiles([]); setVoluntaryExpiration(''); setVoluntaryError('') }}
          title="Subir documento"
          className="sm:max-w-lg"
        >
          <div className="max-h-[85vh] space-y-4 overflow-y-auto px-5 py-4 sm:px-6">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400" htmlFor="doc-voluntary-type">
                Tipo documental *
              </label>
              <select
                id="doc-voluntary-type"
                value={voluntaryTypeId}
                onChange={(e) => { setVoluntaryTypeId(e.target.value); setVoluntaryFiles([]); setVoluntaryExpiration(''); setVoluntaryError('') }}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              >
                {uploadableTypes.map((type) => (
                  <option key={type.id} value={type.id}>{type.name}</option>
                ))}
              </select>
            </div>
            {voluntaryType?.description && (
              <p className="rounded-xl bg-slate-50 p-3 text-sm text-slate-600 dark:bg-slate-800/50 dark:text-slate-300">
                {voluntaryType.description}
              </p>
            )}
            {voluntaryType && (
              <>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400" htmlFor="doc-voluntary-files">
                    Archivo{voluntaryType.maxFiles > 1 ? 's' : ''} *
                  </label>
                  <input
                    id="doc-voluntary-files"
                    type="file"
                    multiple={voluntaryType.maxFiles > 1}
                    accept={extensionsToAccept(voluntaryType.allowedExtensions)}
                    onChange={(e) => handleVoluntaryFiles(Array.from(e.target.files ?? []))}
                    className="block w-full rounded-xl border border-slate-200 p-2 text-xs text-slate-600 dark:border-slate-700 dark:text-slate-300"
                  />
                  <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                    Hasta {voluntaryType.maxFiles} archivo(s) · máx. {voluntaryType.maxFileSizeMb} MB por archivo.
                  </p>
                </div>
                {voluntaryType.hasExpiration && (
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400" htmlFor="doc-voluntary-expiration">
                      Fecha de vencimiento *
                    </label>
                    <Input
                      id="doc-voluntary-expiration"
                      type="date"
                      value={voluntaryExpiration}
                      onChange={(e) => setVoluntaryExpiration(e.target.value)}
                    />
                  </div>
                )}
              </>
            )}
            {voluntaryError && (
              <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-300">
                {voluntaryError}
              </div>
            )}
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setShowVoluntary(false)}>Cancelar</Button>
              <Button
                disabled={!voluntaryType || voluntaryFiles.length === 0 || (!!voluntaryType.hasExpiration && !voluntaryExpiration)}
                loading={uploadVoluntary.isPending}
                onClick={() => void uploadVoluntary.mutateAsync().catch(() => undefined)}
              >
                Enviar documentos
              </Button>
            </div>
          </div>
        </Modal>
      )}

      {/* Historial */}
      {historyFor && (
        <Modal
          open={!!historyFor}
          onClose={() => setHistoryFor(null)}
          title={`Historial · ${historyFor.documentTypeName}`}
          className="sm:max-w-lg"
        >
          <div className="max-h-[85vh] overflow-y-auto px-5 py-4 sm:px-6">
            {historyQuery.isLoading ? (
              <div className="flex justify-center py-8"><Spinner /></div>
            ) : (historyQuery.data ?? []).length === 0 ? (
              <EmptyState icon="🕘" title="Sin historial" description="No hay cambios registrados para este documento." />
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {(historyQuery.data ?? []).map((row) => (
                  <div key={row.id} className="py-3">
                    <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">{row.fromStatus} → {row.toStatus}</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">{fmtDate(row.createdAtUtc)}{row.note ? ` · ${row.note}` : ''}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </Modal>
      )}

      {/* Visor */}
      {viewer && (
        <Modal
          open={!!viewer}
          onClose={() => setViewer(null)}
          title={viewer.fileName}
          className={viewer.mimeType === 'application/pdf' ? 'sm:max-w-4xl h-[85dvh] sm:h-[70vh]' : 'sm:max-w-4xl'}
        >
          {viewer.mimeType === 'application/pdf' ? (
            <Suspense fallback={<div className="flex items-center justify-center py-16"><Spinner /></div>}>
              <PdfViewer url={viewer.url} downloadUrl={viewer.url} fileName={viewer.fileName} />
            </Suspense>
          ) : viewer.mimeType.startsWith('image/') ? (
            <div className="bg-slate-100 p-4 dark:bg-slate-800">
              <img src={viewer.url} alt={viewer.fileName} className="mx-auto max-h-[72vh] w-auto max-w-full rounded-lg object-contain shadow-sm" />
            </div>
          ) : (
            <div className="flex flex-col items-center gap-4 py-16">
              <p className="text-sm text-slate-500 dark:text-slate-400">No se puede previsualizar este archivo.</p>
              <a href={viewer.url} target="_blank" rel="noreferrer" className="rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700">
                Abrir archivo
              </a>
            </div>
          )}
        </Modal>
      )}
    </div>
  )
}

export function EstudianteDocumentosPage() {
  return (
    <ToastProvider>
      <DocumentosPageInner />
    </ToastProvider>
  )
}
