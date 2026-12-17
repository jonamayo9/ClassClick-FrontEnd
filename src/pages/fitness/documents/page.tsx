import { useState } from 'react'
import { useParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { apiService, getApiError } from '@/lib/api'
import { useToast } from '@/components/ui/toast'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Select } from '@/components/ui/select'
import { Input } from '@/components/ui/input'
import { Spinner } from '@/components/ui/spinner'
import { EmptyState } from '@/components/ui/empty-state'
import { Badge } from '@/components/ui/badge'
import { Modal } from '@/components/ui/modal'
import { Pagination } from '@/components/ui/pagination'
import { Switch } from '@/components/ui/switch'
import { DatePicker } from '@/components/ui/date-picker'
import { FitnessPageHeader } from '../components/page-header'
import { FitnessKpiCard } from '../components/kpi-card'
import { dateTimeLabel, localDateLabel } from '@/lib/fitness'
import { CheckCircle2, Clock, Eye, FileCheck2, FilePlus2, FileText, FileX2 } from 'lucide-react'

interface AdminDocumentType {
  id: string
  name: string
  description?: string | null
  isActive: boolean
  isRequired: boolean
  hasExpiration: boolean
  maxValidityDays?: number | null
  allowStudentUploadWithoutRequest: boolean
}

interface AdminDocumentItem {
  assignmentId: string
  studentId: string
  studentName: string
  dni?: string | null
  documentTypeName: string
  status: string
  origin: number | string
  submittedAtUtc?: string | null
  dueDateUtc?: string | null
  expirationDateUtc?: string | null
  fileId?: string | null
  fileName?: string | null
  fileMimeType?: string | null
  sourceFileCount: number
  maxFiles: number
  isHistorical: boolean
  version?: number | null
}

interface DocumentsPage {
  items: AdminDocumentItem[]
  totalCount: number
  page: number
  pageSize: number
  totalPages: number
}

interface MemberLookup {
  userId: string
  fullName: string
  email?: string | null
  dni?: string | null
  phone?: string | null
  isLinked: boolean
}

function statusLabel(status: string) {
  switch (status) {
    case 'Pending': return 'Pendiente'
    case 'Submitted': return 'Presentado'
    case 'Approved': return 'Aprobado'
    case 'Rejected': return 'Rechazado'
    case 'Expired': return 'Vencido'
    default: return status
  }
}

function statusVariant(status: string) {
  switch (status) {
    case 'Approved': return 'success' as const
    case 'Submitted': return 'info' as const
    case 'Rejected': return 'danger' as const
    case 'Expired': return 'default' as const
    default: return 'warning' as const
  }
}

const EMPTY_REQUEST = {
  studentId: '',
  documentTypeId: '',
  note: '',
  isMandatory: true,
  dueDateUtc: '',
  expirationDateUtc: '',
}

export function FitnessDocumentsPage() {
  const { companySlug } = useParams<{ companySlug: string }>()
  const slug = companySlug ?? ''
  const toast = useToast()

  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('')
  const [documentTypeId, setDocumentTypeId] = useState('')
  const [page, setPage] = useState(1)

  const [requestOpen, setRequestOpen] = useState(false)
  const [memberQuery, setMemberQuery] = useState('')
  const [requestForm, setRequestForm] = useState(EMPTY_REQUEST)
  const [saving, setSaving] = useState(false)

  const [reviewTarget, setReviewTarget] = useState<AdminDocumentItem | null>(null)
  const [reviewAction, setReviewAction] = useState<'approve' | 'reject'>('approve')
  const [reviewNote, setReviewNote] = useState('')
  const [expirationDate, setExpirationDate] = useState('')
  const [reviewSaving, setReviewSaving] = useState(false)

  const typesQuery = useQuery({
    queryKey: ['fitness-document-types', slug],
    queryFn: () => apiService.get<AdminDocumentType[]>(`/api/admin/${slug}/document-types`),
    enabled: !!slug,
    retry: false,
  })

  const documentsQuery = useQuery({
    queryKey: ['fitness-documents', slug, search, status, documentTypeId, page],
    queryFn: () => {
      const params = new URLSearchParams()
      if (search.trim()) params.set('search', search.trim())
      if (status) params.set('status', status)
      if (documentTypeId) params.set('documentTypeId', documentTypeId)
      params.set('page', String(page))
      params.set('pageSize', '20')
      return apiService.get<DocumentsPage>(`/api/admin/${slug}/student-files/documents?${params.toString()}`)
    },
    enabled: !!slug,
    placeholderData: (previous) => previous,
    retry: false,
  })

  const membersQuery = useQuery({
    queryKey: ['fitness-document-members', slug, memberQuery],
    queryFn: () => apiService.get<MemberLookup[]>(
      `/api/admin/${slug}/fitness/documents/members/lookup?query=${encodeURIComponent(memberQuery.trim())}`,
    ),
    enabled: !!slug && requestOpen && memberQuery.trim().length >= 2,
    placeholderData: (previous) => previous,
    retry: false,
  })

  const types = typesQuery.data ?? []
  const documents = documentsQuery.data
  const items = documents?.items ?? []
  const members = membersQuery.data ?? []

  const documentsErrorStatus =
    (documentsQuery.error as { response?: { status?: number } } | null)?.response?.status
  const canRetryDocuments =
    documentsQuery.isError && documentsErrorStatus !== 401 && documentsErrorStatus !== 403
  const typesErrorStatus =
    (typesQuery.error as { response?: { status?: number } } | null)?.response?.status
  const canRetryTypes =
    typesQuery.isError && typesErrorStatus !== 401 && typesErrorStatus !== 403
  const documentsLoaded = documentsQuery.isSuccess && !!documents

  const documentsErrorTitle = documentsErrorStatus === 403
    ? 'Acceso denegado'
    : documentsErrorStatus === 401
      ? 'Sesión no válida'
      : 'No se pudo cargar la documentación'
  const documentsErrorDescription = documentsErrorStatus === 403
    ? 'No tenés permisos para consultar la documentación de esta institución.'
    : documentsErrorStatus === 401
      ? 'Tu sesión no es válida. Volvé a iniciar sesión para continuar.'
      : 'Ocurrió un error al cargar los documentos. Volvé a intentarlo en unos minutos.'

  const typesErrorTitle = typesErrorStatus === 403
    ? 'Acceso denegado a los tipos documentales'
    : typesErrorStatus === 401
      ? 'Sesión no válida'
      : 'No se pudieron cargar los tipos documentales'
  const typesErrorDescription = typesErrorStatus === 403
    ? 'No tenés permisos para consultar los tipos documentales de esta institución.'
    : typesErrorStatus === 401
      ? 'Tu sesión no es válida. Volvé a iniciar sesión para continuar.'
      : 'Sin el catálogo no es posible solicitar documentos. Volvé a intentarlo antes de continuar.'

  const selectedType = types.find((type) => type.id === requestForm.documentTypeId) ?? null

  const summary = {
    pending: items.filter((item) => item.status === 'Pending').length,
    submitted: items.filter((item) => item.status === 'Submitted').length,
    approved: items.filter((item) => item.status === 'Approved').length,
  }

  function openRequest() {
    if (typesQuery.isError) {
      toast('No se pudieron cargar los tipos documentales. Reintentá antes de solicitar un documento.', 'error')
      return
    }
    if (typesQuery.isLoading) {
      toast('Los tipos documentales todavía se están cargando.', 'error')
      return
    }
    if (types.length === 0) {
      toast('No hay tipos documentales configurados para esta institución.', 'error')
      return
    }
    setRequestForm(EMPTY_REQUEST)
    setMemberQuery('')
    setRequestOpen(true)
  }

  async function createRequest() {
    if (!requestForm.studentId) {
      toast('Seleccioná un socio.', 'error')
      return
    }
    if (!requestForm.documentTypeId) {
      toast('Seleccioná un tipo documental.', 'error')
      return
    }

    setSaving(true)
    try {
      await apiService.post(`/api/admin/${slug}/document-requests`, {
        documentTypeId: requestForm.documentTypeId,
        scope: 1,
        studentId: requestForm.studentId,
        note: requestForm.note.trim() || undefined,
        isMandatory: requestForm.isMandatory,
        dueDateUtc: requestForm.dueDateUtc ? new Date(`${requestForm.dueDateUtc}T23:59:59`).toISOString() : undefined,
        expirationDateUtc: requestForm.expirationDateUtc ? new Date(`${requestForm.expirationDateUtc}T00:00:00`).toISOString() : undefined,
      })
      toast('Documento solicitado al socio.')
      setRequestOpen(false)
      await documentsQuery.refetch()
    } catch (error) {
      toast(getApiError(error) || 'No se pudo crear la solicitud.', 'error')
    } finally {
      setSaving(false)
    }
  }

  function openReview(item: AdminDocumentItem, action: 'approve' | 'reject') {
    setReviewTarget(item)
    setReviewAction(action)
    setReviewNote('')
    setExpirationDate('')
  }

  async function submitReview() {
    if (!reviewTarget) return
    if (reviewAction === 'reject' && !reviewNote.trim()) {
      toast('Indicá el motivo del rechazo.', 'error')
      return
    }

    setReviewSaving(true)
    try {
      const url = `/api/admin/${slug}/student-files/assignments/${reviewTarget.assignmentId}/${reviewAction}`
      await apiService.post(url, {
        reviewNote: reviewNote.trim() || undefined,
        expirationDateUtc: expirationDate
          ? new Date(`${expirationDate}T00:00:00`).toISOString()
          : undefined,
      })
      toast(reviewAction === 'approve' ? 'Documento aprobado.' : 'Documento rechazado.')
      setReviewTarget(null)
      await documentsQuery.refetch()
    } catch (error) {
      toast(getApiError(error) || 'No se pudo revisar el documento.', 'error')
    } finally {
      setReviewSaving(false)
    }
  }

  async function viewFile(item: AdminDocumentItem) {
    if (!item.fileId) {
      toast('El documento no tiene un archivo actual.', 'error')
      return
    }

    try {
      const data = await apiService.get<{ url: string }>(
        `/api/admin/${slug}/student-files/files/${item.fileId}/view`,
      )
      if (data.url) window.open(data.url, '_blank', 'noopener,noreferrer')
    } catch (error) {
      toast(getApiError(error) || 'No se pudo abrir el archivo.', 'error')
    }
  }

  return (
    <div className="flex flex-col gap-4 sm:gap-5">
      <FitnessPageHeader
        title="Documentación de socios"
        description="Solicitá, revisá y aprobá documentación con el mismo flujo de Deportiva. Los tipos documentales son configurados por SuperAdmin."
        actions={
          <Button
            className="h-10 bg-blue-600 text-white hover:bg-blue-500"
            onClick={openRequest}
            disabled={typesQuery.isLoading || typesQuery.isError}
          >
            <FilePlus2 className="h-4 w-4" /> Solicitar documento
          </Button>
        }
      />

      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-3.5">
        <FitnessKpiCard icon={<Clock className="h-5 w-5" />} tone="amber" value={documentsLoaded ? summary.pending : '—'} label="Pendientes" hint={documentsLoaded ? 'Página actual' : undefined} />
        <FitnessKpiCard icon={<FileText className="h-5 w-5" />} tone="blue" value={documentsLoaded ? summary.submitted : '—'} label="Presentados" hint={documentsLoaded ? 'Página actual' : undefined} />
        <FitnessKpiCard icon={<CheckCircle2 className="h-5 w-5" />} tone="green" value={documentsLoaded ? summary.approved : '—'} label="Aprobados" hint={documentsLoaded ? 'Página actual' : undefined} />
      </div>

      {typesQuery.isError && (
        <Card className="flex flex-col gap-3 border-amber-200 bg-amber-50 text-sm text-amber-800 dark:border-amber-900 dark:bg-amber-950/30 dark:text-amber-300 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="font-semibold">{typesErrorTitle}</p>
            <p className="mt-0.5 text-xs">{typesErrorDescription}</p>
          </div>
          {canRetryTypes && (
            <Button size="sm" variant="outline" onClick={() => typesQuery.refetch()}>
              Reintentar
            </Button>
          )}
        </Card>
      )}

      <Card className="p-4 sm:p-5">
        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
          <div className="relative min-w-0 sm:flex-1">
            <Input
              value={search}
              onChange={(event) => { setSearch(event.target.value); setPage(1) }}
              placeholder="Buscar socio o tipo documental..."
            />
          </div>
          <div className="sm:w-48">
            <Select value={documentTypeId} onChange={(event) => { setDocumentTypeId(event.target.value); setPage(1) }}>
              <option value="">Todos los tipos</option>
              {types.map((type) => (
                <option key={type.id} value={type.id}>{type.name}</option>
              ))}
            </Select>
          </div>
          <div className="sm:w-44">
            <Select value={status} onChange={(event) => { setStatus(event.target.value); setPage(1) }}>
              <option value="">Todos los estados</option>
              <option value="Pending">Pendiente</option>
              <option value="Submitted">Presentado</option>
              <option value="Approved">Aprobado</option>
              <option value="Rejected">Rechazado</option>
              <option value="Expired">Vencido</option>
            </Select>
          </div>
        </div>
      </Card>

      <Card className="overflow-hidden p-0">
        {documentsQuery.isLoading ? (
          <div className="flex justify-center py-12"><Spinner className="h-7 w-7" /></div>
        ) : documentsQuery.isError ? (
          <div className="flex flex-col items-center gap-3 px-6 py-12 text-center">
            <p className="text-sm font-semibold text-red-600 dark:text-red-400">{documentsErrorTitle}</p>
            <p className="max-w-md text-xs text-slate-500 dark:text-slate-400">{documentsErrorDescription}</p>
            {canRetryDocuments && (
              <Button size="sm" variant="outline" onClick={() => documentsQuery.refetch()}>
                Reintentar
              </Button>
            )}
          </div>
        ) : items.length === 0 ? (
          <EmptyState
            icon={<FileText className="h-10 w-10 text-slate-400" />}
            title="Sin documentos"
            description="No hay documentación para los filtros seleccionados."
          />
        ) : (
          <div className="overflow-auto">
            <table className="w-full min-w-[820px] text-left text-sm">
              <thead className="border-b border-slate-200 text-left text-[11px] font-semibold uppercase tracking-[0.4px] text-slate-400 dark:border-slate-800 dark:text-slate-400">
                <tr>
                  <th className="px-3 py-3 font-semibold">Socio</th>
                  <th className="px-3 py-3 font-semibold">Tipo</th>
                  <th className="px-3 py-3 text-center font-semibold">Estado</th>
                  <th className="px-3 py-3 font-semibold">Solicitado</th>
                  <th className="px-3 py-3 font-semibold">Presentado</th>
                  <th className="px-3 py-3 font-semibold">Vencimiento</th>
                  <th className="px-3 py-3 text-right font-semibold">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {items.map((item) => (
                  <tr key={`${item.assignmentId}-${item.version ?? ''}-${item.fileId ?? ''}`} className="transition-colors duration-150 hover:bg-slate-50 dark:hover:bg-slate-800/40">
                    <td className="px-3 py-2.5 align-top">
                      <span className="block font-semibold text-slate-800 dark:text-slate-100">{item.studentName}</span>
                      <span className="block text-xs text-slate-400">{item.dni ?? ''}</span>
                    </td>
                    <td className="px-3 py-2.5 align-top">
                      {item.documentTypeName}
                      {item.isHistorical && <span className="ml-2 text-[10px] uppercase text-slate-400">Histórico</span>}
                    </td>
                    <td className="px-3 py-2.5 align-top text-center">
                      <Badge variant={statusVariant(item.status)}>{statusLabel(item.status)}</Badge>
                    </td>
                    <td className="px-3 py-2.5 align-top text-xs text-slate-500 dark:text-slate-400">{item.dueDateUtc ? localDateLabel(item.dueDateUtc.slice(0, 10)) : '—'}</td>
                    <td className="px-3 py-2.5 align-top text-xs text-slate-500 dark:text-slate-400">{item.submittedAtUtc ? dateTimeLabel(item.submittedAtUtc) : '—'}</td>
                    <td className="px-3 py-2.5 align-top text-xs text-slate-500 dark:text-slate-400">{item.expirationDateUtc ? localDateLabel(item.expirationDateUtc.slice(0, 10)) : '—'}</td>
                    <td className="px-3 py-2.5 align-top">
                      <div className="flex justify-end gap-1">
                        {item.fileId && (
                          <Button variant="ghost" size="sm" onClick={() => viewFile(item)} aria-label="Ver documento">
                            <Eye className="h-4 w-4" />
                          </Button>
                        )}
                        {item.status === 'Submitted' && !item.isHistorical && (
                          <>
                            <Button variant="ghost" size="sm" onClick={() => openReview(item, 'approve')} aria-label="Aprobar">
                              <FileCheck2 className="h-4 w-4 text-emerald-600" />
                            </Button>
                            <Button variant="ghost" size="sm" onClick={() => openReview(item, 'reject')} aria-label="Rechazar">
                              <FileX2 className="h-4 w-4 text-rose-600" />
                            </Button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {documents && documents.totalCount > 0 && (
          <div className="border-t border-slate-200 px-4 py-3 dark:border-slate-800">
            <Pagination
              page={page}
              pageSize={documents.pageSize ?? 20}
              totalCount={documents.totalCount}
              onPageChange={setPage}
              showPageNumbers
            />
          </div>
        )}
      </Card>

      <Modal open={requestOpen} onClose={() => setRequestOpen(false)} title="Solicitar documentación" className="sm:max-w-xl">
        <div className="space-y-4 px-5 py-5 sm:px-6">
          <label className="space-y-1">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">Buscar socio</span>
            <Input
              value={memberQuery}
              onChange={(event) => {
                setMemberQuery(event.target.value)
                setRequestForm((current) => ({ ...current, studentId: '' }))
              }}
              placeholder="Nombre, DNI o email..."
            />
          </label>

          {memberQuery.trim().length >= 2 && !requestForm.studentId && (
            <div className="max-h-48 divide-y divide-slate-100 overflow-auto rounded-xl border border-slate-200 dark:divide-slate-800 dark:border-slate-700">
              {membersQuery.isLoading ? (
                <div className="flex justify-center p-4"><Spinner /></div>
              ) : members.length === 0 ? (
                <p className="p-3 text-sm text-slate-500">Sin resultados.</p>
              ) : members.map((member) => (
                <button
                  key={member.userId}
                  type="button"
                  className="flex w-full items-center justify-between px-3 py-2 text-left hover:bg-slate-50 dark:hover:bg-slate-800/60"
                  onClick={() => setRequestForm((current) => ({ ...current, studentId: member.userId }))}
                >
                  <span>
                    <span className="block text-sm font-semibold">{member.fullName}</span>
                    <span className="block text-xs text-slate-400">{member.dni ?? member.email ?? ''}</span>
                  </span>
                  <Badge variant={member.isLinked ? 'success' : 'default'}>
                    {member.isLinked ? 'Socio' : 'Persona'}
                  </Badge>
                </button>
              ))}
            </div>
          )}

          <label className="space-y-1">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">Tipo documental</span>
            <Select
              value={requestForm.documentTypeId}
              onChange={(event) => setRequestForm((current) => ({ ...current, documentTypeId: event.target.value }))}
            >
              <option value="">Seleccioná</option>
              {types.filter((type) => type.isActive).map((type) => (
                <option key={type.id} value={type.id}>{type.name}</option>
              ))}
            </Select>
          </label>

          <label className="space-y-1">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">Nota</span>
            <Input
              value={requestForm.note}
              onChange={(event) => setRequestForm((current) => ({ ...current, note: event.target.value }))}
              placeholder="Indicaciones para el socio"
            />
          </label>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1">
              <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">Fecha límite</span>
              <DatePicker
                value={requestForm.dueDateUtc}
                onChange={(value) => setRequestForm((current) => ({ ...current, dueDateUtc: value }))}
                placeholder="Sin fecha límite"
              />
            </div>
            {selectedType?.hasExpiration && (
              <div className="space-y-1">
                <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">Vencimiento</span>
                <DatePicker
                  value={requestForm.expirationDateUtc}
                  onChange={(value) => setRequestForm((current) => ({ ...current, expirationDateUtc: value }))}
                  placeholder="Sin vencimiento"
                />
              </div>
            )}
          </div>

          <div className="flex items-center justify-between gap-4 rounded-xl border border-slate-200 px-3 py-2.5 dark:border-slate-700">
            <span className="text-sm font-semibold text-slate-800 dark:text-slate-100">Documento obligatorio</span>
            <Switch
              checked={requestForm.isMandatory}
              onCheckedChange={(checked) => setRequestForm((current) => ({ ...current, isMandatory: checked }))}
            />
          </div>

          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setRequestOpen(false)}>Cancelar</Button>
            <Button onClick={createRequest} loading={saving}>Solicitar</Button>
          </div>
        </div>
      </Modal>

      <Modal
        open={!!reviewTarget}
        onClose={() => setReviewTarget(null)}
        title={reviewAction === 'approve' ? 'Aprobar documento' : 'Rechazar documento'}
        className="sm:max-w-lg"
      >
        <div className="space-y-4 px-5 py-5 sm:px-6">
          <p className="text-sm text-slate-500">
            {reviewTarget?.studentName} · {reviewTarget?.documentTypeName}
          </p>
          {reviewAction === 'approve' && (
            <div className="space-y-1">
              <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">Fecha de vencimiento (si corresponde)</span>
              <DatePicker value={expirationDate} onChange={setExpirationDate} placeholder="Sin vencimiento" />
            </div>
          )}
          <label className="space-y-1">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              {reviewAction === 'reject' ? 'Motivo del rechazo' : 'Observación (opcional)'}
            </span>
            <Input value={reviewNote} onChange={(event) => setReviewNote(event.target.value)} />
          </label>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setReviewTarget(null)}>Cancelar</Button>
            <Button onClick={submitReview} loading={reviewSaving}>
              {reviewAction === 'approve' ? 'Aprobar' : 'Rechazar'}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  )
}
