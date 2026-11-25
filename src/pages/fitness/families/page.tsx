import { useEffect, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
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
import { Badge } from '@/components/ui/badge'
import { FitnessPageHeader } from '../components/page-header'
import { FitnessKpiCard } from '../components/kpi-card'
import { DatePicker } from '@/components/ui/date-picker'
import { dateTimeLabel, localDateLabel, todayIsoDate } from '@/lib/fitness'
import type {
  FitnessFamilyGroup,
  FitnessMember,
  FitnessMemberList,
} from '@/types/fitness'
import { BadgePercent, Pencil, Plus, Search, Trash2, Users } from 'lucide-react'

interface FamilyForm {
  name: string
  description: string
  discountPercentage: string
  isActive: boolean
  memberIds: string[]
}

const EMPTY_FORM: FamilyForm = {
  name: '',
  description: '',
  discountPercentage: '',
  isActive: true,
  memberIds: [],
}

export function FitnessFamiliesPage() {
  const { companySlug } = useParams<{ companySlug: string }>()
  const slug = companySlug ?? ''
  const toast = useToast()

  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<FitnessFamilyGroup | null>(null)
  const [form, setForm] = useState<FamilyForm>(EMPTY_FORM)
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState('')
  const [detailTarget, setDetailTarget] = useState<FitnessFamilyGroup | null>(null)
  const [memberSearch, setMemberSearch] = useState('')
  const [memberQuery, setMemberQuery] = useState('')

  const [discountOpen, setDiscountOpen] = useState(false)
  const [discountPercentage, setDiscountPercentage] = useState('')
  const [discountEffectiveDate, setDiscountEffectiveDate] = useState(todayIsoDate())
  const [discountReason, setDiscountReason] = useState('')
  const [discountSaving, setDiscountSaving] = useState(false)
  const [discountError, setDiscountError] = useState('')

  const [addMemberOpen, setAddMemberOpen] = useState(false)
  const [addMemberId, setAddMemberId] = useState('')
  const [addMemberSaving, setAddMemberSaving] = useState(false)

  useEffect(() => {
    const timer = window.setTimeout(() => setMemberQuery(memberSearch), 300)
    return () => window.clearTimeout(timer)
  }, [memberSearch])

  const familiesQuery = useQuery({
    queryKey: ['fitness-families', slug],
    queryFn: () => apiService.get<FitnessFamilyGroup[]>(`/api/admin/${slug}/fitness/families`),
    enabled: !!slug,
  })

  const membersQuery = useQuery({
    queryKey: ['fitness-family-members', slug, memberQuery],
    queryFn: () => {
      const params = new URLSearchParams({ page: '1', pageSize: '100', isActive: 'true' })
      if (memberQuery) params.set('search', memberQuery)
      return apiService.get<FitnessMemberList>(`/api/admin/${slug}/fitness/members?${params}`)
    },
    enabled: !!slug && (formOpen || addMemberOpen),
  })

  const families = familiesQuery.data ?? []
  const availableMembers = membersQuery.data?.items ?? []
  const detail = detailTarget
    ? families.find((item) => item.id === detailTarget.id) ?? detailTarget
    : null

  const assignedMemberIds = useMemo(
    () => new Set(detail?.members.filter((member) => member.isActive).map((member) => member.memberId)),
    [detail],
  )

  function openCreate() {
    setEditing(null)
    setForm(EMPTY_FORM)
    setMemberSearch('')
    setFormError('')
    setFormOpen(true)
  }

  function openEdit(group: FitnessFamilyGroup) {
    setEditing(group)
    setForm({
      name: group.name,
      description: group.description ?? '',
      discountPercentage: String(group.discountPercentage),
      isActive: group.isActive,
      memberIds: group.members.filter((member) => member.isActive).map((member) => member.memberId),
    })
    setMemberSearch('')
    setFormError('')
    setFormOpen(true)
  }

  async function saveFamily() {
    const percentage = Number(form.discountPercentage)
    if (!form.name.trim()) {
      setFormError('El nombre es obligatorio.')
      return
    }
    if (form.discountPercentage.trim() === '' || Number.isNaN(percentage) || percentage < 0 || percentage > 100) {
      setFormError('El porcentaje debe estar entre 0 y 100.')
      return
    }
    setSaving(true)
    setFormError('')
    try {
      if (editing) {
        await apiService.put(`/api/admin/${slug}/fitness/families/${editing.id}`, {
          name: form.name.trim(),
          description: form.description.trim() || null,
          isActive: form.isActive,
        })
        if (percentage !== editing.discountPercentage) {
          await apiService.post(`/api/admin/${slug}/fitness/families/${editing.id}/discount`, {
            discountPercentage: percentage,
            effectiveDate: todayIsoDate(),
            reason: 'Actualización desde edición del grupo.',
          })
        }
        toast('Grupo familiar actualizado.')
      } else {
        await apiService.post(`/api/admin/${slug}/fitness/families`, {
          name: form.name.trim(),
          description: form.description.trim() || null,
          discountPercentage: percentage,
          memberIds: form.memberIds,
        })
        toast('Grupo familiar creado.')
      }
      setFormOpen(false)
      setEditing(null)
      await familiesQuery.refetch()
    } catch (error) {
      const message = getApiError(error) || 'No se pudo guardar el grupo familiar.'
      setFormError(message)
      toast(message, 'error')
    } finally {
      setSaving(false)
    }
  }

  function toggleMember(memberId: string) {
    setForm((current) => ({
      ...current,
      memberIds: current.memberIds.includes(memberId)
        ? current.memberIds.filter((id) => id !== memberId)
        : [...current.memberIds, memberId],
    }))
  }

  function openDiscount(group: FitnessFamilyGroup) {
    setDiscountPercentage(String(group.discountPercentage))
    setDiscountEffectiveDate(todayIsoDate())
    setDiscountReason('')
    setDiscountError('')
    setDiscountOpen(true)
  }

  async function saveDiscount() {
    if (!detail) return
    const percentage = Number(discountPercentage)
    if (discountPercentage.trim() === '' || Number.isNaN(percentage) || percentage < 0 || percentage > 100) {
      setDiscountError('El porcentaje debe estar entre 0 y 100.')
      return
    }
    setDiscountSaving(true)
    setDiscountError('')
    try {
      await apiService.post(`/api/admin/${slug}/fitness/families/${detail.id}/discount`, {
        discountPercentage: percentage,
        effectiveDate: discountEffectiveDate || null,
        reason: discountReason.trim() || null,
      })
      toast('Descuento familiar actualizado.')
      setDiscountOpen(false)
      await familiesQuery.refetch()
    } catch (error) {
      const message = getApiError(error) || 'No se pudo actualizar el descuento familiar.'
      setDiscountError(message)
      toast(message, 'error')
    } finally {
      setDiscountSaving(false)
    }
  }

  async function addMember() {
    if (!detail || !addMemberId) return
    setAddMemberSaving(true)
    try {
      await apiService.post(`/api/admin/${slug}/fitness/families/${detail.id}/members`, {
        memberId: addMemberId,
        joinedOn: todayIsoDate(),
      })
      toast('Integrante agregado.')
      setAddMemberOpen(false)
      setAddMemberId('')
      await familiesQuery.refetch()
    } catch (error) {
      toast(getApiError(error) || 'No se pudo agregar el integrante.', 'error')
    } finally {
      setAddMemberSaving(false)
    }
  }

  async function removeMember(memberId: string) {
    if (!detail) return
    try {
      await apiService.del(`/api/admin/${slug}/fitness/families/${detail.id}/members/${memberId}`)
      toast('Integrante retirado.')
      await familiesQuery.refetch()
    } catch (error) {
      toast(getApiError(error) || 'No se pudo retirar el integrante.', 'error')
    }
  }

  async function setPaymentResponsible(memberId: string, isPaymentResponsible: boolean) {
    if (!detail) return
    try {
      await apiService.put(`/api/admin/${slug}/fitness/families/${detail.id}/members/${memberId}/payment-responsible`, {
        isPaymentResponsible,
      })
      toast(isPaymentResponsible ? 'Responsable de pago asignado.' : 'Responsable de pago removido.')
      await familiesQuery.refetch()
    } catch (error) {
      toast(getApiError(error) || 'No se pudo actualizar el responsable de pago.', 'error')
    }
  }

  const membersToAdd = availableMembers.filter(
    (member: FitnessMember) => !assignedMemberIds.has(member.id),
  )

  const activeFamilies = families.filter((group) => group.isActive).length
  const activeMembers = families.reduce((sum, group) => sum + group.activeMembersCount, 0)

  return (
    <div className="flex flex-col gap-4 sm:gap-5">
      <FitnessPageHeader
        title="Grupos familiares"
        description="El administrador define manualmente el porcentaje familiar. No se acumula con descuentos individuales."
        actions={
          <Button className="h-10 bg-blue-600 text-white hover:bg-blue-500" onClick={openCreate}>
            <Plus className="h-4 w-4" />
            Nuevo grupo
          </Button>
        }
      />

      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-3.5">
        <FitnessKpiCard icon={<Users className="h-5 w-5" />} tone="violet" value={families.length} label="Total de grupos" />
        <FitnessKpiCard icon={<Users className="h-5 w-5" />} tone="green" value={activeFamilies} label="Activos" />
        <FitnessKpiCard icon={<BadgePercent className="h-5 w-5" />} tone="blue" value={activeMembers} label="Integrantes activos" />
      </div>

      <Card className="p-4 sm:p-5">
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Cada socio puede pertenecer a un solo grupo familiar activo por institución.
        </p>
      </Card>

      {familiesQuery.isLoading ? (
        <div className="flex justify-center py-16"><Spinner /></div>
      ) : familiesQuery.isError ? (
        <Card className="border-red-200 bg-red-50 text-sm text-red-600 dark:border-red-900 dark:bg-red-950/30 dark:text-red-400">
          No se pudieron cargar los grupos familiares.
        </Card>
      ) : families.length === 0 ? (
        <Card>
          <EmptyState
            icon={<Users className="h-10 w-10 text-slate-400" />}
            title="Todavía no hay grupos familiares"
            description="Creá un grupo y definí manualmente el porcentaje de descuento."
            action={{ label: 'Crear grupo', onClick: openCreate }}
            actionClassName="bg-blue-600 text-white hover:bg-blue-500"
          />
        </Card>
      ) : (
        <Card className="overflow-hidden p-0">
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full min-w-[820px] text-left text-sm">
              <thead className="border-b border-slate-200 text-left text-[11px] font-semibold uppercase tracking-[0.4px] text-slate-400 dark:border-slate-800 dark:text-slate-400">
                <tr>
                  <th className="px-3 py-3 font-semibold">Grupo</th>
                  <th className="px-3 py-3 text-center font-semibold">Integrantes</th>
                  <th className="px-3 py-3 text-center font-semibold">Descuento</th>
                  <th className="px-3 py-3 text-center font-semibold">Estado</th>
                  <th className="px-3 py-3 text-right font-semibold">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {families.map((group) => (
                  <tr key={group.id} className="transition-colors duration-150 hover:bg-slate-50 dark:hover:bg-slate-800/40">
                    <td className="px-3 py-2.5">
                      <button type="button" className="font-semibold text-slate-900 hover:text-emerald-600 dark:text-white dark:hover:text-emerald-400" onClick={() => setDetailTarget(group)}>
                        {group.name}
                      </button>
                      {group.description && <p className="text-xs text-slate-500 dark:text-slate-400">{group.description}</p>}
                    </td>
                    <td className="px-3 py-2.5"><Badge variant="info">{group.activeMembersCount} activo(s)</Badge></td>
                    <td className="px-3 py-2.5"><Badge variant="success">{group.discountPercentage}%</Badge></td>
                    <td className="px-3 py-2.5"><Badge variant={group.isActive ? 'success' : 'default'}>{group.isActive ? 'Activo' : 'Inactivo'}</Badge></td>
                    <td className="px-3 py-2.5">
                      <div className="flex justify-end gap-1">
                        <Button variant="ghost" size="sm" onClick={() => setDetailTarget(group)}><Users className="h-4 w-4" /></Button>
                        <Button variant="ghost" size="sm" onClick={() => openEdit(group)}><Pencil className="h-4 w-4" /></Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="divide-y divide-slate-100 md:hidden dark:divide-slate-800">
            {families.map((group) => (
              <div key={group.id} className="space-y-3 p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <button type="button" className="font-semibold text-slate-900 dark:text-white" onClick={() => setDetailTarget(group)}>{group.name}</button>
                    <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{group.activeMembersCount} integrante(s) activo(s)</p>
                    <div className="mt-2 flex gap-1.5">
                      <Badge variant="success">{group.discountPercentage}%</Badge>
                      <Badge variant={group.isActive ? 'success' : 'default'}>{group.isActive ? 'Activo' : 'Inactivo'}</Badge>
                    </div>
                  </div>
                  <div className="flex gap-1">
                    <Button variant="ghost" size="sm" onClick={() => setDetailTarget(group)}><Users className="h-4 w-4" /></Button>
                    <Button variant="ghost" size="sm" onClick={() => openEdit(group)}><Pencil className="h-4 w-4" /></Button>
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
        title={editing ? 'Editar grupo familiar' : 'Nuevo grupo familiar'}
        description="El porcentaje es definido manualmente por el administrador."
        className="sm:max-w-2xl"
      >
        <div className="max-h-[75vh] space-y-4 overflow-y-auto px-5 py-5 sm:px-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <label className="block">
              <span className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">Nombre *</span>
              <Input value={form.name} onChange={(event) => setForm((current) => ({ ...current, name: event.target.value }))} />
            </label>
            <label className="block">
              <span className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">Descuento % *</span>
              <Input type="number" min={0} max={100} step="0.01" value={form.discountPercentage} onChange={(event) => setForm((current) => ({ ...current, discountPercentage: event.target.value }))} />
            </label>
          </div>
          <label className="block">
            <span className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">Descripción</span>
            <Textarea value={form.description} onChange={(event) => setForm((current) => ({ ...current, description: event.target.value }))} rows={2} />
          </label>
          <div className="flex items-center justify-between rounded-xl border border-slate-200 px-3 py-2.5 dark:border-slate-700">
            <span className="text-sm font-semibold text-slate-800 dark:text-slate-100">Grupo activo</span>
            <Switch checked={form.isActive} onCheckedChange={(checked) => setForm((current) => ({ ...current, isActive: checked }))} />
          </div>

          {!editing && (
            <div>
              <p className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Integrantes</p>
              <div className="relative mb-2">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <Input value={memberSearch} onChange={(event) => setMemberSearch(event.target.value)} placeholder="Buscar socio..." className="pl-9" />
              </div>
              <div className="max-h-56 space-y-1 overflow-y-auto">
                {membersQuery.isLoading ? <Spinner /> : membersToAdd.length === 0 ? (
                  <p className="text-sm text-slate-500 dark:text-slate-400">No hay socios disponibles.</p>
                ) : membersToAdd.map((member) => (
                  <label key={member.id} className="flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm dark:border-slate-700">
                    <input type="checkbox" checked={form.memberIds.includes(member.id)} onChange={() => toggleMember(member.id)} />
                    <span className="min-w-0 flex-1 truncate">{member.fullName}</span>
                    <span className="text-xs text-slate-400">{member.memberNumber ? `Socio ${member.memberNumber}` : member.dni || 'Sin documento'}</span>
                  </label>
                ))}
              </div>
            </div>
          )}

          {formError && <p className="text-xs text-red-500">{formError}</p>}
          <div className="flex justify-end gap-2 border-t border-slate-100 pt-4 dark:border-white/[0.06]">
            <Button variant="outline" size="sm" disabled={saving} onClick={() => setFormOpen(false)}>Cancelar</Button>
            <Button size="sm" loading={saving} onClick={saveFamily}>{editing ? 'Guardar cambios' : 'Crear grupo'}</Button>
          </div>
        </div>
      </Modal>

      <Modal
        open={detail !== null}
        onClose={() => setDetailTarget(null)}
        title={detail?.name || 'Grupo familiar'}
        description={detail ? `${detail.discountPercentage}% de descuento · ${detail.activeMembersCount} activo(s)` : ''}
        className="sm:max-w-2xl"
      >
        <div className="max-h-[75vh] space-y-4 overflow-y-auto px-5 py-5 sm:px-6">
          {detail && (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap gap-1.5">
                  <Badge variant={detail.isActive ? 'success' : 'default'}>{detail.isActive ? 'Activo' : 'Inactivo'}</Badge>
                  <Badge variant="success">{detail.discountPercentage}% familiar</Badge>
                </div>
                <div className="flex gap-2">
                  <Button size="sm" variant="outline" onClick={() => openDiscount(detail)}>Cambiar %</Button>
                  <Button size="sm" variant="outline" onClick={() => { setAddMemberOpen(true); setAddMemberId(''); setMemberSearch('') }}>Agregar integrante</Button>
                </div>
              </div>

              {detail.description && <p className="text-sm text-slate-600 dark:text-slate-300">{detail.description}</p>}

              <div>
                <p className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Integrantes</p>
                <div className="space-y-1.5">
                  {detail.members.map((member) => (
                    <div key={member.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 p-3 dark:border-slate-700">
                      <div>
                        <Link to={`/fitness/${slug}/members/${member.memberId}`} className="text-sm font-semibold text-slate-900 hover:text-emerald-600 dark:text-white dark:underline-offset-2 dark:hover:text-emerald-400">
                          {member.memberName}
                        </Link>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          {member.memberNumber ? `Socio ${member.memberNumber}` : 'Sin número'} · Desde {localDateLabel(member.joinedOn)}
                          {member.leftOn ? ` · Hasta ${localDateLabel(member.leftOn)}` : ''}
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center justify-end gap-2">
                        <Badge variant={member.isActive ? 'success' : 'default'}>{member.isActive ? 'Activo' : 'Inactivo'}</Badge>
                        {member.isActive && (
                          <Button
                            variant={member.isPaymentResponsible ? 'primary' : 'outline'}
                            size="sm"
                            onClick={() => setPaymentResponsible(member.memberId, !member.isPaymentResponsible)}
                          >
                            {member.isPaymentResponsible ? 'Responsable de pago' : 'Hacer responsable'}
                          </Button>
                        )}
                        {member.isActive && (
                          <Button variant="ghost" size="sm" onClick={() => removeMember(member.memberId)}>
                            <Trash2 className="h-4 w-4 text-rose-600" />
                          </Button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <p className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Historial del porcentaje</p>
                <div className="space-y-1.5">
                  {detail.discountHistory.map((history) => (
                    <div key={history.id} className="rounded-xl border border-slate-200 p-3 text-xs dark:border-slate-700">
                      <p className="font-semibold text-slate-800 dark:text-slate-100">
                        {history.previousPercentage}% → {history.newPercentage}%
                      </p>
                      <p className="text-slate-500 dark:text-slate-400">
                        Vigente desde {localDateLabel(history.effectiveFromDate)} · {history.createdByName || 'Sistema'} · {dateTimeLabel(history.createdAtUtc)}
                      </p>
                      {history.reason && <p className="text-slate-500 dark:text-slate-400">{history.reason}</p>}
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}
        </div>
      </Modal>

      <Modal
        open={discountOpen}
        onClose={() => { if (!discountSaving) setDiscountOpen(false) }}
        title="Cambiar descuento familiar"
        description="El cambio se aplica a cuotas futuras todavía no generadas."
        className="sm:max-w-lg"
      >
        <div className="space-y-4 px-5 py-5 sm:px-6">
          <label className="block">
            <span className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">Porcentaje *</span>
            <Input type="number" min={0} max={100} step="0.01" value={discountPercentage} onChange={(event) => setDiscountPercentage(event.target.value)} />
          </label>
          <div>
            <p className="mb-1 text-xs font-semibold text-slate-600 dark:text-slate-400">Vigente desde</p>
            <DatePicker value={discountEffectiveDate} onChange={setDiscountEffectiveDate} min={todayIsoDate()} />
          </div>
          <label className="block">
            <span className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">Motivo</span>
            <Textarea value={discountReason} onChange={(event) => setDiscountReason(event.target.value)} rows={2} />
          </label>
          {discountError && <p className="text-xs text-red-500">{discountError}</p>}
          <div className="flex justify-end gap-2 border-t border-slate-100 pt-4 dark:border-white/[0.06]">
            <Button variant="outline" size="sm" disabled={discountSaving} onClick={() => setDiscountOpen(false)}>Cancelar</Button>
            <Button size="sm" loading={discountSaving} onClick={saveDiscount}>Guardar</Button>
          </div>
        </div>
      </Modal>

      <Modal
        open={addMemberOpen}
        onClose={() => { if (!addMemberSaving) setAddMemberOpen(false) }}
        title="Agregar integrante"
        description="Sólo se muestran socios activos sin grupo familiar activo."
        className="sm:max-w-lg"
      >
        <div className="space-y-4 px-5 py-5 sm:px-6">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <Input value={memberSearch} onChange={(event) => setMemberSearch(event.target.value)} placeholder="Buscar socio..." className="pl-9" />
          </div>
          <Select value={addMemberId} onChange={(event) => setAddMemberId(event.target.value)}>
            <option value="">Seleccionar socio...</option>
            {membersToAdd.map((member) => (
              <option key={member.id} value={member.id}>
                {member.fullName}{member.memberNumber ? ` · Socio ${member.memberNumber}` : ''}
              </option>
            ))}
          </Select>
          <div className="flex justify-end gap-2 border-t border-slate-100 pt-4 dark:border-white/[0.06]">
            <Button variant="outline" size="sm" disabled={addMemberSaving} onClick={() => setAddMemberOpen(false)}>Cancelar</Button>
            <Button size="sm" loading={addMemberSaving} disabled={!addMemberId} onClick={addMember}>Agregar</Button>
          </div>
        </div>
      </Modal>
    </div>
  )
}
