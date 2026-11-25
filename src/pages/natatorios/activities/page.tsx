import { useState } from 'react'
import { useParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { apiService, getApiError } from '@/lib/api'
import { useToast } from '@/components/ui/toast'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { Modal } from '@/components/ui/modal'
import { ConfirmModal } from '@/components/ui/confirm-modal'
import { EmptyState } from '@/components/ui/empty-state'
import { Spinner } from '@/components/ui/spinner'
import { Badge } from '@/components/ui/badge'
import { Pagination } from '@/components/ui/pagination'
import { NatatoriosPageHeader } from '../components/page-header'
import { NatatoriosQueryError } from '../components/query-error'
import { RemoteCombobox } from '@/components/ui/remote-combobox'
import { remoteLookups } from '../remote-lookups'
import { usePermission } from '@/hooks/usePermission'
import { useNatatoriosSummary } from '@/hooks/useNatatoriosSummary'
import { cn } from '@/lib/utils'
import {
  ArrowDown,
  ArrowUp,
  Droplets,
  Pencil,
  Plus,
  Power,
  Search,
  UserRoundPlus,
} from 'lucide-react'
import type { NatatoriosActivity, NatatoriosPaged } from '@/types/natatorios'

interface ActivityForm {
  name: string
  description: string
  color: string
  usesLevels: boolean
  isFreeSwim: boolean
  isActive: boolean
}

const EMPTY_FORM: ActivityForm = {
  name: '',
  description: '',
  color: '#3478FF',
  usesLevels: true,
  isFreeSwim: false,
  isActive: true,
}

export function NatatoriosActivitiesPage() {
  const { companySlug } = useParams<{ companySlug: string }>()
  const slug = companySlug ?? ''
  const toast = useToast()
  const canInstructors = usePermission('natatorios-instructors')

  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(20)

  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<NatatoriosActivity | null>(null)
  const [form, setForm] = useState<ActivityForm>(EMPTY_FORM)
  const [formError, setFormError] = useState('')
  const [saving, setSaving] = useState(false)
  const [statusTarget, setStatusTarget] = useState<NatatoriosActivity | null>(null)
  const [statusBusy, setStatusBusy] = useState(false)

  const [instructorsFor, setInstructorsFor] = useState<NatatoriosActivity | null>(null)
  const [linkBusy, setLinkBusy] = useState<string | null>(null)

  const query = useQuery({
    queryKey: ['natatorios-activities', slug, search, statusFilter, page, pageSize],
    queryFn: () => {
      const params = new URLSearchParams({ page: String(page), pageSize: String(pageSize) })
      if (search.trim()) params.set('search', search.trim())
      if (statusFilter) params.set('isActive', statusFilter)
      return apiService.get<NatatoriosPaged<NatatoriosActivity>>(`/api/admin/${slug}/natatorios/activities?${params}`)
    },
    enabled: !!slug,
    placeholderData: (previous) => previous,
    retry: false,
  })

  const activities = query.data?.items ?? []
  const summary = useNatatoriosSummary(slug).data
  const activeCount = summary?.activitiesActive ?? activities.filter((activity) => activity.isActive).length
  const totalActivities = summary?.activitiesTotal ?? activities.length

  const filtered = activities

  function openCreate() {
    setEditing(null)
    setForm(EMPTY_FORM)
    setFormError('')
    setFormOpen(true)
  }

  function openEdit(activity: NatatoriosActivity) {
    setEditing(activity)
    setForm({
      name: activity.name,
      description: activity.description ?? '',
      color: activity.color || '#3478FF',
      usesLevels: activity.usesLevels,
      isFreeSwim: activity.isFreeSwim,
      isActive: activity.isActive,
    })
    setFormError('')
    setFormOpen(true)
  }

  async function save() {
    if (!form.name.trim()) {
      setFormError('El nombre es obligatorio.')
      return
    }

    setSaving(true)
    setFormError('')

    try {
      const payload = {
        name: form.name.trim(),
        description: form.description.trim() || null,
        color: form.color,
        usesLevels: form.usesLevels,
        isFreeSwim: form.isFreeSwim,
        isActive: form.isActive,
        sortOrder: editing?.sortOrder ?? 0,
      }

      if (editing) {
        await apiService.put(`/api/admin/${slug}/natatorios/activities/${editing.id}`, payload)
        toast('Actividad actualizada.')
      } else {
        await apiService.post(`/api/admin/${slug}/natatorios/activities`, payload)
        toast('Actividad creada.')
      }

      setFormOpen(false)
      await query.refetch()
    } catch (error) {
      setFormError(getApiError(error) || 'No se pudo guardar la actividad.')
    } finally {
      setSaving(false)
    }
  }

  async function toggleStatus() {
    if (!statusTarget) return

    setStatusBusy(true)

    try {
      await apiService.post(`/api/admin/${slug}/natatorios/activities/${statusTarget.id}/status`, {
        isActive: !statusTarget.isActive,
      })
      toast(statusTarget.isActive ? 'Actividad desactivada.' : 'Actividad activada.')
      setStatusTarget(null)
      await query.refetch()
    } catch (error) {
      toast(getApiError(error) || 'No se pudo cambiar el estado.', 'error')
    } finally {
      setStatusBusy(false)
    }
  }

  async function reorder(id: string, direction: -1 | 1) {
    try {
      await apiService.post(`/api/admin/${slug}/natatorios/reorder/activities/${id}`, {
        direction,
      })
      await query.refetch()
    } catch (error) {
      toast(getApiError(error) || 'No se pudo reordenar.', 'error')
    }
  }

  async function linkInstructor(instructorUserId: string) {
    if (!instructorsFor) return

    setLinkBusy(instructorUserId)

    try {
      await apiService.post(
        `/api/admin/${slug}/natatorios/activities/${instructorsFor.id}/instructors`,
        { instructorUserId },
      )
      toast('Profesor habilitado en la actividad.')
      const result = await query.refetch()
      const updated = result.data?.items.find((activity) => activity.id === instructorsFor.id)
      if (updated) setInstructorsFor(updated)
    } catch (error) {
      toast(getApiError(error) || 'No se pudo vincular al profesor.', 'error')
    } finally {
      setLinkBusy(null)
    }
  }

  async function unlinkInstructor(instructorUserId: string) {
    if (!instructorsFor) return

    setLinkBusy(instructorUserId)

    try {
      await apiService.del(
        `/api/admin/${slug}/natatorios/activities/${instructorsFor.id}/instructors/${instructorUserId}`,
      )
      toast('Profesor desvinculado de la actividad.')
      const result = await query.refetch()
      const updated = result.data?.items.find((activity) => activity.id === instructorsFor.id)
      if (updated) setInstructorsFor(updated)
    } catch (error) {
      toast(getApiError(error) || 'No se pudo desvincular al profesor.', 'error')
    } finally {
      setLinkBusy(null)
    }
  }

  return (
    <div className="flex flex-col gap-4 sm:gap-5">
      <NatatoriosPageHeader
        title="Actividades"
        description="Actividades acuáticas de la institución, con color de calendario y uso opcional de niveles."
        actions={
          <Button className="h-10 bg-[#3478FF] text-white hover:bg-[#2563EB]" onClick={openCreate}>
            <Plus className="h-4 w-4" />
            Nueva actividad
          </Button>
        }
      />

      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-3.5">
        {[
          { icon: <Droplets className="h-5 w-5" />, value: totalActivities, label: 'Total de actividades', tone: 'bg-cyan-100 text-cyan-600 dark:bg-cyan-500/15 dark:text-cyan-400' },
          { icon: <Power className="h-5 w-5" />, value: activeCount, label: 'Activas', tone: 'bg-emerald-100 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-400' },
          { icon: <Power className="h-5 w-5" />, value: Math.max(0, totalActivities - activeCount), label: 'Inactivas', tone: 'bg-amber-100 text-amber-600 dark:bg-amber-500/15 dark:text-amber-400' },
        ].map((item) => (
          <Card key={item.label} className="flex items-center gap-3 p-3.5 sm:p-4">
            <div className={cn('flex h-10 w-10 items-center justify-center rounded-full', item.tone)}>
              {item.icon}
            </div>
            <div>
              <p className="text-xl font-bold tabular-nums text-slate-900 dark:text-white sm:text-2xl">{item.value}</p>
              <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400 sm:text-xs">{item.label}</p>
            </div>
          </Card>
        ))}
      </div>

      <Card className="p-4 sm:p-5">
        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
          <div className="relative min-w-0 sm:flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <Input value={search} onChange={(event) => { setSearch(event.target.value); setPage(1) }} placeholder="Buscar actividad..." className="pl-10" />
          </div>
          <div className="sm:w-44">
            <Select value={statusFilter} onChange={(event) => { setStatusFilter(event.target.value); setPage(1) }}>
              <option value="">Todos los estados</option>
              <option value="true">Activas</option>
              <option value="false">Inactivas</option>
            </Select>
          </div>
        </div>

        {query.isError ? (
          <NatatoriosQueryError error={query.error} fallback="No se pudieron cargar las actividades." onRetry={() => void query.refetch()} />
        ) : query.isLoading ? (
          <div className="flex justify-center py-16"><Spinner /></div>
        ) : filtered.length === 0 ? (
          <EmptyState
            icon="🏊"
            title="No hay actividades registradas"
            description="Creá la primera actividad acuática para empezar a armar horarios."
            action={{ label: 'Nueva actividad', onClick: openCreate }}
            actionClassName="bg-[#3478FF] hover:bg-[#2563EB]"
          />
        ) : (
          <div className="mt-3 overflow-x-auto">
            <table className="w-full min-w-[720px] text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-left text-[11px] uppercase tracking-wide text-slate-400 dark:border-slate-700 dark:text-slate-500">
                  <th className="py-2 pr-2 font-semibold">Actividad</th>
                  <th className="px-2 py-2 font-semibold">Niveles</th>
                  <th className="px-2 py-2 font-semibold">Profesores</th>
                  <th className="px-2 py-2 font-semibold">Horarios</th>
                  <th className="px-2 py-2 font-semibold">Estado</th>
                  <th className="py-2 pl-2 text-right font-semibold">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filtered.map((activity) => (
                  <tr key={activity.id}>
                    <td className="py-2.5 pr-2">
                      <div className="flex items-center gap-2">
                        <span className="h-3 w-3 shrink-0 rounded-full" style={{ backgroundColor: activity.color }} />
                        <div className="min-w-0">
                          <p className="font-semibold text-slate-800 dark:text-slate-100">{activity.name}</p>
                          <div className="flex flex-wrap gap-1 text-[10px] text-slate-400">
                            {activity.isFreeSwim && (
                              <span className="rounded-full bg-cyan-100 px-1.5 py-0.5 font-bold text-cyan-700 dark:bg-cyan-950 dark:text-cyan-300">
                                Natación libre
                              </span>
                            )}
                            {activity.description && <span className="truncate">{activity.description}</span>}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-2 py-2.5 text-xs text-slate-600 dark:text-slate-300">
                      {activity.usesLevels ? 'Sí' : 'No'}
                    </td>
                    <td className="px-2 py-2.5">
                      <div className="flex max-w-[220px] flex-wrap gap-1">
                        {activity.instructors.length === 0 ? (
                          <span className="text-xs text-slate-400">Sin profesores</span>
                        ) : (
                          activity.instructors.slice(0, 3).map((instructor) => (
                            <span
                              key={instructor.userId}
                              className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300"
                            >
                              {instructor.fullName}
                            </span>
                          ))
                        )}
                        {activity.instructors.length > 3 && (
                          <span className="text-[10px] font-semibold text-slate-400">
                            +{activity.instructors.length - 3}
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-2 py-2.5 text-xs tabular-nums text-slate-600 dark:text-slate-300">
                      {activity.schedulesCount}
                    </td>
                    <td className="px-2 py-2.5">
                      <Badge variant={activity.isActive ? 'success' : 'default'}>
                        {activity.isActive ? 'Activa' : 'Inactiva'}
                      </Badge>
                    </td>
                    <td className="py-2.5 pl-2">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          type="button"
                          onClick={() => reorder(activity.id, -1)}
                          className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 dark:hover:bg-slate-800"
                          aria-label="Subir"
                        >
                          <ArrowUp className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => reorder(activity.id, 1)}
                          className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 dark:hover:bg-slate-800"
                          aria-label="Bajar"
                        >
                          <ArrowDown className="h-3.5 w-3.5" />
                        </button>
                        {canInstructors && (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => {
                              setInstructorsFor(activity)
                            }}
                          >
                            <UserRoundPlus className="h-3.5 w-3.5" />
                            Profesores
                          </Button>
                        )}
                        <button
                          type="button"
                          onClick={() => openEdit(activity)}
                          className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800"
                          aria-label="Editar"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setStatusTarget(activity)}
                          className={cn(
                            'rounded-lg p-1.5 transition',
                            activity.isActive
                              ? 'text-slate-400 hover:bg-amber-50 hover:text-amber-600 dark:hover:bg-amber-950/40'
                              : 'text-emerald-500 hover:bg-emerald-50 dark:hover:bg-emerald-950/40',
                          )}
                          aria-label={activity.isActive ? 'Desactivar' : 'Activar'}
                        >
                          <Power className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <Pagination
          page={page}
          pageSize={pageSize}
          totalCount={query.data?.totalCount ?? 0}
          onPageChange={setPage}
          pageSizeOptions={[10, 20, 50, 100]}
          onPageSizeChange={(size) => { setPageSize(size); setPage(1) }}
          showPageNumbers
          loading={query.isFetching}
        />
      </Card>

      <Modal
        open={formOpen}
        onClose={() => { if (!saving) setFormOpen(false) }}
        ariaLabel={editing ? 'Editar actividad' : 'Nueva actividad'}
        title={editing ? 'Editar actividad' : 'Nueva actividad'}
        className="sm:max-w-lg"
      >
        <div className="space-y-3 px-5 py-5 sm:px-6">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="block">
              <span className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">Nombre *</span>
              <Input value={form.name} onChange={(event) => setForm((current) => ({ ...current, name: event.target.value }))} placeholder="Escuela de natación" />
            </label>
            <label className="block">
              <span className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">Color del calendario</span>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={form.color}
                  onChange={(event) => setForm((current) => ({ ...current, color: event.target.value.toUpperCase() }))}
                  className="h-9 w-12 cursor-pointer rounded-lg border border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-800"
                />
                <Input value={form.color} onChange={(event) => setForm((current) => ({ ...current, color: event.target.value }))} />
              </div>
            </label>
          </div>

          <label className="block">
            <span className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">Descripción</span>
            <Textarea rows={2} value={form.description} onChange={(event) => setForm((current) => ({ ...current, description: event.target.value }))} />
          </label>

          <div className="flex flex-col gap-2 text-xs font-medium text-slate-600 dark:text-slate-300">
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={form.usesLevels}
                onChange={(event) => setForm((current) => ({ ...current, usesLevels: event.target.checked }))}
                className="rounded border-slate-300 text-slate-800 focus:ring-slate-500"
              />
              Los horarios de esta actividad pueden asociarse a un nivel
            </label>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={form.isFreeSwim}
                onChange={(event) => setForm((current) => ({ ...current, isFreeSwim: event.target.checked }))}
                className="rounded border-slate-300 text-slate-800 focus:ring-slate-500"
              />
              Es natación libre (reservas e ingresos se gestionarán en una etapa posterior)
            </label>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={form.isActive}
                onChange={(event) => setForm((current) => ({ ...current, isActive: event.target.checked }))}
                className="rounded border-slate-300 text-slate-800 focus:ring-slate-500"
              />
              Actividad activa
            </label>
          </div>

          {formError && <p className="text-xs font-medium text-red-500">{formError}</p>}

          <div className="flex items-center justify-end gap-2 border-t border-slate-100 pt-3 dark:border-white/[0.06]">
            <Button variant="outline" size="sm" disabled={saving} onClick={() => setFormOpen(false)}>
              Cancelar
            </Button>
            <Button size="sm" loading={saving} onClick={save}>
              {editing ? 'Guardar cambios' : 'Crear actividad'}
            </Button>
          </div>
        </div>
      </Modal>

      <Modal
        open={instructorsFor !== null}
        onClose={() => setInstructorsFor(null)}
        ariaLabel="Profesores habilitados"
        title={instructorsFor ? `Profesores · ${instructorsFor.name}` : 'Profesores'}
        className="sm:max-w-lg"
      >
        <div className="space-y-3 px-5 py-5 sm:px-6">
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Solo los profesores habilitados pueden asignarse a horarios de esta actividad.
          </p>

          <div>
            <p className="mb-1.5 text-xs font-semibold text-slate-600 dark:text-slate-400">
              Habilitar profesor
            </p>
            <RemoteCombobox
              value=""
              onValueChange={() => undefined}
              onSelectOption={(option) => {
                if (option && !(instructorsFor?.instructors ?? []).some((item) => item.userId === option.value)) {
                  void linkInstructor(option.value)
                }
              }}
              remoteKey={`instructors:${slug}`}
              fetchPage={(search, page) => remoteLookups.instructors(slug, search, page, { isActive: true })}
              placeholder="Buscar profesor para habilitar..."
              searchPlaceholder="Nombre, DNI, email..."
            />
          </div>

          {(instructorsFor?.instructors?.length ?? 0) === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-200 py-8 text-center text-xs text-slate-500 dark:border-slate-700 dark:text-slate-400">
              Sin profesores habilitados en esta actividad.
            </div>
          ) : (
            <div className="divide-y divide-slate-100 rounded-xl border border-slate-200 dark:divide-slate-800 dark:border-slate-700">
              {instructorsFor?.instructors.map((instructor) => (
                <div key={instructor.userId} className="flex items-center gap-2 px-3 py-2.5">
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-slate-800 dark:text-slate-100">
                      {instructor.fullName}
                    </p>
                    <p className="truncate text-[11px] text-slate-400">{instructor.email || 'Sin email'}</p>
                  </div>
                  <Button
                    size="sm"
                    variant="outline"
                    loading={linkBusy === instructor.userId}
                    onClick={() => void unlinkInstructor(instructor.userId)}
                  >
                    Quitar
                  </Button>
                </div>
              ))}
            </div>
          )}        </div>
      </Modal>

      <ConfirmModal
        open={statusTarget !== null}
        onClose={() => setStatusTarget(null)}
        title={statusTarget?.isActive ? 'Desactivar actividad' : 'Activar actividad'}
        message={
          statusTarget?.isActive
            ? 'No se podrán crear nuevos horarios con esta actividad. Los horarios existentes se conservan.'
            : 'La actividad volverá a estar disponible para crear horarios.'
        }
        confirmText={statusTarget?.isActive ? 'Desactivar' : 'Activar'}
        variant={statusTarget?.isActive ? 'danger' : 'primary'}
        loading={statusBusy}
        onConfirm={toggleStatus}
      />
    </div>
  )
}
