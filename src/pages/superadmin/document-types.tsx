import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { ToastProvider, useToast } from '@/components/ui/toast'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select } from '@/components/ui/select'
import { TableSkeleton } from '@/components/ui/skeleton'
import { Modal } from '@/components/ui/modal'
import { FilterBar } from '@/components/ui/filter-bar'
import { DataTable, type DataTableColumn } from '@/components/ui/data-table'
import { apiService, getApiError } from '@/lib/api'

interface DocType {
  id: string
  name: string
  description?: string
  isRequired: boolean
  isActive: boolean
  hasExpiration: boolean
  expirationWarningDays?: number
  maxValidityDays?: number
  allowMultipleFiles: boolean
  maxFiles: number
  maxFileSizeMb: number
  allowedExtensions?: string
  allowStudentUploadWithoutRequest: boolean
}
interface Company { id: string; name: string; slug: string }

const DEFAULT_FORM = {
  name: '', description: '', isRequired: false, isActive: true, hasExpiration: false,
  expirationWarningDays: 30, maxValidityDays: '' as string | number, allowMultipleFiles: false,
  maxFiles: 2, maxFileSizeMb: 10, allowedExtensions: '.pdf,.jpg,.jpeg,.png', allowStudentUploadWithoutRequest: false,
}

function DocumentTypesInner() {
  const toast = useToast()
  const qc = useQueryClient()
  const { data: companies = [] } = useQuery({
    queryKey: ['superadmin-companies'],
    queryFn: () => apiService.get<Company[]>('/api/superadmin/companies'),
  })

  const [selectedSlug, setSelectedSlug] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [editId, setEditId] = useState<string | null>(null)
  const [form, setForm] = useState({ ...DEFAULT_FORM })

  const { data: docTypes = [], isLoading, isError, error, refetch } = useQuery({
    queryKey: ['document-types', selectedSlug],
    queryFn: () => apiService.get<DocType[]>(`/api/superadmin/companies/${selectedSlug}/document-types`),
    enabled: !!selectedSlug,
  })

  function resetForm() {
    setForm({ ...DEFAULT_FORM })
    setEditId(null)
  }

  function buildPayload() {
    const mv = form.maxValidityDays
    return { ...form, maxValidityDays: (mv === '' || mv === null || mv === undefined) ? null : Number(mv) }
  }

  const createMutation = useMutation({
    mutationFn: () => apiService.post(`/api/superadmin/companies/${selectedSlug}/document-types`, buildPayload()),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['document-types'] }); setShowForm(false); resetForm(); toast('Tipo documental creado.') },
    onError: (err) => toast(getApiError(err), 'error'),
  })
  const updateMutation = useMutation({
    mutationFn: () => apiService.put(`/api/superadmin/companies/${selectedSlug}/document-types/${editId}`, buildPayload()),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['document-types'] }); setShowForm(false); resetForm(); toast('Tipo documental actualizado.') },
    onError: (err) => toast(getApiError(err), 'error'),
  })
  const deactivateMutation = useMutation({
    mutationFn: (id: string) => apiService.post(`/api/superadmin/companies/${selectedSlug}/document-types/${id}/deactivate`),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['document-types'] }); toast('Tipo documental desactivado.') },
    onError: (err) => toast(getApiError(err), 'error'),
  })

  function openEdit(d: DocType) {
    setEditId(d.id)
    setForm({
      name: d.name,
      description: d.description ?? '',
      isRequired: d.isRequired,
      isActive: d.isActive,
      hasExpiration: d.hasExpiration,
      expirationWarningDays: d.expirationWarningDays ?? 30,
      maxValidityDays: d.maxValidityDays ?? '',
      allowMultipleFiles: d.allowMultipleFiles,
      maxFiles: d.maxFiles,
      maxFileSizeMb: d.maxFileSizeMb,
      allowedExtensions: d.allowedExtensions ?? '.pdf,.jpg,.jpeg,.png',
      allowStudentUploadWithoutRequest: d.allowStudentUploadWithoutRequest,
    })
    setShowForm(true)
  }

  const columns: DataTableColumn<DocType>[] = [
    {
      key: 'name',
      header: 'Nombre',
      render: (d) => (
        <div>
          <p className="font-medium">{d.name}</p>
          {d.description && <p className="text-xs text-slate-400">{d.description}</p>}
        </div>
      ),
    },
    { key: 'required', header: 'Requerido', render: (d) => d.isRequired ? <span className="text-emerald-600">Sí</span> : 'No' },
    { key: 'expiration', header: 'Vencimiento', render: (d) => d.hasExpiration ? `${d.expirationWarningDays}d` : '-' },
    { key: 'multiple', header: 'Multi archivo', render: (d) => d.allowMultipleFiles ? `${d.maxFiles} archivos` : 'No' },
    { key: 'voluntary', header: 'Carga voluntaria', render: (d) => d.allowStudentUploadWithoutRequest ? <span className="text-emerald-600">Sí</span> : 'No' },
    { key: 'size', header: 'Tamaño', render: (d) => `${d.maxFileSizeMb} MB` },
    {
      key: 'status',
      header: 'Estado',
      render: (d) => <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${d.isActive ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-500'}`}>{d.isActive ? 'Activo' : 'Inactivo'}</span>,
    },
    {
      key: 'actions',
      header: '',
      className: 'text-right',
      render: (d) => (
        <div className="flex justify-end gap-1" onClick={(e) => e.stopPropagation()}>
          <Button variant="ghost" size="sm" onClick={() => openEdit(d)}>Editar</Button>
          {d.isActive && <Button variant="ghost" size="sm" className="text-red-500" onClick={() => deactivateMutation.mutate(d.id)}>Desactivar</Button>}
        </div>
      ),
    },
  ]

  return (
    <div className="space-y-5 pb-8">
      <div className="rounded-2xl bg-gradient-to-br from-slate-800 to-slate-900 p-5 text-white sm:p-6">
        <h1 className="text-xl font-black sm:text-2xl">Tipos documentales</h1>
        <p className="mt-1 text-sm text-slate-400">Gestioná los tipos de documentos por empresa</p>
      </div>

      <FilterBar
        actions={selectedSlug ? (
          <Button size="sm" onClick={() => { resetForm(); setShowForm(true) }} className="bg-slate-800 text-white hover:bg-slate-700">Nuevo tipo</Button>
        ) : undefined}
      >
        <label className="min-w-[220px] flex-1 space-y-1 text-xs font-semibold text-slate-500 dark:text-slate-400">
          Empresa
          <Select value={selectedSlug} onChange={(e) => setSelectedSlug(e.target.value)} className="w-full max-w-xs">
            <option value="">Seleccionar empresa</option>
            {companies.map((c) => <option key={c.id} value={c.slug}>{c.name}</option>)}
          </Select>
        </label>
      </FilterBar>

      {!selectedSlug ? (
        <div className="rounded-2xl border border-dashed border-slate-200 bg-white p-8 text-center text-sm text-slate-400 dark:border-slate-700 dark:bg-slate-900">
          Seleccioná una empresa para ver sus tipos documentales.
        </div>
      ) : isLoading ? (
        <div className="rounded-2xl border border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-900"><TableSkeleton rows={4} /></div>
      ) : isError ? (
        <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-700 dark:bg-slate-900">
          <p className="text-sm font-semibold text-red-600">No se pudieron cargar los tipos documentales.</p>
          <p className="text-xs text-slate-500 dark:text-slate-400">{getApiError(error)}</p>
          <Button variant="outline" size="sm" onClick={() => void refetch()}>Reintentar</Button>
        </div>
      ) : (
        <DataTable
          rows={docTypes}
          columns={columns}
          rowKey={(d) => d.id}
          empty="Sin tipos documentales para esta empresa."
          renderMobileCard={(d) => (
            <div className="rounded-xl border border-slate-200 p-3 dark:border-slate-700">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-sm font-semibold">{d.name}</p>
                  {d.description && <p className="text-xs text-slate-400">{d.description}</p>}
                </div>
                <span className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold ${d.isActive ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-500'}`}>{d.isActive ? 'Activo' : 'Inactivo'}</span>
              </div>
              <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">Requerido: {d.isRequired ? 'Sí' : 'No'} · Vencimiento: {d.hasExpiration ? `${d.expirationWarningDays}d` : '-'} · {d.maxFileSizeMb} MB</p>
              <div className="mt-2 flex justify-end gap-1">
                <Button variant="ghost" size="sm" onClick={() => openEdit(d)}>Editar</Button>
                {d.isActive && <Button variant="ghost" size="sm" className="text-red-500" onClick={() => deactivateMutation.mutate(d.id)}>Desactivar</Button>}
              </div>
            </div>
          )}
        />
      )}

      {showForm && (
        <Modal open={true} onClose={() => { setShowForm(false); resetForm() }} title={editId ? 'Editar tipo documental' : 'Nuevo tipo documental'} className="sm:max-w-lg">
          <div className="space-y-4 px-5 py-4 sm:px-6">
            <div><label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">Nombre *</label><Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
            <div><label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">Descripción</label><textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} rows={2} className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white" /></div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-slate-200 px-3 py-2.5 dark:border-slate-700"><input type="checkbox" checked={form.isRequired} onChange={(e) => setForm({ ...form, isRequired: e.target.checked })} /><span className="text-xs font-medium">Requerido</span></label>
              <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-slate-200 px-3 py-2.5 dark:border-slate-700"><input type="checkbox" checked={form.isActive} onChange={(e) => setForm({ ...form, isActive: e.target.checked })} /><span className="text-xs font-medium">Activo</span></label>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-slate-200 px-3 py-2.5 dark:border-slate-700"><input type="checkbox" checked={form.hasExpiration} onChange={(e) => setForm({ ...form, hasExpiration: e.target.checked })} /><span className="text-xs font-medium">Tiene vencimiento</span></label>
              {form.hasExpiration && (
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">Días aviso</label>
                  <Input type="number" min={0} value={form.expirationWarningDays} onChange={(e) => setForm({ ...form, expirationWarningDays: Number(e.target.value) })} />
                </div>
              )}
            </div>
            {form.hasExpiration && (
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">Validez máxima (días)</label>
                <Input type="number" min={1} max={365} value={form.maxValidityDays} placeholder="Sin límite" onChange={(e) => {
                  const v = e.target.value
                  if (v === '') { setForm({ ...form, maxValidityDays: '' }); return }
                  const n = Math.min(365, Math.max(1, Number(v)))
                  setForm({ ...form, maxValidityDays: n })
                }} />
                <p className="mt-0.5 text-[10px] text-slate-400">Cantidad máxima de días entre la carga y el vencimiento. Vacío = sin límite.</p>
              </div>
            )}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-slate-200 px-3 py-2.5 dark:border-slate-700"><input type="checkbox" checked={form.allowMultipleFiles} onChange={(e) => setForm({ ...form, allowMultipleFiles: e.target.checked })} /><span className="text-xs font-medium">Múltiples archivos</span></label>
              {form.allowMultipleFiles && (
                <div><label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">Cantidad máxima</label><Input type="number" min={2} value={form.maxFiles} onChange={(e) => setForm({ ...form, maxFiles: Number(e.target.value) })} /></div>
              )}
            </div>
            <div className="rounded-xl border border-slate-200 p-3 dark:border-slate-700">
              <label className="flex cursor-pointer items-center gap-2">
                <input type="checkbox" checked={form.allowStudentUploadWithoutRequest} onChange={(e) => setForm({ ...form, allowStudentUploadWithoutRequest: e.target.checked })} />
                <span className="text-xs font-medium">Permitir que el alumno suba documentos sin solicitud previa</span>
              </label>
              <p className="mt-1.5 pl-6 text-[10px] leading-relaxed text-slate-500 dark:text-slate-400">Cuando está habilitado, el alumno puede seleccionar este tipo documental y cargar archivos por iniciativa propia. Los documentos requieren revisión administrativa.</p>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div><label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">Tamaño máx. (MB)</label><Input type="number" min={1} value={form.maxFileSizeMb} onChange={(e) => setForm({ ...form, maxFileSizeMb: Number(e.target.value) })} /></div>
              <div><label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">Extensiones</label><Input value={form.allowedExtensions} onChange={(e) => setForm({ ...form, allowedExtensions: e.target.value })} placeholder=".pdf,.jpg,.png" /></div>
            </div>
            <div className="flex justify-end gap-3 pt-2">
              <Button variant="outline" onClick={() => { setShowForm(false); resetForm() }}>Cancelar</Button>
              <Button loading={createMutation.isPending || updateMutation.isPending} disabled={!form.name.trim()} onClick={() => editId ? updateMutation.mutate() : createMutation.mutate()} className="bg-slate-800 text-white hover:bg-slate-700">{editId ? 'Guardar' : 'Crear'}</Button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  )
}

export default function DocumentTypesPage() {
  return <ToastProvider><DocumentTypesInner /></ToastProvider>
}
