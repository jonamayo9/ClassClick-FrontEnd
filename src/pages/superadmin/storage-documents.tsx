import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { AlertTriangle, Cloud, Download, Eye, FileText, RefreshCw, Search } from 'lucide-react'
import { ToastProvider, useToast } from '@/components/ui/toast'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select } from '@/components/ui/select'
import { Modal } from '@/components/ui/modal'
import { Badge } from '@/components/ui/badge'
import { DataTable, type DataTableColumn } from '@/components/ui/data-table'
import { Pagination } from '@/components/ui/pagination'
import { TableSkeleton } from '@/components/ui/skeleton'
import { FilterBar } from '@/components/ui/filter-bar'
import { apiService, getApiError } from '@/lib/api'
import { cn } from '@/lib/utils'

interface CompanyOption { id: string; name: string }

interface StorageDocumentItem {
  fileId: string
  companyId: string
  companyName: string
  studentId: string
  studentName: string
  studentEmail: string
  documentTypeName: string
  fileName: string
  blobName: string
  mimeType: string
  sizeBytes: number
  isCurrent: boolean
  isDeletedFromStorage: boolean
  uploadedAtUtc: string
}

interface StorageDocumentList {
  provider: string
  container: string
  items: StorageDocumentItem[]
  total: number
  page: number
  pageSize: number
}

interface StorageDocumentUrl {
  url: string
  fileName: string
  contentType: string
  blobName: string
  isCanonical: boolean
  expiresInMinutes: number
}

const PAGE_SIZE = 20

function formatDate(value: string) {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return date.toLocaleString('es-AR', { dateStyle: 'short', timeStyle: 'short' })
}

function formatBytes(value: number) {
  if (!Number.isFinite(value) || value < 0) return '—'
  if (value < 1024) return `${value} B`
  if (value < 1024 * 1024) return `${(value / 1024).toFixed(1)} KB`
  return `${(value / (1024 * 1024)).toFixed(1)} MB`
}

function fileStateBadge(item: StorageDocumentItem) {
  if (item.isDeletedFromStorage) return <Badge variant="default">Eliminado</Badge>
  if (!item.isCurrent) return <Badge variant="default">Histórico</Badge>
  return <Badge variant="success">Actual</Badge>
}

function StorageDocumentsInner() {
  const toast = useToast()
  const [companyId, setCompanyId] = useState('')
  const [search, setSearch] = useState('')
  const [includeDeleted, setIncludeDeleted] = useState(false)
  const [page, setPage] = useState(1)
  const [preview, setPreview] = useState<{
    item: StorageDocumentItem
    url: StorageDocumentUrl | null
    loading: boolean
    error: string
  } | null>(null)

  const { data: companies = [] } = useQuery({
    queryKey: ['superadmin-company-options-storage-docs'],
    queryFn: () => apiService.get<CompanyOption[]>('/api/superadmin/companies/options'),
  })

  const params = new URLSearchParams({ page: String(page), pageSize: String(PAGE_SIZE) })
  if (companyId) params.set('companyId', companyId)
  if (search.trim()) params.set('search', search.trim())
  if (includeDeleted) params.set('includeDeleted', 'true')

  const { data, isLoading, isError, error, isFetching, refetch } = useQuery({
    queryKey: ['superadmin-storage-documents', companyId, search.trim(), includeDeleted, page],
    queryFn: () => apiService.get<StorageDocumentList>(`/api/superadmin/storage/documents?${params.toString()}`),
  })

  const items = Array.isArray(data?.items) ? data.items : []
  const companyList = Array.isArray(companies) ? companies : []
  const hasFilters = Boolean(companyId || search.trim() || includeDeleted)

  async function openPreview(item: StorageDocumentItem) {
    setPreview({ item, url: null, loading: true, error: '' })
    try {
      const result = await apiService.get<StorageDocumentUrl>(`/api/superadmin/storage/documents/${item.fileId}/view`)
      setPreview({ item, url: result, loading: false, error: '' })
    } catch (err) {
      setPreview({ item, url: null, loading: false, error: getApiError(err) || 'No se pudo obtener el enlace temporal del archivo.' })
    }
  }

  async function downloadDocument(item: StorageDocumentItem) {
    try {
      const blob = await apiService.getBlob(`/api/superadmin/storage/documents/${item.fileId}/download`)
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = item.fileName
      document.body.appendChild(link)
      link.click()
      link.remove()
      URL.revokeObjectURL(url)
    } catch (err) {
      toast(getApiError(err) || 'No se pudo descargar el documento.', 'error')
    }
  }

  const columns: DataTableColumn<StorageDocumentItem>[] = [
    {
      key: 'student',
      header: 'Alumno',
      render: (item) => (
        <div className="min-w-0">
          <p className="break-words font-semibold">{item.studentName || 'Sin nombre'}</p>
          <p className="break-words text-xs text-slate-400">{item.studentEmail}</p>
        </div>
      ),
    },
    {
      key: 'company',
      header: 'Empresa',
      render: (item) => <span className="break-words">{item.companyName}</span>,
    },
    {
      key: 'document',
      header: 'Documento',
      render: (item) => (
        <div className="min-w-0">
          <p className="break-words">{item.documentTypeName || 'Sin tipo'}</p>
          <p className="break-words font-mono text-[11px] text-slate-400">{item.fileName}</p>
        </div>
      ),
    },
    {
      key: 'size',
      header: 'Tamaño',
      render: (item) => <span className="whitespace-nowrap">{formatBytes(item.sizeBytes)}</span>,
    },
    {
      key: 'uploaded',
      header: 'Subido',
      render: (item) => <span className="whitespace-nowrap">{formatDate(item.uploadedAtUtc)}</span>,
    },
    {
      key: 'state',
      header: 'Estado',
      render: (item) => fileStateBadge(item),
    },
    {
      key: 'actions',
      header: '',
      className: 'text-right',
      render: (item) => (
        <div className="flex flex-wrap justify-end gap-1.5">
          <Button variant="outline" size="sm" onClick={() => void openPreview(item)}>
            <Eye className="h-3.5 w-3.5" aria-hidden="true" />
            Ver
          </Button>
          <Button variant="outline" size="sm" onClick={() => void downloadDocument(item)}>
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            Descargar
          </Button>
        </div>
      ),
    },
  ]

  return (
    <div className="space-y-5 pb-8">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600 dark:bg-blue-950/40 dark:text-blue-300" aria-hidden="true">
              <Cloud className="h-5 w-5" />
            </span>
            <h1 className="break-words text-xl font-black sm:text-2xl">Documentos en Azure Blob Storage</h1>
          </div>
          <p className="mt-1 max-w-3xl text-sm text-slate-500 dark:text-slate-400">
            Consulta centralizada de los documentos de alumnos almacenados en Azure Blob Storage, con enlaces temporales seguros para verlos o descargarlos.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 sm:shrink-0">
          <Badge variant="info" className="gap-1.5"><Cloud className="h-3 w-3" aria-hidden="true" />{data?.provider ?? 'Azure Blob Storage'}</Badge>
          <Badge variant="default" className="font-mono">{data?.container ?? 'student-files'}</Badge>
          <Button variant="outline" size="sm" loading={isFetching} onClick={() => void refetch()} className="min-h-9">
            {!isFetching && <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />}
            Actualizar
          </Button>
        </div>
      </div>

      <FilterBar>
        <div className="w-full sm:w-auto sm:min-w-[200px] sm:flex-1">
          <label htmlFor="storage-company-filter" className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">
            Empresa
          </label>
          <Select
            id="storage-company-filter"
            value={companyId}
            onChange={(e) => { setCompanyId(e.target.value); setPage(1) }}
            aria-label="Filtrar documentos por empresa"
          >
            <option value="">Todas las empresas</option>
            {companyList.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </Select>
        </div>
        <div className="min-w-0 flex-1">
          <label htmlFor="storage-search-filter" className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">
            Buscar
          </label>
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
            <Input
              id="storage-search-filter"
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1) }}
              placeholder="Empresa, alumno, email o archivo..."
              className="pl-9"
            />
          </div>
        </div>
        <div className="flex flex-wrap items-end gap-3">
          <label className="flex cursor-pointer items-center gap-2 pb-2 text-xs font-medium text-slate-600 dark:text-slate-300">
            <input
              type="checkbox"
              checked={includeDeleted}
              onChange={(e) => { setIncludeDeleted(e.target.checked); setPage(1) }}
              className="h-4 w-4 rounded border-slate-300 accent-slate-800 dark:border-slate-600"
            />
            Incluir eliminados
          </label>
          {hasFilters && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => { setCompanyId(''); setSearch(''); setIncludeDeleted(false); setPage(1) }}
              className="min-h-9"
            >
              Limpiar filtros
            </Button>
          )}
        </div>
      </FilterBar>

      {isLoading ? (
        <Card className="p-4"><TableSkeleton rows={6} /></Card>
      ) : isError ? (
        <Card className="space-y-3 p-5 sm:p-6">
          <div className="flex items-start gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-red-50 text-red-600 dark:bg-red-950/30 dark:text-red-400" aria-hidden="true">
              <AlertTriangle className="h-4 w-4" />
            </span>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-red-600 dark:text-red-400">No se pudieron cargar los documentos.</p>
              <p className="mt-1 break-words text-xs text-slate-500 dark:text-slate-400">{getApiError(error)}</p>
            </div>
          </div>
          <Button variant="outline" size="sm" onClick={() => void refetch()}>Reintentar</Button>
        </Card>
      ) : (
        <Card className="min-w-0 space-y-3 p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-bold">Archivos ({data?.total ?? items.length})</h2>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                Documentos de alumnos almacenados en el contenedor <span className="font-mono">{data?.container ?? 'student-files'}</span>.
              </p>
            </div>
            {data && (
              <span className="text-xs text-slate-500 dark:text-slate-400" aria-live="polite">
                Página {data.page} de {Math.max(1, Math.ceil(data.total / PAGE_SIZE))}
              </span>
            )}
          </div>

          <DataTable
            rows={items}
            columns={columns}
            rowKey={(item) => item.fileId}
            empty="No hay documentos almacenados que coincidan con los filtros."
            renderMobileCard={(item) => (
              <div className="min-w-0 rounded-xl border border-slate-200 p-3 dark:border-slate-700">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="break-words text-sm font-semibold">{item.studentName || 'Sin nombre'}</p>
                    <p className="break-words text-xs text-slate-400">{item.studentEmail}</p>
                  </div>
                  <span className="shrink-0">{fileStateBadge(item)}</span>
                </div>
                <p className="mt-2 break-words text-xs font-medium text-slate-700 dark:text-slate-200">{item.companyName}</p>
                <p className="mt-1 break-words text-xs text-slate-500 dark:text-slate-400">{item.documentTypeName || 'Sin tipo'}</p>
                <p className="mt-1 break-all font-mono text-[11px] text-slate-400">{item.fileName}</p>
                <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-slate-500 dark:text-slate-400">
                  <span>{formatBytes(item.sizeBytes)}</span>
                  <span>{formatDate(item.uploadedAtUtc)}</span>
                </div>
                <div className="mt-3 flex flex-wrap gap-2 border-t border-slate-100 pt-3 dark:border-slate-800">
                  <Button variant="outline" size="sm" onClick={() => void openPreview(item)}>
                    <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                    Ver
                  </Button>
                  <Button variant="outline" size="sm" onClick={() => void downloadDocument(item)}>
                    <Download className="h-3.5 w-3.5" aria-hidden="true" />
                    Descargar
                  </Button>
                </div>
              </div>
            )}
          />

          {(data?.total ?? 0) > PAGE_SIZE && (
            <Pagination
              page={page}
              pageSize={PAGE_SIZE}
              totalCount={data?.total ?? 0}
              onPageChange={setPage}
              loading={isFetching}
            />
          )}
        </Card>
      )}

      {preview && (
        <Modal
          open
          onClose={() => setPreview(null)}
          title={preview.item.fileName}
          description={`${preview.item.studentName} · ${preview.item.companyName}`}
          className="sm:max-w-4xl"
        >
          <div className="space-y-3 px-5 py-4 sm:px-6">
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
              <Badge variant="info">{preview.item.documentTypeName || 'Documento'}</Badge>
              <span>{formatBytes(preview.item.sizeBytes)}</span>
              <span>·</span>
              <span>{formatDate(preview.item.uploadedAtUtc)}</span>
              {preview.url?.isCanonical && <Badge variant="default">PDF canónico</Badge>}
            </div>
            <p className="break-all rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-[11px] text-slate-500 dark:border-slate-700 dark:bg-slate-800/50 dark:text-slate-400">
              {preview.url?.blobName ?? preview.item.blobName}
            </p>

            {preview.loading ? (
              <div className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 py-12 text-xs text-slate-500 dark:border-slate-700 dark:text-slate-400" role="status">
                <svg className="h-4 w-4 animate-spin" viewBox="0 0 24 24" aria-hidden="true">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                </svg>
                Generando enlace temporal seguro...
              </div>
            ) : preview.error ? (
              <div className="rounded-xl border border-red-200 bg-red-50 px-3 py-3 text-xs text-red-700 dark:border-red-900/50 dark:bg-red-950/20 dark:text-red-300">
                <p className="font-semibold">No se pudo abrir el documento.</p>
                <p className="mt-1 break-words">{preview.error}</p>
              </div>
            ) : preview.url ? (
              <div className="overflow-hidden rounded-xl border border-slate-200 dark:border-slate-700">
                {preview.url.contentType.startsWith('image/') ? (
                  <img
                    src={preview.url.url}
                    alt={`Vista previa de ${preview.item.fileName}`}
                    className="mx-auto max-h-[65vh] max-w-full object-contain"
                  />
                ) : preview.url.contentType === 'application/pdf' ? (
                  <iframe
                    title={`Vista previa de ${preview.item.fileName}`}
                    src={preview.url.url}
                    className="h-[65vh] w-full bg-white"
                  />
                ) : (
                  <div className="flex flex-col items-center justify-center gap-2 px-4 py-12 text-center text-xs text-slate-500 dark:text-slate-400">
                    <FileText className="h-8 w-8 text-slate-400" aria-hidden="true" />
                    Este tipo de archivo no se puede previsualizar en el navegador. Usá “Abrir en nueva pestaña” o “Descargar”.
                  </div>
                )}
              </div>
            ) : null}

            <div className="flex flex-col-reverse gap-2 border-t border-slate-100 pt-3 dark:border-slate-800 sm:flex-row sm:flex-wrap sm:justify-end">
              <Button variant="outline" size="sm" onClick={() => setPreview(null)} className="min-h-9">Cerrar</Button>
              {preview.url && (
                <>
                  <a
                    href={preview.url.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={cn(
                      'inline-flex min-h-9 items-center justify-center gap-2 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-bold text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800',
                    )}
                  >
                    Abrir en nueva pestaña
                  </a>
                  <Button
                    size="sm"
                    onClick={() => void downloadDocument(preview.item)}
                    className="min-h-9 bg-slate-800 text-white hover:bg-slate-700"
                  >
                    <Download className="h-3.5 w-3.5" aria-hidden="true" />
                    Descargar
                  </Button>
                </>
              )}
            </div>
            {preview.url && (
              <p className="text-[11px] text-slate-400">
                Enlace temporal válido por {preview.url.expiresInMinutes} minutos. No compartas esta URL.
              </p>
            )}
          </div>
        </Modal>
      )}
    </div>
  )
}

export default function SuperAdminStorageDocumentsPage() {
  return <ToastProvider><StorageDocumentsInner /></ToastProvider>
}
