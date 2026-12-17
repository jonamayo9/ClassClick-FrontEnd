import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { ToastProvider, useToast } from '@/components/ui/toast'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select } from '@/components/ui/select'
import { TableSkeleton } from '@/components/ui/skeleton'
import { Modal } from '@/components/ui/modal'
import { ConfirmModal } from '@/components/ui/confirm-modal'
import { Tabs } from '@/components/ui/tabs'
import { FilterBar } from '@/components/ui/filter-bar'
import { DataTable, type DataTableColumn } from '@/components/ui/data-table'
import { apiService, getApiError } from '@/lib/api'
import { StudentsTab } from './students-tab'

interface Company { id: string; name: string; slug?: string }
interface Admin {
  id: string; email: string; firstName: string; lastName: string; phone?: string;
  isActive: boolean; isSuperAdmin?: boolean; systemRole?: string;
  companies?: { companyId: string; companyName?: string }[]; createdAtUtc?: string
}

type AdminTab = 'admins' | 'superadmins' | 'students'

function AdminsInner() {
  const toast = useToast()
  const qc = useQueryClient()
  const [tab, setTab] = useState<AdminTab>('admins')
  const [showForm, setShowForm] = useState(false)
  const [editId, setEditId] = useState<string | null>(null)
  const [form, setForm] = useState({ firstName: '', lastName: '', email: '', password: '', isActive: true, isSuperAdmin: false })
  const [selectedCompanies, setSelectedCompanies] = useState<Set<string>>(new Set())
  const [pwModal, setPwModal] = useState<Admin | null>(null)
  const [pwNew, setPwNew] = useState('')
  const [pwConfirm, setPwConfirm] = useState('')
  const [toggleTarget, setToggleTarget] = useState<Admin | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<Admin | null>(null)
  const [companyFilter, setCompanyFilter] = useState('')

  const adminsQuery = useQuery({
    queryKey: ['superadmin-admins'],
    queryFn: () => apiService.get<Admin[]>('/api/superadmin/admins'),
  })
  const superAdminsQuery = useQuery({
    queryKey: ['superadmin-superadmins'],
    queryFn: () => apiService.get<Admin[]>('/api/superadmin/admins?includeSuperAdmins=true'),
  })
  const studentsQuery = useQuery({
    queryKey: ['superadmin-students'],
    queryFn: () => apiService.get<Admin[]>('/api/superadmin/admins?role=Student'),
  })
  const companiesQuery = useQuery({
    queryKey: ['superadmin-company-options'],
    queryFn: () => apiService.get<Company[]>('/api/superadmin/companies/options'),
  })

  // La API devuelve arreglos; normalizamos para que una respuesta inesperada
  // nunca rompa el render ni deje la pantalla en blanco.
  const asList = <T,>(value: unknown): T[] => (Array.isArray(value) ? (value as T[]) : [])
  const admins = asList<Admin>(adminsQuery.data)
  const superAdmins = asList<Admin>(superAdminsQuery.data)
  const students = asList<Admin>(studentsQuery.data)
  const companies = asList<Company>(companiesQuery.data)

  const filteredAdmins = !companyFilter
    ? admins
    : admins.filter((a) => a.companies?.some((c) => c.companyId === companyFilter))

  const assignCompaniesMutation = useMutation({
    mutationFn: ({ adminId, companyIds }: { adminId: string; companyIds: string[] }) =>
      apiService.post(`/api/superadmin/admins/${adminId}/companies`, { companyIds }),
  })
  const removeCompanyMutation = useMutation({
    mutationFn: ({ adminId, companyId }: { adminId: string; companyId: string }) =>
      apiService.del(`/api/superadmin/admins/${adminId}/companies/${companyId}`),
  })
  const createMutation = useMutation({
    mutationFn: () => apiService.post<Admin>('/api/superadmin/admins', form),
    onSuccess: async (createdAdmin) => {
      qc.invalidateQueries({ queryKey: ['superadmin-admins'] })
      qc.invalidateQueries({ queryKey: ['natatorios-general-admin-pending'] })
      qc.invalidateQueries({ queryKey: ['superadmin-superadmins'] })
      if (!form.isSuperAdmin && selectedCompanies.size > 0 && createdAdmin) {
        try {
          await assignCompaniesMutation.mutateAsync({ adminId: createdAdmin.id, companyIds: Array.from(selectedCompanies) })
        } catch {
          toast('Error al asignar empresas. El admin se creó pero sin empresas.', 'error')
        }
      }
      setShowForm(false)
      toast(form.isSuperAdmin ? 'SuperAdmin creado.' : 'Admin creado.')
      resetForm()
    },
    onError: (err) => toast(getApiError(err), 'error'),
  })
  const updateMutation = useMutation({
    mutationFn: () => apiService.put(`/api/superadmin/admins/${editId}`, { firstName: form.firstName, lastName: form.lastName, email: form.email, isActive: form.isActive }),
    onSuccess: async () => {
      qc.invalidateQueries({ queryKey: ['superadmin-admins'] })
      qc.invalidateQueries({ queryKey: ['natatorios-general-admin-pending'] })
      qc.invalidateQueries({ queryKey: ['superadmin-superadmins'] })
      if (editId && !form.isSuperAdmin) {
        const admin = admins.find((a) => a.id === editId)
        const currentIds = new Set((admin?.companies || []).map((c) => c.companyId))
        const toAdd = [...selectedCompanies].filter((id) => !currentIds.has(id))
        const toRemove = [...currentIds].filter((id) => !selectedCompanies.has(id))
        try {
          if (toAdd.length > 0) await assignCompaniesMutation.mutateAsync({ adminId: editId, companyIds: toAdd })
          for (const companyId of toRemove) await removeCompanyMutation.mutateAsync({ adminId: editId, companyId })
        } catch {
          toast('Error al sincronizar empresas.', 'error')
        }
      }
      setShowForm(false)
      resetForm()
      toast('Usuario actualizado.')
    },
    onError: (err) => toast(getApiError(err), 'error'),
  })
  const toggleMutation = useMutation({
    mutationFn: ({ id, isActive }: { id: string; isActive: boolean }) => apiService.post(`/api/superadmin/admins/${id}/status`, { isActive }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['superadmin-admins'] })
      qc.invalidateQueries({ queryKey: ['natatorios-general-admin-pending'] })
      qc.invalidateQueries({ queryKey: ['superadmin-superadmins'] })
      setToggleTarget(null)
      toast('Estado actualizado.')
    },
    onError: (err) => toast(getApiError(err), 'error'),
  })
  const pwMutation = useMutation({
    mutationFn: () => apiService.post(`/api/superadmin/admins/${pwModal!.id}/password`, { password: pwNew }),
    onSuccess: () => { setPwModal(null); setPwNew(''); setPwConfirm(''); toast('Contraseña actualizada.') },
    onError: (err) => toast(getApiError(err), 'error'),
  })
  const deleteMutation = useMutation({
    mutationFn: (adminId: string) => apiService.del(`/api/superadmin/admins/${adminId}`),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['superadmin-admins'] })
      qc.invalidateQueries({ queryKey: ['natatorios-general-admin-pending'] })
      qc.invalidateQueries({ queryKey: ['superadmin-superadmins'] })
      setDeleteTarget(null)
      toast('Administrador eliminado.')
    },
    onError: (err) => toast(getApiError(err) || 'No se pudo eliminar el administrador.', 'error'),
  })

  function resetForm() {
    setForm({ firstName: '', lastName: '', email: '', password: '', isActive: true, isSuperAdmin: false })
    setSelectedCompanies(new Set())
    setEditId(null)
  }

  function openEdit(a: Admin) {
    setEditId(a.id)
    setForm({ firstName: a.firstName, lastName: a.lastName, email: a.email, password: '', isActive: a.isActive, isSuperAdmin: !!a.isSuperAdmin })
    setSelectedCompanies(new Set((a.companies || []).map((c) => c.companyId)))
    setShowForm(true)
  }

  const columns: DataTableColumn<Admin>[] = [
    {
      key: 'user',
      header: 'Usuario',
      render: (a) => (
        <div>
          <p className="font-semibold">{a.firstName} {a.lastName}</p>
          <p className="text-xs text-slate-400">{a.email}</p>
          {a.companies && a.companies.length > 0 && (
            <div className="mt-1 flex flex-wrap gap-1">
              {a.companies.map((c) => (
                <span key={c.companyId} className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-400">
                  {c.companyName || c.companyId.slice(0, 8)}
                </span>
              ))}
            </div>
          )}
        </div>
      ),
    },
    {
      key: 'status',
      header: 'Estado',
      render: (a) => <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${a.isActive ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-500'}`}>{a.isActive ? 'Activo' : 'Inactivo'}</span>,
    },
    {
      key: 'actions',
      header: '',
      className: 'text-right',
      render: (a) => (
        <div className="flex flex-wrap justify-end gap-1.5" onClick={(e) => e.stopPropagation()}>
          <Button variant="outline" size="sm" onClick={() => openEdit(a)}>Editar</Button>
          <Button variant="outline" size="sm" onClick={() => setPwModal(a)}>{a.isSuperAdmin ? 'Contraseña' : 'Pass'}</Button>
          <Button variant="outline" size="sm" onClick={() => setToggleTarget(a)}>{a.isActive ? 'Desactivar' : 'Activar'}</Button>
          {!a.isSuperAdmin && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => setDeleteTarget(a)}
              className="border-red-200 text-red-600 hover:bg-red-50 dark:border-red-900/50 dark:text-red-400 dark:hover:bg-red-950/30"
            >
              Eliminar
            </Button>
          )}
        </div>
      ),
    },
  ]

  if (adminsQuery.isLoading) {
    return (
      <div className="space-y-5 pb-8">
        <div className="rounded-2xl bg-gradient-to-br from-slate-800 to-slate-900 p-5 text-white sm:p-6">
          <h1 className="text-xl font-black sm:text-2xl">Administradores</h1>
        </div>
        <Card><TableSkeleton rows={6} /></Card>
      </div>
    )
  }

  if (adminsQuery.isError) {
    return (
      <div className="space-y-5 pb-8">
        <div className="rounded-2xl bg-gradient-to-br from-slate-800 to-slate-900 p-5 text-white sm:p-6">
          <h1 className="text-xl font-black sm:text-2xl">Administradores</h1>
        </div>
        <Card className="space-y-3 p-6">
          <p className="text-sm font-semibold text-red-600 dark:text-red-400">No se pudieron cargar los administradores.</p>
          <p className="break-words text-xs text-slate-500 dark:text-slate-400">{getApiError(adminsQuery.error)}</p>
          <Button variant="outline" size="sm" onClick={() => void adminsQuery.refetch()}>Reintentar</Button>
        </Card>
      </div>
    )
  }

  const superAdminCount = superAdmins.length
  const studentCount = students.length
  const activeList = tab === 'admins' ? filteredAdmins : superAdmins

  return (
    <div className="space-y-5 pb-8">
      <div className="rounded-2xl bg-gradient-to-br from-slate-800 to-slate-900 p-5 text-white sm:p-6">
        <h1 className="text-xl font-black sm:text-2xl">Administradores</h1>
        <p className="mt-1 text-sm text-slate-400">Gestión de admins del sistema</p>
      </div>

      <Tabs
        ariaLabel="Secciones de usuarios"
        items={[
          { id: 'admins', label: `Admins (${admins.length})` },
          { id: 'superadmins', label: `SuperAdmins (${superAdminCount})` },
          { id: 'students', label: `Alumnos (${studentCount})` },
        ]}
        value={tab}
        onChange={(next) => setTab(next as AdminTab)}
      />

      {tab !== 'students' && (
        <>
          {tab === 'admins' && (
            <FilterBar
              actions={(
                <Button size="sm" onClick={() => { resetForm(); setShowForm(true) }} className="bg-slate-800 text-white hover:bg-slate-700">Nuevo admin</Button>
              )}
            >
              <label className="min-w-[200px] flex-1 space-y-1 text-xs font-semibold text-slate-500 dark:text-slate-400">
                Empresa
                <Select value={companyFilter} onChange={(e) => setCompanyFilter(e.target.value)} className="w-full max-w-xs">
                  <option value="">Todas las empresas</option>
                  {companies.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </Select>
              </label>
            </FilterBar>
          )}

          {tab === 'superadmins' && (
            <div className="flex justify-end">
              <Button size="sm" onClick={() => {
                resetForm()
                setForm((current) => ({ ...current, isSuperAdmin: true }))
                setShowForm(true)
              }} className="bg-slate-800 text-white hover:bg-slate-700">Nuevo SuperAdmin</Button>
            </div>
          )}

          <DataTable
            rows={activeList}
            columns={columns}
            rowKey={(a) => a.id}
            empty={tab === 'admins' ? (companyFilter ? 'Sin admins para esta empresa.' : 'Sin administradores.') : 'Sin superadmins.'}
            renderMobileCard={(a) => (
              <div className="rounded-xl border border-slate-200 p-3 dark:border-slate-700">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold">{a.firstName} {a.lastName}</p>
                    <p className="truncate text-xs text-slate-400">{a.email}</p>
                  </div>
                  <span className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold ${a.isActive ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-500'}`}>{a.isActive ? 'Activo' : 'Inactivo'}</span>
                </div>
                {a.companies && a.companies.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-1">
                    {a.companies.map((c) => <span key={c.companyId} className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] dark:bg-slate-800">{c.companyName || c.companyId.slice(0, 8)}</span>)}
                  </div>
                )}
                <div className="mt-3 flex flex-wrap justify-end gap-1.5">
                  <Button variant="outline" size="sm" onClick={() => openEdit(a)}>Editar</Button>
                  <Button variant="outline" size="sm" onClick={() => setPwModal(a)}>{a.isSuperAdmin ? 'Contraseña' : 'Pass'}</Button>
                  <Button variant="outline" size="sm" onClick={() => setToggleTarget(a)}>{a.isActive ? 'Desactivar' : 'Activar'}</Button>
                  {!a.isSuperAdmin && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setDeleteTarget(a)}
                      className="border-red-200 text-red-600 hover:bg-red-50 dark:border-red-900/50 dark:text-red-400 dark:hover:bg-red-950/30"
                    >
                      Eliminar
                    </Button>
                  )}
                </div>
              </div>
            )}
          />
        </>
      )}

      {tab === 'students' && <StudentsTab companies={companies} />}

      {showForm && (
        <Modal open={true} onClose={() => { setShowForm(false); resetForm() }} title={editId ? `Editar ${form.isSuperAdmin ? 'SuperAdmin' : 'admin'}` : `Nuevo ${form.isSuperAdmin ? 'SuperAdmin' : 'admin'}`} className="sm:max-w-md">
          <div className="space-y-4 px-5 py-4 sm:px-6">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div><label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">Nombre *</label><Input value={form.firstName} onChange={(e) => setForm({ ...form, firstName: e.target.value })} /></div>
              <div><label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">Apellido *</label><Input value={form.lastName} onChange={(e) => setForm({ ...form, lastName: e.target.value })} /></div>
            </div>
            <div><label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">Email *</label><Input value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></div>
            {!editId && <div><label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">Contraseña *</label><Input type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} /></div>}
            {editId && (
              <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-slate-200 px-4 py-3 hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800">
                <input type="checkbox" checked={form.isActive} onChange={(e) => setForm({ ...form, isActive: e.target.checked })} />
                <span className="text-sm font-medium">Admin activo</span>
              </label>
            )}
            {!form.isSuperAdmin && (
              <div>
                <label className="mb-2 block text-xs font-semibold text-slate-600 dark:text-slate-400">Empresas asignadas</label>
                <div className="max-h-40 space-y-1.5 overflow-y-auto rounded-xl border border-slate-200 p-2 dark:border-slate-700">
                  {companies.length === 0 ? (
                    <p className="py-2 text-center text-xs text-slate-400">No hay empresas disponibles.</p>
                  ) : companies.map((c) => (
                    <label key={c.id} className="flex cursor-pointer items-center gap-3 rounded-lg px-3 py-2 hover:bg-slate-50 dark:hover:bg-slate-800">
                      <input type="checkbox" checked={selectedCompanies.has(c.id)} onChange={() => {
                        setSelectedCompanies((prev) => {
                          const next = new Set(prev)
                          if (next.has(c.id)) next.delete(c.id); else next.add(c.id)
                          return next
                        })
                      }} />
                      <span className="text-sm text-slate-700 dark:text-slate-300">{c.name}</span>
                    </label>
                  ))}
                </div>
              </div>
            )}
            <div className="flex justify-end gap-3 pt-2">
              <Button variant="outline" onClick={() => { setShowForm(false); resetForm() }}>Cancelar</Button>
              <Button loading={createMutation.isPending || updateMutation.isPending} onClick={() => { if (editId) updateMutation.mutate(); else createMutation.mutate() }} className="bg-slate-800 text-white hover:bg-slate-700">{editId ? 'Guardar' : `Crear ${form.isSuperAdmin ? 'SuperAdmin' : 'admin'}`}</Button>
            </div>
          </div>
        </Modal>
      )}

      {pwModal && (
        <Modal open={true} onClose={() => { setPwModal(null); setPwNew(''); setPwConfirm('') }} title="Cambiar contraseña" className="sm:max-w-md">
          <div className="space-y-4 px-5 py-4 sm:px-6">
            <p className="text-sm text-slate-500">Nueva contraseña para <strong>{pwModal.email}</strong></p>
            <Input type="password" value={pwNew} onChange={(e) => setPwNew(e.target.value)} placeholder="Nueva contraseña" />
            <Input type="password" value={pwConfirm} onChange={(e) => setPwConfirm(e.target.value)} placeholder="Confirmar nueva contraseña" />
            {pwConfirm && pwNew !== pwConfirm && <p className="text-xs font-medium text-red-500">Las contraseñas no coinciden.</p>}
            <div className="flex justify-end gap-3">
              <Button variant="outline" onClick={() => { setPwModal(null); setPwNew(''); setPwConfirm('') }}>Cancelar</Button>
              <Button loading={pwMutation.isPending} disabled={pwNew.length < 8 || pwNew !== pwConfirm} onClick={() => pwMutation.mutate()} className="bg-slate-800 text-white hover:bg-slate-700">Guardar</Button>
            </div>
          </div>
        </Modal>
      )}

      <ConfirmModal open={!!toggleTarget} onClose={() => setToggleTarget(null)}
        title={toggleTarget?.isActive ? 'Desactivar usuario' : 'Activar usuario'}
        message={toggleTarget ? `${toggleTarget.isActive ? 'Desactivar' : 'Activar'} a ${toggleTarget.firstName} ${toggleTarget.lastName}?` : ''}
        confirmText={toggleTarget?.isActive ? 'Desactivar' : 'Activar'} variant="danger"
        loading={toggleMutation.isPending}
        onConfirm={() => { if (toggleTarget) toggleMutation.mutate({ id: toggleTarget.id, isActive: !toggleTarget.isActive }) }} />

      <ConfirmModal open={!!deleteTarget} onClose={() => { if (!deleteMutation.isPending) setDeleteTarget(null) }}
        title="Eliminar administrador"
        message={deleteTarget
          ? `¿Eliminar definitivamente a ${deleteTarget.firstName} ${deleteTarget.lastName} (${deleteTarget.email})? Se borrarán su cuenta, sus accesos y los datos asociados. Esta acción no se puede deshacer.`
          : ''}
        confirmText="Eliminar administrador" variant="danger"
        loading={deleteMutation.isPending}
        onConfirm={() => { if (deleteTarget) deleteMutation.mutate(deleteTarget.id) }} />
    </div>
  )
}

export default function AdminsPage() {
  return <ToastProvider><AdminsInner /></ToastProvider>
}
