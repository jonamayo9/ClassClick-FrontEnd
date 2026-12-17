import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { getApiError } from '@/lib/api'
import { natatoriosApi } from '@/lib/natatorios-api'
import { useToast } from '@/components/ui/toast'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Select } from '@/components/ui/select'
import { Modal } from '@/components/ui/modal'
import { ConfirmModal } from '@/components/ui/confirm-modal'
import { Spinner } from '@/components/ui/spinner'
import { EmptyState } from '@/components/ui/empty-state'
import { Badge } from '@/components/ui/badge'
import { Pagination } from '@/components/ui/pagination'
import { SearchableCombobox } from '@/components/ui/combobox'
import { RemoteCombobox } from '@/components/ui/remote-combobox'
import { remoteLookups } from '../remote-lookups'
import { Switch } from '@/components/ui/switch'
import { NatatoriosPageHeader } from '../components/page-header'
import { NatatoriosQueryError } from '../components/query-error'
import { FieldLabel, FormError, StatusBadge, shortDate } from '../components/finance-ui'
import { NatatoriosAuditHistory } from '../components/audit-history'
import type {
  NatatoriosFamilyGroupSummary,
  NatatoriosMemberLookup,
  NatatoriosResponsible,
  NatatoriosResponsibleUserLookup,
} from '@/types/natatorios'
import { Eye, Pencil, Plus, RotateCcw, Search, Trash2, UserPlus, UsersRound, UserRoundCheck } from 'lucide-react'

interface GroupForm {
  name: string
  description: string
  isActive: boolean
}

const EMPTY_GROUP: GroupForm = { name: '', description: '', isActive: true }

interface ResponsibleForm {
  firstName: string
  lastName: string
  dni: string
  email: string
  phone: string
  relationship: string
  isPrimary: boolean
}

const EMPTY_RESPONSIBLE: ResponsibleForm = {
  firstName: '',
  lastName: '',
  dni: '',
  email: '',
  phone: '',
  relationship: '',
  isPrimary: false,
}

export function NatatoriosFamiliesPage() {
  const { companySlug } = useParams<{ companySlug: string }>()
  const slug = companySlug ?? ''
  const toast = useToast()

  const [searchInput, setSearchInput] = useState('')
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(20)
  const [formOpen, setFormOpen] = useState(false)
  const [editingGroup, setEditingGroup] = useState<NatatoriosFamilyGroupSummary | null>(null)
  const [groupForm, setGroupForm] = useState<GroupForm>(EMPTY_GROUP)
  const [selectedMembers, setSelectedMembers] = useState<NatatoriosMemberLookup[]>([])
  const [formError, setFormError] = useState('')
  const [saving, setSaving] = useState(false)
  const [detailId, setDetailId] = useState('')
  const [responsibleForm, setResponsibleForm] = useState<ResponsibleForm>(EMPTY_RESPONSIBLE)
  const [showResponsibleForm, setShowResponsibleForm] = useState(false)
  const [detailBusy, setDetailBusy] = useState(false)
  const [statusTarget, setStatusTarget] = useState<NatatoriosFamilyGroupSummary | null>(null)
  const [statusBusy, setStatusBusy] = useState(false)
  const [removeTarget, setRemoveTarget] = useState<{ type: 'member' | 'responsible'; id: string; name: string } | null>(null)
  const [accountTarget, setAccountTarget] = useState<NatatoriosResponsible | null>(null)
  const [accountSearch, setAccountSearch] = useState('')
  const [accountSearchInput, setAccountSearchInput] = useState('')
  const [accountUser, setAccountUser] = useState<NatatoriosResponsibleUserLookup | null>(null)
  const [accountPortal, setAccountPortal] = useState(false)
  const [accountBusy, setAccountBusy] = useState(false)

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setSearch(searchInput)
      setPage(1)
    }, 350)
    return () => window.clearTimeout(timer)
  }, [searchInput])

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setAccountSearch(accountSearchInput.trim())
    }, 350)
    return () => window.clearTimeout(timer)
  }, [accountSearchInput])

  const listQuery = useQuery({
    queryKey: ['natatorios-families', slug, search, statusFilter, page, pageSize],
    queryFn: () =>
      natatoriosApi.families.list(slug, {
        search: search || undefined,
        isActive: statusFilter || undefined,
        page,
        pageSize,
      }),
    enabled: !!slug,
    retry: false,
  })

  const detailQuery = useQuery({
    queryKey: ['natatorios-family-detail', slug, detailId],
    queryFn: () => natatoriosApi.families.get(slug, detailId),
    enabled: !!slug && !!detailId,
    retry: false,
  })

  const accountLookupQuery = useQuery({
    queryKey: ['natatorios-family-account-lookup', slug, accountSearch],
    queryFn: () => natatoriosApi.families.lookupUsers(slug, accountSearch),
    enabled: !!slug && !!accountTarget && accountSearch.trim().length >= 2,
    retry: false,
  })

  const groups = listQuery.data?.items ?? []
  const detail = detailQuery.data

  function openCreate() {
    setEditingGroup(null)
    setGroupForm(EMPTY_GROUP)
    setSelectedMembers([])
    setFormError('')
    setFormOpen(true)
  }

  function openEdit(group: NatatoriosFamilyGroupSummary) {
    setEditingGroup(group)
    setGroupForm({
      name: group.name,
      description: group.description ?? '',
      isActive: group.isActive,
    })
    setSelectedMembers([])
    setFormError('')
    setFormOpen(true)
  }

  async function saveGroup() {
    if (!groupForm.name.trim()) {
      setFormError('El nombre del grupo es obligatorio.')
      return
    }

    setSaving(true)
    setFormError('')

    try {
      if (editingGroup) {
        await natatoriosApi.families.update(slug, editingGroup.id, {
          name: groupForm.name.trim(),
          description: groupForm.description.trim() || null,
          isActive: groupForm.isActive,
        })
        toast('Grupo familiar actualizado.')
      } else {
        await natatoriosApi.families.create(slug, {
          name: groupForm.name.trim(),
          description: groupForm.description.trim() || null,
          isActive: groupForm.isActive,
          memberIds: selectedMembers.map((member) => member.id),
        })
        toast('Grupo familiar creado.')
      }
      setFormOpen(false)
      await listQuery.refetch()
    } catch (error) {
      setFormError(getApiError(error) || 'No se pudo guardar el grupo familiar.')
    } finally {
      setSaving(false)
    }
  }

  async function changeStatus() {
    if (!statusTarget) return
    setStatusBusy(true)
    try {
      await natatoriosApi.families.setStatus(
        slug,
        statusTarget.id,
        !statusTarget.isActive,
        !statusTarget.isActive ? undefined : 'Desactivación administrativa desde Grupos familiares.',
      )
      toast(statusTarget.isActive ? 'Grupo familiar desactivado.' : 'Grupo familiar activado.')
      setStatusTarget(null)
      await listQuery.refetch()
      if (detailId === statusTarget.id) await detailQuery.refetch()
    } catch (error) {
      toast(getApiError(error) || 'No se pudo cambiar el estado.', 'error')
    } finally {
      setStatusBusy(false)
    }
  }

  async function addMember(member: NatatoriosMemberLookup) {
    if (!detail) return
    if (detail.members.some((item) => item.memberId === member.id && item.isActive)) {
      toast('El socio ya integra este grupo.', 'error')
      return
    }
    setDetailBusy(true)
    try {
      await natatoriosApi.families.addMember(slug, detail.id, member.id)
      toast('Integrante agregado.')
        await detailQuery.refetch()
      await listQuery.refetch()
    } catch (error) {
      toast(getApiError(error) || 'No se pudo agregar el integrante.', 'error')
    } finally {
      setDetailBusy(false)
    }
  }

  async function removeMember(memberId: string) {
    if (!detail) return
    setDetailBusy(true)
    try {
      await natatoriosApi.families.removeMember(slug, detail.id, memberId, 'Desvinculación administrativa.')
      toast('Integrante desvinculado. El historial se conserva.')
      await detailQuery.refetch()
      await listQuery.refetch()
    } catch (error) {
      toast(getApiError(error) || 'No se pudo desvincular al integrante.', 'error')
    } finally {
      setDetailBusy(false)
    }
  }

  async function addResponsible() {
    if (!detail) return
    if (!responsibleForm.firstName.trim() || !responsibleForm.lastName.trim()) {
      toast('Nombre y apellido del responsable son obligatorios.', 'error')
      return
    }
    setDetailBusy(true)
    try {
      await natatoriosApi.families.addResponsible(slug, detail.id, {
        firstName: responsibleForm.firstName.trim(),
        lastName: responsibleForm.lastName.trim(),
        dni: responsibleForm.dni.trim() || null,
        email: responsibleForm.email.trim() || null,
        phone: responsibleForm.phone.trim() || null,
        relationship: responsibleForm.relationship.trim() || null,
        isPortalEnabled: false,
        isPrimary: responsibleForm.isPrimary,
      })
      toast('Responsable agregado.')
      setResponsibleForm(EMPTY_RESPONSIBLE)
      setShowResponsibleForm(false)
      await detailQuery.refetch()
      await listQuery.refetch()
    } catch (error) {
      toast(getApiError(error) || 'No se pudo agregar el responsable.', 'error')
    } finally {
      setDetailBusy(false)
    }
  }

  function openAccountModal(responsible: NatatoriosResponsible) {
    setAccountTarget(responsible)
    setAccountSearch('')
    setAccountSearchInput('')
    setAccountUser(null)
    setAccountPortal(responsible.isPortalEnabled)
  }

  async function saveAccountLink(unlink = false) {
    if (!detail || !accountTarget) return
    if (!unlink && !accountUser) {
      toast('Seleccioná una cuenta de la institución.', 'error')
      return
    }

    setAccountBusy(true)
    try {
      await natatoriosApi.families.updateResponsible(slug, detail.id, accountTarget.id, {
        firstName: accountTarget.firstName,
        lastName: accountTarget.lastName,
        dni: accountTarget.dni,
        email: accountTarget.email,
        phone: accountTarget.phone,
        relationship: accountTarget.relationship,
        memberId: accountTarget.memberId,
        userId: unlink ? null : accountUser!.userId,
        unlinkUser: unlink,
        isPortalEnabled: unlink ? false : accountPortal,
        isPrimary: accountTarget.isPrimary,
      })
      toast(unlink ? 'Cuenta desvinculada del responsable.' : 'Cuenta vinculada al responsable.')
      setAccountTarget(null)
      await detailQuery.refetch()
      await listQuery.refetch()
    } catch (error) {
      toast(getApiError(error) || 'No se pudo actualizar la cuenta del responsable.', 'error')
    } finally {
      setAccountBusy(false)
    }
  }

  async function makePrimary(responsible: NatatoriosResponsible) {
    if (!detail) return
    setDetailBusy(true)
    try {
      await natatoriosApi.families.updateResponsible(slug, detail.id, responsible.id, {
        firstName: responsible.firstName,
        lastName: responsible.lastName,
        dni: responsible.dni,
        email: responsible.email,
        phone: responsible.phone,
        relationship: responsible.relationship,
        memberId: responsible.memberId,
        userId: responsible.userId,
        isPortalEnabled: responsible.isPortalEnabled,
        isPrimary: true,
      })
      toast('Responsable principal actualizado.')
      await detailQuery.refetch()
      await listQuery.refetch()
    } catch (error) {
      toast(getApiError(error) || 'No se pudo cambiar el responsable principal.', 'error')
    } finally {
      setDetailBusy(false)
    }
  }

  async function removeResponsible(responsible: NatatoriosResponsible) {
    if (!detail) return
    setDetailBusy(true)
    try {
      await natatoriosApi.families.removeResponsible(slug, detail.id, responsible.id, 'Cambio de responsable.')
      toast('Responsable desvinculado.')
      await detailQuery.refetch()
      await listQuery.refetch()
    } catch (error) {
      toast(getApiError(error) || 'No se pudo desvincular al responsable.', 'error')
    } finally {
      setDetailBusy(false)
    }
  }

  return (
    <div className="flex flex-col gap-4 sm:gap-5">
      <NatatoriosPageHeader
        title="Grupos familiares"
        description="Organizá integrantes y responsables sin modificar sus inscripciones."
        actions={
          <Button className="h-10 bg-[#3478FF] text-white hover:bg-[#2563EB]" onClick={openCreate}>
            <Plus className="h-4 w-4" /> Nuevo grupo
          </Button>
        }
      />

      <Card className="p-4 sm:p-5">
        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
          <div className="relative min-w-0 sm:flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <Input value={searchInput} onChange={(e) => setSearchInput(e.target.value)} placeholder="Buscar por grupo, integrante o responsable..." className="pl-10" />
          </div>
          <div className="sm:w-44">
            <Select value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1) }}>
              <option value="">Todos los estados</option>
              <option value="true">Activos</option>
              <option value="false">Inactivos</option>
            </Select>
          </div>
          <Button variant="outline" className="h-11" onClick={() => { setSearchInput(''); setSearch(''); setStatusFilter(''); setPage(1) }}>
            <RotateCcw className="h-4 w-4" /> Limpiar
          </Button>
        </div>
      </Card>

      {listQuery.isError ? (
        <NatatoriosQueryError error={listQuery.error} fallback="No se pudieron cargar los grupos familiares." onRetry={() => void listQuery.refetch()} />
      ) : listQuery.isLoading ? (
        <div className="flex justify-center py-16"><Spinner /></div>
      ) : groups.length === 0 ? (
        <Card>
          <EmptyState
            icon={<UsersRound className="h-10 w-10 text-slate-400" />}
            title="No hay grupos familiares"
            description="Creá un grupo para vincular socios y responsables."
            action={{ label: 'Nuevo grupo', onClick: openCreate }}
            actionClassName="bg-[#3478FF] text-white hover:bg-[#2563EB]"
          />
        </Card>
      ) : (
        <Card className="overflow-hidden p-0">
          <div className="hidden md:block">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 text-[11px] font-semibold uppercase tracking-wide text-slate-400 dark:border-slate-800">
                <tr>
                  <th className="px-4 py-3">Grupo</th>
                  <th className="px-4 py-3">Responsable principal</th>
                  <th className="px-4 py-3 text-center">Integrantes</th>
                  <th className="px-4 py-3">Estado</th>
                  <th className="px-4 py-3">Creado</th>
                  <th className="px-4 py-3 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {groups.map((group) => (
                  <tr key={group.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                    <td className="px-4 py-3">
                      <button className="text-left font-semibold text-slate-900 hover:text-[#3478FF] dark:text-white" onClick={() => setDetailId(group.id)}>
                        {group.name}
                      </button>
                      {group.description && <p className="text-xs text-slate-400">{group.description}</p>}
                    </td>
                    <td className="px-4 py-3 text-slate-600 dark:text-slate-300">{group.primaryResponsibleName || 'Sin responsable principal'}</td>
                    <td className="px-4 py-3 text-center"><Badge variant="info">{group.memberCount}</Badge></td>
                    <td className="px-4 py-3"><StatusBadge status={group.isActive ? 'Active' : 'Inactive'} label={group.isActive ? 'Activo' : 'Inactivo'} /></td>
                    <td className="px-4 py-3 text-xs text-slate-500 dark:text-slate-400">{shortDate(group.createdAtUtc)}</td>
                    <td className="px-4 py-3">
                      <div className="flex justify-end gap-1">
                        <Button variant="ghost" size="sm" onClick={() => setDetailId(group.id)} title="Ver detalle"><Eye className="h-4 w-4" /></Button>
                        <Button variant="ghost" size="sm" onClick={() => openEdit(group)} title="Editar"><Pencil className="h-4 w-4" /></Button>
                        <Button variant="ghost" size="sm" onClick={() => setStatusTarget(group)} title={group.isActive ? 'Desactivar' : 'Activar'}><UserRoundCheck className="h-4 w-4" /></Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="divide-y divide-slate-100 md:hidden dark:divide-slate-800">
            {groups.map((group) => (
              <div key={group.id} className="space-y-2 p-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <button className="text-left font-semibold text-slate-900 dark:text-white" onClick={() => setDetailId(group.id)}>{group.name}</button>
                    <p className="text-xs text-slate-500 dark:text-slate-400">{group.primaryResponsibleName || 'Sin responsable principal'} · {group.memberCount} integrante(s)</p>
                  </div>
                  <StatusBadge status={group.isActive ? 'Active' : 'Inactive'} label={group.isActive ? 'Activo' : 'Inactivo'} />
                </div>
                <div className="flex justify-end gap-1">
                  <Button variant="ghost" size="sm" onClick={() => setDetailId(group.id)}><Eye className="h-4 w-4" /></Button>
                  <Button variant="ghost" size="sm" onClick={() => openEdit(group)}><Pencil className="h-4 w-4" /></Button>
                  <Button variant="ghost" size="sm" onClick={() => setStatusTarget(group)}><UserRoundCheck className="h-4 w-4" /></Button>
                </div>
              </div>
            ))}
          </div>
          <Pagination
            page={page}
            pageSize={pageSize}
            totalCount={listQuery.data?.totalCount ?? 0}
            onPageChange={setPage}
            pageSizeOptions={[10, 20, 50, 100]}
            onPageSizeChange={(size) => { setPageSize(size); setPage(1) }}
            showPageNumbers
            loading={listQuery.isFetching}
          />
        </Card>
      )}

      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editingGroup ? 'Editar grupo familiar' : 'Nuevo grupo familiar'}
        description={editingGroup ? 'Los integrantes se gestionan desde el detalle del grupo.' : 'Seleccioná integrantes existentes. No se crean cuentas ni inscripciones.'}
        footer={
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button variant="outline" onClick={() => setFormOpen(false)} disabled={saving}>Cancelar</Button>
            <Button className="bg-[#3478FF] text-white hover:bg-[#2563EB]" loading={saving} onClick={saveGroup}>Guardar grupo</Button>
          </div>
        }
      >
        <div className="space-y-4 p-5 sm:p-6">
          {formError && <FormError message={formError} />}
          <div>
            <FieldLabel required>Nombre del grupo</FieldLabel>
            <Input value={groupForm.name} onChange={(e) => setGroupForm({ ...groupForm, name: e.target.value })} placeholder="Familia Pérez" />
          </div>
          <div>
            <FieldLabel>Observaciones</FieldLabel>
            <Textarea rows={3} value={groupForm.description} onChange={(e) => setGroupForm({ ...groupForm, description: e.target.value })} />
          </div>
          <div className="flex items-center justify-between rounded-xl border border-slate-200 px-3 py-2.5 dark:border-slate-800">
            <div>
              <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">Grupo activo</p>
              <p className="text-xs text-slate-500 dark:text-slate-400">Un grupo inactivo no aplica beneficios futuros.</p>
            </div>
            <Switch checked={groupForm.isActive} onCheckedChange={(value) => setGroupForm({ ...groupForm, isActive: value })} />
          </div>
          {!editingGroup && (
            <div className="space-y-2">
              <FieldLabel>Integrantes iniciales</FieldLabel>
              <RemoteCombobox
                value=""
                onValueChange={() => undefined}
                onSelectOption={(option) => {
                  const member = option?.data as NatatoriosMemberLookup | undefined
                  if (member && !selectedMembers.some((item) => item.id === member.id)) {
                    setSelectedMembers([...selectedMembers, member])
                  }
                }}
                remoteKey={`members:${slug}:family-create`}
                debounceMs={350}
                fetchPage={async (search, page) => {
                  const result = await remoteLookups.members(slug, search, page)
                  return {
                    ...result,
                    items: result.items.map((option) => {
                      const member = option.data as NatatoriosMemberLookup
                      return {
                        ...option,
                        description: `DNI ${member.dni}${member.familyGroupId ? ' · Ya tiene grupo' : ''}`,
                        disabled: option.disabled || !!member.familyGroupId,
                      }
                    }),
                  }
                }}
                placeholder="Buscar socio por nombre o DNI..."
                searchPlaceholder="Nombre, DNI, email..."
              />
              {selectedMembers.length === 0 ? (
                <p className="text-xs text-slate-400">Sin integrantes seleccionados.</p>
              ) : (
                <div className="flex flex-wrap gap-1.5">
                  {selectedMembers.map((member) => (
                    <span key={member.id} className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-200">
                      {member.fullName}
                      <button type="button" onClick={() => setSelectedMembers(selectedMembers.filter((item) => item.id !== member.id))} className="text-slate-400 hover:text-rose-500">×</button>
                    </span>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </Modal>

      <Modal
        open={!!detailId}
        onClose={() => { setDetailId(''); setShowResponsibleForm(false) }}
        title={detail?.name ?? 'Grupo familiar'}
        description={detail ? `${detail.memberCount} integrante(s) · ${detail.responsibleCount} responsable(s)` : undefined}
        className="sm:max-w-4xl"
      >
        {detailQuery.isLoading || !detail ? (
          <div className="flex justify-center py-16"><Spinner /></div>
        ) : (
          <div className="space-y-5 p-5 sm:p-6">
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge status={detail.isActive ? 'Active' : 'Inactive'} label={detail.isActive ? 'Activo' : 'Inactivo'} />
              {detail.primaryResponsibleName && <Badge variant="success">Principal: {detail.primaryResponsibleName}</Badge>}
              {detail.description && <span className="text-xs text-slate-500 dark:text-slate-400">{detail.description}</span>}
            </div>

            <section>
              <div className="mb-2 flex items-center justify-between gap-2">
                <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100">Integrantes</h3>
                {detail.isActive && (
                  <div className="w-full max-w-xs">
                    <RemoteCombobox
                      value=""
                      onValueChange={() => undefined}
                      onSelectOption={(option) => {
                        const member = option?.data as NatatoriosMemberLookup | undefined
                        if (member) addMember(member)
                      }}
                      remoteKey={`members:${slug}:family-detail`}
                      debounceMs={350}
                      fetchPage={async (search, page) => {
                        const result = await remoteLookups.members(slug, search, page)
                        return {
                          ...result,
                          items: result.items.map((option) => {
                            const member = option.data as NatatoriosMemberLookup
                            return {
                              ...option,
                              description: `DNI ${member.dni}${member.familyGroupId ? ' · Ya tiene grupo' : ''}`,
                              disabled:
                                option.disabled ||
                                !!member.familyGroupId ||
                                detail.members.some((item) => item.memberId === member.id && item.isActive),
                            }
                          }),
                        }
                      }}
                      placeholder="Agregar integrante..."
                      searchPlaceholder="Nombre, DNI, email..."
                    />
                  </div>
                )}
              </div>
              {detail.members.length === 0 ? (
                <p className="text-sm text-slate-400">Sin integrantes.</p>
              ) : (
                <div className="space-y-2">
                  {detail.members.map((member) => (
                    <div key={member.linkId} className="flex flex-col gap-1 rounded-xl border border-slate-200 p-3 sm:flex-row sm:items-center sm:justify-between dark:border-slate-800">
                      <div>
                        <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">{member.fullName}</p>
                        <p className="text-xs text-slate-500 dark:text-slate-400">DNI {member.dni} · Alta {shortDate(member.joinedOn)} {member.leftOn ? `· Baja ${shortDate(member.leftOn)}` : ''}</p>
                      </div>
                      <div className="flex items-center gap-2">
                        <StatusBadge status={member.isActive ? 'Active' : 'Inactive'} label={member.isActive ? 'Activo' : 'Inactivo'} />
                        {member.isActive && detail.isActive && (
                          <Button variant="ghost" size="sm" onClick={() => setRemoveTarget({ type: 'member', id: member.memberId, name: member.fullName })} title="Desvincular" disabled={detailBusy}>
                            <Trash2 className="h-4 w-4 text-rose-500" />
                          </Button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>

            <section>
              <div className="mb-2 flex items-center justify-between gap-2">
                <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100">Responsables</h3>
                {detail.isActive && (
                  <Button variant="outline" size="sm" onClick={() => setShowResponsibleForm((value) => !value)}>
                    <UserPlus className="h-4 w-4" /> Agregar responsable
                  </Button>
                )}
              </div>

              {showResponsibleForm && (
                <div className="mb-3 grid grid-cols-1 gap-2 rounded-xl border border-slate-200 p-3 sm:grid-cols-2 dark:border-slate-800">
                  <div><FieldLabel required>Nombre</FieldLabel><Input value={responsibleForm.firstName} onChange={(e) => setResponsibleForm({ ...responsibleForm, firstName: e.target.value })} /></div>
                  <div><FieldLabel required>Apellido</FieldLabel><Input value={responsibleForm.lastName} onChange={(e) => setResponsibleForm({ ...responsibleForm, lastName: e.target.value })} /></div>
                  <div><FieldLabel>DNI</FieldLabel><Input value={responsibleForm.dni} onChange={(e) => setResponsibleForm({ ...responsibleForm, dni: e.target.value })} /></div>
                  <div><FieldLabel>Email</FieldLabel><Input value={responsibleForm.email} onChange={(e) => setResponsibleForm({ ...responsibleForm, email: e.target.value })} /></div>
                  <div><FieldLabel>Teléfono</FieldLabel><Input value={responsibleForm.phone} onChange={(e) => setResponsibleForm({ ...responsibleForm, phone: e.target.value })} /></div>
                  <div><FieldLabel>Vínculo</FieldLabel><Input value={responsibleForm.relationship} onChange={(e) => setResponsibleForm({ ...responsibleForm, relationship: e.target.value })} placeholder="Madre, padre, tutor..." /></div>
                  <label className="flex items-center gap-2 text-xs font-semibold text-slate-600 dark:text-slate-300">
                    <input type="checkbox" checked={responsibleForm.isPrimary} onChange={(e) => setResponsibleForm({ ...responsibleForm, isPrimary: e.target.checked })} />
                    Responsable principal
                  </label>
                  <div className="flex justify-end gap-2 sm:col-span-2">
                    <Button variant="outline" size="sm" onClick={() => setShowResponsibleForm(false)}>Cancelar</Button>
                    <Button size="sm" className="bg-[#3478FF] text-white hover:bg-[#2563EB]" loading={detailBusy} onClick={addResponsible}>Agregar</Button>
                  </div>
                  <p className="text-[11px] text-slate-400 sm:col-span-2">
                    El acceso al portal familiar requiere una cuenta vinculada y se configura cuando la institución la asocie.
                  </p>
                </div>
              )}

              {detail.responsibles.length === 0 ? (
                <p className="text-sm text-slate-400">Sin responsables.</p>
              ) : (
                <div className="space-y-2">
                  {detail.responsibles.map((responsible) => (
                    <div key={`${responsible.id}-${responsible.familyLinkId}`} className="flex flex-col gap-1 rounded-xl border border-slate-200 p-3 sm:flex-row sm:items-center sm:justify-between dark:border-slate-800">
                      <div>
                        <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">{responsible.fullName}</p>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          {responsible.relationship || 'Responsable'} · {responsible.phone || responsible.email || 'Sin contacto'}
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        {responsible.isPrimary && <Badge variant="success">Principal</Badge>}
                        {responsible.hasPortalAccess && <Badge variant="info">Portal</Badge>}
                        <StatusBadge status={responsible.isActive ? 'Active' : 'Inactive'} label={responsible.isActive ? 'Activo' : 'Inactivo'} />
                        {responsible.isActive && detail.isActive && (
                          <Button variant="ghost" size="sm" onClick={() => openAccountModal(responsible)} disabled={detailBusy}>
                            {responsible.userId ? 'Cuenta vinculada' : 'Vincular cuenta'}
                          </Button>
                        )}
                        {!responsible.isPrimary && responsible.isActive && detail.isActive && (
                          <Button variant="ghost" size="sm" onClick={() => makePrimary(responsible)} disabled={detailBusy}>Hacer principal</Button>
                        )}
                        {responsible.isLinkActive && detail.isActive && (
                          <Button variant="ghost" size="sm" onClick={() => setRemoveTarget({ type: 'responsible', id: responsible.id, name: responsible.fullName })} disabled={detailBusy} title="Desvincular">
                            <Trash2 className="h-4 w-4 text-rose-500" />
                          </Button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>

            <section>
              <h3 className="mb-2 text-sm font-bold text-slate-800 dark:text-slate-100">Historial del grupo</h3>
              <NatatoriosAuditHistory slug={slug} entityType="FamilyGroup" entityId={detail.id} />
            </section>
          </div>
        )}
      </Modal>

      <Modal
        open={!!accountTarget}
        onClose={() => { if (!accountBusy) setAccountTarget(null) }}
        title="Vincular cuenta al responsable"
        description={accountTarget?.fullName}
      >
        <div className="space-y-3 p-5 sm:p-6">
          <div>
            <FieldLabel>Buscar cuenta de la institución</FieldLabel>
            <SearchableCombobox
              value={accountUser?.userId ?? ''}
              onValueChange={(value) => {
                const user = accountLookupQuery.data?.find((item) => item.userId === value)
                if (user) setAccountUser(user)
              }}
              options={(accountLookupQuery.data ?? []).map((user) => ({
                value: user.userId,
                label: user.fullName,
                description: [user.dni ? `DNI ${user.dni}` : '', user.email ?? ''].filter(Boolean).join(' · '),
              }))}
              onSearchChange={setAccountSearchInput}
              placeholder="Buscar por nombre, DNI o email..."
              loading={accountLookupQuery.isFetching}
            />
          </div>
          <label className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 p-3 dark:border-slate-700">
            <span>
              <span className="block text-sm font-semibold text-slate-800 dark:text-slate-100">Habilitar portal familiar</span>
              <span className="block text-xs text-slate-500 dark:text-slate-400">Requiere una cuenta vinculada.</span>
            </span>
            <Switch checked={accountPortal} onCheckedChange={setAccountPortal} disabled={!accountUser && !accountTarget?.userId} />
          </label>
          {accountTarget?.userId && (
            <Button variant="outline" size="sm" onClick={() => void saveAccountLink(true)} loading={accountBusy}>
              Desvincular cuenta actual
            </Button>
          )}
        </div>
        <div className="flex flex-col-reverse gap-2 border-t border-slate-200 px-5 py-4 dark:border-slate-800 sm:flex-row sm:justify-end">
          <Button variant="outline" onClick={() => setAccountTarget(null)} disabled={accountBusy}>Cancelar</Button>
          <Button className="bg-[#3478FF] text-white hover:bg-[#2563EB]" loading={accountBusy} onClick={() => void saveAccountLink(false)}>
            Guardar vínculo
          </Button>
        </div>
      </Modal>
      <ConfirmModal
        open={!!removeTarget}
        onClose={() => setRemoveTarget(null)}
        title={removeTarget?.type === 'member' ? 'Desvincular integrante' : 'Desvincular responsable'}
        message={
          removeTarget?.type === 'member'
            ? `Se desvinculará a ${removeTarget?.name ?? ''} del grupo. El historial se conserva y sus inscripciones no se modifican.`
            : `Se desvinculará a ${removeTarget?.name ?? ''} como responsable del grupo. El historial se conserva.`
        }
        confirmText="Desvincular"
        loading={detailBusy}
        onConfirm={async () => {
          if (!removeTarget) return
          if (removeTarget.type === 'member') {
            await removeMember(removeTarget.id)
          } else {
            const responsible = detail?.responsibles.find((item) => item.id === removeTarget.id)
            if (responsible) await removeResponsible(responsible)
          }
          setRemoveTarget(null)
        }}
      />

      <ConfirmModal
        open={!!statusTarget}
        onClose={() => setStatusTarget(null)}
        title={statusTarget?.isActive ? 'Desactivar grupo familiar' : 'Activar grupo familiar'}
        message={
          statusTarget?.isActive
            ? 'Se desactivarán los vínculos familiares y sus beneficios futuros. Las inscripciones individuales de los socios no se cancelarán.'
            : 'El grupo volverá a estar activo, pero los vínculos previamente dados de baja no se reactivarán automáticamente.'
        }
        confirmText={statusTarget?.isActive ? 'Desactivar' : 'Activar'}
        variant={statusTarget?.isActive ? 'danger' : 'primary'}
        loading={statusBusy}
        onConfirm={changeStatus}
      />
    </div>
  )
}
