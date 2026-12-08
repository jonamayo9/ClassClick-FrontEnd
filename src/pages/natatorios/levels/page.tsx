import { useState } from 'react'
import { useParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { apiService, getApiError } from '@/lib/api'
import { useToast } from '@/components/ui/toast'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Modal } from '@/components/ui/modal'
import { ConfirmModal } from '@/components/ui/confirm-modal'
import { EmptyState } from '@/components/ui/empty-state'
import { Spinner } from '@/components/ui/spinner'
import { Badge } from '@/components/ui/badge'
import { Pagination } from '@/components/ui/pagination'
import { NatatoriosPageHeader } from '../components/page-header'
import { NatatoriosQueryError } from '../components/query-error'
import { useNatatoriosSummary } from '@/hooks/useNatatoriosSummary'
import { cn } from '@/lib/utils'
import { ArrowDown, ArrowUp, Medal, Pencil, Plus, Power } from 'lucide-react'
import type { NatatoriosLevel, NatatoriosPaged } from '@/types/natatorios'

interface LevelForm {
  name: string
  description: string
  isActive: boolean
}

const EMPTY_FORM: LevelForm = { name: '', description: '', isActive: true }

export function NatatoriosLevelsPage() {
  const { companySlug } = useParams<{ companySlug: string }>()
  const slug = companySlug ?? ''
  const toast = useToast()

  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(20)

  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<NatatoriosLevel | null>(null)
  const [form, setForm] = useState<LevelForm>(EMPTY_FORM)
  const [formError, setFormError] = useState('')
  const [saving, setSaving] = useState(false)
  const [statusTarget, setStatusTarget] = useState<NatatoriosLevel | null>(null)
  const [statusBusy, setStatusBusy] = useState(false)

  const query = useQuery({
    queryKey: ['natatorios-levels', slug, page, pageSize],
    queryFn: () => apiService.get<NatatoriosPaged<NatatoriosLevel>>(`/api/admin/${slug}/natatorios/levels?page=${page}&pageSize=${pageSize}`),
    placeholderData: (previous) => previous,
    enabled: !!slug,
    retry: false,
  })

  const levels = query.data?.items ?? []
  const summary = useNatatoriosSummary(slug).data
  const activeCount = summary?.levelsActive ?? levels.filter((level) => level.isActive).length
  const totalLevels = summary?.levelsTotal ?? levels.length

  function openCreate() {
    setEditing(null)
    setForm(EMPTY_FORM)
    setFormError('')
    setFormOpen(true)
  }

  function openEdit(level: NatatoriosLevel) {
    setEditing(level)
    setForm({ name: level.name, description: level.description ?? '', isActive: level.isActive })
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
        isActive: form.isActive,
        sortOrder: editing?.sortOrder ?? 0,
      }

      if (editing) {
        await apiService.put(`/api/admin/${slug}/natatorios/levels/${editing.id}`, payload)
        toast('Nivel actualizado.')
      } else {
        await apiService.post(`/api/admin/${slug}/natatorios/levels`, payload)
        toast('Nivel creado.')
      }

      setFormOpen(false)
      await query.refetch()
    } catch (error) {
      setFormError(getApiError(error) || 'No se pudo guardar el nivel.')
    } finally {
      setSaving(false)
    }
  }

  async function toggleStatus() {
    if (!statusTarget) return

    setStatusBusy(true)

    try {
      await apiService.post(`/api/admin/${slug}/natatorios/levels/${statusTarget.id}/status`, {
        isActive: !statusTarget.isActive,
      })
      toast(statusTarget.isActive ? 'Nivel desactivado.' : 'Nivel activado.')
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
      await apiService.post(`/api/admin/${slug}/natatorios/reorder/levels/${id}`, {
        direction,
      })
      await query.refetch()
    } catch (error) {
      toast(getApiError(error) || 'No se pudo reordenar.', 'error')
    }
  }

  return (
    <div className="flex flex-col gap-4 sm:gap-5">
      <NatatoriosPageHeader
        title="Niveles"
        description="Niveles configurables por institución. Se usan en los horarios de las actividades que lo requieran."
        actions={
          <Button className="h-10 bg-[#3478FF] text-white hover:bg-[#2563EB]" onClick={openCreate}>
            <Plus className="h-4 w-4" />
            Nuevo nivel
          </Button>
        }
      />

      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-3.5">
        <Card className="flex items-center gap-3 p-3.5 sm:p-4">
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-cyan-100 text-cyan-600 dark:bg-cyan-500/15 dark:text-cyan-400">
            <Medal className="h-5 w-5" />
          </div>
          <div>
            <p className="text-xl font-bold tabular-nums text-slate-900 dark:text-white sm:text-2xl">{totalLevels}</p>
            <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400 sm:text-xs">Niveles</p>
          </div>
        </Card>
        <Card className="flex items-center gap-3 p-3.5 sm:p-4">
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-emerald-100 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-400">
            <Power className="h-5 w-5" />
          </div>
          <div>
            <p className="text-xl font-bold tabular-nums text-slate-900 dark:text-white sm:text-2xl">{activeCount}</p>
            <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400 sm:text-xs">Activos</p>
          </div>
        </Card>
      </div>

      <Card className="p-4 sm:p-5">
        {query.isError ? (
          <NatatoriosQueryError error={query.error} fallback="No se pudieron cargar los niveles." onRetry={() => void query.refetch()} />
        ) : query.isLoading ? (
          <div className="flex justify-center py-16"><Spinner /></div>
        ) : levels.length === 0 ? (
          <EmptyState
            icon="🎖️"
            title="No hay niveles configurados"
            description="Creá los niveles (por ejemplo Inicial, Intermedio y Avanzado) para asociarlos a los horarios."
            action={{ label: 'Nuevo nivel', onClick: openCreate }}
            actionClassName="bg-[#3478FF] hover:bg-[#2563EB]"
          />
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {levels.map((level) => (
              <div key={level.id} className="flex flex-wrap items-center gap-2 py-3">
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-slate-100 text-[11px] font-bold text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                  {level.sortOrder / 10 || '•'}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">{level.name}</p>
                    <Badge variant={level.isActive ? 'success' : 'default'}>
                      {level.isActive ? 'Activo' : 'Inactivo'}
                    </Badge>
                    <span className="text-[11px] text-slate-400">{level.schedulesCount} horario(s)</span>
                  </div>
                  {level.description && (
                    <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">{level.description}</p>
                  )}
                </div>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => reorder(level.id, -1)}
                    className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 dark:hover:bg-slate-800"
                    aria-label="Subir"
                  >
                    <ArrowUp className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => reorder(level.id, 1)}
                    className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 dark:hover:bg-slate-800"
                    aria-label="Bajar"
                  >
                    <ArrowDown className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => openEdit(level)}
                    className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800"
                    aria-label="Editar"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setStatusTarget(level)}
                    className={cn(
                      'rounded-lg p-1.5 transition',
                      level.isActive
                        ? 'text-slate-400 hover:bg-amber-50 hover:text-amber-600 dark:hover:bg-amber-950/40'
                        : 'text-emerald-500 hover:bg-emerald-50 dark:hover:bg-emerald-950/40',
                    )}
                    aria-label={level.isActive ? 'Desactivar' : 'Activar'}
                  >
                    <Power className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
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
        ariaLabel={editing ? 'Editar nivel' : 'Nuevo nivel'}
        title={editing ? 'Editar nivel' : 'Nuevo nivel'}
        className="sm:max-w-md"
      >
        <div className="space-y-3 px-5 py-5 sm:px-6">
          <label className="block">
            <span className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">Nombre *</span>
            <Input value={form.name} onChange={(event) => setForm((current) => ({ ...current, name: event.target.value }))} placeholder="Inicial" />
          </label>

          <label className="block">
            <span className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">Descripción</span>
            <Textarea rows={2} value={form.description} onChange={(event) => setForm((current) => ({ ...current, description: event.target.value }))} />
          </label>

          <label className="flex items-center gap-2 text-xs font-medium text-slate-600 dark:text-slate-300">
            <input
              type="checkbox"
              checked={form.isActive}
              onChange={(event) => setForm((current) => ({ ...current, isActive: event.target.checked }))}
              className="rounded border-slate-300 text-slate-800 focus:ring-slate-500"
            />
            Nivel activo
          </label>

          {formError && <p className="text-xs font-medium text-red-500">{formError}</p>}

          <div className="flex items-center justify-end gap-2 border-t border-slate-100 pt-3 dark:border-white/[0.06]">
            <Button variant="outline" size="sm" disabled={saving} onClick={() => setFormOpen(false)}>
              Cancelar
            </Button>
            <Button size="sm" loading={saving} onClick={save}>
              {editing ? 'Guardar cambios' : 'Crear nivel'}
            </Button>
          </div>
        </div>
      </Modal>

      <ConfirmModal
        open={statusTarget !== null}
        onClose={() => setStatusTarget(null)}
        title={statusTarget?.isActive ? 'Desactivar nivel' : 'Activar nivel'}
        message={
          statusTarget?.isActive
            ? 'No podrá seleccionarse en nuevos horarios. Los horarios existentes y el historial se conservan.'
            : 'El nivel volverá a estar disponible para nuevos horarios.'
        }
        confirmText={statusTarget?.isActive ? 'Desactivar' : 'Activar'}
        variant={statusTarget?.isActive ? 'danger' : 'primary'}
        loading={statusBusy}
        onConfirm={toggleStatus}
      />
    </div>
  )
}
