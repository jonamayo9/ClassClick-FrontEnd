import { useEffect, useMemo, useState } from 'react'
import { useParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { apiService, getApiError } from '@/lib/api'
import { useAuth } from '@/stores/auth'
import { useToast } from '@/components/ui/toast'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Modal } from '@/components/ui/modal'
import { Pagination } from '@/components/ui/pagination'
import { NatatoriosPageHeader } from '../components/page-header'
import { NATATORIOS_PERMISSIONS } from '@/hooks/useNatatoriosPermission'
import { cn } from '@/lib/utils'
import { KeyRound, Crown, ArrowRight, Pencil, UserPlus, RefreshCw, ShieldCheck } from 'lucide-react'

interface PermissionUserDto {
  userId: string
  fullName: string
  email: string
  role: string
  isSuperAdmin: boolean
  isGeneralAdmin: boolean
  isDirectGeneralAdmin: boolean
  isDirectAdmin: boolean
  permissions: Record<string, boolean>
}

interface PermissionsListDto {
  users: PermissionUserDto[]
  functionalCodes: string[]
  page: number
  pageSize: number
  totalCount: number
  totalPages: number
}

function initialsOf(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  const first = parts[0]?.charAt(0) ?? ''
  const second = parts.length > 1 ? parts[parts.length - 1].charAt(0) : ''
  return (first + second).toUpperCase() || '?'
}

export function NatatoriosPermissionsPage() {
  const { companySlug } = useParams<{ companySlug: string }>()
  const slug = companySlug ?? ''
  const toast = useToast()
  const { fetchCompanies, user: authUser } = useAuth()

  const [searchInput, setSearchInput] = useState('')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(20)

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setSearch(searchInput)
      setPage(1)
    }, 300)
    return () => window.clearTimeout(timer)
  }, [searchInput])

  const effectiveQuery = useQuery({
    queryKey: ['natatorios-actor-effective', slug],
    queryFn: () => apiService.get<Record<string, boolean>>(`/api/natatorios/${slug}/permissions/effective`),
    enabled: !!slug,
    retry: false,
  })

  const usersQuery = useQuery({
    queryKey: ['natatorios-permission-users', slug, search, page, pageSize],
    queryFn: () =>
      apiService.get<PermissionsListDto>(
        `/api/natatorios/${slug}/permissions/users?search=${encodeURIComponent(search)}&page=${page}&pageSize=${pageSize}`,
      ),
    enabled: !!slug,
    placeholderData: (previous) => previous,
    retry: false,
  })

  const [drafts, setDrafts] = useState<Record<string, Record<string, boolean>>>({})
  const [editingUserId, setEditingUserId] = useState<string | null>(null)
  const [savingId, setSavingId] = useState<string | null>(null)

  const [createOpen, setCreateOpen] = useState(false)
  const [creating, setCreating] = useState(false)
  const [createForm, setCreateForm] = useState({ firstName: '', lastName: '', email: '', password: '', confirmPassword: '' })
  const [createError, setCreateError] = useState('')
  const [createPerms, setCreatePerms] = useState<Record<string, boolean>>({})

  const [resetTarget, setResetTarget] = useState<PermissionUserDto | null>(null)
  const [resetForm, setResetForm] = useState({ password: '', confirm: '' })
  const [resetError, setResetError] = useState('')
  const [resetting, setResetting] = useState(false)

  const users = usersQuery.data?.users ?? []

  const draftFor = (userId: string): Record<string, boolean> => {
    if (drafts[userId]) return drafts[userId]
    return users.find((user) => user.userId === userId)?.permissions ?? {}
  }

  const toggle = (userId: string, code: string) => {
    setDrafts((prev) => {
      const current = draftFor(userId)
      return { ...prev, [userId]: { ...current, [code]: !current[code] } }
    })
  }

  const resetDraft = (userId: string) => {
    setDrafts((prev) => {
      const next = { ...prev }
      delete next[userId]
      return next
    })
    setEditingUserId((current) => (current === userId ? null : current))
  }

  const dirtyUsers = useMemo(
    () => (usersQuery.data?.users ?? []).filter((user) => {
      const draft = drafts[user.userId]
      if (!draft) return false
      return NATATORIOS_PERMISSIONS.some(
        (permission) => (draft[permission.code] ?? false) !== (user.permissions[permission.code] ?? false),
      )
    }),
    [usersQuery.data, drafts],
  )

  function guardDirtyNavigation(): boolean {
    if (dirtyUsers.length === 0) return true
    toast('Guardá o cancelá los cambios actuales antes de cambiar de página o búsqueda.', 'error')
    return false
  }

  function beginEdit(userId: string) {
    if (
      editingUserId &&
      editingUserId !== userId &&
      dirtyUsers.some((item) => item.userId === editingUserId)
    ) {
      toast('Guardá o cancelá los cambios actuales antes de editar otro administrador.', 'error')
      return
    }

    setEditingUserId(userId)
  }

  async function saveUser(user: PermissionUserDto) {
    const draft = draftFor(user.userId)

    if (
      authUser?.id === user.userId &&
      draft['natatorios-admin-management'] !== true
    ) {
      toast('No podés quitarte a vos mismo la gestión de administradores.', 'error')
      return
    }

    setSavingId(user.userId)
    try {
      await apiService.put(`/api/natatorios/${slug}/permissions/users/${user.userId}`, {
        permissions: draft,
      })
      resetDraft(user.userId)
      toast('Permisos guardados.')
      await fetchCompanies()
      await effectiveQuery.refetch()
      await usersQuery.refetch()
    } catch (err) {
      toast(getApiError(err) || 'No se pudieron guardar los permisos.', 'error')
    } finally {
      setSavingId(null)
    }
  }

  function openCreate() {
    setCreateForm({ firstName: '', lastName: '', email: '', password: '', confirmPassword: '' })
    setCreateError('')
    // Los administradores secundarios no reciben permisos automáticamente.
    setCreatePerms({})
    setCreateOpen(true)
  }

  function validateCreate(): string {
    if (!createForm.firstName.trim() || !createForm.lastName.trim() || !createForm.email.trim()) {
      return 'Nombre, apellido y email son obligatorios.'
    }
    if (!createForm.password) return 'La contraseña es obligatoria.'
    if (createForm.password.length < 8) return 'La contraseña debe tener al menos 8 caracteres.'
    if (createForm.password !== createForm.confirmPassword) return 'Las contraseñas no coinciden.'
    return ''
  }

  async function handleCreate() {
    const error = validateCreate()
    if (error) {
      setCreateError(error)
      return
    }

    setCreating(true)
    setCreateError('')

    try {
      await apiService.post(`/api/natatorios/${slug}/permissions/users`, {
        firstName: createForm.firstName.trim(),
        lastName: createForm.lastName.trim(),
        email: createForm.email.trim(),
        password: createForm.password,
        permissions: createPerms,
      })
      setCreateOpen(false)
      toast('Administrador creado correctamente.')
      await fetchCompanies()
      await usersQuery.refetch()
    } catch (err) {
      setCreateError(getApiError(err) || 'No se pudo crear el administrador.')
    } finally {
      setCreating(false)
    }
  }

  function openReset(user: PermissionUserDto) {
    setResetTarget(user)
    setResetForm({ password: '', confirm: '' })
    setResetError('')
  }

  async function handleReset() {
    if (!resetTarget) return
    if (!resetForm.password) { setResetError('La contraseña es obligatoria.'); return }
    if (resetForm.password.length < 8) { setResetError('La contraseña debe tener al menos 8 caracteres.'); return }
    if (resetForm.password !== resetForm.confirm) { setResetError('Las contraseñas no coinciden.'); return }

    setResetting(true)
    setResetError('')

    try {
      await apiService.put(`/api/natatorios/${slug}/permissions/users/${resetTarget.userId}/password`, {
        newPassword: resetForm.password,
      })
      setResetTarget(null)
      toast('Contraseña actualizada correctamente.')
    } catch (err) {
      setResetError(getApiError(err) || 'No se pudo actualizar la contraseña.')
    } finally {
      setResetting(false)
    }
  }

  return (
    <div className="flex flex-col gap-4 sm:gap-5">
      <NatatoriosPageHeader
        title="Roles y Permisos"
        description="Asigná el acceso de cada administrador a los módulos de ClassClick Natatorios."
        actions={
          <Button className="h-10 bg-[#3478FF] text-white hover:bg-[#2563EB]" onClick={openCreate}>
            <UserPlus className="h-4 w-4" aria-hidden="true" />
            Agregar administrador
          </Button>
        }
      />

      <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-white/10 dark:bg-[#0D1A2E]">
        <Input
          value={searchInput}
          onChange={(event) => {
            if (!guardDirtyNavigation()) return
            setSearchInput(event.target.value)
          }}
          placeholder="Buscar administrador por nombre o email..."
        />
      </div>
      {usersQuery.isLoading ? (
        <div className="space-y-4">
          {[0, 1].map((index) => (
            <div
              key={index}
              className="h-52 animate-pulse rounded-2xl border border-slate-200 bg-white p-5 dark:border-white/10 dark:bg-[#0D1A2E]"
            />
          ))}
        </div>
      ) : usersQuery.isError ? (
        <p className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-600 dark:border-red-900 dark:bg-red-950/40 dark:text-red-400">
          No se pudo cargar la lista de administradores.
        </p>
      ) : users.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center dark:border-white/10 dark:bg-[#0D1A2E]">
          <KeyRound className="mx-auto h-8 w-8 text-slate-400" aria-hidden="true" />
          <p className="mt-3 text-sm font-semibold text-slate-700 dark:text-slate-200">
            No hay administradores para configurar
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Los permisos se asignan por administrador de la institución.
          </p>
        </div>
      ) : (
        <div className="space-y-5">
          {users.map((user) => {
            const draft = draftFor(user.userId)
            const editing = editingUserId === user.userId
            const dirty = dirtyUsers.some((item) => item.userId === user.userId)

            return (
              <div
                key={user.userId}
                className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-white/10 dark:bg-[#0D1A2E]"
              >
                <div className="flex flex-wrap items-center gap-3">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-cyan-500/10 text-sm font-bold text-cyan-600 dark:text-cyan-400">
                    {initialsOf(user.fullName)}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm font-bold text-slate-900 dark:text-white">{user.fullName || 'Sin nombre'}</p>
                      {user.isSuperAdmin && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/10 px-2 py-0.5 text-[10px] font-bold text-amber-700 dark:text-amber-400">
                          <Crown className="h-3 w-3" aria-hidden="true" />
                          SuperAdmin
                        </span>
                      )}
                      {user.isGeneralAdmin && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 px-2 py-0.5 text-[10px] font-bold text-emerald-700 dark:text-emerald-400">
                          <ShieldCheck className="h-3 w-3" aria-hidden="true" />
                          {user.isDirectGeneralAdmin ? 'Administrador general' : 'Administrador general (padre)'}
                        </span>
                      )}
                    </div>
                    <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                      {user.email}
                      {user.role ? <span className="ml-1.5 text-slate-400 dark:text-slate-500">· Rol: {user.role}</span> : null}
                    </p>
                  </div>
                  {user.isSuperAdmin || user.isGeneralAdmin || !user.isDirectAdmin ? (
                    <span className="rounded-full bg-slate-500/10 px-2.5 py-1 text-[10px] font-bold text-slate-500 dark:text-slate-400">
                      No editable
                    </span>
                  ) : !editing ? (
                    <div className="flex flex-wrap items-center gap-2">
                      <Button variant="outline" size="sm" onClick={() => beginEdit(user.userId)}>
                        <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                        Editar permisos
                      </Button>
                      <Button variant="outline" size="sm" onClick={() => openReset(user)}>
                        <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                        Restablecer contraseña
                      </Button>
                    </div>
                  ) : null}
                </div>

                {user.isSuperAdmin ? (
                  <p className="mt-4 rounded-xl border border-amber-200/70 bg-amber-500/[0.06] p-3 text-xs text-amber-700 dark:border-amber-500/20 dark:text-amber-400">
                    Acceso total a todos los módulos. Los permisos de un SuperAdmin no se pueden modificar.
                  </p>
                ) : user.isGeneralAdmin ? (
                  <p className="mt-4 rounded-xl border border-emerald-200/70 bg-emerald-500/[0.06] p-3 text-xs text-emerald-700 dark:border-emerald-500/20 dark:text-emerald-400">
                    {user.isDirectGeneralAdmin
                      ? 'Administrador general con acceso completo persistente. La condición se asigna, transfiere o revoca desde SuperAdmin; sus filas granulares quedan preservadas.'
                      : 'Administrador general de la empresa padre. La condición general no se hereda a esta sede; sus permisos se administran en la empresa padre.'}
                  </p>
                ) : !user.isDirectAdmin ? (
                  <p className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs text-slate-600 dark:border-white/10 dark:bg-white/[0.03] dark:text-slate-300">
                    Este administrador pertenece a la empresa padre. Sus permisos y credenciales se administran desde esa empresa.
                  </p>
                ) : editing ? (
                  <>
                    <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                      {NATATORIOS_PERMISSIONS.map((permission) => {
                        const enabled = draft[permission.code] ?? false
                        const canGrant = effectiveQuery.data?.[permission.code] === true
                        return (
                          <button
                            key={permission.code}
                            type="button"
                            title={!canGrant && !enabled ? 'No tenés este permiso para otorgarlo.' : permission.description}
                            disabled={!canGrant && !enabled}
                            onClick={() => toggle(user.userId, permission.code)}
                            className={cn(
                              'flex items-start gap-2.5 rounded-xl border p-3 text-left transition disabled:cursor-not-allowed disabled:opacity-50',
                              enabled
                                ? 'border-cyan-500/40 bg-cyan-500/[0.06] dark:bg-cyan-500/10'
                                : 'border-slate-200 bg-white hover:bg-slate-50 dark:border-white/10 dark:bg-white/[0.02] dark:hover:bg-white/[0.05]',
                            )}
                          >
                            <span
                              className={cn(
                                'mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border transition',
                                enabled
                                  ? 'border-cyan-600 bg-cyan-600 text-white'
                                  : 'border-slate-300 bg-white dark:border-slate-600 dark:bg-slate-900',
                              )}
                            >
                              {enabled && (
                                <svg className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                                  <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                                </svg>
                              )}
                            </span>
                            <span className="min-w-0">
                              <span className="block text-xs font-bold text-slate-800 dark:text-slate-100">{permission.label}</span>
                              <span className="mt-0.5 block text-[11px] leading-snug text-slate-500 dark:text-slate-400">
                                {permission.description}
                              </span>
                            </span>
                          </button>
                        )
                      })}
                    </div>

                    <div className="mt-4 flex items-center justify-end gap-2 border-t border-slate-100 pt-3 dark:border-white/[0.06]">
                      <Button variant="outline" size="sm" disabled={savingId !== null} onClick={() => resetDraft(user.userId)}>
                        Cancelar
                      </Button>
                      <Button
                        size="sm"
                        disabled={!dirty || savingId !== null}
                        loading={savingId === user.userId}
                        onClick={() => saveUser(user)}
                      >
                        Guardar cambios
                        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </Button>
                    </div>
                  </>
                ) : (
                  <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-6">
                    {NATATORIOS_PERMISSIONS.map((permission) => {
                      const enabled = draft[permission.code] ?? false
                      return (
                        <div
                          key={permission.code}
                          title={permission.description}
                          className={cn(
                            'flex items-center justify-between gap-1 rounded-lg border px-2 py-1.5',
                            enabled
                              ? 'border-cyan-500/30 bg-cyan-500/[0.06]'
                              : 'border-slate-200 bg-slate-50/60 dark:border-white/10 dark:bg-white/[0.02]',
                          )}
                        >
                          <span
                            className={cn(
                              'truncate text-[11px] font-semibold',
                              enabled ? 'text-cyan-700 dark:text-cyan-400' : 'text-slate-400 dark:text-slate-500',
                            )}
                          >
                            {permission.label}
                          </span>
                          <span
                            className={cn(
                              'shrink-0 text-[10px] font-bold',
                              enabled ? 'text-cyan-600 dark:text-cyan-400' : 'text-slate-400 dark:text-slate-500',
                            )}
                          >
                            {enabled ? 'Activo' : 'Inactivo'}
                          </span>
                        </div>
                      )
                    })}
                  </div>
                )}
              </div>
            )
          })}
          <Pagination
            page={page}
            pageSize={pageSize}
            totalCount={usersQuery.data?.totalCount ?? 0}
            onPageChange={(next) => {
              if (!guardDirtyNavigation()) return
              setPage(next)
            }}
            pageSizeOptions={[10, 20, 50, 100]}
            onPageSizeChange={(size) => {
              if (!guardDirtyNavigation()) return
              setPageSize(size)
              setPage(1)
            }}
            showPageNumbers
            loading={usersQuery.isFetching}
          />
        </div>
      )}

      <Modal
        open={createOpen}
        onClose={() => { if (!creating) setCreateOpen(false) }}
        ariaLabel="Agregar administrador"
        title="Agregar administrador"
        className="sm:max-w-xl"
      >
        <div className="space-y-5 px-5 py-5 sm:px-6">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="block">
              <span className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">Nombre *</span>
              <Input
                value={createForm.firstName}
                onChange={(e) => setCreateForm((form) => ({ ...form, firstName: e.target.value }))}
                placeholder="Nombre"
              />
            </label>
            <label className="block">
              <span className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">Apellido *</span>
              <Input
                value={createForm.lastName}
                onChange={(e) => setCreateForm((form) => ({ ...form, lastName: e.target.value }))}
                placeholder="Apellido"
              />
            </label>
          </div>

          <label className="block">
            <span className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">Email *</span>
            <Input
              type="email"
              value={createForm.email}
              onChange={(e) => setCreateForm((form) => ({ ...form, email: e.target.value }))}
              placeholder="email@institucion.com"
            />
          </label>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="block">
              <span className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">Contraseña *</span>
              <Input
                type="password"
                autoComplete="new-password"
                value={createForm.password}
                onChange={(e) => setCreateForm((form) => ({ ...form, password: e.target.value }))}
                placeholder="Contraseña"
              />
            </label>
            <label className="block">
              <span className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">Repetir contraseña *</span>
              <Input
                type="password"
                autoComplete="new-password"
                value={createForm.confirmPassword}
                onChange={(e) => setCreateForm((form) => ({ ...form, confirmPassword: e.target.value }))}
                placeholder="Repetir contraseña"
              />
            </label>
          </div>

          {createError && <p className="text-xs font-medium text-red-500">{createError}</p>}

          <div>
            <p className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Permisos
            </p>
            <p className="mb-3 text-xs text-slate-500 dark:text-slate-400">
              El administrador nuevo comienza sin permisos. Marcá únicamente los que necesite.
            </p>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {NATATORIOS_PERMISSIONS.map((permission) => {
                const enabled = createPerms[permission.code] ?? false
                const canGrant = effectiveQuery.data?.[permission.code] === true
                return (
                  <button
                    key={permission.code}
                    type="button"
                    title={!canGrant ? 'No tenés este permiso para otorgarlo.' : permission.description}
                    disabled={!canGrant}
                    onClick={() => setCreatePerms((prev) => ({ ...prev, [permission.code]: !prev[permission.code] }))}
                    className={cn(
                      'flex items-start gap-2.5 rounded-xl border p-2.5 text-left transition disabled:cursor-not-allowed disabled:opacity-50',
                      enabled
                        ? 'border-cyan-500/40 bg-cyan-500/[0.06] dark:bg-cyan-500/10'
                        : 'border-slate-200 bg-white hover:bg-slate-50 dark:border-white/10 dark:bg-white/[0.02] dark:hover:bg-white/[0.05]',
                    )}
                  >
                    <span
                      className={cn(
                        'mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border transition',
                        enabled
                          ? 'border-cyan-600 bg-cyan-600 text-white'
                          : 'border-slate-300 bg-white dark:border-slate-600 dark:bg-slate-900',
                      )}
                    >
                      {enabled && (
                        <svg className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                          <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                        </svg>
                      )}
                    </span>
                    <span className="min-w-0">
                      <span className="block text-xs font-bold text-slate-800 dark:text-slate-100">{permission.label}</span>
                      <span className="mt-0.5 block text-[11px] leading-snug text-slate-500 dark:text-slate-400">
                        {permission.description}
                      </span>
                    </span>
                  </button>
                )
              })}
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 border-t border-slate-100 pt-4 dark:border-white/[0.06]">
            <Button variant="outline" size="sm" disabled={creating} onClick={() => setCreateOpen(false)}>
              Cancelar
            </Button>
            <Button size="sm" loading={creating} onClick={handleCreate}>
              Crear administrador
            </Button>
          </div>
        </div>
      </Modal>

      <Modal
        open={resetTarget !== null}
        onClose={() => { if (!resetting) setResetTarget(null) }}
        ariaLabel="Restablecer contraseña"
        title="Restablecer contraseña"
        className="sm:max-w-md"
      >
        <div className="space-y-4 px-5 py-5 sm:px-6">
          {resetTarget && (
            <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-3 dark:border-white/10 dark:bg-white/[0.02]">
              <p className="text-sm font-bold text-slate-900 dark:text-white">{resetTarget.fullName}</p>
              <p className="text-xs text-slate-500 dark:text-slate-400">{resetTarget.email}</p>
            </div>
          )}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="block">
              <span className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">Nueva contraseña *</span>
              <Input
                type="password"
                autoComplete="new-password"
                value={resetForm.password}
                onChange={(e) => setResetForm((form) => ({ ...form, password: e.target.value }))}
                placeholder="Nueva contraseña"
              />
            </label>
            <label className="block">
              <span className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">Repetir contraseña *</span>
              <Input
                type="password"
                autoComplete="new-password"
                value={resetForm.confirm}
                onChange={(e) => setResetForm((form) => ({ ...form, confirm: e.target.value }))}
                placeholder="Repetir contraseña"
              />
            </label>
          </div>
          {resetError && <p className="text-xs font-medium text-red-500">{resetError}</p>}
          <div className="flex items-center justify-end gap-2 border-t border-slate-100 pt-4 dark:border-white/[0.06]">
            <Button variant="outline" size="sm" disabled={resetting} onClick={() => setResetTarget(null)}>
              Cancelar
            </Button>
            <Button size="sm" loading={resetting} onClick={handleReset}>
              Guardar contraseña
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  )
}
