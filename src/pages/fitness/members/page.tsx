import { useEffect, useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { useQuery, useQueryClient } from '@tanstack/react-query'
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
import { Pagination } from '@/components/ui/pagination'
import { DatePicker } from '@/components/ui/date-picker'
import { FitnessPageHeader } from '../components/page-header'
import { FitnessKpiCard } from '../components/kpi-card'
import { localDateLabel, todayIsoDate } from '@/lib/fitness'
import type { FitnessMember, FitnessMemberList } from '@/types/fitness'
import { Eye, Pencil, Plus, Power, RotateCcw, Search, Trash2, UserCheck, UserRoundX, Users } from 'lucide-react'

interface MemberForm {
  username: string
  password: string
  firstName: string
  lastName: string
  email: string
  dni: string
  phone: string
  whatsAppNumber: string
  dateOfBirth: string
  joinedOn: string
  isActive: boolean
  administrativeNotes: string
}

const EMPTY_FORM: MemberForm = {
  username: '',
  password: '',
  firstName: '',
  lastName: '',
  email: '',
  dni: '',
  phone: '',
  whatsAppNumber: '',
  dateOfBirth: '',
  joinedOn: todayIsoDate(),
  isActive: true,
  administrativeNotes: '',
}

export function FitnessMembersPage() {
  const { companySlug } = useParams<{ companySlug: string }>()
  const [searchParams] = useSearchParams()
  const slug = companySlug ?? ''
  const toast = useToast()
  const qc = useQueryClient()

  const [searchInput, setSearchInput] = useState('')
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [page, setPage] = useState(1)
  const pageSize = 25

  const [formOpen, setFormOpen] = useState(searchParams.get('new') === '1')
  const [editing, setEditing] = useState<FitnessMember | null>(null)
  const [form, setForm] = useState<MemberForm>(EMPTY_FORM)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [formError, setFormError] = useState('')
  const [saving, setSaving] = useState(false)
  const [togglingId, setTogglingId] = useState('')
  const [deleteTarget, setDeleteTarget] = useState<FitnessMember | null>(null)
  const [deleting, setDeleting] = useState(false)

  useEffect(() => {
    const timer = window.setTimeout(() => { setSearch(searchInput); setPage(1) }, 300)
    return () => window.clearTimeout(timer)
  }, [searchInput])

  const membersQuery = useQuery({
    queryKey: ['fitness-members', slug, search, statusFilter, page],
    queryFn: () => {
      const params = new URLSearchParams({ page: String(page), pageSize: String(pageSize) })
      if (search) params.set('search', search)
      if (statusFilter) params.set('isActive', statusFilter)
      return apiService.get<FitnessMemberList>(`/api/admin/${slug}/fitness/members?${params}`)
    },
    enabled: !!slug,
    placeholderData: (previous) => previous,
  })

  const members = membersQuery.data?.items ?? []
  const total = membersQuery.data?.totalCount ?? 0
  const hasFilters = !!search || !!statusFilter

  function openCreate() {
    setEditing(null)
    setForm({ ...EMPTY_FORM, joinedOn: todayIsoDate() })
    setErrors({})
    setFormError('')
    setFormOpen(true)
  }

  function openEdit(member: FitnessMember) {
    setEditing(member)
    setForm({
      username: member.username ?? '',
      password: '',
      firstName: member.firstName,
      lastName: member.lastName,
      email: member.email ?? '',
      dni: member.dni ?? '',
      phone: member.phone ?? '',
      whatsAppNumber: member.whatsAppNumber ?? '',
      dateOfBirth: member.dateOfBirth ? member.dateOfBirth.slice(0, 10) : '',
      joinedOn: member.joinedOn,
      isActive: member.isActive,
      administrativeNotes: member.administrativeNotes ?? '',
    })
    setErrors({})
    setFormError('')
    setFormOpen(true)
  }

  function validate() {
    const next: Record<string, string> = {}
    if (!form.firstName.trim()) next.firstName = 'El nombre es obligatorio.'
    if (!form.lastName.trim()) next.lastName = 'El apellido es obligatorio.'
    if (!editing) {
      if (!form.username.trim()) next.username = 'El usuario de ingreso es obligatorio.'
      else if (/\s/.test(form.username.trim())) next.username = 'El usuario de ingreso no puede contener espacios.'
      if (!form.password) next.password = 'La contraseña es obligatoria.'
      else if (form.password.length < 8) next.password = 'La contraseña debe tener al menos 8 caracteres.'
    }
    if (form.email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(form.email)) next.email = 'Ingresá un correo electrónico válido.'
    setErrors(next)
    return Object.keys(next).length === 0
  }

  async function save() {
    if (!validate()) return
    setSaving(true)
    try {
      const payload = {
        firstName: form.firstName.trim(),
        lastName: form.lastName.trim(),
        email: form.email.trim() || null,
        dni: form.dni.trim() || null,
        phone: form.phone.trim() || null,
        whatsAppNumber: form.whatsAppNumber.trim() || null,
        dateOfBirth: form.dateOfBirth || null,
        joinedOn: form.joinedOn || null,
        isActive: form.isActive,
        administrativeNotes: form.administrativeNotes.trim() || null,
        ...(editing
          ? {}
          : {
              username: form.username.trim().toLowerCase(),
              password: form.password,
            }),
      }

      if (editing) {
        await apiService.put(`/api/admin/${slug}/fitness/members/${editing.id}`, payload)
        toast('Socio actualizado.')
      } else {
        await apiService.post(`/api/admin/${slug}/fitness/members`, payload)
        toast('Socio registrado.')
      }

      setFormOpen(false)
      setEditing(null)
      await membersQuery.refetch()
    } catch (error) {
      const message = getApiError(error) || 'No se pudo guardar el socio.'
      if (message.toLowerCase().includes('usuario de ingreso')) {
        setErrors({ username: message })
      } else if (message.toLowerCase().includes('email') || message.toLowerCase().includes('correo')) {
        setErrors({ email: message })
      } else {
        setFormError(message)
      }
      toast(message, 'error')
    } finally {
      setSaving(false)
    }
  }

  async function toggle(member: FitnessMember) {
    setTogglingId(member.id)
    try {
      await apiService.patch(`/api/admin/${slug}/fitness/members/${member.id}/active`, {
        isActive: !member.isActive,
      })
      toast(member.isActive ? 'Socio desactivado.' : 'Socio activado.')
      await membersQuery.refetch()
    } catch (error) {
      toast(getApiError(error) || 'No se pudo cambiar el estado.', 'error')
    } finally {
      setTogglingId('')
    }
  }

  async function deleteMember() {
    if (!deleteTarget) return
    setDeleting(true)
    try {
      await apiService.del(`/api/admin/${slug}/fitness/members/${deleteTarget.id}`)
      toast('Socio eliminado.')
      setDeleteTarget(null)
      qc.invalidateQueries({ queryKey: ['fitness-members'] })
    } catch (error) {
      toast(getApiError(error) || 'No se pudo eliminar el socio.', 'error')
    } finally {
      setDeleting(false)
    }
  }

  const totalMembers = membersQuery.data?.totalMembers ?? 0
  const activeMembers = membersQuery.data?.activeMembers ?? 0

  return (
    <div className="flex flex-col gap-4 sm:gap-5">
      <FitnessPageHeader
        title="Socios"
        description="Personas vinculadas operativamente a la institución. El alta de socio no crea membresías ni cuotas."
        actions={
          <Button className="h-10 bg-blue-600 text-white hover:bg-blue-500" onClick={openCreate}>
            <Plus className="h-4 w-4" />
            Nuevo socio
          </Button>
        }
      />

      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-3.5">
        <FitnessKpiCard icon={<Users className="h-5 w-5" />} tone="violet" value={totalMembers} label="Total de socios" />
        <FitnessKpiCard icon={<UserCheck className="h-5 w-5" />} tone="green" value={activeMembers} label="Activos" hint={totalMembers > 0 ? `${Math.round((activeMembers / totalMembers) * 100)}% del total` : undefined} />
        <FitnessKpiCard icon={<UserRoundX className="h-5 w-5" />} tone="amber" value={Math.max(0, totalMembers - activeMembers)} label="Inactivos" />
      </div>

      <Card className="p-4 sm:p-5">
        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
          <div className="relative min-w-0 sm:flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <Input
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              placeholder="Buscar por nombre, DNI, email..."
              className="pl-10"
            />
          </div>
          <div className="sm:w-44">
            <Select value={statusFilter} onChange={(event) => { setStatusFilter(event.target.value); setPage(1) }}>
              <option value="">Todos los estados</option>
              <option value="true">Activos</option>
              <option value="false">Inactivos</option>
            </Select>
          </div>
          <Button variant="outline" className="h-11 shrink-0" onClick={() => { setSearchInput(''); setSearch(''); setStatusFilter(''); setPage(1) }}>
            <RotateCcw className="h-4 w-4" />
            Limpiar
          </Button>
        </div>
      </Card>

      {membersQuery.isLoading ? (
        <div className="flex justify-center py-16"><Spinner /></div>
      ) : membersQuery.isError ? (
        <Card className="border-red-200 bg-red-50 text-sm text-red-600 dark:border-red-900 dark:bg-red-950/30 dark:text-red-400">
          No se pudieron cargar los socios.
        </Card>
      ) : members.length === 0 ? (
        <Card>
          <EmptyState
            icon={<Users className="h-10 w-10 text-slate-400" />}
            title={hasFilters ? 'No hay socios que coincidan' : 'Todavía no hay socios'}
            description={hasFilters
              ? 'Probá con otro nombre, documento o estado.'
              : 'Registrá el primer socio para comenzar a contratar membresías.'}
            action={!hasFilters ? { label: 'Registrar socio', onClick: openCreate } : undefined}
            actionClassName="bg-blue-600 text-white hover:bg-blue-500"
          />
        </Card>
      ) : (
        <Card className="overflow-hidden p-0">
          <div className="hidden md:block">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 text-left text-[11px] font-semibold uppercase tracking-[0.4px] text-slate-400 dark:border-slate-800 dark:text-slate-400">
                <tr>
                  <th className="px-3 py-3 font-semibold">Socio</th>
                  <th className="px-3 py-3 font-semibold">Documento</th>
                  <th className="px-3 py-3 font-semibold">Contacto</th>
                  <th className="px-3 py-3 font-semibold">Membresías</th>
                  <th className="px-3 py-3 text-center font-semibold">Estado</th>
                  <th className="px-3 py-3 text-right font-semibold">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {members.map((member) => (
                  <tr key={member.id} className="transition-colors duration-150 hover:bg-slate-50 dark:hover:bg-slate-800/40">
                    <td className="px-3 py-2.5">
                      <Link to={`/fitness/${slug}/members/${member.id}`} className="font-semibold text-slate-900 hover:text-emerald-600 dark:text-white dark:hover:text-emerald-400">
                        {member.fullName}
                      </Link>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {member.memberNumber ? `Socio ${member.memberNumber}` : 'Sin número'} · Alta {localDateLabel(member.joinedOn)}
                      </p>
                    </td>
                    <td className="px-3 py-2.5 text-slate-700 dark:text-slate-200">{member.dni || '-'}</td>
                    <td className="px-3 py-2.5 text-xs text-slate-600 dark:text-slate-300">
                      <p>{member.email || 'Sin email'}</p>
                      <p>{member.phone || member.whatsAppNumber || '-'}</p>
                    </td>
                    <td className="max-w-[230px] px-3 py-2.5">
                      <div className="flex flex-wrap gap-1">
                        <Badge variant={member.activeMembershipsCount > 0 ? 'success' : 'default'}>
                          {member.activeMembershipsCount} activa(s)
                        </Badge>
                        {member.pendingCoveragesCount > 0 && (
                          <Badge variant="warning">{member.pendingCoveragesCount} pendiente(s)</Badge>
                        )}
                      </div>
                      {member.activeCoveragesSummary && (
                        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{member.activeCoveragesSummary}</p>
                      )}
                    </td>
                    <td className="px-3 py-2.5">
                      <Badge variant={member.isActive ? 'success' : 'default'}>
                        {member.isActive ? 'Activo' : 'Inactivo'}
                      </Badge>
                    </td>
                    <td className="px-3 py-2.5">
                      <div className="flex justify-end gap-1">
                        <Link to={`/fitness/${slug}/members/${member.id}`} aria-label="Ver detalle"
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-600 transition hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800">
                          <Eye className="h-4 w-4" aria-hidden="true" />
                        </Link>
                        <Button variant="ghost" size="sm" onClick={() => openEdit(member)} title="Editar"><Pencil className="h-4 w-4" /></Button>
                        <Button variant="ghost" size="sm" loading={togglingId === member.id} onClick={() => toggle(member)} title={member.isActive ? 'Desactivar' : 'Activar'}>
                          <Power className="h-4 w-4" />
                        </Button>
                        <Button variant="ghost" size="sm" onClick={() => setDeleteTarget(member)} title="Eliminar socio" aria-label="Eliminar socio">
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
            {members.map((member) => (
              <div key={member.id} className="space-y-3 p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <Link to={`/fitness/${slug}/members/${member.id}`} className="font-semibold text-slate-900 dark:text-white">
                      {member.fullName}
                    </Link>
                    <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                      {member.memberNumber ? `Socio ${member.memberNumber}` : 'Sin número'} · {member.dni || 'Sin documento'}
                    </p>
                    <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{member.email || member.phone || 'Sin contacto'}</p>
                    {member.activeCoveragesSummary && (
                      <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{member.activeCoveragesSummary}</p>
                    )}
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      <Badge variant={member.isActive ? 'success' : 'default'}>{member.isActive ? 'Activo' : 'Inactivo'}</Badge>
                      <Badge variant={member.activeMembershipsCount > 0 ? 'success' : 'default'}>
                        {member.activeMembershipsCount} activa(s)
                      </Badge>
                      {member.pendingCoveragesCount > 0 && <Badge variant="warning">{member.pendingCoveragesCount} pendiente(s)</Badge>}
                    </div>
                  </div>
                </div>
                <div className="flex justify-end gap-1">
                  <Link to={`/fitness/${slug}/members/${member.id}`} aria-label="Ver detalle"
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-600 transition hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800">
                    <Eye className="h-4 w-4" aria-hidden="true" />
                  </Link>
                  <Button variant="ghost" size="sm" onClick={() => openEdit(member)} aria-label="Editar socio"><Pencil className="h-4 w-4" /></Button>
                  <Button variant="ghost" size="sm" loading={togglingId === member.id} onClick={() => toggle(member)} aria-label={member.isActive ? 'Desactivar socio' : 'Activar socio'}><Power className="h-4 w-4" /></Button>
                  <Button variant="ghost" size="sm" onClick={() => setDeleteTarget(member)} aria-label="Eliminar socio"><Trash2 className="h-4 w-4 text-rose-600" /></Button>
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}

      {members.length > 0 && (
        <Pagination
          page={page}
          pageSize={pageSize}
          totalCount={total}
          onPageChange={setPage}
          showPageNumbers
        />
      )}

      <Modal
        open={formOpen}
        onClose={() => { if (!saving) setFormOpen(false) }}
        title={editing ? 'Editar socio' : 'Nuevo socio'}
        description={editing ? 'Actualizá los datos operativos del socio.' : 'Registrá un nuevo socio y configurá sus datos de acceso.'}
        className="sm:max-w-2xl"
      >
        <div className="max-h-[75vh] space-y-5 overflow-y-auto px-5 py-5 sm:px-6">
          <section className="space-y-3">
            <p className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Datos personales</p>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <label className="block">
                <span className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">Nombre *</span>
                <Input value={form.firstName} onChange={(event) => setForm((current) => ({ ...current, firstName: event.target.value }))} />
                {errors.firstName && <p className="mt-1 text-xs text-red-500">{errors.firstName}</p>}
              </label>
              <label className="block">
                <span className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">Apellido *</span>
                <Input value={form.lastName} onChange={(event) => setForm((current) => ({ ...current, lastName: event.target.value }))} />
                {errors.lastName && <p className="mt-1 text-xs text-red-500">{errors.lastName}</p>}
              </label>
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <label className="block">
                <span className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">Documento</span>
                <Input value={form.dni} onChange={(event) => setForm((current) => ({ ...current, dni: event.target.value }))} />
              </label>
              <div>
                <p className="mb-1 text-xs font-semibold text-slate-600 dark:text-slate-400">Fecha de nacimiento</p>
                <DatePicker
                  value={form.dateOfBirth}
                  onChange={(value) => setForm((current) => ({ ...current, dateOfBirth: value }))}
                  placeholder="Opcional"
                  variant="birthDate"
                />
              </div>
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <label className="block">
                <span className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">Teléfono</span>
                <Input value={form.phone} onChange={(event) => setForm((current) => ({ ...current, phone: event.target.value }))} />
              </label>
              <label className="block">
                <span className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">WhatsApp</span>
                <Input value={form.whatsAppNumber} onChange={(event) => setForm((current) => ({ ...current, whatsAppNumber: event.target.value }))} />
              </label>
            </div>
          </section>

          <section className="space-y-3">
            <p className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Datos de acceso</p>
            <label className="block">
              <span className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">Usuario de ingreso *</span>
              <Input
                value={form.username}
                onChange={(event) => setForm((current) => ({ ...current, username: event.target.value }))}
                autoComplete="username"
                disabled={!!editing}
              />
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Puede ser un correo electrónico, DNI o nombre de usuario. Debe ser único.</p>
              {errors.username && <p className="mt-1 text-xs text-red-500">{errors.username}</p>}
            </label>
            <label className="block">
              <span className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">Correo electrónico</span>
              <Input type="text" inputMode="email" value={form.email} onChange={(event) => setForm((current) => ({ ...current, email: event.target.value }))} placeholder="Opcional" />
              {errors.email && <p className="mt-1 text-xs text-red-500">{errors.email}</p>}
            </label>
            {!editing && (
              <label className="block">
                <span className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">Contraseña *</span>
                <Input
                  type="password"
                  value={form.password}
                  onChange={(event) => setForm((current) => ({ ...current, password: event.target.value }))}
                  autoComplete="new-password"
                />
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Mínimo 8 caracteres.</p>
                {errors.password && <p className="mt-1 text-xs text-red-500">{errors.password}</p>}
              </label>
            )}
          </section>

          <section className="space-y-3">
            <p className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Datos administrativos</p>
            <div>
              <p className="mb-1 text-xs font-semibold text-slate-600 dark:text-slate-400">Fecha de incorporación</p>
              <DatePicker value={form.joinedOn} onChange={(value) => setForm((current) => ({ ...current, joinedOn: value }))} />
            </div>
            <label className="block">
              <span className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">Observaciones administrativas</span>
              <Textarea
                value={form.administrativeNotes}
                onChange={(event) => setForm((current) => ({ ...current, administrativeNotes: event.target.value }))}
                rows={2}
                placeholder="Opcional"
              />
            </label>
            <div className="flex items-center justify-between rounded-xl border border-slate-200 px-3 py-2.5 dark:border-slate-700">
              <div>
                <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">Socio activo</p>
                <p className="text-xs text-slate-500 dark:text-slate-400">Habilita la relación operativa en la institución</p>
              </div>
              <Switch checked={form.isActive} onCheckedChange={(checked) => setForm((current) => ({ ...current, isActive: checked }))} />
            </div>
          </section>

          {formError && <p className="text-xs text-red-500">{formError}</p>}

          <div className="flex items-center justify-end gap-2 border-t border-slate-100 pt-4 dark:border-white/[0.06]">
            <Button variant="outline" size="sm" disabled={saving} onClick={() => setFormOpen(false)}>Cancelar</Button>
            <Button size="sm" loading={saving} onClick={save}>{editing ? 'Guardar cambios' : 'Registrar socio'}</Button>
          </div>
        </div>
      </Modal>

      <ConfirmModal
        open={!!deleteTarget}
        onClose={() => { if (!deleting) setDeleteTarget(null) }}
        title="Eliminar socio"
        message={deleteTarget ? `¿Eliminar definitivamente a ${deleteTarget.fullName}? Se borrarán todas sus cuotas, pagos, documentos, fotos de perfil y datos asociados.` : ''}
        confirmText="Eliminar"
        variant="danger"
        loading={deleting}
        onConfirm={deleteMember}
      />
    </div>
  )
}
