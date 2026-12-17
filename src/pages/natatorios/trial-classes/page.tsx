import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { getApiError } from '@/lib/api'
import { natatoriosApi } from '@/lib/natatorios-api'
import { useToast } from '@/components/ui/toast'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { Modal } from '@/components/ui/modal'
import { Badge } from '@/components/ui/badge'
import { Spinner } from '@/components/ui/spinner'
import { EmptyState } from '@/components/ui/empty-state'
import { Pagination } from '@/components/ui/pagination'
import { DatePicker } from '@/components/ui/date-picker'
import { Switch } from '@/components/ui/switch'
import { NatatoriosPageHeader } from '../components/page-header'
import { usePermission } from '@/hooks/usePermission'
import { FieldLabel, FormError, money, shortDate } from '../components/finance-ui'
import { localTodayIso, scheduleTimeLabel } from '../lib'
import { RemoteCombobox } from '@/components/ui/remote-combobox'
import { MemberRemoteCombobox } from '../components/member-combobox'
import { remoteLookups } from '../remote-lookups'
import type {
  NatatoriosMemberLookup,
  NatatoriosTrialAvailability,
  NatatoriosTrialBooking,
  NatatoriosTrialBookingStatus,
  NatatoriosTrialClassSettings,
} from '@/types/natatorios'
import { CalendarCheck, CheckCircle2, Link2, Plus, Settings2, UserPlus, XCircle } from 'lucide-react'

const STATUS_LABELS: Record<NatatoriosTrialBookingStatus, string> = {
  Pending: 'Pendiente',
  Confirmed: 'Confirmada',
  Attended: 'Asistió',
  NoShow: 'Ausente',
  Cancelled: 'Cancelada',
  Converted: 'Convertida',
}

const PAYMENT_LABELS: Record<string, string> = {
  NotRequired: 'No aplica',
  Pending: 'Pendiente',
  Paid: 'Pagado',
  Cancelled: 'Cancelado',
  Rejected: 'Rechazado',
  Refunded: 'Devuelto',
  PaidWithoutCapacity: 'Pagado sin cupo',
}

const STATUS_TONE: Record<NatatoriosTrialBookingStatus, 'warning' | 'success' | 'violet' | 'danger' | 'default'> = {
  Pending: 'warning',
  Confirmed: 'success',
  Attended: 'violet',
  NoShow: 'danger',
  Cancelled: 'default',
  Converted: 'success',
}

interface TrialForm {
  activityId: string
  scheduleId: string
  trialDate: string
  prospectFirstName: string
  prospectLastName: string
  dni: string
  phone: string
  email: string
  dateOfBirth: string
  responsibleName: string
  responsiblePhone: string
  memberId: string
  notes: string
  confirmImmediately: boolean
}

function emptyTrialForm(): TrialForm {
  return {
  activityId: '',
  scheduleId: '',
  trialDate: localTodayIso(),
  prospectFirstName: '',
  prospectLastName: '',
  dni: '',
  phone: '',
  email: '',
  dateOfBirth: '',
  responsibleName: '',
  responsiblePhone: '',
  memberId: '',
  notes: '',
  confirmImmediately: false,
  }
}

export function NatatoriosTrialClassesPage() {
  const { companySlug } = useParams<{ companySlug: string }>()
  const slug = companySlug ?? ''
  const toast = useToast()
  const canManage = usePermission('natatorios-trial-classes-manage')

  const [searchInput, setSearchInput] = useState('')
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(20)

  const [formOpen, setFormOpen] = useState(false)
  const [form, setForm] = useState<TrialForm>(emptyTrialForm)
  const [formError, setFormError] = useState('')
  const [saving, setSaving] = useState(false)
  const [selectedMember, setSelectedMember] = useState<NatatoriosMemberLookup | null>(null)

  const [confirmTarget, setConfirmTarget] = useState<NatatoriosTrialBooking | null>(null)
  const [confirmPaid, setConfirmPaid] = useState(false)
  const [paymentReference, setPaymentReference] = useState('')
  const [confirmBusy, setConfirmBusy] = useState(false)

  const [cancelTarget, setCancelTarget] = useState<NatatoriosTrialBooking | null>(null)
  const [cancelReason, setCancelReason] = useState('')
  const [cancelBusy, setCancelBusy] = useState(false)
  const [cancelResolution, setCancelResolution] = useState<'None' | 'Refund' | 'Credit'>('None')
  const [cancelRefundReference, setCancelRefundReference] = useState('')
  const [cancelCreditMember, setCancelCreditMember] = useState<NatatoriosMemberLookup | null>(null)
  const [cancelResolutionReason, setCancelResolutionReason] = useState('')

  const [convertTarget, setConvertTarget] = useState<NatatoriosTrialBooking | null>(null)
  const [convertMember, setConvertMember] = useState<NatatoriosMemberLookup | null>(null)
  const [convertCreateEnrollment, setConvertCreateEnrollment] = useState(false)
  const [convertLevelId, setConvertLevelId] = useState('')
  const [convertBusy, setConvertBusy] = useState(false)
  const [convertError, setConvertError] = useState('')

  const [settingsOpen, setSettingsOpen] = useState(false)
  const [settingsActivityId, setSettingsActivityId] = useState('')
  const [settings, setSettings] = useState<NatatoriosTrialClassSettings | null>(null)
  const [settingsBusy, setSettingsBusy] = useState(false)

  useEffect(() => {
    const timer = window.setTimeout(() => { setSearch(searchInput); setPage(1) }, 350)
    return () => window.clearTimeout(timer)
  }, [searchInput])

  const availabilityQuery = useQuery({
    queryKey: ['natatorios-trial-availability', slug, form.activityId, form.trialDate],
    queryFn: () => natatoriosApi.trialClasses.availability(slug, form.activityId, form.trialDate),
    enabled: !!slug && !!form.activityId && !!form.trialDate,
    retry: false,
  })

  const listQuery = useQuery({
    queryKey: ['natatorios-trial-bookings', slug, search, statusFilter, page, pageSize],
    queryFn: () =>
      natatoriosApi.trialClasses.list(slug, {
        search: search || undefined,
        status: statusFilter || undefined,
        page,
        pageSize,
      }),
    enabled: !!slug,
    placeholderData: (previous) => previous,
    retry: false,
  })

  const settingsQuery = useQuery({
    queryKey: ['natatorios-trial-settings', slug, settingsActivityId],
    queryFn: () => natatoriosApi.trialClasses.settings(slug, settingsActivityId || undefined),
    enabled: !!slug && settingsOpen,
    retry: false,
  })

  useEffect(() => {
    if (settingsQuery.data) setSettings(settingsQuery.data)
  }, [settingsQuery.data])

  const availability = availabilityQuery.data ?? []
  const bookings = listQuery.data?.items ?? []

  function openCreate() {
    setForm(emptyTrialForm())
    setSelectedMember(null)
    setFormError('')
    setFormOpen(true)
  }

  async function create() {
    if (!form.activityId || !form.scheduleId || !form.trialDate || !form.prospectFirstName.trim() || !form.prospectLastName.trim()) {
      setFormError('Completá actividad, horario, fecha, nombre y apellido.')
      return
    }
    setSaving(true)
    setFormError('')
    try {
      await natatoriosApi.trialClasses.create(slug, {
        activityId: form.activityId,
        scheduleId: form.scheduleId,
        trialDate: form.trialDate,
        prospectFirstName: form.prospectFirstName.trim(),
        prospectLastName: form.prospectLastName.trim(),
        dni: form.dni.trim() || null,
        phone: form.phone.trim() || null,
        email: form.email.trim() || null,
        dateOfBirth: form.dateOfBirth || null,
        responsibleName: form.responsibleName.trim() || null,
        responsiblePhone: form.responsiblePhone.trim() || null,
        memberId: form.memberId || null,
        notes: form.notes.trim() || null,
        confirmImmediately: form.confirmImmediately,
      })
      toast('Clase de prueba registrada.')
      setFormOpen(false)
      await listQuery.refetch()
    } catch (error) {
      setFormError(getApiError(error) || 'No se pudo registrar la clase de prueba.')
    } finally {
      setSaving(false)
    }
  }

  function openConfirm(booking: NatatoriosTrialBooking) {
    setConfirmTarget(booking)
    setConfirmPaid(booking.paymentStatus === 'Paid')
    setPaymentReference(booking.paymentReference ?? '')
  }

  async function confirm() {
    if (!confirmTarget) return
    setConfirmBusy(true)
    try {
      await natatoriosApi.trialClasses.confirm(slug, confirmTarget.id, {
        markPaid: confirmPaid,
        paymentReference: paymentReference.trim() || undefined,
      })
      toast('Clase de prueba confirmada.')
      setConfirmTarget(null)
      await listQuery.refetch()
    } catch (error) {
      toast(getApiError(error) || 'No se pudo confirmar la clase de prueba.', 'error')
    } finally {
      setConfirmBusy(false)
    }
  }

  function openCancel(booking: NatatoriosTrialBooking) {
    setCancelTarget(booking)
    setCancelReason('')
    setCancelResolution('None')
    setCancelRefundReference('')
    setCancelCreditMember(null)
    setCancelResolutionReason('')
  }

  async function cancel() {
    if (!cancelTarget || !cancelReason.trim()) return

    const paid = cancelTarget.paymentStatus === 'Paid' || cancelTarget.paymentStatus === 'PaidWithoutCapacity'

    if (paid && cancelResolution === 'None') {
      toast('La prueba tiene un pago confirmado. Elegí devolución o crédito a favor.', 'error')
      return
    }
    if (cancelResolution === 'Refund' && !cancelRefundReference.trim()) {
      toast('Ingresá la referencia verificable de la devolución.', 'error')
      return
    }
    if (cancelResolution === 'Credit' && !cancelCreditMember?.id) {
      toast('Seleccioná el socio que recibirá el crédito.', 'error')
      return
    }

    setCancelBusy(true)
    try {
      await natatoriosApi.trialClasses.cancel(slug, cancelTarget.id, {
        reason: cancelReason.trim(),
        paymentResolution: cancelResolution,
        refundReference: cancelResolution === 'Refund' ? cancelRefundReference.trim() : null,
        creditMemberId: cancelResolution === 'Credit' ? cancelCreditMember?.id : null,
        paymentResolutionReason: cancelResolutionReason.trim() || null,
      })
      toast('Clase de prueba cancelada.')
      setCancelTarget(null)
      setCancelReason('')
      setCancelResolution('None')
      setCancelRefundReference('')
      setCancelCreditMember(null)
      setCancelResolutionReason('')
      await listQuery.refetch()
    } catch (error) {
      toast(getApiError(error) || 'No se pudo cancelar la clase de prueba.', 'error')
    } finally {
      setCancelBusy(false)
    }
  }

  async function attendance(booking: NatatoriosTrialBooking, attended: boolean) {
    try {
      await natatoriosApi.trialClasses.attendance(slug, booking.id, attended)
      toast(attended ? 'Asistencia registrada.' : 'Ausencia registrada.')
      await listQuery.refetch()
    } catch (error) {
      toast(getApiError(error) || 'No se pudo registrar la asistencia.', 'error')
    }
  }

  function openConvert(booking: NatatoriosTrialBooking) {
    setConvertTarget(booking)
    setConvertMember(null)
    setConvertCreateEnrollment(false)
    setConvertLevelId('')
    setConvertError('')
  }

  async function convert() {
    if (!convertTarget) return
    setConvertBusy(true)
    setConvertError('')
    try {
      await natatoriosApi.trialClasses.convert(slug, convertTarget.id, {
        memberId: convertMember?.id ?? convertTarget.memberId ?? null,
        createEnrollment: convertCreateEnrollment,
        levelId: convertLevelId || null,
        scheduleIds: convertTarget.scheduleId ? [convertTarget.scheduleId] : [],
        enrollmentStartDate: convertTarget.trialDate,
      })
      toast('Interesado convertido en socio.')
      setConvertTarget(null)
      await listQuery.refetch()
    } catch (error) {
      setConvertError(getApiError(error) || 'No se pudo convertir el interesado.')
    } finally {
      setConvertBusy(false)
    }
  }

  async function saveSettings() {
    if (!settings || !canManage) return
    setSettingsBusy(true)
    try {
      const updated = await natatoriosApi.trialClasses.updateSettings(slug, settingsActivityId || undefined, {
        isEnabled: settings.isEnabled,
        isPaid: settings.isPaid,
        price: settings.price,
        currency: settings.currency,
        maxTrialsPerPerson: settings.maxTrialsPerPerson,
        requireApproval: settings.requireApproval,
        publicRequestsEnabled: settings.publicRequestsEnabled,
      })
      setSettings(updated)
      toast('Configuración guardada.')
    } catch (error) {
      toast(getApiError(error) || 'No se pudo guardar la configuración.', 'error')
    } finally {
      setSettingsBusy(false)
    }
  }

  return (
    <div className="flex flex-col gap-4 sm:gap-5">
      <NatatoriosPageHeader
        title="Clases de prueba"
        description="Interesados, reservas de prueba, asistencia y conversión a socio."
        actions={
          <div className="flex flex-wrap gap-2">
            <Button
              variant="outline"
              className="h-10"
              onClick={() => {
                const url = `${window.location.origin}/natatorios/${slug}/clase-de-prueba`
                void navigator.clipboard.writeText(url)
                  .then(() => toast('Enlace público copiado.'))
                  .catch(() => toast(url, 'error'))
              }}
            >
              <Link2 className="h-4 w-4" /> Copiar enlace público
            </Button>
            <Button variant="outline" className="h-10" onClick={() => setSettingsOpen(true)}><Settings2 className="h-4 w-4" /> Configuración</Button>
            <Button className="h-10 bg-[#3478FF] text-white hover:bg-[#2563EB]" onClick={openCreate} disabled={!canManage}><Plus className="h-4 w-4" /> Nueva prueba</Button>
          </div>
        }
      />

      <Card className="p-4 sm:p-5">
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
          <div className="sm:col-span-2">
            <FieldLabel>Buscar</FieldLabel>
            <Input value={searchInput} onChange={(event) => setSearchInput(event.target.value)} placeholder="Interesado, DNI, teléfono o actividad..." />
          </div>
          <div>
            <FieldLabel>Estado</FieldLabel>
            <Select value={statusFilter} onChange={(event) => { setStatusFilter(event.target.value); setPage(1) }}>
              <option value="">Todos</option>
              {(Object.keys(STATUS_LABELS) as NatatoriosTrialBookingStatus[]).map((status) => (
                <option key={status} value={status}>{STATUS_LABELS[status]}</option>
              ))}
            </Select>
          </div>
        </div>
      </Card>

      <Card className="overflow-hidden p-0">
        {listQuery.isLoading ? <div className="flex justify-center py-16"><Spinner /></div> : listQuery.isError ? (
          <div className="p-6 text-center">
            <p className="text-sm font-medium text-red-600 dark:text-red-400">
              {getApiError(listQuery.error) || 'No se pudieron cargar las clases de prueba.'}
            </p>
            <Button variant="outline" size="sm" className="mt-3" onClick={() => void listQuery.refetch()}>Reintentar</Button>
          </div>
        ) : bookings.length === 0 ? (
          <EmptyState icon={<CalendarCheck className="h-10 w-10 text-slate-400" />} title="Sin clases de prueba" description="Las solicitudes y reservas aparecerán acá." />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[1100px] text-left text-sm">
                <thead className="border-b border-slate-200 text-[11px] font-semibold uppercase tracking-wide text-slate-400 dark:border-slate-800">
                  <tr>
                    <th className="px-4 py-3">Interesado</th>
                    <th className="px-4 py-3">Actividad / fecha</th>
                    <th className="px-4 py-3">Horario</th>
                    <th className="px-4 py-3">Estado</th>
                    <th className="px-4 py-3">Pago</th>
                    <th className="px-4 py-3">Origen</th>
                    <th className="px-4 py-3 text-right">Acciones</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {bookings.map((booking) => (
                    <tr key={booking.id}>
                      <td className="px-4 py-3">
                        <p className="font-semibold text-slate-800 dark:text-slate-100">{booking.prospectFullName}</p>
                        <p className="text-[11px] text-slate-400">{booking.dni ? `DNI ${booking.dni}` : booking.phone || booking.email || 'Sin contacto'}</p>
                        {booking.memberFullName && <p className="text-[11px] text-cyan-600">Socio: {booking.memberFullName}</p>}
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-500 dark:text-slate-400">{booking.activityName}<br />{shortDate(booking.trialDate)}</td>
                      <td className="px-4 py-3 text-xs text-slate-500 dark:text-slate-400">{scheduleTimeLabel(booking.startTime, booking.endTime)}<br />{booking.poolName || ''}</td>
                      <td className="px-4 py-3"><Badge variant={STATUS_TONE[booking.status]}>{STATUS_LABELS[booking.status]}</Badge></td>
                      <td className="px-4 py-3 text-xs">
                        <Badge variant={booking.paymentStatus === 'Paid' ? 'success' : booking.paymentStatus === 'Pending' ? 'warning' : 'default'}>
                          {PAYMENT_LABELS[booking.paymentStatus] ?? booking.paymentStatus}
                        </Badge>
                        {booking.amount > 0 && <p className="mt-1 text-slate-500">{money(booking.amount, booking.currency)}</p>}
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-500 dark:text-slate-400">{booking.isPublicRequest ? 'Pública' : 'Administración'}</td>
                      <td className="px-4 py-3">
                        <div className="flex flex-wrap justify-end gap-1">
                          {canManage && booking.status === 'Pending' && (
                            <Button variant="ghost" size="sm" onClick={() => openConfirm(booking)}><CheckCircle2 className="h-4 w-4" /> Confirmar</Button>
                          )}
                          {booking.status === 'Confirmed' && canManage && (
                            <>
                              <Button variant="ghost" size="sm" onClick={() => attendance(booking, true)}>Asistió</Button>
                              <Button variant="ghost" size="sm" onClick={() => attendance(booking, false)}>Ausente</Button>
                            </>
                          )}
                          {(booking.status === 'Confirmed' || booking.status === 'Attended') && canManage && (
                            <Button variant="ghost" size="sm" onClick={() => openConvert(booking)}><UserPlus className="h-4 w-4" /> Convertir</Button>
                          )}
                          {booking.status !== 'Cancelled' && booking.status !== 'Converted' && canManage && (
                            <Button variant="ghost" size="sm" onClick={() => openCancel(booking)}><XCircle className="h-4 w-4" /></Button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="px-4 py-3">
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
            </div>
          </>
        )}
      </Card>

      <Modal open={formOpen} onClose={() => { if (!saving) setFormOpen(false) }} title="Nueva clase de prueba" className="sm:max-w-3xl">
        <div className="space-y-3 p-5 sm:p-6">
          {formError && <FormError message={formError} />}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <FieldLabel>Socio existente (opcional)</FieldLabel>
              <MemberRemoteCombobox
                slug={slug}
                value={selectedMember?.id ?? ''}
                selectedMember={selectedMember}
                onSelect={(member) => {
                  setSelectedMember(member ?? null)
                  const nameParts = (member?.fullName ?? '').trim().split(/\s+/).filter(Boolean)
                  setForm((current) => ({
                    ...current,
                    memberId: member?.id ?? '',
                    prospectFirstName: nameParts[0] ?? '',
                    prospectLastName: nameParts.slice(1).join(' '),
                    dni: member?.dni ?? '',
                  }))
                }}
              />
            </div>
            <div>
              <FieldLabel required>Actividad</FieldLabel>
              <RemoteCombobox
                value={form.activityId}
                onValueChange={(value) => setForm((current) => ({ ...current, activityId: value, scheduleId: '' }))}
                remoteKey={`activities:${slug}:trial:active:not-free`}
                fetchPage={(search, page) =>
                  remoteLookups.activities(slug, search, page, { isActive: true, isFreeSwim: false })
                }
                placeholder="Seleccionar actividad"
                searchPlaceholder="Buscar actividad..."
              />
            </div>
            <div>
              <FieldLabel required>Fecha</FieldLabel>
              <DatePicker value={form.trialDate} onChange={(value) => setForm({ ...form, trialDate: value, scheduleId: '' })} />
            </div>
            <div>
              <FieldLabel required>Horario</FieldLabel>
              <Select value={form.scheduleId} onChange={(event) => setForm({ ...form, scheduleId: event.target.value })} disabled={!availability.length}>
                <option value="">{availabilityQuery.isLoading ? 'Cargando...' : 'Seleccionar horario'}</option>
                {availability.map((slot: NatatoriosTrialAvailability) => (
                  <option key={slot.scheduleId} value={slot.scheduleId} disabled={!slot.isAvailable}>
                    {scheduleTimeLabel(slot.startTime, slot.endTime)} · {slot.available} cupo(s) {slot.isAvailable ? '' : '(sin cupo)'}
                  </option>
                ))}
              </Select>
            </div>
            <div><FieldLabel required>Nombre</FieldLabel><Input value={form.prospectFirstName} onChange={(event) => setForm({ ...form, prospectFirstName: event.target.value })} /></div>
            <div><FieldLabel required>Apellido</FieldLabel><Input value={form.prospectLastName} onChange={(event) => setForm({ ...form, prospectLastName: event.target.value })} /></div>
            <div><FieldLabel>DNI</FieldLabel><Input value={form.dni} onChange={(event) => setForm({ ...form, dni: event.target.value })} /></div>
            <div><FieldLabel>Teléfono</FieldLabel><Input value={form.phone} onChange={(event) => setForm({ ...form, phone: event.target.value })} /></div>
            <div><FieldLabel>Email</FieldLabel><Input value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} /></div>
            <div><FieldLabel>Fecha de nacimiento</FieldLabel><DatePicker value={form.dateOfBirth} onChange={(value) => setForm({ ...form, dateOfBirth: value })} variant="birthDate" /></div>
            <div><FieldLabel>Responsable</FieldLabel><Input value={form.responsibleName} onChange={(event) => setForm({ ...form, responsibleName: event.target.value })} /></div>
            <div><FieldLabel>Teléfono responsable</FieldLabel><Input value={form.responsiblePhone} onChange={(event) => setForm({ ...form, responsiblePhone: event.target.value })} /></div>
          </div>
          <div><FieldLabel>Observaciones</FieldLabel><Textarea rows={2} value={form.notes} onChange={(event) => setForm({ ...form, notes: event.target.value })} /></div>
          <label className="flex items-center gap-2 text-xs font-semibold text-slate-600 dark:text-slate-300">
            <input type="checkbox" checked={form.confirmImmediately} onChange={(event) => setForm({ ...form, confirmImmediately: event.target.checked })} />
            Confirmar automáticamente si la prueba es gratuita y hay cupo
          </label>
        </div>
        <div className="flex flex-col-reverse gap-2 border-t border-slate-200 px-5 py-4 dark:border-slate-800 sm:flex-row sm:justify-end">
          <Button variant="outline" onClick={() => setFormOpen(false)} disabled={saving}>Cancelar</Button>
          <Button className="bg-[#3478FF] text-white hover:bg-[#2563EB]" loading={saving} onClick={create}>Registrar</Button>
        </div>
      </Modal>

      <Modal open={!!confirmTarget} onClose={() => { if (!confirmBusy) setConfirmTarget(null) }} title="Confirmar clase de prueba" description={confirmTarget?.prospectFullName}>
        <div className="space-y-3 p-5 sm:p-6">
          {confirmTarget?.paymentStatus === 'Pending' && (
            <>
              <p className="text-sm text-slate-600 dark:text-slate-300">La prueba tiene un pago pendiente de {money(confirmTarget.amount, confirmTarget.currency)}.</p>
              <label className="flex items-center gap-2 text-sm font-semibold text-slate-700 dark:text-slate-200">
                <input type="checkbox" checked={confirmPaid} onChange={(event) => setConfirmPaid(event.target.checked)} />
                Confirmar pago recibido
              </label>
              <div><FieldLabel>Referencia de pago</FieldLabel><Input value={paymentReference} onChange={(event) => setPaymentReference(event.target.value)} /></div>
            </>
          )}
          <p className="rounded-lg bg-slate-50 px-3 py-2 text-[11px] text-slate-500 dark:bg-slate-800/60">Se validará el cupo antes de confirmar.</p>
        </div>
        <div className="flex flex-col-reverse gap-2 border-t border-slate-200 px-5 py-4 dark:border-slate-800 sm:flex-row sm:justify-end">
          <Button variant="outline" onClick={() => setConfirmTarget(null)} disabled={confirmBusy}>Cancelar</Button>
          <Button className="bg-emerald-600 text-white hover:bg-emerald-700" loading={confirmBusy} onClick={confirm} disabled={confirmTarget?.paymentStatus === 'Pending' && !confirmPaid}>Confirmar</Button>
        </div>
      </Modal>

      <Modal open={!!cancelTarget} onClose={() => setCancelTarget(null)} title="Cancelar clase de prueba" description={cancelTarget?.prospectFullName}>
        <div className="space-y-3 p-5 sm:p-6">
          <FieldLabel required>Motivo</FieldLabel>
          <Textarea rows={2} value={cancelReason} onChange={(event) => setCancelReason(event.target.value)} />

          {(cancelTarget?.paymentStatus === 'Paid' || cancelTarget?.paymentStatus === 'PaidWithoutCapacity') && (
            <>
              <div>
                <FieldLabel required>Resolución del pago</FieldLabel>
                <Select
                  value={cancelResolution}
                  onChange={(event) => setCancelResolution(event.target.value as 'None' | 'Refund' | 'Credit')}
                >
                  <option value="None">Seleccionar...</option>
                  <option value="Refund">Devolución verificada</option>
                  <option value="Credit">Crédito a favor</option>
                </Select>
              </div>

              {cancelResolution === 'Refund' && (
                <div>
                  <FieldLabel required>Referencia de devolución</FieldLabel>
                  <Input value={cancelRefundReference} onChange={(event) => setCancelRefundReference(event.target.value)} placeholder="ID o referencia de la devolución" />
                </div>
              )}

              {cancelResolution === 'Credit' && (
                <div>
                  <FieldLabel required>Socio beneficiario del crédito</FieldLabel>
                  <MemberRemoteCombobox
                    slug={slug}
                    value={cancelCreditMember?.id ?? ''}
                    selectedMember={cancelCreditMember}
                    onSelect={(member) => setCancelCreditMember(member ?? null)}
                    placeholder="Buscar socio..."
                  />
                </div>
              )}

              <div>
                <FieldLabel>Detalle de la resolución</FieldLabel>
                <Textarea rows={2} value={cancelResolutionReason} onChange={(event) => setCancelResolutionReason(event.target.value)} />
              </div>
            </>
          )}
        </div>
        <div className="flex flex-col-reverse gap-2 border-t border-slate-200 px-5 py-4 dark:border-slate-800 sm:flex-row sm:justify-end">
          <Button variant="outline" onClick={() => setCancelTarget(null)} disabled={cancelBusy}>Volver</Button>
          <Button variant="danger" loading={cancelBusy} onClick={cancel} disabled={!cancelReason.trim()}>Cancelar prueba</Button>
        </div>
      </Modal>

      <Modal open={!!convertTarget} onClose={() => { if (!convertBusy) setConvertTarget(null) }} title="Convertir interesado en socio" description={convertTarget ? `${convertTarget.prospectFullName} · ${convertTarget.activityName}` : undefined}>
        <div className="space-y-3 p-5 sm:p-6">
          {convertError && <FormError message={convertError} />}
          <div>
            <FieldLabel>Socio existente (opcional)</FieldLabel>
            <MemberRemoteCombobox
              slug={slug}
              value={convertMember?.id ?? ''}
              selectedMember={convertMember}
              onSelect={(member) => setConvertMember(member ?? null)}
              placeholder="Reutilizar socio existente..."
            />
            <p className="mt-1 text-[11px] text-slate-400">Si no seleccionás uno, se buscará por DNI o se creará un socio nuevo.</p>
          </div>
          <label className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 p-3 dark:border-slate-700">
            <span>
              <span className="block text-sm font-semibold text-slate-800 dark:text-slate-100">Crear inscripción</span>
              <span className="block text-xs text-slate-500 dark:text-slate-400">Usa el horario de la clase de prueba y valida cupo.</span>
            </span>
            <Switch checked={convertCreateEnrollment} onCheckedChange={setConvertCreateEnrollment} />
          </label>
          {convertCreateEnrollment && (
            <div>
              <FieldLabel>Nivel</FieldLabel>
              <RemoteCombobox
                value={convertLevelId}
                onValueChange={setConvertLevelId}
                remoteKey={`levels:${slug}:active`}
                fetchPage={(search, page) => remoteLookups.levels(slug, search, page, { isActive: true })}
                placeholder="Sin nivel / usar el del horario"
                searchPlaceholder="Buscar nivel..."
              />
            </div>
          )}
        </div>
        <div className="flex flex-col-reverse gap-2 border-t border-slate-200 px-5 py-4 dark:border-slate-800 sm:flex-row sm:justify-end">
          <Button variant="outline" onClick={() => setConvertTarget(null)} disabled={convertBusy}>Cancelar</Button>
          <Button className="bg-[#3478FF] text-white hover:bg-[#2563EB]" loading={convertBusy} onClick={convert}>Convertir en socio</Button>
        </div>
      </Modal>

      <Modal open={settingsOpen} onClose={() => setSettingsOpen(false)} title="Configuración de clases de prueba" className="sm:max-w-xl">
        <div className="space-y-3 p-5 sm:p-6">
          <div>
            <FieldLabel>Actividad</FieldLabel>
            <RemoteCombobox
              value={settingsActivityId}
              onValueChange={setSettingsActivityId}
              remoteKey={`activities:${slug}:trial:active:not-free`}
              fetchPage={(search, page) =>
                remoteLookups.activities(slug, search, page, { isActive: true, isFreeSwim: false })
              }
              placeholder="Configuración general"
              searchPlaceholder="Buscar actividad..."
            />
          </div>
          {settingsQuery.isLoading ? <div className="flex justify-center py-8"><Spinner /></div> : settingsQuery.isError || !settings ? (
            <div className="py-6 text-center">
              <p className="text-sm font-medium text-red-600 dark:text-red-400">
                {getApiError(settingsQuery.error) || 'No se pudo cargar la configuración.'}
              </p>
              <Button variant="outline" size="sm" className="mt-3" onClick={() => void settingsQuery.refetch()}>Reintentar</Button>
            </div>
          ) : (
            <>
              <label className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 p-3 dark:border-slate-700">
                <span className="text-sm font-semibold text-slate-800 dark:text-slate-100">Clases de prueba habilitadas</span>
                <Switch disabled={!canManage} checked={settings.isEnabled} onCheckedChange={(value) => setSettings({ ...settings, isEnabled: value })} />
              </label>
              <label className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 p-3 dark:border-slate-700">
                <span className="text-sm font-semibold text-slate-800 dark:text-slate-100">Prueba paga</span>
                <Switch disabled={!canManage} checked={settings.isPaid} onCheckedChange={(value) => setSettings({ ...settings, isPaid: value })} />
              </label>
              {settings.isPaid && (
                <div className="grid grid-cols-2 gap-3">
                  <div><FieldLabel>Precio</FieldLabel><Input type="number" min="0" disabled={!canManage} value={settings.price} onChange={(event) => setSettings({ ...settings, price: Number(event.target.value) })} /></div>
                  <div><FieldLabel>Moneda</FieldLabel><Input disabled={!canManage} value={settings.currency} onChange={(event) => setSettings({ ...settings, currency: event.target.value })} /></div>
                </div>
              )}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div><FieldLabel>Máximo de pruebas por persona</FieldLabel><Input type="number" min="0" disabled={!canManage} value={settings.maxTrialsPerPerson ?? ''} onChange={(event) => setSettings({ ...settings, maxTrialsPerPerson: event.target.value ? Number(event.target.value) : null })} placeholder="Sin límite" /></div>
              </div>
              <label className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 p-3 dark:border-slate-700">
                <span className="text-sm font-semibold text-slate-800 dark:text-slate-100">Requerir aprobación</span>
                <Switch disabled={!canManage} checked={settings.requireApproval} onCheckedChange={(value) => setSettings({ ...settings, requireApproval: value })} />
              </label>
              <label className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 p-3 dark:border-slate-700">
                <span className="text-sm font-semibold text-slate-800 dark:text-slate-100">Permitir solicitudes públicas</span>
                <Switch disabled={!canManage} checked={settings.publicRequestsEnabled} onCheckedChange={(value) => setSettings({ ...settings, publicRequestsEnabled: value })} />
              </label>
            </>
          )}
        </div>
        <div className="flex flex-col-reverse gap-2 border-t border-slate-200 px-5 py-4 dark:border-slate-800 sm:flex-row sm:justify-end">
          <Button variant="outline" onClick={() => setSettingsOpen(false)}>Cerrar</Button>
          <Button className="bg-[#3478FF] text-white hover:bg-[#2563EB]" loading={settingsBusy} onClick={saveSettings} disabled={!settings || !canManage || settingsQuery.isError}>Guardar</Button>
        </div>
      </Modal>
    </div>
  )
}
