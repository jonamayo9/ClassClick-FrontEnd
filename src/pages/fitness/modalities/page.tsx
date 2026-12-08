import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { apiService, getApiError } from '@/lib/api'
import { useToast } from '@/components/ui/toast'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Select } from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { Spinner } from '@/components/ui/spinner'
import { EmptyState } from '@/components/ui/empty-state'
import { Modal } from '@/components/ui/modal'
import { ConfirmModal } from '@/components/ui/confirm-modal'
import { Badge } from '@/components/ui/badge'
import { FitnessPageHeader } from '../components/page-header'
import { FitnessKpiCard } from '../components/kpi-card'
import { cn } from '@/lib/utils'
import { Dumbbell, Plus, Search, Pencil, Trash2, Power, RotateCcw } from 'lucide-react'

interface Modality {
  id: string
  name: string
  description?: string | null
  isActive: boolean
  sortOrder: number
  plansCount: number
  createdAtUtc: string
  updatedAtUtc: string
}

interface ModalityForm {
  name: string
  description: string
  isActive: boolean
  sortOrder: string
}

const EMPTY_FORM: ModalityForm = {
  name: '',
  description: '',
  isActive: true,
  sortOrder: '0',
}

export function FitnessModalitiesPage() {
  const { companySlug } = useParams<{ companySlug: string }>()
  const slug = companySlug ?? ''
  const toast = useToast()

  const [searchInput, setSearchInput] = useState('')
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<Modality | null>(null)
  const [form, setForm] = useState<ModalityForm>(EMPTY_FORM)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [formError, setFormError] = useState('')
  const [saving, setSaving] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState<Modality | null>(null)
  const [deleting, setDeleting] = useState(false)

  useEffect(() => {
    const timer = window.setTimeout(() => setSearch(searchInput), 300)
    return () => window.clearTimeout(timer)
  }, [searchInput])

  const query = useQuery({
    queryKey: ['fitness-modalities', slug, search, statusFilter],
    queryFn: () => {
      const params = new URLSearchParams()
      if (search) params.set('search', search)
      if (statusFilter) params.set('isActive', statusFilter)
      return apiService.get<Modality[]>(`/api/admin/${slug}/fitness/modalities?${params}`)
    },
    enabled: !!slug,
    placeholderData: (previous) => previous,
  })

  const modalities = query.data ?? []
  const activeCount = modalities.filter((modality) => modality.isActive).length

  function resetForm() {
    setEditing(null)
    setForm(EMPTY_FORM)
    setErrors({})
    setFormError('')
  }

  function openCreate() {
    resetForm()
    setFormOpen(true)
  }

  function openEdit(modality: Modality) {
    setEditing(modality)
    setForm({
      name: modality.name,
      description: modality.description ?? '',
      isActive: modality.isActive,
      sortOrder: String(modality.sortOrder),
    })
    setErrors({})
    setFormError('')
    setFormOpen(true)
  }

  function validate() {
    const next: Record<string, string> = {}
    if (!form.name.trim()) next.name = 'El nombre es obligatorio.'
    if (form.name.trim().length > 150) next.name = 'Máximo 150 caracteres.'
    if (form.description.length > 1000) next.description = 'Máximo 1000 caracteres.'
    setErrors(next)
    return Object.keys(next).length === 0
  }

  async function save() {
    if (!validate()) return

    setSaving(true)
    try {
      const payload = {
        name: form.name.trim(),
        description: form.description.trim() || null,
        isActive: form.isActive,
        sortOrder: Number(form.sortOrder) || 0,
      }

      if (editing) {
        await apiService.put(`/api/admin/${slug}/fitness/modalities/${editing.id}`, payload)
        toast('Modalidad actualizada.')
      } else {
        await apiService.post(`/api/admin/${slug}/fitness/modalities`, payload)
        toast('Modalidad creada.')
      }

      setFormOpen(false)
      resetForm()
      await query.refetch()
    } catch (error) {
      const message = getApiError(error) || 'No se pudo guardar la modalidad.'
      setFormError(message)
      toast(message, 'error')
    } finally {
      setSaving(false)
    }
  }

  async function toggle(modality: Modality) {
    try {
      await apiService.patch(`/api/admin/${slug}/fitness/modalities/${modality.id}/status`, {
        isActive: !modality.isActive,
      })
      toast(modality.isActive ? 'Modalidad desactivada.' : 'Modalidad activada.')
      await query.refetch()
    } catch (error) {
      toast(getApiError(error) || 'No se pudo cambiar el estado.', 'error')
    }
  }

  async function confirmDelete() {
    if (!deleteTarget) return

    setDeleting(true)
    try {
      const result = await apiService.del<{ deactivated?: boolean; plansCount?: number }>(
        `/api/admin/${slug}/fitness/modalities/${deleteTarget.id}`,
      )

      if (result?.deactivated) {
        toast('La modalidad tiene planes asociados y fue desactivada.')
      } else {
        toast('Modalidad eliminada.')
      }

      setDeleteTarget(null)
      await query.refetch()
    } catch (error) {
      toast(getApiError(error) || 'No se pudo eliminar la modalidad.', 'error')
    } finally {
      setDeleting(false)
    }
  }

  return (
    <div className="flex flex-col gap-4 sm:gap-5">
      <FitnessPageHeader
        title="Modalidades"
        description="Actividades que ofrece la institución. Los planes se construyen a partir de estas modalidades."
        actions={
          <Button className="h-10 bg-blue-600 text-white hover:bg-blue-500" onClick={openCreate}>
            <Plus className="h-4 w-4" />
            Nueva modalidad
          </Button>
        }
      />

      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-3.5">
        <FitnessKpiCard icon={<Dumbbell className="h-5 w-5" />} tone="violet" value={modalities.length} label="Total de modalidades" />
        <FitnessKpiCard icon={<Power className="h-5 w-5" />} tone="green" value={activeCount} label="Activas" />
        <FitnessKpiCard icon={<Power className="h-5 w-5" />} tone="amber" value={Math.max(0, modalities.length - activeCount)} label="Inactivas" />
      </div>

      <Card className="p-4 sm:p-5">
        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
          <div className="relative min-w-0 sm:flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <Input
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              placeholder="Buscar modalidad..."
              className="pl-10"
            />
          </div>
          <div className="sm:w-44">
            <Select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}>
              <option value="">Todos los estados</option>
              <option value="true">Activas</option>
              <option value="false">Inactivas</option>
            </Select>
          </div>
          <Button variant="outline" className="h-11 shrink-0" onClick={() => { setSearchInput(''); setSearch(''); setStatusFilter('') }}>
            <RotateCcw className="h-4 w-4" />
            Limpiar
          </Button>
        </div>
      </Card>

      {query.isLoading ? (
        <div className="flex justify-center py-16"><Spinner /></div>
      ) : query.isError ? (
        <Card className="border-red-200 bg-red-50 text-sm text-red-600 dark:border-red-900 dark:bg-red-950/30 dark:text-red-400">
          No se pudieron cargar las modalidades.
        </Card>
      ) : modalities.length === 0 ? (
        <Card>
          <EmptyState
            icon={<Dumbbell className="h-10 w-10 text-slate-400" />}
            title={search || statusFilter ? 'No hay modalidades que coincidan' : 'Todavía no hay modalidades'}
            description={search || statusFilter
              ? 'Probá con otro nombre o cambiá el filtro de estado.'
              : 'Creá la primera modalidad para comenzar a armar los planes.'}
            action={!search && !statusFilter ? { label: 'Crear modalidad', onClick: openCreate } : undefined}
            actionClassName="bg-blue-600 text-white hover:bg-blue-500"
          />
        </Card>
      ) : (
        <Card className="overflow-hidden p-0">
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full min-w-[900px] table-fixed text-left text-sm">
              <colgroup>
                <col className="w-[46%]" />
                <col className="w-[12%]" />
                <col className="w-[10%]" />
                <col className="w-[10%]" />
                <col className="w-[22%]" />
              </colgroup>
              <thead className="border-b border-slate-200 text-left text-[11px] font-semibold uppercase tracking-[0.4px] text-slate-400 dark:border-slate-800 dark:text-slate-400">
                <tr>
                  <th className="px-3 py-3 text-left font-semibold">Modalidad</th>
                  <th className="px-3 py-3 text-center font-semibold">Estado</th>
                  <th className="px-3 py-3 text-center font-semibold">Planes</th>
                  <th className="px-3 py-3 text-center font-semibold">Orden</th>
                  <th className="px-3 py-3 text-right font-semibold">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {modalities.map((modality) => (
                  <tr key={modality.id} className="transition-colors duration-150 hover:bg-slate-50 dark:hover:bg-slate-800/40">
                    <td className="px-3 py-2.5">
                      <p className="truncate font-semibold text-slate-900 dark:text-white">{modality.name}</p>
                      {modality.description && (
                        <p className="mt-0.5 truncate text-xs text-slate-500 dark:text-slate-400">
                          {modality.description}
                        </p>
                      )}
                    </td>
                    <td className="px-3 py-2.5 text-center">
                      <Badge variant={modality.isActive ? 'success' : 'default'}>
                        {modality.isActive ? 'Activa' : 'Inactiva'}
                      </Badge>
                    </td>
                    <td className="px-3 py-2.5 text-center text-slate-600 dark:text-slate-300">{modality.plansCount}</td>
                    <td className="px-3 py-2.5 text-center text-slate-500 dark:text-slate-400">{modality.sortOrder}</td>
                    <td className="px-3 py-2.5">
                      <div className="flex justify-end gap-1">
                        <Button variant="ghost" size="sm" onClick={() => openEdit(modality)} title="Editar">
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button variant="ghost" size="sm" onClick={() => toggle(modality)} title={modality.isActive ? 'Desactivar' : 'Activar'}>
                          <Power className={cn('h-4 w-4', modality.isActive ? 'text-amber-600' : 'text-emerald-600')} />
                        </Button>
                        <Button variant="ghost" size="sm" onClick={() => setDeleteTarget(modality)} title="Eliminar">
                          <Trash2 className="h-4 w-4 text-rose-600" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="divide-y divide-slate-100 md:hidden dark:divide-slate-800">
            {modalities.map((modality) => (
              <div key={modality.id} className="p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-semibold text-slate-900 dark:text-white">{modality.name}</p>
                    {modality.description && (
                      <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{modality.description}</p>
                    )}
                    <div className="mt-2 flex flex-wrap items-start gap-1.5">
                      <Badge variant={modality.isActive ? 'success' : 'default'}>
                        {modality.isActive ? 'Activa' : 'Inactiva'}
                      </Badge>
                      <Badge variant="info">{modality.plansCount} plan(es)</Badge>
                    </div>
                  </div>
                  <div className="flex gap-1">
                    <Button variant="ghost" size="sm" onClick={() => openEdit(modality)}>
                      <Pencil className="h-4 w-4" />
                    </Button>
                    <Button variant="ghost" size="sm" onClick={() => toggle(modality)}>
                      <Power className="h-4 w-4" />
                    </Button>
                    <Button variant="ghost" size="sm" onClick={() => setDeleteTarget(modality)}>
                      <Trash2 className="h-4 w-4 text-rose-600" />
                    </Button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}

      <Modal
        open={formOpen}
        onClose={() => { if (!saving) setFormOpen(false) }}
        title={editing ? 'Editar modalidad' : 'Nueva modalidad'}
        description="La modalidad agrupa actividades y será la base de los planes."
        className="sm:max-w-lg"
      >
        <div className="space-y-4 px-5 py-5 sm:px-6">
          <label className="block">
            <span className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">Nombre *</span>
            <Input
              value={form.name}
              onChange={(event) => setForm((current) => ({ ...current, name: event.target.value }))}
              placeholder="Ej. Musculación"
            />
            {errors.name && <p className="mt-1 text-xs text-red-500">{errors.name}</p>}
          </label>

          <label className="block">
            <span className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">Descripción</span>
            <Textarea
              value={form.description}
              onChange={(event) => setForm((current) => ({ ...current, description: event.target.value }))}
              placeholder="Descripción opcional"
              rows={3}
            />
            {errors.description && <p className="mt-1 text-xs text-red-500">{errors.description}</p>}
          </label>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <label className="block">
              <span className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">Orden</span>
              <Input
                type="number"
                value={form.sortOrder}
                onChange={(event) => setForm((current) => ({ ...current, sortOrder: event.target.value }))}
              />
            </label>
            <div className="flex items-center justify-between rounded-xl border border-slate-200 px-3 py-2.5 dark:border-slate-700">
              <div>
                <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">Activa</p>
                <p className="text-xs text-slate-500 dark:text-slate-400">Disponible para nuevos planes</p>
              </div>
              <Switch
                checked={form.isActive}
                onCheckedChange={(checked) => setForm((current) => ({ ...current, isActive: checked }))}
              />
            </div>
          </div>

          {formError && (
            <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-600 dark:border-red-900 dark:bg-red-950/30 dark:text-red-400">
              {formError}
            </p>
          )}

          <div className="flex items-center justify-end gap-2 border-t border-slate-100 pt-4 dark:border-white/[0.06]">
            <Button variant="outline" size="sm" disabled={saving} onClick={() => setFormOpen(false)}>
              Cancelar
            </Button>
            <Button size="sm" loading={saving} onClick={save}>
              {editing ? 'Guardar cambios' : 'Crear modalidad'}
            </Button>
          </div>
        </div>
      </Modal>

      <ConfirmModal
        open={deleteTarget !== null}
        onClose={() => { if (!deleting) setDeleteTarget(null) }}
        title="Eliminar modalidad"
        message={deleteTarget
          ? deleteTarget.plansCount > 0
            ? `"${deleteTarget.name}" tiene ${deleteTarget.plansCount} plan(es) asociado(s). No se eliminará físicamente: se desactivará para conservar el historial.`
            : `¿Querés eliminar "${deleteTarget.name}"? Esta acción no se puede deshacer.`
          : ''}
        confirmText={deleteTarget && deleteTarget.plansCount > 0 ? 'Desactivar' : 'Eliminar'}
        loading={deleting}
        onConfirm={confirmDelete}
      />
    </div>
  )
}
