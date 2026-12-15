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

export function StudentsTab({ companies }: { companies: Company[] }) {
  const toast = useToast()
  const qc = useQueryClient()

  const [companyFilter, setCompanyFilter] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [editStudent, setEditStudent] = useState<Admin | null>(null)
  const [editForm, setEditForm] = useState({ firstName: '', lastName: '', email: '' })
  const [pwStudent, setPwStudent] = useState<Admin | null>(null)
  const [pwNew, setPwNew] = useState('')
  const [pwConfirm, setPwConfirm] = useState('')
  const [toggleTarget, setToggleTarget] = useState<Admin | null>(null)
  const [massCompanyId, setMassCompanyId] = useState('')
  const [massAction, setMassAction] = useState<'activate' | 'deactivate' | null>(null)
  const [activeJobId, setActiveJobId] = useState<string | null>(null)
  const [deleteStudent, setDeleteStudent] = useState<Admin | null>(null)
  const [deleteCompanyId, setDeleteCompanyId] = useState('')

  const PAGE_SIZE = 20
  const { data: studentsPage, isLoading } = useQuery({
    queryKey: ['superadmin-students', companyFilter, statusFilter, search, page],
    queryFn: () => {
      const params = new URLSearchParams({ page: String(page), pageSize: String(PAGE_SIZE) })
      if (companyFilter) params.set('companyId', companyFilter)
      if (statusFilter) params.set('isActive', statusFilter)
      if (search.trim()) params.set('search', search.trim())
      return apiService.get<StudentListResponse>(`/api/superadmin/students?${params.toString()}`)
    },
  })

  const allStudents = studentsPage?.items ?? []
  const filtered = allStudents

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
          `/api/superadmin/students?page=${currentPage}&pageSize=100&companyId=${encodeURIComponent(massCompanyId)}`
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

  const { data: activeJob } = useQuery({
    queryKey: ['superadmin-bulk-job', activeJobId],
    queryFn: () => apiService.get<{
      id: string; status: string; total: number; processed: number; succeeded: number; failed: number; lastError?: string | null
    }>(`/api/superadmin/bulk-jobs/${activeJobId}`),
    enabled: !!activeJobId,
    refetchInterval: (query) => {
      const status = query.state.data?.status
      return status && ['Completed', 'PartiallyFailed', 'Failed'].includes(status) ? false : 2000
    },
  })

  useEffect(() => {
    if (!activeJob || !activeJobId || !['Completed', 'PartiallyFailed', 'Failed'].includes(activeJob.status)) return
    qc.invalidateQueries({ queryKey: ['superadmin-students'] })
    const timeout = window.setTimeout(() => setActiveJobId(null), 4000)
    return () => window.clearTimeout(timeout)
  }, [activeJob, activeJobId, qc])

  const deleteMutation = useMutation({
    mutationFn: () => apiService.del(`/api/superadmin/students/${deleteStudent!.id}/companies/${deleteCompanyId}`),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['superadmin-students'] })
      setDeleteStudent(null)
      setDeleteCompanyId('')
      toast('Alumno eliminado.')
    },
    onError: (err) => toast(getApiError(err) || 'No se pudo eliminar el alumno.', 'error'),
  })

  function openDelete(student: Admin) {
    setDeleteStudent(student)
    setDeleteCompanyId(student.companies?.[0]?.companyId ?? '')
  }

  if (isLoading) return <Card><TableSkeleton rows={6} /></Card>

  return (
    <Card className="p-5 space-y-4">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <h2 className="text-sm font-bold">Alumnos ({filtered.length})</h2>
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
            <div className="flex gap-1">
              <Button size="sm" variant="outline" onClick={() => { setMassCompanyId(companyFilter); setMassAction('activate') }} className="text-emerald-600">Activar todos</Button>
              <Button size="sm" variant="outline" onClick={() => { setMassCompanyId(companyFilter); setMassAction('deactivate') }} className="text-red-500">Desactivar todos</Button>
            </div>
          )}
        </div>
      </div>
      {filtered.length === 0 ? (
        <p className="py-8 text-center text-sm text-slate-400">{companyFilter || search ? 'Sin alumnos para los filtros seleccionados.' : 'Sin alumnos registrados.'}</p>
      ) : (
        <div className="space-y-2">
          {filtered.map((s) => (
            <div key={s.id} className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 p-3 dark:border-slate-700">
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold">{s.firstName} {s.lastName}</p>
                <p className="text-xs text-slate-400">{s.email}{s.companies && s.companies.length > 0 ? ` · ${s.companies.map((c) => c.companyName).join(', ')}` : ''}</p>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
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

      {activeJob && (
        <JobProgressCard
          status={activeJob.status}
          total={activeJob.total}
          processed={activeJob.processed}
          succeeded={activeJob.succeeded}
          failed={activeJob.failed}
          lastError={activeJob.lastError}
        />
      )}

      {(studentsPage?.total ?? 0) > PAGE_SIZE && (
        <Pagination page={page} pageSize={PAGE_SIZE} totalCount={studentsPage?.total ?? 0} onPageChange={setPage} loading={isLoading} />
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
          onClose={() => { if (!deleteMutation.isPending) setDeleteStudent(null) }}
          title="Eliminar alumno"
          description="Se eliminará definitivamente al alumno junto con sus cuotas, pagos, documentos, fotos de perfil y datos asociados."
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
            <div className="flex justify-end gap-3">
              <Button variant="outline" onClick={() => setDeleteStudent(null)} disabled={deleteMutation.isPending}>Cancelar</Button>
              <Button
                variant="danger"
                loading={deleteMutation.isPending}
                disabled={!deleteCompanyId}
                onClick={() => deleteMutation.mutate()}
                className="bg-red-600 text-white hover:bg-red-700"
              >
                Eliminar
              </Button>
            </div>
          </div>
        </Modal>
      )}

      <ConfirmModal open={!!massAction} onClose={() => setMassAction(null)}
        title={massAction === 'activate' ? 'Activar alumnos' : 'Desactivar alumnos'}
        message={`¿${massAction === 'activate' ? 'Activar' : 'Desactivar'} todos los alumnos de ${companies.find((c) => c.id === massCompanyId)?.name ?? 'esta empresa'}?`}
        confirmText={massAction === 'activate' ? 'Activar todos' : 'Desactivar todos'} variant="danger"
        loading={massMutation.isPending}
        onConfirm={() => massMutation.mutate()} />
    </Card>
  )
}
