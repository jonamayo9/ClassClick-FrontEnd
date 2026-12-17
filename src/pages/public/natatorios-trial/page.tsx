import { useEffect, useMemo, useState } from 'react'
import { useParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { apiService, getApiError } from '@/lib/api'
import { localTodayIso } from '@/pages/natatorios/lib'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { Spinner } from '@/components/ui/spinner'
import { EmptyState } from '@/components/ui/empty-state'
import { Badge } from '@/components/ui/badge'
import { CalendarCheck, CheckCircle2, Waves } from 'lucide-react'
import type { PublicNatatoriosTrialActivity } from '@/types/natatorios'

interface LandingInfo {
  company?: {
    name?: string
    companySlug?: string
    vertical?: string
    logoUrl?: string | null
    logo?: string | null
  }
}

export function NatatoriosPublicTrialPage() {
  const { companySlug } = useParams<{ companySlug: string }>()
  const slug = companySlug ?? ''

  const [date, setDate] = useState(localTodayIso())
  const [activityId, setActivityId] = useState('')
  const [scheduleId, setScheduleId] = useState('')
  const [form, setForm] = useState({
    firstName: '',
    lastName: '',
    dni: '',
    phone: '',
    email: '',
    birthDate: '',
    responsibleName: '',
    responsiblePhone: '',
    notes: '',
  })
  const [error, setError] = useState('')
  const [sending, setSending] = useState(false)
  const [success, setSuccess] = useState<{ id: string; status: string; paymentStatus: string; amount: number; currency: string; message: string } | null>(null)
  const [paying, setPaying] = useState(false)
  const [paymentError, setPaymentError] = useState('')

  const landingQuery = useQuery({
    queryKey: ['natatorios-public-trial-landing', slug],
    queryFn: () => apiService.get<LandingInfo>(`/api/public/companies/${slug}/landing`),
    enabled: !!slug,
    retry: false,
  })

  // El enlace público puede llegar con el slug de la landing o con el slug
  // operativo. La landing resuelve ambos; las APIs de prueba necesitan el
  // segundo, que viene informado por el backend.
  const apiSlug = landingQuery.data?.company?.companySlug ?? slug

  const activitiesQuery = useQuery({
    queryKey: ['natatorios-public-trial-activities', apiSlug, date],
    queryFn: () => apiService.get<PublicNatatoriosTrialActivity[]>(`/api/public/natatorios/${apiSlug}/trial-classes/activities?date=${date}`),
    enabled: !!apiSlug && !!date && !landingQuery.isLoading,
    retry: false,
  })

  const activities = useMemo(() => activitiesQuery.data ?? [], [activitiesQuery.data])
  const selectedActivity = useMemo(
    () => activities.find((activity) => activity.activityId === activityId),
    [activities, activityId],
  )
  const selectedSchedule = useMemo(
    () => selectedActivity?.schedules.find((schedule) => schedule.scheduleId === scheduleId),
    [selectedActivity, scheduleId],
  )

  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    const bookingId = params.get('booking')
    if (!bookingId || !apiSlug) return

    apiService
      .get<{ bookingId: string; status: string; paymentStatus: string; amount: number; currency: string; message?: string | null }>(
        `/api/public/natatorios/${apiSlug}/trial-classes/${bookingId}/status`,
      )
      .then((result) => setSuccess({
        id: result.bookingId,
        status: result.status,
        paymentStatus: result.paymentStatus,
        amount: result.amount,
        currency: result.currency,
        message: result.message || 'Consulta de estado actualizada.',
      }))
      .catch(() => undefined)
  }, [apiSlug])

  useEffect(() => {
    setActivityId('')
    setScheduleId('')
  }, [date])

  useEffect(() => {
    setScheduleId('')
  }, [activityId])

  async function pay() {
    if (!success) return
    setPaying(true)
    setPaymentError('')
    try {
      const checkout = await apiService.post<{ initPoint?: string | null }>(
        `/api/public/natatorios/${apiSlug}/trial-classes/${success.id}/checkout`,
        { returnUrl: window.location.href },
      )
      if (!checkout.initPoint) throw new Error('Mercado Pago no devolvió un enlace de pago.')
      window.location.href = checkout.initPoint
    } catch (payError) {
      setPaymentError(getApiError(payError) || 'No se pudo iniciar el pago.')
    } finally {
      setPaying(false)
    }
  }

  async function submit() {
    if (!selectedActivity || !selectedSchedule) {
      setError('Seleccioná una actividad, fecha y horario disponible.')
      return
    }
    if (!form.firstName.trim() || !form.lastName.trim() || !form.phone.trim()) {
      setError('Completá nombre, apellido y teléfono.')
      return
    }

    setSending(true)
    setError('')
    try {
      const result = await apiService.post<{ id: string; status: string; paymentStatus: string; amount: number; currency: string; message: string }>(
        `/api/public/natatorios/${apiSlug}/trial-classes`,
        {
          activityId: selectedActivity.activityId,
          scheduleId: selectedSchedule.scheduleId,
          trialDate: date,
          prospectFirstName: form.firstName.trim(),
          prospectLastName: form.lastName.trim(),
          dni: form.dni.trim() || null,
          phone: form.phone.trim() || null,
          email: form.email.trim() || null,
          dateOfBirth: form.birthDate || null,
          responsibleName: form.responsibleName.trim() || null,
          responsiblePhone: form.responsiblePhone.trim() || null,
          notes: form.notes.trim() || null,
        },
      )
      setSuccess({ id: result.id, status: result.status, paymentStatus: result.paymentStatus, amount: result.amount, currency: result.currency, message: result.message })
    } catch (submitError) {
      setError(getApiError(submitError) || 'No se pudo enviar la solicitud.')
    } finally {
      setSending(false)
    }
  }

  const companyName = landingQuery.data?.company?.name ?? 'Natatorios'
  const logo = landingQuery.data?.company?.logoUrl ?? landingQuery.data?.company?.logo

  return (
    <div className="min-h-screen bg-slate-50 px-4 py-8 dark:bg-[#0D1A2E] sm:px-6 lg:px-8">
      <div className="mx-auto max-w-4xl">
        <div className="mb-6 flex items-center gap-3">
          {logo ? (
            <img src={logo} alt={companyName} className="h-12 w-12 rounded-xl object-contain bg-white p-1" />
          ) : (
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#3478FF] text-white"><Waves className="h-6 w-6" /></div>
          )}
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-cyan-600 dark:text-cyan-400">Clase de prueba</p>
            <h1 className="text-2xl font-bold text-slate-900 dark:text-white">{companyName}</h1>
          </div>
        </div>

        {landingQuery.isError && !success && (
          <div className="mb-4 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-300">
            No pudimos cargar los datos de la institución. Podés continuar con la solicitud o{' '}
            <button type="button" className="font-semibold underline" onClick={() => void landingQuery.refetch()}>
              reintentar
            </button>
            .
          </div>
        )}

        {success ? (
          <Card className="p-8 text-center">
            <CheckCircle2 className="mx-auto h-14 w-14 text-emerald-500" />
            <h2 className="mt-3 text-xl font-bold text-slate-900 dark:text-white">Solicitud recibida</h2>
            <p className="mt-2 text-sm text-slate-500 dark:text-slate-300">{success.message}</p>
            <Badge className="mt-3" variant={success.status === 'Confirmed' ? 'success' : 'warning'}>{success.status}</Badge>
            {success.paymentStatus === 'Pending' && success.amount > 0 && (
              <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-4 text-left dark:border-amber-900 dark:bg-amber-950/40">
                <p className="text-sm font-bold text-amber-800 dark:text-amber-300">Pago pendiente: {success.currency} {success.amount}</p>
                <p className="mt-1 text-xs text-amber-700 dark:text-amber-400">La clase se confirma cuando Mercado Pago acredite el pago.</p>
                {paymentError && <p className="mt-2 text-xs font-semibold text-rose-600">{paymentError}</p>}
                <Button className="mt-3 bg-[#3478FF] text-white hover:bg-[#2563EB]" loading={paying} onClick={pay}>Pagar con Mercado Pago</Button>
              </div>
            )}
            {success.paymentStatus === 'PaidWithoutCapacity' && (
              <p className="mt-4 rounded-xl bg-rose-50 p-3 text-xs font-semibold text-rose-600 dark:bg-rose-950/40 dark:text-rose-300">
                El pago fue acreditado sin cupo. La institución revisará el caso.
              </p>
            )}
            <div className="mt-6">
              <Button variant="outline" onClick={() => { setSuccess(null); setForm({ firstName: '', lastName: '', dni: '', phone: '', email: '', birthDate: '', responsibleName: '', responsiblePhone: '', notes: '' }); setActivityId(''); setScheduleId('') }}>
                Enviar otra solicitud
              </Button>
            </div>
          </Card>
        ) : (
          <div className="space-y-4">
            <Card className="p-5">
              <div className="flex items-center gap-2">
                <CalendarCheck className="h-5 w-5 text-cyan-500" />
                <h2 className="text-lg font-bold text-slate-900 dark:text-white">Elegí tu clase</h2>
              </div>
              <div className="mt-3 max-w-xs">
                <label className="mb-1 block text-xs font-semibold text-slate-500 dark:text-slate-400">Fecha</label>
                <Input type="date" value={date} min={localTodayIso()} onChange={(event) => setDate(event.target.value)} />
              </div>

              {activitiesQuery.isLoading ? <div className="flex justify-center py-12"><Spinner /></div> : activitiesQuery.isError ? (
                <div className="py-8 text-center">
                  <p className="text-sm font-medium text-rose-600 dark:text-rose-400">
                    {getApiError(activitiesQuery.error) || 'No se pudieron cargar las clases disponibles.'}
                  </p>
                  <Button variant="outline" size="sm" className="mt-3" onClick={() => void activitiesQuery.refetch()}>Reintentar</Button>
                </div>
              ) : activities.length === 0 ? (
                <EmptyState icon={<CalendarCheck className="h-10 w-10 text-slate-400" />} title="No hay clases disponibles" description="Probá con otra fecha o consultá con la institución." />
              ) : (
                <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {activities.map((activity) => (
                    <button
                      key={activity.activityId}
                      type="button"
                      onClick={() => setActivityId(activity.activityId)}
                      className={`rounded-xl border p-4 text-left transition ${activityId === activity.activityId ? 'border-[#3478FF] ring-2 ring-blue-100 dark:ring-blue-950' : 'border-slate-200 hover:border-slate-300 dark:border-slate-700'}`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <p className="font-bold text-slate-900 dark:text-white">{activity.activityName}</p>
                        <Badge variant={activity.isPaid ? 'warning' : 'success'}>{activity.isPaid ? `${activity.currency} ${activity.price}` : 'Gratis'}</Badge>
                      </div>
                      {activity.description && <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{activity.description}</p>}
                      <p className="mt-2 text-[11px] font-semibold text-cyan-600">{activity.schedules.filter((schedule) => schedule.isAvailable).length} horario(s) disponible(s)</p>
                    </button>
                  ))}
                </div>
              )}

              {selectedActivity && (
                <div className="mt-4 max-w-md">
                  <label className="mb-1 block text-xs font-semibold text-slate-500 dark:text-slate-400">Horario</label>
                  <Select value={scheduleId} onChange={(event) => setScheduleId(event.target.value)}>
                    <option value="">Seleccionar horario</option>
                    {selectedActivity.schedules.map((schedule) => (
                      <option key={schedule.scheduleId} value={schedule.scheduleId} disabled={!schedule.isAvailable}>
                        {schedule.startTime.slice(0, 5)}–{schedule.endTime.slice(0, 5)} · {schedule.available} lugar(es)
                      </option>
                    ))}
                  </Select>
                </div>
              )}
            </Card>

            {selectedActivity && selectedSchedule && (
              <Card className="p-5">
                <h2 className="text-lg font-bold text-slate-900 dark:text-white">Tus datos</h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">No se crea una cuenta ni un socio automáticamente.</p>
                <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div><label className="mb-1 block text-xs font-semibold text-slate-500 dark:text-slate-400">Nombre *</label><Input value={form.firstName} onChange={(event) => setForm({ ...form, firstName: event.target.value })} /></div>
                  <div><label className="mb-1 block text-xs font-semibold text-slate-500 dark:text-slate-400">Apellido *</label><Input value={form.lastName} onChange={(event) => setForm({ ...form, lastName: event.target.value })} /></div>
                  <div><label className="mb-1 block text-xs font-semibold text-slate-500 dark:text-slate-400">DNI</label><Input value={form.dni} onChange={(event) => setForm({ ...form, dni: event.target.value })} /></div>
                  <div><label className="mb-1 block text-xs font-semibold text-slate-500 dark:text-slate-400">Teléfono *</label><Input value={form.phone} onChange={(event) => setForm({ ...form, phone: event.target.value })} /></div>
                  <div><label className="mb-1 block text-xs font-semibold text-slate-500 dark:text-slate-400">Email</label><Input type="email" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} /></div>
                  <div><label className="mb-1 block text-xs font-semibold text-slate-500 dark:text-slate-400">Fecha de nacimiento</label><Input type="date" value={form.birthDate} onChange={(event) => setForm({ ...form, birthDate: event.target.value })} /></div>
                  <div><label className="mb-1 block text-xs font-semibold text-slate-500 dark:text-slate-400">Responsable (menores)</label><Input value={form.responsibleName} onChange={(event) => setForm({ ...form, responsibleName: event.target.value })} /></div>
                  <div><label className="mb-1 block text-xs font-semibold text-slate-500 dark:text-slate-400">Teléfono responsable</label><Input value={form.responsiblePhone} onChange={(event) => setForm({ ...form, responsiblePhone: event.target.value })} /></div>
                </div>
                <div className="mt-3"><label className="mb-1 block text-xs font-semibold text-slate-500 dark:text-slate-400">Observaciones</label><Textarea rows={2} value={form.notes} onChange={(event) => setForm({ ...form, notes: event.target.value })} /></div>
                {error && <p className="mt-3 rounded-lg bg-rose-50 px-3 py-2 text-xs font-medium text-rose-600 dark:bg-rose-950/40 dark:text-rose-300">{error}</p>}
                {selectedActivity.isPaid && (
                  <p className="mt-3 rounded-lg bg-amber-50 px-3 py-2 text-xs font-medium text-amber-700 dark:bg-amber-950/40 dark:text-amber-300">
                    Esta prueba tiene un costo de {selectedActivity.currency} {selectedActivity.price}. La institución coordinará el pago y la confirmación.
                  </p>
                )}
                <div className="mt-4 flex justify-end">
                  <Button className="h-11 bg-[#3478FF] text-white hover:bg-[#2563EB]" loading={sending} onClick={submit}>Solicitar clase de prueba</Button>
                </div>
              </Card>
            )}
          </div>
        )}
      </div>
    </div>
  )
}

export default NatatoriosPublicTrialPage

