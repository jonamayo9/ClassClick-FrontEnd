import { useEffect, useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useToast } from '@/components/ui/toast'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select } from '@/components/ui/select'
import { TableSkeleton } from '@/components/ui/skeleton'
import { Modal } from '@/components/ui/modal'
import { Pagination } from '@/components/ui/pagination'
import { ConfirmModal } from '@/components/ui/confirm-modal'
import { JobProgressCard } from '@/components/ui/job-progress-card'
import { apiService, getApiError } from '@/lib/api'

interface Admin { id: string; email: string; firstName: string; lastName: string; isActive: boolean; companies?: { companyId: string; companyName?: string }[] }
interface Company { id: string; name: string; slug?: string }
interface StudentListResponse { items: Admin[]; total: number; page: number; pageSize: number }

const PAGE_SIZE_OPTIONS = [20, 50, 100, 200] as const
const ACTIVE_JOB_STORAGE_KEY = 'classclick.superadmin.students.activeJobId'
const PAGE_SIZE_STORAGE_KEY = 'classclick.superadmin.students.pageSize'

function readStoredPageSize(): number {
  try {
    const stored = Number(window.localStorage.getItem(PAGE_SIZE_STORAGE_KEY))
    if ((PAGE_SIZE_OPTIONS as readonly number[]).includes(stored)) return stored
  } catch {
    // Sin almacenamiento disponible: usar valor por defecto.
  }
  return 20
}

export function StudentsTab({ companies }: { companies: Company[] }) {
  const toast = useToast()
  const qc = useQueryClient()

  const [companyFilter, setCompanyFilter] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(readStoredPageSize)
  const [editStudent, setEditStudent] = useState<Admin | null>(null)
  const [editForm, setEditForm] = useState({ firstName: '', lastName: '', email: '' })
  const [pwStudent, setPwStudent] = useState<Admin | null>(null)
  const [pwNew, setPwNew] = useState('')
  const [pwConfirm, setPwConfirm] = useState('')
  const [toggleTarget, setToggleTarget] = useState<Admin | null>(null)
  const [massCompanyId, setMassCompanyId] = useState('')
  const [massAction, setMassAction] = useState<'activate' | 'deactivate' | null>(null)
  const [activeJobId, setActiveJobId] = useState<string | null>(() => {
    try {
      return window.localStorage.getItem(ACTIVE_JOB_STORAGE_KEY)
    } catch {
      return null
    }
  })
  const [deleteStudent, setDeleteStudent] = useState<Admin | null>(null)
  const [deleteCompanyId, setDeleteCompanyId] = useState('')
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set())
  const [bulkDeleteOpen, setBulkDeleteOpen] = useState(false)

  useEffect(() => {
    try {
      if (activeJobId) window.localStorage.setItem(ACTIVE_JOB_STORAGE_KEY, activeJobId)
      else window.localStorage.removeItem(ACTIVE_JOB_STORAGE_KEY)
    } catch {
      // Sin persistencia local disponible.
    }
  }, [activeJobId])

  useEffect(() => {
    try {
      window.localStorage.setItem(PAGE_SIZE_STORAGE_KEY, String(pageSize))
    } catch {
      // Sin persistencia local disponible.
    }
  }, [pageSize])

  const { data: studentsPage, isLoading } = useQuery({
    queryKey: ['superadmin-students', companyFilter, statusFilter, search, page, pageSize],
    queryFn: () => {
      const params = new URLSearchParams({ page: String(page), pageSize: String(pageSize) })
      if (companyFilter) params.set('companyId', companyFilter)
      if (statusFilter) params.set('isActive', statusFilter)
      if (search.trim()) params.set('search', search.trim())
      return apiService.get<StudentListResponse>(`/api/superadmin/students?${params.toString()}`)
    },
  })

  useEffect(() => {
    if (!studentsPage) return
    const maxPage = Math.max(1, Math.ceil(studentsPage.total / pageSize))
    if (page > maxPage) setPage(maxPage)
  }, [studentsPage, page, pageSize])

  const allStudents = studentsPage?.items ?? []
  const filtered = allStudents
  const selectedStudents = allStudents.filter((student) => selectedIds.has(student.id))
  const allPageSelected = allStudents.length > 0 && allStudents.every((student) => selectedIds.has(student.id))
  const bulkDeleteCompanyId = companyFilter || (
    selectedStudents.length > 0 && selectedStudents.every((student) => (student.companies?.length ?? 0) === 1)
      ? (() => {
          const ids = new Set(selectedStudents.map((student) => student.companies![0].companyId))
          return ids.size === 1 ? [...ids][0] : ''
        })()
      : ''
  )

  useEffect(() => {
    setSelectedIds(new Set())
  }, [companyFilter, statusFilter, search, page, pageSize])

  const updateMutation = useMutation({
    mutationFn: () => apiService.put(`/api/superadmin/admins/${editStudent!.id}`, { firstName: editForm.firstName, lastName: editForm.lastName, email: editForm.email, isActive: editStudent!.isActive }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['superadmin-students'] }); setEditStudent(null); toast('Alumno actualizado.') },
    onError: () => toast('Error al actualizar.', 'error'),
  })

  const toggleMutation = useMutation({
    mutationFn: ({ id, isActive }: { id: string; isActive: boolean }) => apiService.post(`/api/superadmin/admins/${id}/status`, { isActive }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['superadmin-students'] }); setToggleTarget(null); toast('Estado actualizado.') },
    onError: () => toast('Error al cambiar estado.', 'error'),
  })

  const pwMutation = useMutation({
    mutationFn: () => apiService.post(`/api/superadmin/admins/${pwStudent!.id}/password`, { password: pwNew }),
    onSuccess: () => { setPwStudent(null); setPwNew(''); setPwConfirm(''); toast('Contraseña actualizada.') },
    onError: () => toast('Error al cambiar contraseña.', 'error'),
  })

  const massMutation = useMutation({
    mutationFn: async () => {
      const active = massAction === 'activate'
      const ids: string[] = []
      let currentPage = 1
      while (true) {
        const res = await apiService.get<StudentListResponse>(
          `/api/superadmin/students?page=${currentPage}&pageSize=200&companyId=${encodeURIComponent(massCompanyId)}`
        )
        ids.push(...res.items.map((s) => s.id))
        if (ids.length >= res.total || res.items.length === 0) break
        currentPage++
      }
      if (ids.length === 0) return null
      return apiService.post<{ id: string }>('/api/superadmin/bulk-jobs/students/status', {
        userIds: ids,
        isActive: active,
        companyId: massCompanyId,
        idempotencyKey: `${massCompanyId}:${active}:${Date.now()}`,
      })
    },
    onSuccess: (job) => {
      setMassAction(null)
      if (job?.id) {
        setActiveJobId(job.id)
        toast('Job masivo iniciado. Podés seguir el progreso acá mismo.')
      }
    },
    onError: () => toast('Error al iniciar la operación masiva.', 'error'),
  })

  const { data: activeJob, isError: activeJobIsError } = useQuery({
    queryKey: ['superadmin-bulk-job', activeJobId],
    queryFn: () => apiService.get<{
      id: string
      type?: string
      status: string
      total: number
      processed: number
      succeeded: number
      failed: number
      lastError?: string | null
      stage?: string | null
      detail?: string | null
      stageProcessed?: number
      stageTotal?: number
    }>(`/api/superadmin/bulk-jobs/${activeJobId}`),
    enabled: !!activeJobId,
    retry: false,
    refetchInterval: (query) => {
      const status = query.state.data?.status
      return status && ['Completed', 'PartiallyFailed', 'Failed'].includes(status) ? false : 2000
    },
  })

  useEffect(() => {
    if (activeJobIsError) setActiveJobId(null)
  }, [activeJobIsError])

  useEffect(() => {
    if (!activeJob || !activeJobId || !['Completed', 'PartiallyFailed', 'Failed'].includes(activeJob.status)) return
    qc.invalidateQueries({ queryKey: ['superadmin-students'] })
    const timeout = window.setTimeout(() => setActiveJobId(null), 5000)
    return () => window.clearTimeout(timeout)
  }, [activeJob, activeJobId, qc])

  const deleteJobMutation = useMutation({
    mutationFn: (items: { userId: string; companyId: string }[]) =>
      apiService.post<{ id: string }>('/api/superadmin/bulk-jobs/students/delete', {
        items,
        // Clave corta (< 128 chars): incluir todos los IDs supera el límite de la columna.
        idempotencyKey: `del:${items[0]?.companyId ?? 'x'}:${items.length}:${Date.now()}:${Math.random().toString(36).slice(2, 10)}`,
      }),
    onSuccess: (job) => {
      setDeleteStudent(null)
      setDeleteCompanyId('')
      setBulkDeleteOpen(false)
      setSelectedIds(new Set())
      if (job?.id) {
        setActiveJobId(job.id)
        toast('Eliminación iniciada en segundo plano. El proceso continúa aunque refresques la pantalla.')
      }
    },
    onError: (err) => toast(getApiError(err) || 'No se pudo iniciar la eliminación del alumno.', 'error'),
  })

  function openDelete(student: Admin) {
    setDeleteStudent(student)
    setDeleteCompanyId(student.companies?.[0]?.companyId ?? '')
  }

  function toggleSelected(id: string) {
    setSelectedIds((current) => {
      const next = new Set(current)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  function toggleAllPage() {
    setSelectedIds((current) => {
      const next = new Set(current)
      if (allPageSelected) allStudents.forEach((student) => next.delete(student.id))
      else allStudents.forEach((student) => next.add(student.id))
      return next
    })
  }

  function requestBulkDelete() {
    if (selectedStudents.length === 0) return
    if (!bulkDeleteCompanyId) {
      toast('Seleccioná una empresa en el filtro para indicar en qué institución eliminar los alumnos.', 'error')
      return
    }
    setBulkDeleteOpen(true)
  }

  if (isLoading) return <Card><TableSkeleton rows={6} /></Card>

  return (
    <Card className="p-5 space-y-4">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <h2 className="text-sm font-bold">Alumnos ({studentsPage?.total ?? filtered.length})</h2>
        <div className="flex flex-wrap items-center gap-2">
          <Input
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1) }}
            placeholder="Buscar nombre, email o DNI..."
            className="w-56 text-xs"
          />
          <Select value={companyFilter} onChange={(e) => { setCompanyFilter(e.target.value); setPage(1) }} className="text-xs">
            <option value="">Todas las empresas</option>
            {companies.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </Select>
          <Select value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1) }} className="text-xs">
            <option value="">Todos los estados</option>
            <option value="true">Activos</option>
            <option value="false">Inactivos</option>
          </Select>
          {(search || companyFilter || statusFilter) && (
            <Button size="sm" variant="outline" onClick={() => { setSearch(''); setCompanyFilter(''); setStatusFilter(''); setPage(1) }}>Limpiar</Button>
          )}
          <Button
            size="sm"
            variant="outline"
            onClick={async () => {
              const expParams = new URLSearchParams()
              if (companyFilter) expParams.set('companyId', companyFilter)
              if (search.trim()) expParams.set('search', search.trim())
              try {
                const blob = await apiService.getBlob(`/api/superadmin/students/export?${expParams.toString()}`)
                const url = URL.createObjectURL(blob)
                const link = document.createElement('a')
                link.href = url
                link.download = `classclick-alumnos-${new Date().toISOString().slice(0, 10)}.csv`
                document.body.appendChild(link)
                link.click()
                link.remove()
                URL.revokeObjectURL(url)
              } catch {
                toast('Error al exportar alumnos.', 'error')
              }
            }}
          >
            Exportar CSV
          </Button>
          {companyFilter && (
            <div className="flex flex-wrap gap-1">
              <Button size="sm" variant="outline" onClick={() => { setMassCompanyId(companyFilter); setMassAction('activate') }} className="text-emerald-600">Activar todos</Button>
              <Button size="sm" variant="outline" onClick={() => { setMassCompanyId(companyFilter); setMassAction('deactivate') }} className="text-red-500">Desactivar todos</Button>
            </div>
          )}
        </div>
      </div>

      {activeJob && (
        <JobProgressCard
          title={activeJob.type === 'student_bulk_delete' ? 'Eliminación masiva de alumnos' : 'Actualización masiva de alumnos'}
          status={activeJob.status}
          total={activeJob.total}
          processed={activeJob.processed}
          succeeded={activeJob.succeeded}
          failed={activeJob.failed}
          lastError={activeJob.lastError}
          stage={activeJob.stage}
          detail={activeJob.detail}
          stageProcessed={activeJob.stageProcessed}
          stageTotal={activeJob.stageTotal}
        />
      )}

      {allStudents.length > 0 && (
        <div className="flex flex-col gap-2 rounded-xl border border-slate-200 bg-slate-50/70 p-3 dark:border-slate-700 dark:bg-slate-800/40 sm:flex-row sm:items-center sm:justify-between">
          <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-600 dark:text-slate-300">
            <input
              type="checkbox"
              checked={allPageSelected}
              onChange={toggleAllPage}
              className="h-4 w-4 shrink-0 rounded border-slate-300 accent-slate-800 dark:border-slate-600"
            />
            Seleccionar todos los de esta página
            {selectedStudents.length > 0 && (
              <span className="rounded-full bg-slate-200 px-2 py-0.5 text-[10px] font-bold text-slate-700 dark:bg-slate-700 dark:text-slate-200">
                {selectedStudents.length} seleccionado{selectedStudents.length === 1 ? '' : 's'}
              </span>
            )}
          </label>
          {selectedStudents.length > 0 && (
            <div className="flex flex-wrap items-center gap-2">
              {!bulkDeleteCompanyId && (
                <span className="text-[11px] text-amber-700 dark:text-amber-300">
                  Elegí una empresa en el filtro para eliminar en lote.
                </span>
              )}
              <Button size="sm" variant="outline" onClick={requestBulkDelete} className="border-red-200 text-red-600 hover:bg-red-50 dark:border-red-900/50 dark:text-red-400 dark:hover:bg-red-950/30">
                Eliminar seleccionados ({selectedStudents.length})
              </Button>
            </div>
          )}
        </div>
      )}

      {filtered.length === 0 ? (
        <p className="py-8 text-center text-sm text-slate-400">{companyFilter || search ? 'Sin alumnos para los filtros seleccionados.' : 'Sin alumnos registrados.'}</p>
      ) : (
        <div className="space-y-2">
          {filtered.map((s) => (
            <div key={s.id} className="flex min-w-0 flex-col gap-3 rounded-xl border border-slate-200 p-3 dark:border-slate-700 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex min-w-0 flex-1 items-start gap-3">
                <input
                  type="checkbox"
                  checked={selectedIds.has(s.id)}
                  onChange={() => toggleSelected(s.id)}
                  aria-label={`Seleccionar a ${s.firstName} ${s.lastName}`}
                  className="mt-1 h-4 w-4 shrink-0 rounded border-slate-300 accent-slate-800 dark:border-slate-600"
                />
                <div className="min-w-0 flex-1">
                  <p className="break-words text-sm font-semibold">{s.firstName} {s.lastName}</p>
                  <p className="break-words text-xs text-slate-400">{s.email}{s.companies && s.companies.length > 0 ? ` · ${s.companies.map((c) => c.companyName).join(', ')}` : ''}</p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-1.5 sm:shrink-0 sm:justify-end">
                <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${s.isActive ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-500'}`}>
                  {s.isActive ? 'Activo' : 'Inactivo'}
                </span>
                <Button variant="outline" size="sm" onClick={() => { setEditStudent(s); setEditForm({ firstName: s.firstName, lastName: s.lastName, email: s.email }) }}>Editar</Button>
                <Button variant="outline" size="sm" onClick={() => setPwStudent(s)}>Pass</Button>
                <Button variant="outline" size="sm" onClick={() => setToggleTarget(s)}>
                  {s.isActive ? 'Desactivar' : 'Activar'}
                </Button>
                {s.companies && s.companies.length > 0 && (
                  <Button variant="outline" size="sm" onClick={() => openDelete(s)} className="text-red-600">
                    Eliminar
                  </Button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {studentsPage && (
        <Pagination
          page={page}
          pageSize={pageSize}
          totalCount={studentsPage.total}
          onPageChange={setPage}
          loading={isLoading}
          showPageNumbers
          pageSizeOptions={[...PAGE_SIZE_OPTIONS]}
          onPageSizeChange={(nextPageSize) => {
            setPageSize(nextPageSize)
            setPage(1)
          }}
        />
      )}

      {editStudent && (
        <Modal open={true} onClose={() => setEditStudent(null)} title="Editar alumno" className="sm:max-w-md">
          <div className="px-5 py-4 sm:px-6 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div><label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">Nombre</label><Input value={editForm.firstName} onChange={(e) => setEditForm({ ...editForm, firstName: e.target.value })} /></div>
              <div><label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">Apellido</label><Input value={editForm.lastName} onChange={(e) => setEditForm({ ...editForm, lastName: e.target.value })} /></div>
            </div>
            <div><label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">Email</label><Input value={editForm.email} onChange={(e) => setEditForm({ ...editForm, email: e.target.value })} /></div>
            <div className="flex justify-end gap-3">
              <Button variant="outline" onClick={() => setEditStudent(null)}>Cancelar</Button>
              <Button loading={updateMutation.isPending} onClick={() => updateMutation.mutate()} className="bg-slate-800 text-white hover:bg-slate-700">Guardar</Button>
            </div>
          </div>
        </Modal>
      )}

      {pwStudent && (
        <Modal open={true} onClose={() => { setPwStudent(null); setPwNew(''); setPwConfirm('') }} title="Resetear contraseña" className="sm:max-w-md">
          <div className="px-5 py-4 sm:px-6 space-y-4">
            <p className="text-sm text-slate-500">Nueva contraseña para <strong>{pwStudent.email}</strong></p>
            <Input type="password" value={pwNew} onChange={(e) => setPwNew(e.target.value)} placeholder="Nueva contraseña" />
            <Input type="password" value={pwConfirm} onChange={(e) => setPwConfirm(e.target.value)} placeholder="Confirmar nueva contraseña" />
            {pwConfirm && pwNew !== pwConfirm && <p className="text-xs font-medium text-red-500">Las contraseñas no coinciden.</p>}
            <div className="flex justify-end gap-3">
              <Button variant="outline" onClick={() => { setPwStudent(null); setPwNew(''); setPwConfirm('') }}>Cancelar</Button>
              <Button loading={pwMutation.isPending} disabled={pwNew.length < 8 || pwNew !== pwConfirm} onClick={() => pwMutation.mutate()} className="bg-slate-800 text-white hover:bg-slate-700">Guardar</Button>
            </div>
          </div>
        </Modal>
      )}

      <ConfirmModal open={!!toggleTarget} onClose={() => setToggleTarget(null)}
        title={toggleTarget?.isActive ? 'Desactivar alumno' : 'Activar alumno'}
        message={toggleTarget ? `¿${toggleTarget.isActive ? 'Desactivar' : 'Activar'} a ${toggleTarget.firstName} ${toggleTarget.lastName}?` : ''}
        confirmText={toggleTarget?.isActive ? 'Desactivar' : 'Activar'} variant="danger"
        loading={toggleMutation.isPending}
        onConfirm={() => { if (toggleTarget) toggleMutation.mutate({ id: toggleTarget.id, isActive: !toggleTarget.isActive }) }} />

      {deleteStudent && (
        <Modal
          open={true}
          onClose={() => { if (!deleteJobMutation.isPending) setDeleteStudent(null) }}
          title="Eliminar alumno"
          description="La eliminación se procesa en segundo plano. Se borrarán definitivamente la cuenta/membresía, cuotas, pagos, documentos, foto de perfil y datos asociados."
          className="sm:max-w-lg"
        >
          <div className="space-y-4 px-5 py-4 sm:px-6">
            <p className="text-sm text-slate-600 dark:text-slate-300">
              ¿Eliminar a <strong>{deleteStudent.firstName} {deleteStudent.lastName}</strong>? Esta acción no se puede deshacer.
            </p>
            {(deleteStudent.companies?.length ?? 0) > 1 && (
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">Empresa</label>
                <Select
                  value={deleteCompanyId}
                  onChange={(e) => setDeleteCompanyId(e.target.value)}
                  className="w-full"
                >
                  {(deleteStudent.companies ?? []).map((c) => (
                    <option key={c.companyId} value={c.companyId}>{c.companyName ?? c.companyId}</option>
                  ))}
                </Select>
              </div>
            )}
            <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <Button variant="outline" onClick={() => setDeleteStudent(null)} disabled={deleteJobMutation.isPending}>Cancelar</Button>
              <Button
                variant="danger"
                loading={deleteJobMutation.isPending}
                disabled={!deleteCompanyId}
                onClick={() => {
                  if (!deleteStudent || !deleteCompanyId) return
                  deleteJobMutation.mutate([{ userId: deleteStudent.id, companyId: deleteCompanyId }])
                }}
                className="bg-red-600 text-white hover:bg-red-700"
              >
                Eliminar
              </Button>
            </div>
          </div>
        </Modal>
      )}

      <ConfirmModal
        open={bulkDeleteOpen}
        onClose={() => { if (!deleteJobMutation.isPending) setBulkDeleteOpen(false) }}
        title="Eliminar alumnos seleccionados"
        message={`¿Eliminar definitivamente ${selectedStudents.length} alumno${selectedStudents.length === 1 ? '' : 's'} de ${companies.find((c) => c.id === bulkDeleteCompanyId)?.name ?? 'la empresa seleccionada'}? Se borrarán sus cuotas, pagos, documentos, fotos y datos asociados en una única transacción (todo o nada). Esta acción no se puede deshacer.`}
        confirmText={`Eliminar ${selectedStudents.length}`}
        variant="danger"
        loading={deleteJobMutation.isPending}
        onConfirm={() => {
          if (!bulkDeleteCompanyId) return
          const items = selectedStudents
            .filter((student) => student.companies?.some((company) => company.companyId === bulkDeleteCompanyId))
            .map((student) => ({ userId: student.id, companyId: bulkDeleteCompanyId }))
          if (items.length === 0) {
            toast('No hay alumnos seleccionados en la empresa indicada.', 'error')
            return
          }
          deleteJobMutation.mutate(items)
        }}
      />

      <ConfirmModal open={!!massAction} onClose={() => setMassAction(null)}
        title={massAction === 'activate' ? 'Activar alumnos' : 'Desactivar alumnos'}
        message={`¿${massAction === 'activate' ? 'Activar' : 'Desactivar'} todos los alumnos de ${companies.find((c) => c.id === massCompanyId)?.name ?? 'esta empresa'}?`}
        confirmText={massAction === 'activate' ? 'Activar todos' : 'Desactivar todos'} variant="danger"
        loading={massMutation.isPending}
        onConfirm={() => massMutation.mutate()} />
    </Card>
  )
}
