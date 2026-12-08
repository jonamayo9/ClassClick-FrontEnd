import { useMemo, useState } from 'react'
import {
  ChevronLeft,
  Eye,
  KeyRound,
  Pencil,
  Plus,
  Power,
  Search,
  Trash2,
  UserRound,
  UsersRound,
} from 'lucide-react'
import { apiService, getApiError } from '@/lib/api'
import { useQuery } from '@tanstack/react-query'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { ConfirmModal } from '@/components/ui/confirm-modal'
import { Input } from '@/components/ui/input'
import { Modal } from '@/components/ui/modal'
import { SelectField } from '@/components/ui/select-field'
import { Spinner } from '@/components/ui/spinner'
import { Switch } from '@/components/ui/switch'
import { useToast } from '@/components/ui/toast'
import { dayLabel, scheduleTimeLabel } from '@/lib/fitness'
import { cn } from '@/lib/utils'
import type { FitnessInstructor, FitnessInstructorDetail, FitnessModality } from '@/types/fitness'

interface InstructorsModalProps {
  open: boolean
  onClose: () => void
  slug: string
  modalities: FitnessModality[]
}

type Tab = 'instructors' | 'associations'
type Screen = 'list' | 'form' | 'detail' | 'password'

interface InstructorFormState {
  firstName: string
  lastName: string
  dni: string
  username: string
  email: string
  phone: string
  password: string
  isActive: boolean
}

const EMPTY_INSTRUCTOR_FORM: InstructorFormState = {
  firstName: '',
  lastName: '',
  dni: '',
  username: '',
  email: '',
  phone: '',
  password: '',
  isActive: true,
}

export function FitnessInstructorsModal({ open, onClose, slug, modalities }: InstructorsModalProps) {
  const toast = useToast()
  const [tab, setTab] = useState<Tab>('instructors')

  const [screen, setScreen] = useState<Screen>('list')
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [editingId, setEditingId] = useState<string | null>(null)
  const [detailId, setDetailId] = useState<string | null>(null)
  const [passwordTarget, setPasswordTarget] = useState<FitnessInstructor | null>(null)

  const [form, setForm] = useState<InstructorFormState>(EMPTY_INSTRUCTOR_FORM)
  const [formErrors, setFormErrors] = useState<Record<string, string>>({})
  const [saving, setSaving] = useState(false)
  const [statusTarget, setStatusTarget] = useState<FitnessInstructor | null>(null)
  const [statusPending, setStatusPending] = useState(false)

  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')

  const [associationModalityId, setAssociationModalityId] = useState('')
  const [associatePicker, setAssociatePicker] = useState('')
  const [associateSaving, setAssociateSaving] = useState('')
  const [unassociateTarget, setUnassociateTarget] = useState<FitnessInstructor | null>(null)

  const instructorsQuery = useQuery({
    queryKey: ['fitness-instructors-manager', slug],
    queryFn: () => apiService.get<FitnessInstructor[]>(`/api/admin/${slug}/fitness/instructors`),
    enabled: !!slug && open,
  })

  const detailQuery = useQuery({
    queryKey: ['fitness-instructor-detail', slug, detailId],
    queryFn: () => apiService.get<FitnessInstructorDetail>(
      `/api/admin/${slug}/fitness/instructors/${detailId}`,
    ),
    enabled: !!slug && open && !!detailId,
  })

  const associationInstructorsQuery = useQuery({
    queryKey: ['fitness-instructor-associations', slug, associationModalityId],
    queryFn: () => apiService.get<FitnessInstructor[]>(
      `/api/admin/${slug}/fitness/instructors?modalityId=${associationModalityId}`,
    ),
    enabled: !!slug && open && !!associationModalityId,
  })

  const instructors = useMemo(() => instructorsQuery.data ?? [], [instructorsQuery.data])

  const filteredInstructors = useMemo(() => {
    const term = search.trim().toLowerCase()
    return instructors.filter((instructor) => {
      if (statusFilter === 'active' && !instructor.isActive) return false
      if (statusFilter === 'inactive' && instructor.isActive) return false
      if (!term) return true
      const haystack = [
        instructor.fullName,
        instructor.email ?? '',
        instructor.username ?? '',
        instructor.dni ?? '',
      ].join(' ').toLowerCase()
      return haystack.includes(term)
    })
  }, [instructors, search, statusFilter])

  const associationInstructors = associationInstructorsQuery.data ?? []
  const linkedInstructors = associationInstructors.filter((instructor) => instructor.isAssociated)
  const availableInstructors = associationInstructors.filter(
    (instructor) => !instructor.isAssociated && instructor.isActive,
  )

  function openCreate() {
    setEditingId(null)
    setForm(EMPTY_INSTRUCTOR_FORM)
    setFormErrors({})
    setScreen('form')
  }

  function openEdit(instructor: FitnessInstructor) {
    if (instructor.isLegacyAdmin) {
      toast('Los administradores se gestionan desde Roles y Permisos.', 'error')
      return
    }
    setEditingId(instructor.userId)
    setForm({
      firstName: instructor.firstName ?? instructor.fullName.split(' ')[0] ?? '',
      lastName: instructor.lastName ?? instructor.fullName.split(' ').slice(1).join(' ') ?? '',
      dni: instructor.dni ?? '',
      username: instructor.username ?? '',
      email: instructor.email ?? '',
      phone: instructor.phone ?? '',
      password: '',
      isActive: instructor.isActive,
    })
    setFormErrors({})
    setScreen('form')
  }

  function openDetail(instructor: FitnessInstructor) {
    setDetailId(instructor.userId)
    setScreen('detail')
  }

  function closeTo() {
    setScreen('list')
    setEditingId(null)
    setDetailId(null)
    setPasswordTarget(null)
    setNewPassword('')
    setConfirmPassword('')
    setFormErrors({})
  }

  function validateInstructorForm() {
    const next: Record<string, string> = {}
    if (!form.firstName.trim()) next.firstName = 'El nombre es obligatorio.'
    if (!form.lastName.trim()) next.lastName = 'El apellido es obligatorio.'
    if (!form.username.trim()) next.username = 'El usuario es obligatorio.'
    if (!editingId && !form.password) next.password = 'La contraseña inicial es obligatoria.'
    if (!editingId && form.password.length < 4) next.password = 'La contraseña debe tener al menos 4 caracteres.'
    if (form.email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(form.email.trim())) {
      next.email = 'El email no es válido.'
    }
    if (form.dni && form.dni.replace(/[.\-\s]/g, '').length < 5) {
      next.dni = 'El documento no parece válido.'
    }
    setFormErrors(next)
    return Object.keys(next).length === 0
  }

  async function saveInstructor() {
    if (!validateInstructorForm()) return
    setSaving(true)
    try {
      const payload: Record<string, unknown> = {
        firstName: form.firstName.trim(),
        lastName: form.lastName.trim(),
        dni: form.dni.trim() || null,
        username: form.username.trim(),
        email: form.email.trim() || null,
        phone: form.phone.trim() || null,
        isActive: form.isActive,
      }
      if (!editingId) payload.password = form.password

      if (editingId) {
        await apiService.put(`/api/admin/${slug}/fitness/instructors/${editingId}`, payload)
        toast('Profesor actualizado.')
      } else {
        await apiService.post(`/api/admin/${slug}/fitness/instructors`, payload)
        toast('Profesor creado.')
      }
      closeTo()
      await instructorsQuery.refetch()
    } catch (error) {
      const message = getApiError(error) || 'No se pudo guardar el profesor.'
      setFormErrors({ username: message })
      toast(message, 'error')
    } finally {
      setSaving(false)
    }
  }

  async function toggleStatus(instructor: FitnessInstructor) {
    setStatusPending(true)
    try {
      await apiService.patch(
        `/api/admin/${slug}/fitness/instructors/${instructor.userId}/status`,
        { isActive: !instructor.isActive },
      )
      toast(instructor.isActive ? 'Profesor desactivado.' : 'Profesor activado.')
      setStatusTarget(null)
      await refreshAllAsync()
    } catch (error) {
      toast(getApiError(error) || 'No se pudo cambiar el estado.', 'error')
    } finally {
      setStatusPending(false)
    }
  }

  async function resetPassword() {
    if (!passwordTarget) return
    if (newPassword.length < 4) {
      toast('La contraseña debe tener al menos 4 caracteres.', 'error')
      return
    }
    if (newPassword !== confirmPassword) {
      toast('Las contraseñas no coinciden.', 'error')
      return
    }
    setSaving(true)
    try {
      await apiService.put(
        `/api/admin/${slug}/fitness/instructors/${passwordTarget.userId}/password`,
        { newPassword },
      )
      toast('Contraseña restablecida.')
      closeTo()
    } catch (error) {
      toast(getApiError(error) || 'No se pudo restablecer la contraseña.', 'error')
    } finally {
      setSaving(false)
    }
  }

  async function associate(instructorId: string) {
    if (!associationModalityId || !instructorId) return
    setAssociateSaving(instructorId)
    try {
      await apiService.post(
        `/api/admin/${slug}/fitness/modalities/${associationModalityId}/instructors`,
        { userId: instructorId },
      )
      toast('Profesor vinculado a la modalidad.')
      setAssociatePicker('')
      await associationInstructorsQuery.refetch()
      await instructorsQuery.refetch()
    } catch (error) {
      toast(getApiError(error) || 'No se pudo vincular el profesor.', 'error')
    } finally {
      setAssociateSaving('')
    }
  }

  async function unassociate(instructor: FitnessInstructor) {
    if (!associationModalityId) return
    setAssociateSaving(instructor.userId)
    try {
      await apiService.del(
        `/api/admin/${slug}/fitness/modalities/${associationModalityId}/instructors/${instructor.userId}`,
      )
      toast('Profesor desvinculado de la modalidad.')
      setUnassociateTarget(null)
      await associationInstructorsQuery.refetch()
      await instructorsQuery.refetch()
    } catch (error) {
      toast(getApiError(error) || 'No se pudo desvincular el profesor.', 'error')
    } finally {
      setAssociateSaving('')
    }
  }

  async function refreshAllAsync() {
    await Promise.all([
      instructorsQuery.refetch(),
      detailId ? detailQuery.refetch() : Promise.resolve(),
      associationModalityId ? associationInstructorsQuery.refetch() : Promise.resolve(),
    ])
  }

  const modalityOptions = modalities.map((modality) => ({ value: modality.id, label: modality.name }))
  const modalityName = modalities.find((modality) => modality.id === associationModalityId)?.name ?? ''

  return (
    <>
      <Modal
        open={open}
        onClose={() => { if (!saving && !associateSaving && !statusPending) onClose() }}
        title="Gestión de profesores"
        description="Administrá profesores y sus vinculaciones con las actividades del gimnasio."
        className="sm:max-w-[960px]"
        ariaLabel="Gestión de profesores"
      >
        <div className="flex items-center gap-1 border-b border-slate-200 px-4 pt-3 dark:border-slate-700 sm:px-5">
          {([
            { value: 'instructors' as Tab, label: 'Profesores', icon: <UsersRound className="h-4 w-4" /> },
            { value: 'associations' as Tab, label: 'Vinculaciones', icon: <UserRound className="h-4 w-4" /> },
          ]).map((option) => (
            <button
              key={option.value}
              type="button"
              onClick={() => { setTab(option.value); setScreen('list') }}
              className={cn(
                '-mb-px flex items-center gap-2 border-b-2 px-3 py-2.5 text-sm font-bold transition',
                tab === option.value
                  ? 'border-[#3478FF] text-[#3478FF] dark:text-[#3B9EFF]'
                  : 'border-transparent text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200',
              )}
            >
              {option.icon}
              {option.label}
            </button>
          ))}
        </div>

        <div className="px-4 py-4 sm:px-5">
          {tab === 'instructors' ? (
            screen === 'list' ? (
              <div className="space-y-3">
                <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                  <div className="relative flex-1">
                    <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <Input
                      value={search}
                      onChange={(event) => setSearch(event.target.value)}
                      placeholder="Buscar por nombre, usuario, documento o email..."
                      className="pl-9"
                    />
                  </div>
                  <div className="sm:w-44">
                    <SelectField
                      value={statusFilter}
                      onValueChange={setStatusFilter}
                      aria-label="Filtrar por estado"
                      options={[
                        { value: '', label: 'Todos los estados' },
                        { value: 'active', label: 'Activos' },
                        { value: 'inactive', label: 'Inactivos' },
                      ]}
                      placeholder="Todos los estados"
                    />
                  </div>
                  <Button className="h-10 shrink-0 bg-[#3478FF] text-white hover:bg-[#2563EB]" onClick={openCreate}>
                    <Plus className="h-4 w-4" />
                    Nuevo profesor
                  </Button>
                </div>

                {instructorsQuery.isLoading ? (
                  <div className="flex justify-center py-10"><Spinner /></div>
                ) : instructorsQuery.isError ? (
                  <p className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-600 dark:border-red-900 dark:bg-red-950/30 dark:text-red-400">
                    No se pudieron cargar los profesores.
                  </p>
                ) : filteredInstructors.length === 0 ? (
                  <p className="rounded-xl border border-dashed border-slate-300 p-6 text-center text-sm text-slate-500 dark:border-slate-700 dark:text-slate-400">
                    {instructors.length === 0
                      ? 'Todavía no hay profesores registrados. Creá el primero con «Nuevo profesor».'
                      : 'Ningún profesor coincide con la búsqueda.'}
                  </p>
                ) : (
                  <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-700">
                    <table className="w-full min-w-[640px] text-left text-sm">
                      <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:border-slate-700 dark:bg-slate-800/60 dark:text-slate-400">
                        <tr>
                          <th className="px-3 py-2.5">Profesor</th>
                          <th className="px-3 py-2.5">Usuario</th>
                          <th className="px-3 py-2.5">Estado</th>
                          <th className="px-3 py-2.5">Modalidades</th>
                          <th className="px-3 py-2.5 text-center">Clases</th>
                          <th className="px-3 py-2.5 text-right">Acciones</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                        {filteredInstructors.map((instructor) => {
                          const modalityNames = instructor.modalityIds
                            .map((id) => modalities.find((modality) => modality.id === id)?.name)
                            .filter(Boolean)
                          return (
                            <tr key={instructor.userId} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                              <td className="px-3 py-2.5">
                                <p className="font-semibold text-slate-900 dark:text-white">
                                  {instructor.fullName}
                                  {instructor.isLegacyAdmin && (
                                    <Badge variant="warning" className="ml-2">Admin (legado)</Badge>
                                  )}
                                </p>
                                <p className="text-xs text-slate-500 dark:text-slate-400">
                                  {instructor.dni ? `DNI ${instructor.dni}` : 'Sin documento'}
                                  {instructor.email ? ` · ${instructor.email}` : ''}
                                </p>
                              </td>
                              <td className="px-3 py-2.5 text-slate-600 dark:text-slate-300">
                                {instructor.username || '—'}
                              </td>
                              <td className="px-3 py-2.5">
                                <Badge variant={instructor.isActive ? 'success' : 'default'}>
                                  {instructor.isActive ? 'Activo' : 'Inactivo'}
                                </Badge>
                              </td>
                              <td className="max-w-[180px] px-3 py-2.5">
                                <p className="truncate text-xs text-slate-600 dark:text-slate-300">
                                  {modalityNames.length > 0 ? modalityNames.join(', ') : 'Sin vincular'}
                                </p>
                              </td>
                              <td className="px-3 py-2.5 text-center text-slate-600 dark:text-slate-300">
                                {instructor.scheduleCount ?? 0}
                              </td>
                              <td className="px-3 py-2.5">
                                <div className="flex justify-end gap-0.5">
                                  <Button variant="ghost" size="sm" title="Detalle" onClick={() => openDetail(instructor)}>
                                    <Eye className="h-4 w-4" />
                                  </Button>
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    title="Editar"
                                    disabled={instructor.isLegacyAdmin}
                                    onClick={() => openEdit(instructor)}
                                  >
                                    <Pencil className="h-4 w-4" />
                                  </Button>
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    title="Restablecer contraseña"
                                    disabled={instructor.isLegacyAdmin}
                                    onClick={() => { setPasswordTarget(instructor); setNewPassword(''); setConfirmPassword(''); setScreen('password') }}
                                  >
                                    <KeyRound className="h-4 w-4" />
                                  </Button>
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    title={instructor.isActive ? 'Desactivar' : 'Activar'}
                                    disabled={instructor.isLegacyAdmin}
                                    onClick={() => setStatusTarget(instructor)}
                                  >
                                    <Power className={cn('h-4 w-4', instructor.isActive ? 'text-amber-600' : 'text-emerald-600')} />
                                  </Button>
                                </div>
                              </td>
                            </tr>
                          )
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            ) : screen === 'form' ? (
              <div className="space-y-4">
                <BackHeader
                  title={editingId ? 'Editar profesor' : 'Nuevo profesor'}
                  subtitle="Se registra como profesor de la institución, sin permisos administrativos."
                  onBack={() => closeTo()}
                />
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <FormField label="Nombre *" error={formErrors.firstName}>
                    <Input value={form.firstName} onChange={(event) => setForm((c) => ({ ...c, firstName: event.target.value }))} />
                  </FormField>
                  <FormField label="Apellido *" error={formErrors.lastName}>
                    <Input value={form.lastName} onChange={(event) => setForm((c) => ({ ...c, lastName: event.target.value }))} />
                  </FormField>
                  <FormField label="Documento" error={formErrors.dni}>
                    <Input value={form.dni} onChange={(event) => setForm((c) => ({ ...c, dni: event.target.value }))} placeholder="Ej. 30123456789" />
                  </FormField>
                  <FormField label="Usuario *" error={formErrors.username}>
                    <Input value={form.username} onChange={(event) => setForm((c) => ({ ...c, username: event.target.value }))} placeholder="ej: jperez" />
                  </FormField>
                  <FormField label="Correo electrónico" error={formErrors.email}>
                    <Input type="email" value={form.email} onChange={(event) => setForm((c) => ({ ...c, email: event.target.value }))} />
                  </FormField>
                  <FormField label="Teléfono / WhatsApp" error={formErrors.phone}>
                    <Input value={form.phone} onChange={(event) => setForm((c) => ({ ...c, phone: event.target.value }))} placeholder="+54 9 11 ..." />
                  </FormField>
                  {!editingId && (
                    <FormField label="Contraseña inicial *" error={formErrors.password}>
                      <Input
                        type="password"
                        value={form.password}
                        onChange={(event) => setForm((c) => ({ ...c, password: event.target.value }))}
                        autoComplete="new-password"
                      />
                    </FormField>
                  )}
                  <div className="flex items-center justify-between rounded-xl border border-slate-200 px-3 py-2.5 dark:border-slate-700">
                    <div>
                      <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">Activo</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">Puede asignarse a modalidades y clases</p>
                    </div>
                    <Switch checked={form.isActive} onCheckedChange={(checked) => setForm((c) => ({ ...c, isActive: checked }))} />
                  </div>
                </div>
                <div className="flex justify-end gap-2 border-t border-slate-100 pt-4 dark:border-slate-800">
                  <Button variant="outline" size="sm" disabled={saving} onClick={() => closeTo()}>Cancelar</Button>
                  <Button size="sm" loading={saving} className="bg-[#3478FF] text-white hover:bg-[#2563EB]" onClick={saveInstructor}>
                    {editingId ? 'Guardar cambios' : 'Crear profesor'}
                  </Button>
                </div>
              </div>
            ) : screen === 'detail' ? (
              <div className="space-y-4">
                <BackHeader title="Detalle del profesor" onBack={() => closeTo()} />
                {detailQuery.isLoading ? (
                  <div className="flex justify-center py-10"><Spinner /></div>
                ) : detailQuery.isError ? (
                  <p className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-600 dark:border-red-900 dark:bg-red-950/30 dark:text-red-400">
                    No se pudo cargar el detalle del profesor.
                  </p>
                ) : detailQuery.data ? (
                  <InstructorDetailBody
                    detail={detailQuery.data}
                    modalities={modalities}
                    onEdit={() => {
                      const instructor = instructors.find((item) => item.userId === detailQuery.data!.userId)
                      if (instructor) openEdit(instructor)
                    }}
                    onToggle={() => {
                      const instructor = instructors.find((item) => item.userId === detailQuery.data!.userId)
                      if (instructor) setStatusTarget(instructor)
                    }}
                    onResetPassword={() => {
                      const instructor = instructors.find((item) => item.userId === detailQuery.data!.userId)
                      if (instructor) {
                        setPasswordTarget(instructor)
                        setNewPassword('')
                        setConfirmPassword('')
                        setScreen('password')
                      }
                    }}
                    onAssociations={() => {
                      setAssociationModalityId(detailQuery.data!.modalities[0]?.modalityId ?? modalities[0]?.id ?? '')
                      setTab('associations')
                      setScreen('list')
                    }}
                  />
                ) : null}
              </div>
            ) : (
              <div className="space-y-4">
                <BackHeader
                  title="Restablecer contraseña"
                  subtitle={passwordTarget ? `Para ${passwordTarget.fullName}. Se guarda con hashing seguro y no se muestra.` : ''}
                  onBack={() => closeTo()}
                />
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <FormField label="Nueva contraseña *">
                    <Input type="password" value={newPassword} onChange={(event) => setNewPassword(event.target.value)} autoComplete="new-password" />
                  </FormField>
                  <FormField label="Confirmar contraseña *">
                    <Input type="password" value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} autoComplete="new-password" />
                  </FormField>
                </div>
                <div className="flex justify-end gap-2 border-t border-slate-100 pt-4 dark:border-slate-800">
                  <Button variant="outline" size="sm" disabled={saving} onClick={() => closeTo()}>Cancelar</Button>
                  <Button size="sm" loading={saving} className="bg-[#3478FF] text-white hover:bg-[#2563EB]" onClick={resetPassword}>
                    Restablecer contraseña
                  </Button>
                </div>
              </div>
            )
          ) : (
            <div className="space-y-4">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
                <div className="sm:w-64">
                  <p className="mb-1 text-xs font-semibold text-slate-600 dark:text-slate-400">Modalidad</p>
                  <SelectField
                    value={associationModalityId}
                    onValueChange={(value) => { setAssociationModalityId(value); setAssociatePicker('') }}
                    options={modalityOptions}
                    placeholder="Seleccionar modalidad..."
                    aria-label="Seleccionar modalidad"
                  />
                </div>
              </div>

              {!associationModalityId ? (
                <p className="rounded-xl border border-dashed border-slate-300 p-6 text-center text-sm text-slate-500 dark:border-slate-700 dark:text-slate-400">
                  Elegí una modalidad para ver y gestionar sus profesores vinculados.
                </p>
              ) : associationInstructorsQuery.isLoading ? (
                <div className="flex justify-center py-10"><Spinner /></div>
              ) : (
                <div className="space-y-4">
                  <div className="rounded-xl border border-slate-200 p-3 dark:border-slate-700">
                    <p className="mb-2 text-xs font-semibold text-slate-600 dark:text-slate-400">
                      Vincular profesor a {modalityName}
                    </p>
                    {availableInstructors.length === 0 ? (
                      <p className="text-sm text-slate-500 dark:text-slate-400">
                        No hay profesores activos disponibles sin vincular.
                        {' '}
                        <button
                          type="button"
                          className="font-semibold text-[#3478FF] hover:underline dark:text-[#3B9EFF]"
                          onClick={() => { setTab('instructors'); setScreen('form') }}
                        >
                          Registrar un profesor nuevo
                        </button>
                      </p>
                    ) : (
                      <div className="flex flex-col gap-2 sm:flex-row">
                        <div className="flex-1">
                          <SelectField
                            value={associatePicker}
                            onValueChange={setAssociatePicker}
                            options={availableInstructors.map((instructor) => ({
                              value: instructor.userId,
                              label: instructor.fullName,
                              description: instructor.username ?? undefined,
                            }))}
                            placeholder="Seleccionar profesor..."
                            aria-label="Profesor a vincular"
                          />
                        </div>
                        <Button
                          className="h-11 shrink-0 bg-[#3478FF] text-white hover:bg-[#2563EB]"
                          disabled={!associatePicker}
                          loading={associateSaving === associatePicker}
                          onClick={() => associate(associatePicker)}
                        >
                          <Plus className="h-4 w-4" />
                          Vincular profesor
                        </Button>
                      </div>
                    )}
                  </div>

                  {linkedInstructors.length === 0 ? (
                    <p className="rounded-xl border border-dashed border-slate-300 p-6 text-center text-sm text-slate-500 dark:border-slate-700 dark:text-slate-400">
                      Esta modalidad todavía no tiene profesores vinculados.
                    </p>
                  ) : (
                    <div className="space-y-2">
                      {linkedInstructors.map((instructor) => (
                        <div
                          key={instructor.userId}
                          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 p-3 dark:border-slate-700"
                        >
                          <div className="min-w-0">
                            <p className="truncate text-sm font-bold text-slate-900 dark:text-white">
                              {instructor.fullName}
                              {instructor.isLegacyAdmin && (
                                <Badge variant="warning" className="ml-2">Admin (legado)</Badge>
                              )}
                            </p>
                            <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                              {instructor.email || instructor.username || '—'}
                              {(instructor.scheduleCount ?? 0) > 0 &&
                                ` · ${instructor.scheduleCount} horario(s) en esta instancia`}
                            </p>
                          </div>
                          <div className="flex items-center gap-2">
                            {!instructor.isActive && <Badge variant="default">Inactivo</Badge>}
                            <Button
                              size="sm"
                              variant="outline"
                              className="text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                              onClick={() => {
                                if ((instructor.scheduleCount ?? 0) > 0) {
                                  setUnassociateTarget(instructor)
                                } else {
                                  void unassociate(instructor)
                                }
                              }}
                              loading={associateSaving === instructor.userId && !unassociateTarget}
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                              Desvincular
                            </Button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </Modal>

      <ConfirmModal
        open={statusTarget !== null}
        onClose={() => { if (!statusPending) setStatusTarget(null) }}
        title={statusTarget?.isActive ? 'Desactivar profesor' : 'Activar profesor'}
        message={statusTarget
          ? statusTarget.isActive
            ? `¿Querés desactivar a ${statusTarget.fullName}? No se elimina su historial: mantendrá sus clases y asistencias registradas, pero no podrá asignarse a nuevos horarios.`
            : `¿Querés reactivar a ${statusTarget.fullName}?`
          : ''}
        confirmText={statusTarget?.isActive ? 'Desactivar' : 'Activar'}
        variant={statusTarget?.isActive ? 'danger' : 'primary'}
        loading={statusPending}
        onConfirm={() => { if (statusTarget) void toggleStatus(statusTarget) }}
      />

      <ConfirmModal
        open={unassociateTarget !== null}
        onClose={() => { if (!associateSaving) setUnassociateTarget(null) }}
        title="Desvincular profesor"
        message={unassociateTarget
          ? `${unassociateTarget.fullName} tiene horarios asignados en esta instancia. Verificá que no quede ninguna clase activa de esta modalidad a su cargo antes de desvincularlo. ¿Querés continuar?`
          : ''}
        confirmText="Desvincular"
        variant="danger"
        loading={associateSaving === unassociateTarget?.userId}
        onConfirm={() => { if (unassociateTarget) void unassociate(unassociateTarget) }}
      />
    </>
  )
}

function BackHeader({ title, subtitle, onBack }: { title: string; subtitle?: string; onBack: () => void }) {
  return (
    <div className="flex items-start gap-2">
      <Button variant="ghost" size="sm" onClick={onBack} aria-label="Volver al listado">
        <ChevronLeft className="h-4 w-4" />
      </Button>
      <div className="min-w-0 pt-1">
        <h3 className="text-sm font-bold text-slate-900 dark:text-white">{title}</h3>
        {subtitle && <p className="text-xs text-slate-500 dark:text-slate-400">{subtitle}</p>}
      </div>
    </div>
  )
}

function FormField({
  label,
  error,
  children,
}: {
  label: string
  error?: string
  children: React.ReactNode
}) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">{label}</span>
      {children}
      {error && <p className="mt-1 text-xs text-red-500">{error}</p>}
    </label>
  )
}

function InstructorDetailBody({
  detail,
  modalities,
  onEdit,
  onToggle,
  onResetPassword,
  onAssociations,
}: {
  detail: FitnessInstructorDetail
  modalities: FitnessModality[]
  onEdit: () => void
  onToggle: () => void
  onResetPassword: () => void
  onAssociations: () => void
}) {
  return (
    <div className="space-y-4">
      <section className="rounded-xl border border-slate-200 p-3.5 dark:border-slate-700">
        <h4 className="mb-2 text-xs font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">
          Datos personales
        </h4>
        <dl className="grid grid-cols-1 gap-x-4 gap-y-2 text-sm sm:grid-cols-2">
          <DetailRow label="Nombre" value={`${detail.firstName} ${detail.lastName}`} />
          <DetailRow label="Documento" value={detail.dni ? `DNI ${detail.dni}` : '—'} />
          <DetailRow label="Usuario" value={detail.username || '—'} />
          <DetailRow label="Correo" value={detail.email || '—'} />
          <DetailRow label="Teléfono" value={detail.phone || '—'} />
          <DetailRow
            label="Estado"
            value={
              <Badge variant={detail.isActive ? 'success' : 'default'}>
                {detail.isActive ? 'Activo' : 'Inactivo'}
              </Badge>
            }
          />
          {detail.isLegacyAdmin && (
            <p className="col-span-full rounded-lg bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-700 dark:bg-amber-950/40 dark:text-amber-300">
              Usuario administrador en modo legado. Su cuenta y permisos se gestionan desde «Roles y Permisos».
            </p>
          )}
        </dl>
      </section>

      <section className="rounded-xl border border-slate-200 p-3.5 dark:border-slate-700">
        <h4 className="mb-2 text-xs font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">
          Asignaciones
        </h4>
        <p className="mb-2 text-xs font-semibold text-slate-600 dark:text-slate-300">Modalidades</p>
        {detail.modalities.length === 0 ? (
          <p className="text-sm text-slate-500 dark:text-slate-400">Sin modalidades vinculadas.</p>
        ) : (
          <div className="flex flex-wrap gap-1.5">
            {detail.modalities.map((assignment) => (
              <Badge key={assignment.modalityId} variant="info">
                {assignment.modalityName}
                {!assignment.modalityIsActive ? ' (inactiva)' : ''}
              </Badge>
            ))}
          </div>
        )}

        <p className="mb-2 mt-4 text-xs font-semibold text-slate-600 dark:text-slate-300">Clases asignadas</p>
        {detail.schedules.length === 0 ? (
          <p className="text-sm text-slate-500 dark:text-slate-400">Sin clases asignadas.</p>
        ) : (
          <ul className="space-y-1.5">
            {detail.schedules.map((schedule) => (
              <li
                key={schedule.scheduleId}
                className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm dark:border-slate-700"
              >
                <span>
                  <span className="font-semibold text-slate-800 dark:text-slate-100">
                    {dayLabel(schedule.dayOfWeek)} {scheduleTimeLabel(schedule.startTime, schedule.endTime)}
                  </span>
                  <span className="text-slate-500 dark:text-slate-400"> · {schedule.modalityName}</span>
                </span>
                <Badge variant={schedule.isActive ? 'success' : 'default'}>
                  {schedule.isActive ? 'Activo' : 'Inactivo'}
                </Badge>
              </li>
            ))}
          </ul>
        )}

        {detail.plans.length > 0 && (
          <>
            <p className="mb-2 mt-4 text-xs font-semibold text-slate-600 dark:text-slate-300">Planes relacionados</p>
            <div className="flex flex-wrap gap-1.5">
              {detail.plans.map((plan) => (
                <Badge key={plan.planId} variant="violet">
                  {plan.planName}
                </Badge>
              ))}
            </div>
          </>
        )}

        <p className="mt-4 text-xs text-slate-400">
          {detail.absencesCount} ausencia(s) registrada(s) · Cupos: sin datos históricos por fecha en esta vista.
        </p>
      </section>

      <section className="flex flex-wrap gap-2 border-t border-slate-100 pt-4 dark:border-slate-800">
        <Button variant="outline" size="sm" onClick={onEdit} disabled={detail.isLegacyAdmin}>
          <Pencil className="h-3.5 w-3.5" />
          Editar
        </Button>
        <Button variant="outline" size="sm" onClick={onToggle} disabled={detail.isLegacyAdmin}>
          <Power className="h-3.5 w-3.5" />
          {detail.isActive ? 'Desactivar' : 'Activar'}
        </Button>
        <Button variant="outline" size="sm" onClick={onResetPassword} disabled={detail.isLegacyAdmin}>
          <KeyRound className="h-3.5 w-3.5" />
          Restablecer contraseña
        </Button>
        <Button variant="outline" size="sm" onClick={onAssociations}>
          <UsersRound className="h-3.5 w-3.5" />
          Administrar vinculaciones
        </Button>
      </section>

      {modalities.length === 0 && (
        <p className="text-xs text-slate-400">
          Registrá modalidades para poder vincular profesores.
        </p>
      )}
    </div>
  )
}

function DetailRow({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div>
      <dt className="text-xs text-slate-500 dark:text-slate-400">{label}</dt>
      <dd className="mt-0.5 font-semibold text-slate-800 dark:text-slate-100">{value}</dd>
    </div>
  )
}
