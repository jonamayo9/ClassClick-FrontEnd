import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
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
import { FieldLabel, FormError, shortDate } from '../components/finance-ui'
import { localTodayIso, scheduleTimeLabel, freeSwimReservationStatusLabel } from '../lib'
import { RemoteCombobox } from '@/components/ui/remote-combobox'
import { MemberRemoteCombobox } from '../components/member-combobox'
import { remoteLookups, remoteLookupKey } from '../remote-lookups'
import type {
  NatatoriosFreeSwimAvailability,
  NatatoriosFreeSwimReservation,
  NatatoriosFreeSwimReservationStatus,
  NatatoriosFreeSwimSettings,
  NatatoriosMemberLookup,
} from '@/types/natatorios'
import { CalendarDays, CheckCircle2, Plus, Settings2, Waves, XCircle } from 'lucide-react'

type Tab = 'availability' | 'reservations' | 'settings'

const STATUS_LABELS = freeSwimReservationStatusLabel

const STATUS_TONE: Record<NatatoriosFreeSwimReservationStatus, 'warning' | 'success' | 'info' | 'danger' | 'default'> = {
  Pending: 'warning',
  Confirmed: 'success',
  CheckedIn: 'info',
  Cancelled: 'default',
  NoShow: 'danger',
}

export function NatatoriosFreeSwimPage() {
  const { companySlug } = useParams<{ companySlug: string }>()
  const slug = companySlug ?? ''
  const toast = useToast()
  const canManage = usePermission('natatorios-free-swim-manage')
  const canCheckin = usePermission('natatorios-free-swim-checkin')
  const canPolicies = usePermission('natatorios-free-swim-policies')

  const [tab, setTab] = useState<Tab>('availability')
  const [date, setDate] = useState(localTodayIso())
  const [activityId, setActivityId] = useState('')
  const [poolId, setPoolId] = useState('')

  const [reservationOpen, setReservationOpen] = useState(false)
  const [slotTarget, setSlotTarget] = useState<NatatoriosFreeSwimAvailability | null>(null)
  const [selectedMember, setSelectedMember] = useState<NatatoriosMemberLookup | null>(null)
  const [seats, setSeats] = useState('1')
  const [notes, setNotes] = useState('')
  const [reservationError, setReservationError] = useState('')
  const [reservationBusy, setReservationBusy] = useState(false)
  const [directEntry, setDirectEntry] = useState(false)
  const [recurring, setRecurring] = useState(false)
  const [recurringEndDate, setRecurringEndDate] = useState('')

  const [searchInput, setSearchInput] = useState('')
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(20)

  const [cancelTarget, setCancelTarget] = useState<NatatoriosFreeSwimReservation | null>(null)
  const [cancelReason, setCancelReason] = useState('')
  const [cancelBusy, setCancelBusy] = useState(false)

  const [settings, setSettings] = useState<NatatoriosFreeSwimSettings | null>(null)
  const [settingsBusy, setSettingsBusy] = useState(false)

  useEffect(() => {
    const timer = window.setTimeout(() => { setSearch(searchInput); setPage(1) }, 350)
    return () => window.clearTimeout(timer)
  }, [searchInput])

  const availabilityQuery = useQuery({
    queryKey: ['natatorios-free-swim-availability', slug, date, activityId, poolId],
    queryFn: () =>
      natatoriosApi.freeSwim.availability(slug, {
        date,
        activityId: activityId || undefined,
        poolId: poolId || undefined,
      }),
    enabled: !!slug && tab === 'availability',
    retry: false,
  })

  const listQuery = useQuery({
    queryKey: ['natatorios-free-swim-reservations', slug, search, statusFilter, page, pageSize],
    queryFn: () =>
      natatoriosApi.freeSwim.reservations(slug, {
        search: search || undefined,
        status: statusFilter || undefined,
        page,
        pageSize,
      }),
    enabled: !!slug && tab === 'reservations',
    placeholderData: (previous) => previous,
    retry: false,
  })

  const settingsQuery = useQuery({
    queryKey: ['natatorios-free-swim-settings', slug],
    queryFn: () => natatoriosApi.freeSwim.settings(slug),
    enabled: !!slug && (tab === 'settings' || reservationOpen),
    retry: false,
  })

  useEffect(() => {
    if (settingsQuery.data) setSettings(settingsQuery.data)
  }, [settingsQuery.data])

  const availability = availabilityQuery.data ?? []
  const reservations = listQuery.data?.items ?? []

  function openReservation(slot: NatatoriosFreeSwimAvailability, direct = false) {
    setSlotTarget(slot)
    setSelectedMember(null)
    setSeats('1')
    setNotes('')
    setReservationError('')
    setDirectEntry(direct)
    setRecurring(false)
    setRecurringEndDate('')
    setReservationOpen(true)
  }

  async function submitReservation() {
    if (!canManage) {
      setReservationError('No tenés permiso para gestionar reservas de natación libre.')
      return
    }
    if (!slotTarget || !selectedMember) {
      setReservationError('Seleccioná un socio.')
      return
    }

    setReservationBusy(true)
    setReservationError('')
    try {
      if (directEntry) {
        await natatoriosApi.freeSwim.directEntry(slug, {
          memberId: selectedMember.id,
          activityId: slotTarget.activityId,
          scheduleId: slotTarget.scheduleId,
          date: slotTarget.date,
          seats: Number(seats) || 1,
          notes: notes.trim() || null,
        })
        toast('Ingreso directo registrado.')
      } else if (recurring) {
        const result = await natatoriosApi.freeSwim.createRecurring(slug, {
          memberId: selectedMember.id,
          activityId: slotTarget.activityId,
          scheduleId: slotTarget.scheduleId,
          startDate: slotTarget.date,
          endDate: recurringEndDate || null,
          seats: Number(seats) || 1,
          notes: notes.trim() || null,
        })
        toast(
          result.skipped.length > 0
            ? `${result.created.length} reserva(s) creada(s); ${result.skipped.length} omitida(s).`
            : `${result.created.length} reserva(s) recurrente(s) creada(s).`,
        )
      } else {
        await natatoriosApi.freeSwim.create(slug, {
          memberId: selectedMember.id,
          activityId: slotTarget.activityId,
          scheduleId: slotTarget.scheduleId,
          reservationDate: slotTarget.date,
          seats: Number(seats) || 1,
          notes: notes.trim() || null,
          source: 'Admin',
        })
        toast('Reserva confirmada.')
      }
      setReservationOpen(false)
      await availabilityQuery.refetch()
      await listQuery.refetch()
    } catch (error) {
      setReservationError(getApiError(error) || 'No se pudo registrar la reserva.')
    } finally {
      setReservationBusy(false)
    }
  }

  async function checkIn(reservation: NatatoriosFreeSwimReservation) {
    if (!canManage && !canCheckin) {
      toast('No tenés permiso para registrar check-in.', 'error')
      return
    }
    try {
      await natatoriosApi.freeSwim.checkIn(slug, reservation.id)
      toast('Check-in registrado.')
      await listQuery.refetch()
      await availabilityQuery.refetch()
    } catch (error) {
      toast(getApiError(error) || 'No se pudo registrar el check-in.', 'error')
    }
  }

  async function noShow(reservation: NatatoriosFreeSwimReservation) {
    if (!canManage) {
      toast('No tenés permiso para registrar ausencias.', 'error')
      return
    }
    try {
      await natatoriosApi.freeSwim.noShow(slug, reservation.id)
      toast('Ausencia registrada.')
      await listQuery.refetch()
    } catch (error) {
      toast(getApiError(error) || 'No se pudo registrar la ausencia.', 'error')
    }
  }

  async function cancelReservation() {
    if (!canManage) {
      toast('No tenés permiso para cancelar reservas.', 'error')
      return
    }
    if (!cancelTarget || !cancelReason.trim()) return
    setCancelBusy(true)
    try {
      await natatoriosApi.freeSwim.cancel(slug, cancelTarget.id, cancelReason.trim())
      toast('Reserva cancelada.')
      setCancelTarget(null)
      setCancelReason('')
      await listQuery.refetch()
      await availabilityQuery.refetch()
    } catch (error) {
      toast(getApiError(error) || 'No se pudo cancelar la reserva.', 'error')
    } finally {
      setCancelBusy(false)
    }
  }

  async function saveSettings() {
    if (!settings || !canPolicies) return
    setSettingsBusy(true)
    try {
      const updated = await natatoriosApi.freeSwim.updateSettings(slug, {
        allowReservations: settings.allowReservations,
        allowDirectEntry: settings.allowDirectEntry,
        requireActiveContract: settings.requireActiveContract,
        requireDebtCheck: settings.requireDebtCheck,
        shareCapacityWithClasses: settings.shareCapacityWithClasses,
        allowRecurringReservations: settings.allowRecurringReservations,
        recurringReservationHorizonWeeks: settings.recurringReservationHorizonWeeks,
        maxReservationsPerDay: settings.maxReservationsPerDay,
        maxReservationsPerWeek: settings.maxReservationsPerWeek,
        cancellationWindowHours: settings.cancellationWindowHours,
      })
      setSettings(updated)
      toast('Políticas guardadas.')
    } catch (error) {
      toast(getApiError(error) || 'No se pudieron guardar las políticas.', 'error')
    } finally {
      setSettingsBusy(false)
    }
  }

  return (
    <div className="flex flex-col gap-4 sm:gap-5">
      <NatatoriosPageHeader title="Natación libre" description="Disponibilidad, reservas, ingreso directo y políticas de capacidad." />

      <div className="rounded-xl border border-cyan-200 bg-cyan-50/60 p-3 text-xs text-cyan-900 dark:border-cyan-900/60 dark:bg-cyan-950/20 dark:text-cyan-200">
        <p className="font-semibold">Natación libre es una actividad con horarios, pileta y cupo.</p>
        <p className="mt-1">
          Para habilitar franjas, marcá la actividad como “Natación libre” en{' '}
          <Link to={`/natatorios/${slug}/activities`} className="font-semibold underline">Actividades</Link>
          {' '}y creá el horario en{' '}
          <Link to={`/natatorios/${slug}/schedules`} className="font-semibold underline">Horarios</Link>.
          La elegibilidad del socio depende de su plan contratado y de la política de deuda.
        </p>
      </div>

      <div className="flex flex-wrap gap-2 rounded-xl border border-slate-200 bg-white p-1.5 dark:border-slate-700 dark:bg-slate-900/60">
        {([
          ['availability', 'Disponibilidad', <Waves key="a" className="h-4 w-4" />],
          ['reservations', 'Reservas', <CalendarDays key="r" className="h-4 w-4" />],
          ['settings', 'Políticas', <Settings2 key="s" className="h-4 w-4" />],
        ] as const).map(([value, label, icon]) => (
          <button key={value} type="button" onClick={() => setTab(value)} className={`flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-bold transition ${tab === value ? 'bg-[#3478FF] text-white' : 'text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800'}`}>
            {icon} {label}
          </button>
        ))}
      </div>

      {tab === 'availability' && (
        <>
          <Card className="p-4 sm:p-5">
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
              <div><FieldLabel>Fecha</FieldLabel><DatePicker value={date} onChange={setDate} /></div>
              <div>
                <FieldLabel>Actividad</FieldLabel>
                <RemoteCombobox
                  value={activityId}
                  onValueChange={setActivityId}
                  remoteKey={remoteLookupKey('activities', slug, { isActive: true, isFreeSwim: true })}
                  fetchPage={(search, page) => remoteLookups.activities(slug, search, page, { isActive: true, isFreeSwim: true })}
                  placeholder="Todas"
                  searchPlaceholder="Buscar actividad..."
                />
              </div>
              <div>
                <FieldLabel>Pileta</FieldLabel>
                <RemoteCombobox
                  value={poolId}
                  onValueChange={setPoolId}
                  remoteKey={remoteLookupKey('pools', slug, { isActive: true })}
                  fetchPage={(search, page) => remoteLookups.pools(slug, search, page, { isActive: true })}
                  placeholder="Todas"
                  searchPlaceholder="Buscar pileta..."
                />
              </div>
            </div>
          </Card>

          <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
            {availabilityQuery.isLoading ? <div className="col-span-full flex justify-center py-16"><Spinner /></div> : availability.length === 0 ? (
              <div className="col-span-full"><EmptyState icon={<Waves className="h-10 w-10 text-slate-400" />} title="Sin franjas de natación libre" description="Configurá horarios para actividades de natación libre." /></div>
            ) : availability.map((slot) => (
              <Card key={slot.scheduleId} className="p-4 sm:p-5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-sm font-bold text-slate-800 dark:text-slate-100">{slot.activityName}</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">{shortDate(slot.date)} · {scheduleTimeLabel(slot.startTime, slot.endTime)}</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">{slot.poolName || 'Sin pileta'} {slot.spaceName ? `· ${slot.spaceName}` : ''}</p>
                  </div>
                  <Badge variant={slot.isAvailable ? 'success' : 'danger'}>{slot.isAvailable ? 'Disponible' : 'Sin cupo'}</Badge>
                </div>
                <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                  <span>Capacidad {slot.capacity > 0 ? slot.capacity : 'sin definir'}</span>
                  <span>Ocupado {slot.occupied}</span>
                  <span>Libre {slot.available}</span>
                  {slot.isBlockedByCalendar && <span className="font-semibold text-rose-500">{slot.blockReason}</span>}
                </div>
                <div className="mt-3 flex justify-end gap-2">
                  <Button variant="outline" size="sm" disabled={!slot.isAvailable || !canManage} onClick={() => openReservation(slot, true)}>Ingreso directo</Button>
                  <Button className="bg-[#3478FF] text-white hover:bg-[#2563EB]" size="sm" disabled={!slot.isAvailable || !canManage} onClick={() => openReservation(slot)}><Plus className="h-4 w-4" /> Reservar</Button>
                </div>
              </Card>
            ))}
          </div>
        </>
      )}

      {tab === 'reservations' && (
        <>
          <Card className="p-4 sm:p-5">
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
              <div className="sm:col-span-2"><FieldLabel>Buscar</FieldLabel><Input value={searchInput} onChange={(event) => setSearchInput(event.target.value)} placeholder="Socio, DNI o actividad..." /></div>
              <div>
                <FieldLabel>Estado</FieldLabel>
                <Select value={statusFilter} onChange={(event) => { setStatusFilter(event.target.value); setPage(1) }}>
                  <option value="">Todos</option>
                  {(Object.keys(STATUS_LABELS) as NatatoriosFreeSwimReservationStatus[]).map((status) => <option key={status} value={status}>{STATUS_LABELS[status]}</option>)}
                </Select>
              </div>
            </div>
          </Card>
          <Card className="overflow-hidden p-0">
            {listQuery.isLoading ? <div className="flex justify-center py-16"><Spinner /></div> : listQuery.isError ? (
              <div className="p-6 text-center">
                <p className="text-sm font-medium text-red-600 dark:text-red-400">
                  {getApiError(listQuery.error) || 'No se pudieron cargar las reservas.'}
                </p>
                <Button variant="outline" size="sm" className="mt-3" onClick={() => void listQuery.refetch()}>Reintentar</Button>
              </div>
            ) : reservations.length === 0 ? (
              <EmptyState icon={<CalendarDays className="h-10 w-10 text-slate-400" />} title="Sin reservas" description="Las reservas de natación libre aparecerán acá." />
            ) : (
              <>
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[980px] text-left text-sm">
                    <thead className="border-b border-slate-200 text-[11px] font-semibold uppercase tracking-wide text-slate-400 dark:border-slate-800">
                      <tr><th className="px-4 py-3">Socio</th><th className="px-4 py-3">Franja</th><th className="px-4 py-3">Pileta / espacio</th><th className="px-4 py-3">Lugares</th><th className="px-4 py-3">Estado</th><th className="px-4 py-3 text-right">Acciones</th></tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {reservations.map((reservation) => (
                        <tr key={reservation.id}>
                          <td className="px-4 py-3"><p className="font-semibold text-slate-800 dark:text-slate-100">{reservation.memberFullName}</p><p className="text-[11px] text-slate-400">DNI {reservation.memberDni}</p></td>
                          <td className="px-4 py-3 text-xs text-slate-500 dark:text-slate-400">{shortDate(reservation.reservationDate)} · {scheduleTimeLabel(reservation.startTime, reservation.endTime)}</td>
                          <td className="px-4 py-3 text-xs text-slate-500 dark:text-slate-400">{reservation.poolName}{reservation.spaceName ? ` · ${reservation.spaceName}` : ''}</td>
                          <td className="px-4 py-3 text-xs text-slate-500 dark:text-slate-400">{reservation.seats}</td>
                          <td className="px-4 py-3"><Badge variant={STATUS_TONE[reservation.status]}>{STATUS_LABELS[reservation.status]}</Badge></td>
                          <td className="px-4 py-3"><div className="flex flex-wrap justify-end gap-1">
                            {reservation.status === 'Confirmed' && (canManage || canCheckin) && <Button variant="ghost" size="sm" onClick={() => checkIn(reservation)}><CheckCircle2 className="h-4 w-4" /> Check-in</Button>}
                            {reservation.status === 'Confirmed' && canManage && <Button variant="ghost" size="sm" onClick={() => noShow(reservation)}>Ausente</Button>}
                            {canManage && (reservation.status === 'Confirmed' || reservation.status === 'Pending') && <Button variant="ghost" size="sm" onClick={() => { setCancelTarget(reservation); setCancelReason('') }}><XCircle className="h-4 w-4" /></Button>}
                          </div></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <div className="px-4 py-3">
                  <Pagination page={page} pageSize={pageSize} totalCount={listQuery.data?.totalCount ?? 0} onPageChange={setPage} pageSizeOptions={[10, 20, 50, 100]} onPageSizeChange={(size) => { setPageSize(size); setPage(1) }} showPageNumbers loading={listQuery.isFetching} />
                </div>
              </>
            )}
          </Card>
        </>
      )}

      {tab === 'settings' && (
        <Card className="p-4 sm:p-5">
          {settingsQuery.isLoading ? <div className="flex justify-center py-12"><Spinner /></div> : settingsQuery.isError || !settings ? (
            <div className="py-6 text-center">
              <p className="text-sm font-medium text-red-600 dark:text-red-400">
                {getApiError(settingsQuery.error) || 'No se pudieron cargar las políticas.'}
              </p>
              <Button variant="outline" size="sm" className="mt-3" onClick={() => void settingsQuery.refetch()}>Reintentar</Button>
            </div>
          ) : (
            <div className="space-y-3">
              {[
                ['allowReservations', 'Permitir reservas previas'],
                ['allowDirectEntry', 'Permitir ingreso directo sin reserva'],
                ['requireActiveContract', 'Exigir contratación activa'],
                ['requireDebtCheck', 'Validar política de deuda'],
                ['shareCapacityWithClasses', 'Compartir capacidad con clases'],
                ['allowRecurringReservations', 'Permitir reservas recurrentes'],
              ].map(([key, label]) => (
                <label key={key} className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 p-3 dark:border-slate-700">
                  <span className="text-sm font-semibold text-slate-800 dark:text-slate-100">{label}</span>
                  <Switch disabled={!canPolicies} checked={Boolean(settings[key as keyof NatatoriosFreeSwimSettings])} onCheckedChange={(value) => setSettings({ ...settings, [key]: value })} />
                </label>
              ))}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <div><FieldLabel>Máximo diario</FieldLabel><Input type="number" min="0" disabled={!canPolicies} value={settings.maxReservationsPerDay ?? ''} onChange={(event) => setSettings({ ...settings, maxReservationsPerDay: event.target.value ? Number(event.target.value) : null })} placeholder="Sin límite" /></div>
                <div><FieldLabel>Máximo semanal</FieldLabel><Input type="number" min="0" disabled={!canPolicies} value={settings.maxReservationsPerWeek ?? ''} onChange={(event) => setSettings({ ...settings, maxReservationsPerWeek: event.target.value ? Number(event.target.value) : null })} placeholder="Sin límite" /></div>
                <div><FieldLabel>Ventana de cancelación (horas)</FieldLabel><Input type="number" min="0" disabled={!canPolicies} value={settings.cancellationWindowHours ?? ''} onChange={(event) => setSettings({ ...settings, cancellationWindowHours: event.target.value ? Number(event.target.value) : null })} placeholder="Sin restricción" /></div>
                <div><FieldLabel>Horizonte recurrente (semanas)</FieldLabel><Input type="number" min="1" max="26" disabled={!canPolicies || !settings.allowRecurringReservations} value={settings.recurringReservationHorizonWeeks} onChange={(event) => setSettings({ ...settings, recurringReservationHorizonWeeks: event.target.value ? Number(event.target.value) : 8 })} /></div>
              </div>
              <div className="flex justify-end">
                <Button className="bg-[#3478FF] text-white hover:bg-[#2563EB]" loading={settingsBusy} onClick={saveSettings} disabled={!canPolicies}>Guardar políticas</Button>
              </div>
            </div>
          )}
        </Card>
      )}

      <Modal open={reservationOpen} onClose={() => { if (!reservationBusy) setReservationOpen(false) }} title={directEntry ? 'Registrar ingreso directo' : 'Nueva reserva de natación libre'} description={slotTarget ? `${slotTarget.activityName} · ${shortDate(slotTarget.date)} · ${scheduleTimeLabel(slotTarget.startTime, slotTarget.endTime)}` : undefined}>
        <div className="space-y-3 p-5 sm:p-6">
          {reservationError && <FormError message={reservationError} />}
          <div>
            <FieldLabel required>Socio</FieldLabel>
            <MemberRemoteCombobox
              slug={slug}
              value={selectedMember?.id ?? ''}
              selectedMember={selectedMember}
              onSelect={(member) => setSelectedMember(member ?? null)}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div><FieldLabel>Lugares</FieldLabel><Input type="number" min="1" value={seats} onChange={(event) => setSeats(event.target.value)} /></div>
            <div><FieldLabel>Disponible</FieldLabel><p className="pt-2 text-sm font-bold text-slate-700 dark:text-slate-200">{slotTarget?.available ?? 0} lugar(es)</p></div>
          </div>
          {!directEntry && settings?.allowRecurringReservations && (
            <div className="rounded-xl border border-slate-200 p-3 dark:border-slate-700">
              <label className="flex items-center justify-between gap-3">
                <span>
                  <span className="block text-sm font-semibold text-slate-800 dark:text-slate-100">Repetir semanalmente</span>
                  <span className="block text-xs text-slate-500 dark:text-slate-400">Mismo día y horario, dentro del horizonte configurado.</span>
                </span>
                <Switch checked={recurring} onCheckedChange={setRecurring} />
              </label>
              {recurring && (
                <div className="mt-3">
                  <FieldLabel>Fecha de fin (opcional)</FieldLabel>
                  <DatePicker min={slotTarget?.date} value={recurringEndDate} onChange={setRecurringEndDate} />
                </div>
              )}
            </div>
          )}
          <div><FieldLabel>Notas</FieldLabel><Textarea rows={2} value={notes} onChange={(event) => setNotes(event.target.value)} /></div>
        </div>
        <div className="flex flex-col-reverse gap-2 border-t border-slate-200 px-5 py-4 dark:border-slate-800 sm:flex-row sm:justify-end">
          <Button variant="outline" onClick={() => setReservationOpen(false)} disabled={reservationBusy}>Cancelar</Button>
          <Button className="bg-[#3478FF] text-white hover:bg-[#2563EB]" loading={reservationBusy} onClick={submitReservation}>{directEntry ? 'Registrar ingreso' : 'Confirmar reserva'}</Button>
        </div>
      </Modal>

      <Modal open={!!cancelTarget} onClose={() => setCancelTarget(null)} title="Cancelar reserva" description={cancelTarget?.memberFullName}>
        <div className="space-y-3 p-5 sm:p-6">
          <FieldLabel required>Motivo</FieldLabel>
          <Textarea rows={2} value={cancelReason} onChange={(event) => setCancelReason(event.target.value)} />
        </div>
        <div className="flex flex-col-reverse gap-2 border-t border-slate-200 px-5 py-4 dark:border-slate-800 sm:flex-row sm:justify-end">
          <Button variant="outline" onClick={() => setCancelTarget(null)} disabled={cancelBusy}>Volver</Button>
          <Button variant="danger" loading={cancelBusy} onClick={cancelReservation} disabled={!cancelReason.trim()}>Cancelar reserva</Button>
        </div>
      </Modal>
    </div>
  )
}
