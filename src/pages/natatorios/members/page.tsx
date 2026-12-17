import { useEffect, useMemo, useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { apiService, getApiError } from '@/lib/api'
import { natatoriosApi } from '@/lib/natatorios-api'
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
import { DatePicker } from '@/components/ui/date-picker'
import { NatatoriosPageHeader } from '../components/page-header'
import {
  FieldLabel,
  FormError,
  NatatoriosKpiCard,
  StatusBadge,
  memberStatusLabel,
  shortDate,
} from '../components/finance-ui'
import type { CreateNatatoriosMemberRequest, NatatoriosMember, NatatoriosMemberStatus } from '@/types/natatorios'
import {
  Eye,
  Pencil,
  Plus,
  Power,
  Receipt,
  RotateCcw,
  Search,
  Trash2,
  UserCheck,
  UserRoundX,
  Users,
} from 'lucide-react'

interface MemberForm {
  firstName: string
  lastName: string
  dni: string
  dateOfBirth: string
  gender: string
  email: string
  phone: string
  address: string
  photoUrl: string
  status: NatatoriosMemberStatus
  administrativeNotes: string
  joinedOn: string
  emergencyContactName: string
  emergencyContactPhone: string
  emergencyContactRelationship: string
  siteId: string
}

const EMPTY_FORM: MemberForm = {
  firstName: '',
  lastName: '',
  dni: '',
  dateOfBirth: '',
  gender: '',
  email: '',
  phone: '',
  address: '',
  photoUrl: '',
  status: 'Active',
  administrativeNotes: '',
  joinedOn: new Date().toISOString().slice(0, 10),
  siteId: '',
  emergencyContactName: '',
  emergencyContactPhone: '',
  emergencyContactRelationship: '',
}

export function NatatoriosMembersPage() {
  const { companySlug } = useParams<{ companySlug: string }>()
  const [searchParams] = useSearchParams()
  const slug = companySlug ?? ''
  const toast = useToast()

  const [searchInput, setSearchInput] = useState('')
  const [search, setSearch] = useState('')
  const [siteFilter, setSiteFilter] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [page, setPage] = useState(1)
  const pageSize = 20

  const [formOpen, setFormOpen] = useState(searchParams.get('new') === '1')
  const [editing, setEditing] = useState<NatatoriosMember | null>(null)
  const [form, setForm] = useState<MemberForm>(EMPTY_FORM)
  const [formError, setFormError] = useState('')
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [saving, setSaving] = useState(false)
  const [statusTarget, setStatusTarget] = useState<NatatoriosMember | null>(null)
  const [statusBusy, setStatusBusy] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState<NatatoriosMember | null>(null)
  const [deleteBusy, setDeleteBusy] = useState(false)

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setSearch(searchInput)
      setPage(1)
    }, 350)
    return () => window.clearTimeout(timer)
  }, [searchInput])

  const sitesQuery = useQuery({
    queryKey: ['natatorios-sites', slug],
    queryFn: () => apiService.get<{ id: string; name: string }[]>(`/api/admin/${slug}/natatorios/members/sites`),
    enabled: !!slug,
    retry: false,
  })
  const sites = sitesQuery.data ?? []

  const query = useQuery({
    queryKey: ['natatorios-members', slug, search, statusFilter, siteFilter, page],
    queryFn: () =>
      natatoriosApi.members.list(slug, {
        search: search || undefined,
        status: statusFilter || undefined,
        siteId: siteFilter || undefined,
        page,
        pageSize,
      }),
    enabled: !!slug,
    placeholderData: (previous) => previous,
    retry: false,
  })

  const members = query.data?.items ?? []
  const totalMembers = query.data?.totalMembers ?? 0
  const activeMembers = query.data?.activeMembers ?? 0
  const hasFilters = !!search || !!statusFilter

  function openCreate() {
    setEditing(null)
    setForm({ ...EMPTY_FORM, joinedOn: new Date().toISOString().slice(0, 10) })
    setErrors({})
    setFormError('')
    setFormOpen(true)
  }

  function openEdit(member: NatatoriosMember) {
    setEditing(member)
    setForm({
      firstName: member.firstName,
      lastName: member.lastName,
      dni: member.dni,
      dateOfBirth: member.dateOfBirth ?? '',
      gender: member.gender ?? '',
      email: member.email ?? '',
      phone: member.phone ?? '',
      address: member.address ?? '',
      photoUrl: member.photoUrl ?? '',
      status: member.status,
      administrativeNotes: member.administrativeNotes ?? '',
      joinedOn: member.joinedOn,
    siteId: member.siteId ?? '',
      emergencyContactName: member.emergencyContactName ?? '',
      emergencyContactPhone: member.emergencyContactPhone ?? '',
      emergencyContactRelationship: member.emergencyContactRelationship ?? '',
    })
    setErrors({})
    setFormError('')
    setFormOpen(true)
  }

  function validate() {
    const next: Record<string, string> = {}
    if (!form.firstName.trim()) next.firstName = 'El nombre es obligatorio.'
    if (!form.lastName.trim()) next.lastName = 'El apellido es obligatorio.'
    if (!form.dni.trim()) next.dni = 'El DNI es obligatorio.'
    else if (!/^\d+$/.test(form.dni.replace(/[.\s-]/g, ''))) next.dni = 'El DNI debe contener números.'
    if (form.email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(form.email)) next.email = 'Ingresá un correo válido.'
    setErrors(next)
    return Object.keys(next).length === 0
  }

  async function save() {
    if (!validate()) return
    setSaving(true)
    setFormError('')

    const payload: CreateNatatoriosMemberRequest = {
      firstName: form.firstName.trim(),
      lastName: form.lastName.trim(),
      dni: form.dni.trim(),
      dateOfBirth: form.dateOfBirth || null,
      gender: form.gender.trim() || null,
      email: form.email.trim() || null,
      phone: form.phone.trim() || null,
      address: form.address.trim() || null,
      photoUrl: form.photoUrl.trim() || null,
      // El estado no se edita por el PUT general: sólo lo cambia la acción
      // dedicada de estado (activar / suspender / dar de baja).
      status: editing ? editing.status : form.status,
      administrativeNotes: form.administrativeNotes.trim() || null,
      joinedOn: form.joinedOn || null,
    siteId: form.siteId || null,
      emergencyContactName: form.emergencyContactName.trim() || null,
      emergencyContactPhone: form.emergencyContactPhone.trim() || null,
      emergencyContactRelationship: form.emergencyContactRelationship.trim() || null,
    }

    try {
      if (editing) {
        await natatoriosApi.members.update(slug, editing.id, payload)
        toast('Socio actualizado.')
      } else {
        await natatoriosApi.members.create(slug, payload)
        toast('Socio registrado.')
      }
      setFormOpen(false)
      await query.refetch()
    } catch (error) {
      const message = getApiError(error) || 'No se pudo guardar el socio.'
      if (message.toLowerCase().includes('dni')) setErrors({ dni: message })
      else setFormError(message)
      toast(message, 'error')
    } finally {
      setSaving(false)
    }
  }

  async function changeStatus() {
    if (!statusTarget) return
    const nextStatus: NatatoriosMemberStatus = statusTarget.isActive ? 'Inactive' : 'Active'
    setStatusBusy(true)

    try {
      await natatoriosApi.members.setStatus(
        slug,
        statusTarget.id,
        nextStatus,
        nextStatus === 'Inactive' ? 'Desactivación administrativa desde Socios.' : undefined,
      )
      toast(nextStatus === 'Active' ? 'Socio activado.' : 'Socio desactivado.')
      setStatusTarget(null)
      await query.refetch()
    } catch (error) {
      toast(getApiError(error) || 'No se pudo cambiar el estado.', 'error')
    } finally {
      setStatusBusy(false)
    }
  }

  async function deleteMember() {
    if (!deleteTarget) return
    setDeleteBusy(true)
    try {
      await apiService.del(`/api/admin/${slug}/natatorios/members/${deleteTarget.id}`)
      toast('Socio eliminado.')
      setDeleteTarget(null)
      await query.refetch()
    } catch (error) {
      toast(getApiError(error) || 'No se pudo eliminar el socio.', 'error')
    } finally {
      setDeleteBusy(false)
    }
  }

  const inactiveMembers = Math.max(0, totalMembers - activeMembers)
  const initials = useMemo(
    () => (member: NatatoriosMember) =>
      `${member.firstName?.[0] ?? ''}${member.lastName?.[0] ?? ''}`.toUpperCase(),
    [],
  )

  return (
    <div className="flex flex-col gap-4 sm:gap-5">
      <NatatoriosPageHeader
        title="Socios"
        description="Administrá los socios de tu natatorio"
        actions={
          <Button className="h-10 bg-[#3478FF] text-white hover:bg-[#2563EB]" onClick={openCreate}>
            <Plus className="h-4 w-4" />
            Nuevo socio
          </Button>
        }
      />

      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-3.5">
        <NatatoriosKpiCard icon={<Users className="h-5 w-5" />} tone="blue" value={totalMembers} label="Total de socios" />
        <NatatoriosKpiCard icon={<UserCheck className="h-5 w-5" />} tone="green" value={activeMembers} label="Socios activos" />
        <NatatoriosKpiCard icon={<UserRoundX className="h-5 w-5" />} tone="amber" value={inactiveMembers} label="Socios inactivos" />
      </div>

      <Card className="p-4 sm:p-5">
        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
          <div className="relative min-w-0 sm:flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <Input
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              placeholder="Buscar por nombre, DNI, email o teléfono..."
              className="pl-10"
            />
          </div>
          <div className="sm:w-44">
            <Select
              value={statusFilter}
              onChange={(event) => {
                setStatusFilter(event.target.value)
                setPage(1)
              }}
            >
              <option value="">Todos los estados</option>
              <option value="Active">Activos</option>
              <option value="Inactive">Inactivos</option>
              <option value="Suspended">Suspendidos</option>
            </Select>
          </div>
          <Button
            variant="outline"
            className="h-11 shrink-0"
            onClick={() => {
              setSearchInput('')
              setSearch('')
              setStatusFilter('')
              setPage(1)
            }}
          >
            <RotateCcw className="h-4 w-4" />
            Limpiar
          </Button>
        </div>
      </Card>

      {query.isLoading ? (
        <div className="flex justify-center py-16">
          <Spinner />
        </div>
      ) : query.isError ? (
        <Card className="border-rose-200 bg-rose-50 text-sm text-rose-600 dark:border-rose-900 dark:bg-rose-950/30 dark:text-rose-300">
          No se pudieron cargar los socios.
        </Card>
      ) : members.length === 0 ? (
        <Card>
          <EmptyState
            icon={<Users className="h-10 w-10 text-slate-400" />}
            title={hasFilters ? 'No hay socios que coincidan' : 'Todavía no hay socios'}
            description={
              hasFilters
                ? 'Probá con otro nombre, documento o estado.'
                : 'Registrá el primer socio para comenzar a inscribirlo en actividades.'
            }
            action={!hasFilters ? { label: 'Registrar socio', onClick: openCreate } : undefined}
            actionClassName="bg-[#3478FF] text-white hover:bg-[#2563EB]"
          />
        </Card>
      ) : (
        <Card className="overflow-hidden p-0">
          <div className="hidden md:block">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 text-[11px] font-semibold uppercase tracking-wide text-slate-400 dark:border-slate-800 dark:text-slate-400">
                <tr>
                  <th className="px-3 py-3">Socio</th>
                  <th className="px-3 py-3">DNI</th>
                  <th className="px-3 py-3">Contacto</th>
                  <th className="px-3 py-3">Estado</th>
                  <th className="px-3 py-3 text-center">Actividades</th>
                  <th className="px-3 py-3">Alta</th>
                  <th className="px-3 py-3 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {members.map((member) => (
                  <tr key={member.id} className="transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/40">
                    <td className="px-3 py-2.5">
                      <div className="flex items-center gap-2.5">
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full bg-cyan-100 text-xs font-bold text-cyan-700 dark:bg-cyan-950 dark:text-cyan-300">
                          {member.photoUrl ? (
                            <img src={member.photoUrl} alt="" className="h-full w-full object-cover" />
                          ) : (
                            initials(member)
                          )}
                        </div>
                        <div className="min-w-0">
                          <Link
                            to={`/natatorios/${slug}/members/${member.id}`}
                            className="font-semibold text-slate-900 hover:text-[#3478FF] dark:text-white dark:hover:text-[#3B9EFF]"
                          >
                            {member.fullName}
                          </Link>
                          <p className="text-[11px] text-slate-400">
                            {member.familyGroupName ? `Grupo: ${member.familyGroupName}` : 'Sin grupo familiar'}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-3 py-2.5 text-slate-700 dark:text-slate-200">{member.dni}</td>
                    <td className="px-3 py-2.5 text-xs text-slate-600 dark:text-slate-300">
                      <p>{member.email || 'Sin email'}</p>
                      <p>{member.phone || 'Sin teléfono'}</p>
                    </td>
                    <td className="px-3 py-2.5">
                      <StatusBadge status={member.status} label={memberStatusLabel[member.status]} />
                    </td>
                    <td className="px-3 py-2.5 text-center">
                      <Badge variant={member.activeEnrollmentsCount > 0 ? 'success' : 'default'}>
                        {member.activeEnrollmentsCount}
                      </Badge>
                    </td>
                    <td className="px-3 py-2.5 text-xs text-slate-500 dark:text-slate-400">{shortDate(member.joinedOn)}</td>
                    <td className="px-3 py-2.5">
                      <div className="flex justify-end gap-1">
                        <Link to={`/natatorios/${slug}/members/${member.id}`} aria-label="Ver detalle"
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-600 transition hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800">
                          <Eye className="h-4 w-4" aria-hidden="true" />
                        </Link>
                        <Link to={`/natatorios/${slug}/enrollments?memberId=${member.id}`} aria-label="Ver inscripciones"
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-600 transition hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800">
                          <UserCheck className="h-4 w-4" aria-hidden="true" />
                        </Link>
                        <Link to={`/natatorios/${slug}/billing?memberId=${member.id}`} aria-label="Ver cuotas"
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-600 transition hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800">
                          <Receipt className="h-4 w-4" aria-hidden="true" />
                        </Link>
                        <Button variant="ghost" size="sm" onClick={() => openEdit(member)} title="Editar">
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setStatusTarget(member)}
                          title={member.isActive ? 'Desactivar' : 'Activar'}
                        >
                          <Power className={`h-4 w-4 ${member.isActive ? 'text-emerald-600' : 'text-slate-400'}`} />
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
                  <div className="flex min-w-0 gap-2.5">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-cyan-100 text-xs font-bold text-cyan-700 dark:bg-cyan-950 dark:text-cyan-300">
                      {member.photoUrl ? (
                        <img src={member.photoUrl} alt="" className="h-full w-full object-cover" />
                      ) : (
                        initials(member)
                      )}
                    </div>
                    <div className="min-w-0">
                      <Link to={`/natatorios/${slug}/members/${member.id}`} className="font-semibold text-slate-900 dark:text-white">
                        {member.fullName}
                      </Link>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        DNI {member.dni} · {member.phone || member.email || 'Sin contacto'}
                      </p>
                      <div className="mt-1.5 flex flex-wrap gap-1">
                        <StatusBadge status={member.status} label={memberStatusLabel[member.status]} />
                        <Badge variant="info">{member.activeEnrollmentsCount} actividad(es)</Badge>
                      </div>
                    </div>
                  </div>
                </div>
                <div className="flex justify-end gap-1">
                  <Link to={`/natatorios/${slug}/members/${member.id}`} aria-label="Ver detalle"
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-600 transition hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800">
                    <Eye className="h-4 w-4" aria-hidden="true" />
                  </Link>
                  <Button variant="ghost" size="sm" onClick={() => openEdit(member)} aria-label="Editar socio"><Pencil className="h-4 w-4" /></Button>
                  <Button variant="ghost" size="sm" onClick={() => setStatusTarget(member)} aria-label={member.isActive ? 'Desactivar socio' : 'Activar socio'}><Power className="h-4 w-4" /></Button>
                  <Button variant="ghost" size="sm" onClick={() => setDeleteTarget(member)} aria-label="Eliminar socio"><Trash2 className="h-4 w-4 text-rose-600" /></Button>
                </div>
              </div>
            ))}
          </div>

          <div className="border-t border-slate-100 px-4 py-3 dark:border-slate-800">
            <Pagination
              page={page}
              pageSize={pageSize}
              totalCount={query.data?.totalCount ?? 0}
              onPageChange={setPage}
              loading={query.isFetching}
            />
          </div>
        </Card>
      )}

      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editing ? 'Editar socio' : 'Nuevo socio'}
        description="Los datos personales se guardan en Natatorios. No se crea una cuenta de usuario automáticamente."
        className="sm:max-w-3xl"
        footer={
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button variant="outline" onClick={() => setFormOpen(false)} disabled={saving}>
              Cancelar
            </Button>
            <Button className="bg-[#3478FF] text-white hover:bg-[#2563EB]" onClick={save} loading={saving}>
              Guardar socio
            </Button>
          </div>
        }
      >
        <div className="space-y-5 p-5 sm:p-6">
          {formError && <FormError message={formError} />}

          <section>
            <h3 className="mb-3 text-sm font-bold text-slate-800 dark:text-slate-100">Datos personales</h3>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <FieldLabel required>Nombre</FieldLabel>
                <Input value={form.firstName} onChange={(e) => setForm({ ...form, firstName: e.target.value })} />
                {errors.firstName && <p className="mt-1 text-xs text-rose-500">{errors.firstName}</p>}
              </div>
              <div>
                <FieldLabel required>Apellido</FieldLabel>
                <Input value={form.lastName} onChange={(e) => setForm({ ...form, lastName: e.target.value })} />
                {errors.lastName && <p className="mt-1 text-xs text-rose-500">{errors.lastName}</p>}
              </div>
              <div>
                <FieldLabel required>DNI</FieldLabel>
                <Input value={form.dni} onChange={(e) => setForm({ ...form, dni: e.target.value })} />
                {errors.dni && <p className="mt-1 text-xs text-rose-500">{errors.dni}</p>}
              </div>
              <div>
                <FieldLabel>Fecha de nacimiento</FieldLabel>
                <DatePicker
                  value={form.dateOfBirth}
                  onChange={(value) => setForm({ ...form, dateOfBirth: value })}
                  variant="birthDate"
                />
              </div>
              <div>
                <FieldLabel>Sexo</FieldLabel>
                <Input value={form.gender} onChange={(e) => setForm({ ...form, gender: e.target.value })} placeholder="Opcional" />
              </div>
              <div>
                <FieldLabel>Fotografía (URL)</FieldLabel>
                <Input value={form.photoUrl} onChange={(e) => setForm({ ...form, photoUrl: e.target.value })} placeholder="https://..." />
              </div>
            </div>
          </section>

          <section>
            <h3 className="mb-3 text-sm font-bold text-slate-800 dark:text-slate-100">Contacto</h3>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <FieldLabel>Email</FieldLabel>
                <Input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
                {errors.email && <p className="mt-1 text-xs text-rose-500">{errors.email}</p>}
              </div>
              <div>
                <FieldLabel>Teléfono</FieldLabel>
                <Input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
              </div>
              <div className="sm:col-span-2">
                <FieldLabel>Dirección</FieldLabel>
                <Input value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} />
              </div>
            </div>
          </section>

          <section>
            <h3 className="mb-3 text-sm font-bold text-slate-800 dark:text-slate-100">Contacto de emergencia</h3>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div>
                <FieldLabel>Sede</FieldLabel>
          <Select value={form.siteId} onChange={(e) => setForm({ ...form, siteId: e.target.value })}>
            <option value="">Sin sede asignada</option>
            {sites.map((site) => (
              <option key={site.id} value={site.id}>{site.name}</option>
            ))}
          </Select>
          <FieldLabel>Nombre</FieldLabel>
                <Input value={form.emergencyContactName} onChange={(e) => setForm({ ...form, emergencyContactName: e.target.value })} />
              </div>
              <div>
                <FieldLabel>Teléfono</FieldLabel>
                <Input value={form.emergencyContactPhone} onChange={(e) => setForm({ ...form, emergencyContactPhone: e.target.value })} />
              </div>
              <div>
                <FieldLabel>Vínculo</FieldLabel>
                <Input value={form.emergencyContactRelationship} onChange={(e) => setForm({ ...form, emergencyContactRelationship: e.target.value })} placeholder="Madre, padre..." />
              </div>
            </div>
          </section>

          <section>
            <h3 className="mb-3 text-sm font-bold text-slate-800 dark:text-slate-100">Administración</h3>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <FieldLabel>Estado</FieldLabel>
                {editing ? (
                  <div className="space-y-1">
                    <div className="flex h-10 items-center rounded-lg border border-slate-200 bg-slate-50 px-3 dark:border-slate-800 dark:bg-slate-900">
                      <StatusBadge status={editing.status} label={memberStatusLabel[editing.status]} />
                    </div>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      El estado se cambia con la acción de estado del socio, no desde la edición general.
                    </p>
                  </div>
                ) : (
                  <Select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as NatatoriosMemberStatus })}>
                    <option value="Active">Activo</option>
                    <option value="Inactive">Inactivo</option>
                    <option value="Suspended">Suspendido</option>
                  </Select>
                )}
              </div>
              <div>
                <FieldLabel>Fecha de alta</FieldLabel>
                <DatePicker value={form.joinedOn} onChange={(value) => setForm({ ...form, joinedOn: value })} />
              </div>
              <div className="sm:col-span-2">
                <FieldLabel>Observaciones administrativas</FieldLabel>
                <Textarea rows={3} value={form.administrativeNotes} onChange={(e) => setForm({ ...form, administrativeNotes: e.target.value })} />
              </div>
            </div>
          </section>
        </div>
      </Modal>

      <ConfirmModal
        open={!!statusTarget}
        onClose={() => setStatusTarget(null)}
        title={statusTarget?.isActive ? 'Desactivar socio' : 'Activar socio'}
        message={
          statusTarget?.isActive
            ? 'Al desactivar este socio, se cancelarán sus inscripciones activas y se liberarán sus horarios. Las cuotas y pagos históricos se conservarán.'
            : 'El socio volverá a estar activo. Sus inscripciones anteriores no se reactivarán automáticamente.'
        }
        confirmText={statusTarget?.isActive ? 'Desactivar' : 'Activar'}
        variant={statusTarget?.isActive ? 'danger' : 'primary'}
        loading={statusBusy}
        onConfirm={changeStatus}
      />

      <ConfirmModal
        open={!!deleteTarget}
        onClose={() => { if (!deleteBusy) setDeleteTarget(null) }}
        title="Eliminar socio"
        message={deleteTarget ? `¿Eliminar definitivamente a ${deleteTarget.fullName}? Se borrarán todas sus cuotas, pagos, documentos, fotos de perfil y datos asociados.` : ''}
        confirmText="Eliminar"
        variant="danger"
        loading={deleteBusy}
        onConfirm={deleteMember}
      />
    </div>
  )
}
