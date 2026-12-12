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
import { useNatatoriosSummary } from '@/hooks/useNatatoriosSummary'
import { SPACE_KIND_LABELS, decimalLabel, fetchAllPaged } from '../lib'
import { cn } from '@/lib/utils'
import {
  ArrowDown,
  ArrowUp,
  Layers,
  Pencil,
  Plus,
  Power,
  Search,
  Waves,
} from 'lucide-react'
import type { NatatoriosPaged, NatatoriosPool, NatatoriosSiteOption, NatatoriosSpace, NatatoriosSpaceKind } from '@/types/natatorios'

interface PoolForm {
  name: string
  description: string
  poolType: string
  lengthMeters: string
  widthMeters: string
  depthMeters: string
  capacity: string
  notes: string
  siteId: string
  isActive: boolean
}

interface SpaceForm {
  name: string
  description: string
  kind: NatatoriosSpaceKind
  capacity: string
  isActive: boolean
}

const EMPTY_POOL: PoolForm = {
  name: '',
  description: '',
  poolType: '',
  lengthMeters: '',
  widthMeters: '',
  depthMeters: '',
  capacity: '',
  notes: '',
  siteId: '',
  isActive: true,
}

const EMPTY_SPACE: SpaceForm = {
  name: '',
  description: '',
  kind: 'Lane',
  capacity: '',
  isActive: true,
}

function toNullableNumber(value: string): number | null {
  if (value.trim() === '') return null
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : null
}

function parseCapacity(value: string): { value: number | null; error: string | null } {
  if (value.trim() === '') return { value: null, error: null }
  const parsed = Number(value)
  if (!Number.isInteger(parsed) || parsed <= 0) {
    return { value: null, error: 'La capacidad física debe ser un número entero mayor a cero.' }
  }
  return { value: parsed, error: null }
}

export function NatatoriosPoolsPage() {
  const { companySlug } = useParams<{ companySlug: string }>()
  const slug = companySlug ?? ''
  const toast = useToast()

  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [siteFilter, setSiteFilter] = useState('')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(20)

  const [poolFormOpen, setPoolFormOpen] = useState(false)
  const [editingPool, setEditingPool] = useState<NatatoriosPool | null>(null)
  const [poolForm, setPoolForm] = useState<PoolForm>(EMPTY_POOL)
  const [poolError, setPoolError] = useState('')
  const [savingPool, setSavingPool] = useState(false)
  const [poolStatusTarget, setPoolStatusTarget] = useState<NatatoriosPool | null>(null)

  const [spacesPool, setSpacesPool] = useState<NatatoriosPool | null>(null)
  const [spaceFormOpen, setSpaceFormOpen] = useState(false)
  const [editingSpace, setEditingSpace] = useState<NatatoriosSpace | null>(null)
  const [spaceForm, setSpaceForm] = useState<SpaceForm>(EMPTY_SPACE)
  const [spaceError, setSpaceError] = useState('')
  const [savingSpace, setSavingSpace] = useState(false)
  const [spaceStatusTarget, setSpaceStatusTarget] = useState<NatatoriosSpace | null>(null)
  const [statusBusy, setStatusBusy] = useState(false)

  const poolsQuery = useQuery({
    queryKey: ['natatorios-pools', slug, search, statusFilter, siteFilter, page, pageSize],
    queryFn: () => {
      const params = new URLSearchParams({ page: String(page), pageSize: String(pageSize) })
      if (search.trim()) params.set('search', search.trim())
      if (statusFilter) params.set('isActive', statusFilter)
      if (siteFilter) params.set('siteId', siteFilter)
      return apiService.get<NatatoriosPaged<NatatoriosPool>>(`/api/admin/${slug}/natatorios/pools?${params}`)
    },
    enabled: !!slug,
    placeholderData: (previous) => previous,
    retry: false,
  })

  const sitesQuery = useQuery({
    queryKey: ['natatorios-sites', slug],
    queryFn: () => apiService.get<NatatoriosSiteOption[]>(`/api/admin/${slug}/natatorios/pools/sites`),
    enabled: !!slug,
    retry: false,
  })
  const sites = sitesQuery.data ?? []

  const spacesQuery = useQuery({
    queryKey: ['natatorios-spaces', slug, spacesPool?.id],
    queryFn: () => fetchAllPaged<NatatoriosSpace>(`/api/admin/${slug}/natatorios/pools/${spacesPool!.id}/spaces`),
    enabled: !!slug && !!spacesPool,
    retry: false,
  })

  const pools = poolsQuery.data?.items ?? []
  const spaces = spacesQuery.data ?? []
  const summary = useNatatoriosSummary(slug).data
  const activeCount = summary?.poolsActive ?? pools.filter((pool) => pool.isActive).length
  const totalPools = summary?.poolsTotal ?? pools.length

  const filtered = siteFilter ? pools.filter((pool) => pool.siteId === siteFilter) : pools

  function openCreatePool() {
    setEditingPool(null)
    setPoolForm(EMPTY_POOL)
    setPoolError('')
    setPoolFormOpen(true)
  }

  function openEditPool(pool: NatatoriosPool) {
    setEditingPool(pool)
    setPoolForm({
      name: pool.name,
      description: pool.description ?? '',
      poolType: pool.poolType ?? '',
      lengthMeters: pool.lengthMeters != null ? String(pool.lengthMeters) : '',
      widthMeters: pool.widthMeters != null ? String(pool.widthMeters) : '',
      depthMeters: pool.depthMeters != null ? String(pool.depthMeters) : '',
      capacity: pool.capacity != null ? String(pool.capacity) : '',
      notes: pool.notes ?? '',
      siteId: pool.siteId ?? '',
      isActive: pool.isActive,
    })
    setPoolError('')
    setPoolFormOpen(true)
  }

  async function savePool() {
    if (!poolForm.name.trim()) {
      setPoolError('El nombre es obligatorio.')
      return
    }

    const capacity = parseCapacity(poolForm.capacity)
    if (capacity.error) {
      setPoolError(capacity.error)
      return
    }

    setSavingPool(true)
    setPoolError('')

    try {
      const payload = {
        name: poolForm.name.trim(),
        description: poolForm.description.trim() || null,
        poolType: poolForm.poolType.trim() || null,
        lengthMeters: toNullableNumber(poolForm.lengthMeters),
        widthMeters: toNullableNumber(poolForm.widthMeters),
        depthMeters: toNullableNumber(poolForm.depthMeters),
        capacity: capacity.value,
        notes: poolForm.notes.trim() || null,
        isActive: poolForm.isActive,
        siteId: poolForm.siteId || null,
        sortOrder: editingPool?.sortOrder ?? 0,
      }

      if (editingPool) {
        await apiService.put(`/api/admin/${slug}/natatorios/pools/${editingPool.id}`, payload)
        toast('Pileta actualizada.')
      } else {
        await apiService.post(`/api/admin/${slug}/natatorios/pools`, payload)
        toast('Pileta creada.')
      }

      setPoolFormOpen(false)
      await poolsQuery.refetch()
    } catch (error) {
      setPoolError(getApiError(error) || 'No se pudo guardar la pileta.')
    } finally {
      setSavingPool(false)
    }
  }

  async function togglePoolStatus() {
    if (!poolStatusTarget) return

    setStatusBusy(true)

    try {
      await apiService.post(`/api/admin/${slug}/natatorios/pools/${poolStatusTarget.id}/status`, {
        isActive: !poolStatusTarget.isActive,
      })
      toast(poolStatusTarget.isActive ? 'Pileta desactivada.' : 'Pileta activada.')
      setPoolStatusTarget(null)
      await poolsQuery.refetch()
    } catch (error) {
      toast(getApiError(error) || 'No se pudo cambiar el estado.', 'error')
    } finally {
      setStatusBusy(false)
    }
  }

  async function reorderPools(id: string, direction: -1 | 1) {
    try {
      await apiService.post(`/api/admin/${slug}/natatorios/reorder/pools/${id}`, {
        direction,
      })
      await poolsQuery.refetch()
    } catch (error) {
      toast(getApiError(error) || 'No se pudo reordenar.', 'error')
    }
  }

  function openCreateSpace() {
    setEditingSpace(null)
    setSpaceForm(EMPTY_SPACE)
    setSpaceError('')
    setSpaceFormOpen(true)
  }

  function openEditSpace(space: NatatoriosSpace) {
    setEditingSpace(space)
    setSpaceForm({
      name: space.name,
      description: space.description ?? '',
      kind: space.kind,
      capacity: space.capacity != null ? String(space.capacity) : '',
      isActive: space.isActive,
    })
    setSpaceError('')
    setSpaceFormOpen(true)
  }

  async function saveSpace() {
    if (!spacesPool) return

    if (!spaceForm.name.trim()) {
      setSpaceError('El nombre es obligatorio.')
      return
    }

    const capacity = parseCapacity(spaceForm.capacity)
    if (capacity.error) {
      setSpaceError(capacity.error)
      return
    }

    setSavingSpace(true)
    setSpaceError('')

    try {
      const payload = {
        name: spaceForm.name.trim(),
        description: spaceForm.description.trim() || null,
        kind: spaceForm.kind,
        capacity: capacity.value,
        isActive: spaceForm.isActive,
        sortOrder: editingSpace?.sortOrder ?? 0,
      }

      if (editingSpace) {
        await apiService.put(
          `/api/admin/${slug}/natatorios/pools/${spacesPool.id}/spaces/${editingSpace.id}`,
          payload,
        )
        toast('Carril o sector actualizado.')
      } else {
        await apiService.post(
          `/api/admin/${slug}/natatorios/pools/${spacesPool.id}/spaces`,
          payload,
        )
        toast('Carril o sector creado.')
      }

      setSpaceFormOpen(false)
      await spacesQuery.refetch()
      await poolsQuery.refetch()
    } catch (error) {
      setSpaceError(getApiError(error) || 'No se pudo guardar el carril o sector.')
    } finally {
      setSavingSpace(false)
    }
  }

  async function toggleSpaceStatus() {
    if (!spaceStatusTarget || !spacesPool) return

    setStatusBusy(true)

    try {
      await apiService.post(
        `/api/admin/${slug}/natatorios/pools/${spacesPool.id}/spaces/${spaceStatusTarget.id}/status`,
        { isActive: !spaceStatusTarget.isActive },
      )
      toast(spaceStatusTarget.isActive ? 'Carril o sector desactivado.' : 'Carril o sector activado.')
      setSpaceStatusTarget(null)
      await spacesQuery.refetch()
    } catch (error) {
      toast(getApiError(error) || 'No se pudo cambiar el estado.', 'error')
    } finally {
      setStatusBusy(false)
    }
  }

  async function reorderSpaces(id: string, direction: -1 | 1) {
    if (!spacesPool) return

    try {
      await apiService.post(
        `/api/admin/${slug}/natatorios/reorder/pools/${spacesPool.id}/spaces/${id}`,
        { direction },
      )
      await spacesQuery.refetch()
    } catch (error) {
      toast(getApiError(error) || 'No se pudo reordenar.', 'error')
    }
  }

  return (
    <div className="flex flex-col gap-4 sm:gap-5">
      <NatatoriosPageHeader
        title="Piletas y espacios"
        description="Configurá las piletas del natatorio y sus carriles o sectores operativos."
        actions={
          <Button className="h-10 bg-[#3478FF] text-white hover:bg-[#2563EB]" onClick={openCreatePool}>
            <Plus className="h-4 w-4" />
            Nueva pileta
          </Button>
        }
      />

      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-3.5">
        <Card className="flex items-center gap-3 p-3.5 sm:p-4">
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-cyan-100 text-cyan-600 dark:bg-cyan-500/15 dark:text-cyan-400">
            <Waves className="h-5 w-5" />
          </div>
          <div>
            <p className="text-xl font-bold tabular-nums text-slate-900 dark:text-white sm:text-2xl">{totalPools}</p>
            <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400 sm:text-xs">Piletas</p>
          </div>
        </Card>
        <Card className="flex items-center gap-3 p-3.5 sm:p-4">
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-emerald-100 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-400">
            <Power className="h-5 w-5" />
          </div>
          <div>
            <p className="text-xl font-bold tabular-nums text-slate-900 dark:text-white sm:text-2xl">{activeCount}</p>
            <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400 sm:text-xs">Activas</p>
          </div>
        </Card>
        <Card className="flex items-center gap-3 p-3.5 sm:p-4">
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400">
            <Layers className="h-5 w-5" />
          </div>
          <div>
            <p className="text-xl font-bold tabular-nums text-slate-900 dark:text-white sm:text-2xl">
              {pools.reduce((sum, pool) => sum + pool.spacesCount, 0)}
            </p>
            <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400 sm:text-xs">Carriles y sectores</p>
          </div>
        </Card>
      </div>

      <Card className="p-4 sm:p-5">
        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
          <div className="relative min-w-0 sm:flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <Input
              value={search}
              onChange={(event) => { setSearch(event.target.value); setPage(1) }}
              placeholder="Buscar pileta..."
              className="pl-10"
            />
          </div>
          <div className="sm:w-44">
            <Select value={siteFilter} onChange={(event) => { setSiteFilter(event.target.value); setPage(1) }}>
              <option value="">Todas las sedes</option>
              {sites.map((site) => (
                <option key={site.id} value={site.id}>{site.name}</option>
              ))}
            </Select>
          </div>
          <div className="sm:w-44">
            <Select value={statusFilter} onChange={(event) => { setStatusFilter(event.target.value); setPage(1) }}>
              <option value="">Todos los estados</option>
              <option value="true">Activas</option>
              <option value="false">Inactivas</option>
            </Select>
          </div>
        </div>

        {poolsQuery.isError ? (
          <NatatoriosQueryError error={poolsQuery.error} fallback="No se pudieron cargar las piletas." onRetry={() => void poolsQuery.refetch()} />
        ) : poolsQuery.isLoading ? (
          <div className="flex justify-center py-16"><Spinner /></div>
        ) : filtered.length === 0 ? (
          <EmptyState
            icon="🌊"
            title="No hay piletas registradas"
            description="Creá la primera pileta para empezar a organizar carriles, sectores y horarios."
            action={{ label: 'Nueva pileta', onClick: openCreatePool }}
            actionClassName="bg-[#3478FF] hover:bg-[#2563EB]"
          />
        ) : (
          <div className="mt-3 overflow-x-auto">
            <table className="w-full min-w-[860px] text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-left text-[11px] uppercase tracking-wide text-slate-400 dark:border-slate-700 dark:text-slate-500">
                  <th className="py-2 pr-2 font-semibold">Pileta</th>
                  <th className="px-2 py-2 font-semibold">Tipo</th>
                  <th className="px-2 py-2 font-semibold">Dimensiones</th>
                  <th className="px-2 py-2 font-semibold">Capacidad física</th>
                  <th className="px-2 py-2 font-semibold">Espacios</th>
                  <th className="px-2 py-2 font-semibold">Horarios</th>
                  <th className="px-2 py-2 font-semibold">Estado</th>
                  <th className="py-2 pl-2 text-right font-semibold">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filtered.map((pool) => (
                  <tr key={pool.id} className="align-middle">
                    <td className="py-2.5 pr-2">
                      <p className="font-semibold text-slate-800 dark:text-slate-100">{pool.name}</p>
                      {pool.description && (
                        <p className="max-w-[260px] truncate text-[11px] text-slate-400 dark:text-slate-500">
                          {pool.description}
                        </p>
                      )}
                    </td>
                    <td className="px-2 py-2.5 text-xs text-slate-600 dark:text-slate-300">
                      {pool.poolType || '—'}
                    </td>
                    <td className="px-2 py-2.5 text-xs tabular-nums text-slate-600 dark:text-slate-300">
                      {pool.lengthMeters || pool.widthMeters || pool.depthMeters
                        ? `${decimalLabel(pool.lengthMeters)} × ${decimalLabel(pool.widthMeters)}`
                        : '—'}
                      {pool.depthMeters != null && (
                        <span className="block text-[11px] text-slate-400">Prof. {decimalLabel(pool.depthMeters)}</span>
                      )}
                    </td>
                    <td className="px-2 py-2.5 text-xs tabular-nums text-slate-600 dark:text-slate-300">
                      {pool.capacity != null ? `${pool.capacity} personas` : <span className="text-amber-600 dark:text-amber-400">Sin configurar</span>}
                    </td>
                    <td className="px-2 py-2.5 text-xs tabular-nums text-slate-600 dark:text-slate-300">
                      {pool.spacesCount}
                    </td>
                    <td className="px-2 py-2.5 text-xs tabular-nums text-slate-600 dark:text-slate-300">
                      {pool.schedulesCount}
                    </td>
                    <td className="px-2 py-2.5">
                      <Badge variant={pool.isActive ? 'success' : 'default'}>
                        {pool.isActive ? 'Activa' : 'Inactiva'}
                      </Badge>
                    </td>
                    <td className="py-2.5 pl-2">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          type="button"
                          onClick={() => reorderPools(pool.id, -1)}
                          className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 dark:hover:bg-slate-800"
                          aria-label="Subir"
                        >
                          <ArrowUp className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => reorderPools(pool.id, 1)}
                          className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 dark:hover:bg-slate-800"
                          aria-label="Bajar"
                        >
                          <ArrowDown className="h-3.5 w-3.5" />
                        </button>
                        <Button variant="outline" size="sm" onClick={() => setSpacesPool(pool)}>
                          <Layers className="h-3.5 w-3.5" />
                          Espacios
                        </Button>
                        <button
                          type="button"
                          onClick={() => openEditPool(pool)}
                          className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800"
                          aria-label="Editar"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setPoolStatusTarget(pool)}
                          className={cn(
                            'rounded-lg p-1.5 transition',
                            pool.isActive
                              ? 'text-slate-400 hover:bg-amber-50 hover:text-amber-600 dark:hover:bg-amber-950/40'
                              : 'text-emerald-500 hover:bg-emerald-50 dark:hover:bg-emerald-950/40',
                          )}
                          aria-label={pool.isActive ? 'Desactivar' : 'Activar'}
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
          totalCount={poolsQuery.data?.totalCount ?? 0}
          onPageChange={setPage}
          pageSizeOptions={[10, 20, 50, 100]}
          onPageSizeChange={(size) => { setPageSize(size); setPage(1) }}
          showPageNumbers
          loading={poolsQuery.isFetching}
        />
      </Card>

      {/* Modal pileta */}
      <Modal
        open={poolFormOpen}
        onClose={() => { if (!savingPool) setPoolFormOpen(false) }}
        ariaLabel={editingPool ? 'Editar pileta' : 'Nueva pileta'}
        title={editingPool ? 'Editar pileta' : 'Nueva pileta'}
        className="sm:max-w-lg"
      >
        <div className="space-y-3 px-5 py-5 sm:px-6">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="block">
              <div>
                <span className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">Sede</span>
                <Select value={poolForm.siteId} onChange={(event) => setPoolForm((form) => ({ ...form, siteId: event.target.value }))}>
                  <option value="">Sin sede asignada</option>
                  {sites.map((site) => (
                    <option key={site.id} value={site.id}>{site.name}</option>
                  ))}
                </Select>
                <p className="mt-1 text-[11px] text-slate-500">Opcional. Las instituciones con una sola sede pueden dejarlo vac?o.</p>
              </div>
              <span className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">Nombre *</span>
              <Input value={poolForm.name} onChange={(event) => setPoolForm((form) => ({ ...form, name: event.target.value }))} placeholder="Pileta principal" />
            </label>
            <label className="block">
              <span className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">Tipo</span>
              <Input value={poolForm.poolType} onChange={(event) => setPoolForm((form) => ({ ...form, poolType: event.target.value }))} placeholder="Olímpica, climatizada, infantil…" />
            </label>
          </div>

          <label className="block">
            <span className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">Descripción</span>
            <Textarea rows={2} value={poolForm.description} onChange={(event) => setPoolForm((form) => ({ ...form, description: event.target.value }))} />
          </label>

          <div className="grid grid-cols-3 gap-3">
            <label className="block">
              <span className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">Largo (m)</span>
              <Input inputMode="decimal" value={poolForm.lengthMeters} onChange={(event) => setPoolForm((form) => ({ ...form, lengthMeters: event.target.value }))} placeholder="25" />
            </label>
            <label className="block">
              <span className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">Ancho (m)</span>
              <Input inputMode="decimal" value={poolForm.widthMeters} onChange={(event) => setPoolForm((form) => ({ ...form, widthMeters: event.target.value }))} placeholder="12" />
            </label>
            <label className="block">
              <span className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">Profundidad (m)</span>
              <Input inputMode="decimal" value={poolForm.depthMeters} onChange={(event) => setPoolForm((form) => ({ ...form, depthMeters: event.target.value }))} placeholder="1.6" />
            </label>
          </div>

          <label className="block">
            <span className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">Capacidad física (personas)</span>
            <Input
              inputMode="numeric"
              value={poolForm.capacity}
              onChange={(event) => setPoolForm((form) => ({ ...form, capacity: event.target.value }))}
              placeholder="Ej: 40"
            />
            <span className="mt-1 block text-[11px] text-slate-400">
              Es el máximo físico de la pileta. Si configurás capacidades en los carriles, la suma nunca puede superar este valor.
            </span>
          </label>

          <label className="block">
            <span className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">Observaciones</span>
            <Textarea rows={2} value={poolForm.notes} onChange={(event) => setPoolForm((form) => ({ ...form, notes: event.target.value }))} />
          </label>

          <label className="flex items-center gap-2 text-xs font-medium text-slate-600 dark:text-slate-300">
            <input
              type="checkbox"
              checked={poolForm.isActive}
              onChange={(event) => setPoolForm((form) => ({ ...form, isActive: event.target.checked }))}
              className="rounded border-slate-300 text-slate-800 focus:ring-slate-500"
            />
            Pileta activa
          </label>

          {poolError && <p className="text-xs font-medium text-red-500">{poolError}</p>}

          <div className="flex items-center justify-end gap-2 border-t border-slate-100 pt-3 dark:border-white/[0.06]">
            <Button variant="outline" size="sm" disabled={savingPool} onClick={() => setPoolFormOpen(false)}>
              Cancelar
            </Button>
            <Button size="sm" loading={savingPool} onClick={savePool}>
              {editingPool ? 'Guardar cambios' : 'Crear pileta'}
            </Button>
          </div>
        </div>
      </Modal>

      {/* Modal espacios */}
      <Modal
        open={spacesPool !== null}
        onClose={() => { setSpacesPool(null); setSpaceFormOpen(false) }}
        ariaLabel="Espacios de la pileta"
        title={spacesPool ? `Espacios · ${spacesPool.name}` : 'Espacios'}
        className="sm:max-w-xl"
      >
        <div className="space-y-3 px-5 py-5 sm:px-6">
          <div className="flex items-center justify-between">
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Carriles y sectores que podrán asignarse a los horarios.
            </p>
            <Button size="sm" className="bg-[#3478FF] text-white hover:bg-[#2563EB]" onClick={openCreateSpace}>
              <Plus className="h-3.5 w-3.5" />
              Agregar
            </Button>
          </div>

          {spacesQuery.isLoading ? (
            <div className="flex justify-center py-8"><Spinner /></div>
          ) : spaces.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-200 py-8 text-center text-xs text-slate-500 dark:border-slate-700 dark:text-slate-400">
              Todavía no hay carriles ni sectores en esta pileta.
            </div>
          ) : (
            <div className="divide-y divide-slate-100 rounded-xl border border-slate-200 dark:divide-slate-800 dark:border-slate-700">
              {spaces.map((space) => (
                <div key={space.id} className="flex flex-wrap items-center gap-2 px-3 py-2.5">
                  <span className="text-sm font-semibold text-slate-800 dark:text-slate-100">{space.name}</span>
                  <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                    {SPACE_KIND_LABELS[space.kind]}
                  </span>
                  <Badge variant={space.isActive ? 'success' : 'default'}>
                    {space.isActive ? 'Activo' : 'Inactivo'}
                  </Badge>
                  <span className="text-[11px] text-slate-400">
                    {space.capacity != null ? `Cap. ${space.capacity} · ` : ''}{space.schedulesCount} horario(s)
                  </span>
                  <div className="ml-auto flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => reorderSpaces(space.id, -1)}
                      className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 dark:hover:bg-slate-800"
                      aria-label="Subir"
                    >
                      <ArrowUp className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => reorderSpaces(space.id, 1)}
                      className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 dark:hover:bg-slate-800"
                      aria-label="Bajar"
                    >
                      <ArrowDown className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => openEditSpace(space)}
                      className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800"
                      aria-label="Editar"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setSpaceStatusTarget(space)}
                      className={cn(
                        'rounded-lg p-1.5 transition',
                        space.isActive
                          ? 'text-slate-400 hover:bg-amber-50 hover:text-amber-600 dark:hover:bg-amber-950/40'
                          : 'text-emerald-500 hover:bg-emerald-50 dark:hover:bg-emerald-950/40',
                      )}
                      aria-label={space.isActive ? 'Desactivar' : 'Activar'}
                    >
                      <Power className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </Modal>

      {/* Modal carril/sector */}
      <Modal
        open={spaceFormOpen}
        onClose={() => { if (!savingSpace) setSpaceFormOpen(false) }}
        ariaLabel={editingSpace ? 'Editar carril o sector' : 'Nuevo carril o sector'}
        title={editingSpace ? 'Editar carril o sector' : 'Nuevo carril o sector'}
        className="sm:max-w-md"
      >
        <div className="space-y-3 px-5 py-5 sm:px-6">
          <label className="block">
            <span className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">Nombre *</span>
            <Input value={spaceForm.name} onChange={(event) => setSpaceForm((form) => ({ ...form, name: event.target.value }))} placeholder="Carril 1 / Sector infantil" />
          </label>

          <div className="grid grid-cols-2 gap-3">
            <label className="block">
              <span className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">Tipo *</span>
              <Select value={spaceForm.kind} onChange={(event) => setSpaceForm((form) => ({ ...form, kind: event.target.value as NatatoriosSpaceKind }))}>
                <option value="Lane">Carril</option>
                <option value="Sector">Sector</option>
              </Select>
            </label>
            <label className="block">
              <span className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">Capacidad física</span>
              <Input
                inputMode="numeric"
                value={spaceForm.capacity}
                onChange={(event) => setSpaceForm((form) => ({ ...form, capacity: event.target.value }))}
                placeholder="Ej: 8"
              />
            </label>
          </div>

          <label className="block">
            <span className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">Descripción</span>
            <Textarea rows={2} value={spaceForm.description} onChange={(event) => setSpaceForm((form) => ({ ...form, description: event.target.value }))} />
          </label>

          <label className="flex items-center gap-2 text-xs font-medium text-slate-600 dark:text-slate-300">
            <input
              type="checkbox"
              checked={spaceForm.isActive}
              onChange={(event) => setSpaceForm((form) => ({ ...form, isActive: event.target.checked }))}
              className="rounded border-slate-300 text-slate-800 focus:ring-slate-500"
            />
            Carril o sector activo
          </label>

          {spaceError && <p className="text-xs font-medium text-red-500">{spaceError}</p>}

          <div className="flex items-center justify-end gap-2 border-t border-slate-100 pt-3 dark:border-white/[0.06]">
            <Button variant="outline" size="sm" disabled={savingSpace} onClick={() => setSpaceFormOpen(false)}>
              Cancelar
            </Button>
            <Button size="sm" loading={savingSpace} onClick={saveSpace}>
              {editingSpace ? 'Guardar' : 'Crear'}
            </Button>
          </div>
        </div>
      </Modal>

      <ConfirmModal
        open={poolStatusTarget !== null}
        onClose={() => setPoolStatusTarget(null)}
        title={poolStatusTarget?.isActive ? 'Desactivar pileta' : 'Activar pileta'}
        message={
          poolStatusTarget?.isActive
            ? 'La pileta dejará de estar disponible para nuevos horarios. Los horarios existentes y el historial se conservan.'
            : 'La pileta volverá a estar disponible para asignar horarios.'
        }
        confirmText={poolStatusTarget?.isActive ? 'Desactivar' : 'Activar'}
        variant={poolStatusTarget?.isActive ? 'danger' : 'primary'}
        loading={statusBusy}
        onConfirm={togglePoolStatus}
      />

      <ConfirmModal
        open={spaceStatusTarget !== null}
        onClose={() => setSpaceStatusTarget(null)}
        title={spaceStatusTarget?.isActive ? 'Desactivar carril o sector' : 'Activar carril o sector'}
        message={
          spaceStatusTarget?.isActive
            ? 'No podrá asignarse a nuevos horarios. Los horarios existentes se conservan.'
            : 'Volverá a estar disponible para asignar a horarios.'
        }
        confirmText={spaceStatusTarget?.isActive ? 'Desactivar' : 'Activar'}
        variant={spaceStatusTarget?.isActive ? 'danger' : 'primary'}
        loading={statusBusy}
        onConfirm={toggleSpaceStatus}
      />
    </div>
  )
}
