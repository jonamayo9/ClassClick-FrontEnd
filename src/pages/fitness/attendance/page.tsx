import { useMemo, useState } from 'react'
import { useParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { apiService, getApiError } from '@/lib/api'
import { useToast } from '@/components/ui/toast'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Select } from '@/components/ui/select'
import { Input } from '@/components/ui/input'
import { Spinner } from '@/components/ui/spinner'
import { EmptyState } from '@/components/ui/empty-state'
import { Badge } from '@/components/ui/badge'
import { Pagination } from '@/components/ui/pagination'
import { SegmentedControl } from '@/components/ui/segmented-control'
import { FitnessPageHeader } from '../components/page-header'
import { FitnessKpiCard } from '../components/kpi-card'
import { DatePicker } from '@/components/ui/date-picker'
import { QrScanner } from '@/components/qr-scanner'
import {
  attendanceDenialLabel,
  attendanceMethodLabel,
  attendanceResultLabel,
  dayLabel,
  localDateLabel,
  scheduleTimeLabel,
  todayIsoDate,
} from '@/lib/fitness'
import type {
  FitnessAttendance,
  FitnessAttendanceEvaluation,
  FitnessAttendanceList,
  FitnessAttendanceMember,
  FitnessAttendanceMethod,
} from '@/types/fitness'
import { CheckCircle2, QrCode, ShieldAlert, UserCheck } from 'lucide-react'

function thirtyDaysAgoIso() {
  const date = new Date()
  date.setDate(date.getDate() - 30)
  return date.toISOString().slice(0, 10)
}

export function FitnessAttendancePage() {
  const { companySlug } = useParams<{ companySlug: string }>()
  const slug = companySlug ?? ''
  const toast = useToast()

  const [tab, setTab] = useState<'marcar' | 'historial'>('marcar')
  const [mode, setMode] = useState<'search' | 'qr'>('search')
  const [query, setQuery] = useState('')
  const [member, setMember] = useState<FitnessAttendanceMember | null>(null)
  const [evaluation, setEvaluation] = useState<FitnessAttendanceEvaluation | null>(null)
  const [modalityId, setModalityId] = useState('')
  const [scheduleId, setScheduleId] = useState('')
  const [notes, setNotes] = useState('')
  const [resolving, setResolving] = useState(false)
  const [registering, setRegistering] = useState(false)
  const [lastResult, setLastResult] = useState<FitnessAttendanceEvaluation | null>(null)

  const [from, setFrom] = useState(thirtyDaysAgoIso())
  const [to, setTo] = useState(todayIsoDate())
  const [resultFilter, setResultFilter] = useState('')
  const [methodFilter, setMethodFilter] = useState('')
  const [historySearch, setHistorySearch] = useState('')
  const [page, setPage] = useState(1)

  const membersQuery = useQuery({
    queryKey: ['fitness-attendance-members', slug, query],
    queryFn: () => apiService.get<FitnessAttendanceMember[]>(
      `/api/admin/${slug}/fitness/attendance/lookup?query=${encodeURIComponent(query.trim())}`,
    ),
    enabled: !!slug && mode === 'search' && query.trim().length >= 2,
    placeholderData: (previous) => previous,
  })

  const historyQuery = useQuery({
    queryKey: ['fitness-attendance-history', slug, from, to, resultFilter, methodFilter, historySearch, page],
    queryFn: () => {
      const params = new URLSearchParams()
      if (from) params.set('from', from)
      if (to) params.set('to', to)
      if (resultFilter) params.set('result', resultFilter)
      if (methodFilter) params.set('method', methodFilter)
      if (historySearch.trim()) params.set('search', historySearch.trim())
      params.set('page', String(page))
      params.set('pageSize', '20')
      return apiService.get<FitnessAttendanceList>(
        `/api/admin/${slug}/fitness/attendance?${params.toString()}`,
      )
    },
    enabled: !!slug,
    placeholderData: (previous) => previous,
  })

  const members = membersQuery.data ?? []
  const history = historyQuery.data
  const items = history?.items ?? []

  const modalityOptions = useMemo(() => {
    if (!evaluation) return []
    const seen = new Set<string>()
    return evaluation.options.filter((option) => {
      if (seen.has(option.modalityId)) return false
      seen.add(option.modalityId)
      return true
    })
  }, [evaluation])

  const selectedOption = useMemo(() => {
    if (!evaluation) return null
    return evaluation.options.find((option) =>
      option.modalityId === modalityId &&
      (!scheduleId || option.schedules.some((schedule) => schedule.scheduleId === scheduleId))
    ) ?? evaluation.options.find((option) => option.modalityId === modalityId) ?? null
  }, [evaluation, modalityId, scheduleId])

  async function resolveMember(target: FitnessAttendanceMember, nextModalityId = '', nextScheduleId = '') {
    setMember(target)
    setResolving(true)
    try {
      const data = await apiService.post<FitnessAttendanceEvaluation>(
        `/api/admin/${slug}/fitness/attendance/resolve`,
        {
          studentId: target.studentId,
          modalityId: nextModalityId || undefined,
          scheduleId: nextScheduleId || undefined,
        },
      )
      applyEvaluation(data)
    } catch (error) {
      toast(getApiError(error) || 'No se pudo validar el acceso.', 'error')
    } finally {
      setResolving(false)
    }
  }

  async function resolveQr(token: string) {
    setResolving(true)
    try {
      const data = await apiService.post<FitnessAttendanceEvaluation>(
        `/api/admin/${slug}/fitness/attendance/resolve`,
        { qrToken: token },
      )
      if (data.member) {
        setMember(data.member)
      }
      applyEvaluation(data)
    } catch (error) {
      toast(getApiError(error) || 'No se pudo leer la credencial.', 'error')
    } finally {
      setResolving(false)
    }
  }

  function applyEvaluation(data: FitnessAttendanceEvaluation) {
    setEvaluation(data)
    setLastResult(null)
    const option = data.options.find((item) => item.modalityId === data.modalityId)
      ?? data.options[0]
      ?? null
    setModalityId(option?.modalityId ?? '')
    setScheduleId(data.scheduleId ?? option?.schedules.find((schedule) =>
      schedule.isAssigned || schedule.kind === 'OperatingWindow')?.scheduleId ?? '')
  }

  async function refreshEvaluation(nextModalityId: string, nextScheduleId: string) {
    if (!member) return
    await resolveMember(member, nextModalityId, nextScheduleId)
  }

  async function register(method: FitnessAttendanceMethod) {
    if (!member) {
      toast('Seleccioná un socio.', 'error')
      return
    }

    setRegistering(true)
    try {
      const data = await apiService.post<FitnessAttendanceEvaluation>(
        `/api/admin/${slug}/fitness/attendance/register`,
        {
          studentId: member.studentId,
          modalityId: modalityId || undefined,
          scheduleId: scheduleId || undefined,
          method,
          notes: notes.trim() || undefined,
        },
      )
      setLastResult(data)
      if (data.granted) {
        toast(data.isWarning ? 'Ingreso registrado con advertencia.' : 'Ingreso registrado.')
        setNotes('')
      } else {
        toast(data.message || 'Acceso denegado.', 'error')
      }
      await historyQuery.refetch()
    } catch (error) {
      toast(getApiError(error) || 'No se pudo registrar la asistencia.', 'error')
    } finally {
      setRegistering(false)
    }
  }

  function clearSelection() {
    setMember(null)
    setEvaluation(null)
    setLastResult(null)
    setModalityId('')
    setScheduleId('')
    setNotes('')
  }

  const todayStats = {
    granted: history?.grantedCount ?? 0,
    denied: history?.deniedCount ?? 0,
  }

  return (
    <div className="flex flex-col gap-4 sm:gap-5">
      <FitnessPageHeader
        title="Asistencias"
        description="Registrá ingresos por búsqueda manual o credencial QR. El backend valida membresía, modalidad, horario, suspensiones y deuda."
      />

      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-3.5">
        <FitnessKpiCard icon={<UserCheck className="h-5 w-5" />} tone="green" value={todayStats.granted} label="Ingresos" />
        <FitnessKpiCard icon={<ShieldAlert className="h-5 w-5" />} tone="rose" value={todayStats.denied} label="Denegados" />
        <FitnessKpiCard icon={<CheckCircle2 className="h-5 w-5" />} tone="blue" value={history?.totalCount ?? 0} label="Registros del período" />
      </div>

      <SegmentedControl
        options={[
          { value: 'marcar', label: 'Marcar asistencia' },
          { value: 'historial', label: 'Historial' },
        ]}
        value={tab}
        onChange={(value) => setTab(value as 'marcar' | 'historial')}
        className="max-w-xl"
      />

      {tab === 'marcar' ? (
        <Card className="space-y-4 p-4 sm:p-5">
          <SegmentedControl
            options={[
              { value: 'search', label: 'Buscar socio' },
              { value: 'qr', label: 'Escanear QR' },
            ]}
            value={mode}
            onChange={(value) => { setMode(value as 'search' | 'qr'); clearSelection() }}
          />

          {mode === 'search' ? (
            <div className="space-y-2">
              <Input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Nombre, DNI, email o número de socio..."
              />
              {query.trim().length >= 2 && (
                <div className="max-h-64 divide-y divide-slate-100 overflow-auto rounded-xl border border-slate-200 dark:divide-slate-800 dark:border-slate-700">
                  {membersQuery.isLoading ? (
                    <div className="flex justify-center p-6"><Spinner /></div>
                  ) : members.length === 0 ? (
                    <p className="p-4 text-sm text-slate-500">Sin resultados.</p>
                  ) : members.map((item) => (
                    <button
                      key={item.memberId}
                      type="button"
                      onClick={() => resolveMember(item)}
                      className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left hover:bg-slate-50 dark:hover:bg-slate-800/60"
                    >
                      <span>
                        <span className="block text-sm font-bold text-slate-800 dark:text-slate-100">{item.fullName}</span>
                        <span className="block text-xs text-slate-500 dark:text-slate-400">
                          {item.memberNumber ? `Socio ${item.memberNumber}` : 'Sin número'} · {item.dni ?? 'Sin DNI'}
                        </span>
                      </span>
                      <Badge variant={item.isActive ? 'success' : 'default'}>
                        {item.isActive ? 'Activo' : 'Inactivo'}
                      </Badge>
                    </button>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-3">
              <QrScanner
                enabled={mode === 'qr'}
                paused={resolving || !!evaluation}
                onScan={(token) => { void resolveQr(token) }}
              />
              <Input
                placeholder="También podés pegar el código QR o de credencial..."
                onKeyDown={(event) => {
                  if (event.key === 'Enter') {
                    const value = event.currentTarget.value.trim()
                    if (value) void resolveQr(value)
                  }
                }}
              />
              <p className="text-xs text-slate-400">
                El QR se valida en el backend. No se registra asistencia sin comprobar la membresía.
              </p>
            </div>
          )}

          {resolving && <div className="flex justify-center py-3"><Spinner /></div>}

          {member && (
            <div className="rounded-xl border border-slate-200 p-4 dark:border-slate-700">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <p className="text-sm font-black text-slate-900 dark:text-white">{member.fullName}</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {member.memberNumber ? `Socio ${member.memberNumber}` : 'Sin número'} · {member.dni ?? 'Sin DNI'}
                  </p>
                </div>
                <Button variant="ghost" size="sm" onClick={clearSelection}>Cerrar</Button>
              </div>

              {evaluation && (
                <div className="mt-3 space-y-3">
                  <div className={`rounded-lg p-3 text-sm ${
                    lastResult
                      ? lastResult.granted
                        ? 'bg-emerald-50 text-emerald-800 dark:bg-emerald-950/30 dark:text-emerald-200'
                        : 'bg-rose-50 text-rose-800 dark:bg-rose-950/30 dark:text-rose-200'
                      : evaluation.granted
                        ? 'bg-emerald-50 text-emerald-800 dark:bg-emerald-950/30 dark:text-emerald-200'
                        : 'bg-rose-50 text-rose-800 dark:bg-rose-950/30 dark:text-rose-200'
                  }`}>
                    <div className="flex items-center gap-2 font-bold">
                      {lastResult?.granted || evaluation.granted ? <CheckCircle2 className="h-4 w-4" /> : <ShieldAlert className="h-4 w-4" />}
                      {lastResult?.message || evaluation.message || (evaluation.granted ? 'Acceso permitido.' : 'Acceso denegado.')}
                    </div>
                    {evaluation.hasDebt && (
                      <p className="mt-1 text-xs">
                        Deuda en la membresía seleccionada: ${evaluation.debtAmount.toFixed(2)} · política {evaluation.debtPolicy}
                      </p>
                    )}
                    {evaluation.denialReason && !evaluation.granted && (
                      <p className="mt-1 text-xs">{attendanceDenialLabel(evaluation.denialReason)}</p>
                    )}
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2">
                    <label className="space-y-1">
                      <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">Modalidad</span>
                      <Select
                        value={modalityId}
                        onChange={(event) => {
                          const next = event.target.value
                          setModalityId(next)
                          setScheduleId('')
                          void refreshEvaluation(next, '')
                        }}
                      >
                        <option value="">Seleccioná</option>
                        {modalityOptions.map((option) => (
                          <option key={`${option.membershipId}-${option.modalityId}`} value={option.modalityId}>
                            {option.modalityName} · {option.planName}
                          </option>
                        ))}
                      </Select>
                    </label>
                    <label className="space-y-1">
                      <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">Horario</span>
                      <Select
                        value={scheduleId}
                        onChange={(event) => {
                          const next = event.target.value
                          setScheduleId(next)
                          void refreshEvaluation(modalityId, next)
                        }}
                      >
                        <option value="">Sin horario específico</option>
                        {(selectedOption?.schedules ?? []).map((schedule) => (
                          <option key={schedule.scheduleId} value={schedule.scheduleId}>
                            {dayLabel(schedule.dayOfWeek)} {scheduleTimeLabel(schedule.startTime, schedule.endTime)}
                            {schedule.isAssigned ? ' · Asignado' : ''}
                            {schedule.kind === 'OperatingWindow' ? ' · Libre' : ''}
                          </option>
                        ))}
                      </Select>
                    </label>
                  </div>

                  <Input
                    value={notes}
                    onChange={(event) => setNotes(event.target.value)}
                    placeholder="Nota administrativa (opcional)"
                  />

                  <div className="flex flex-wrap gap-2">
                    <Button
                      onClick={() => register('Manual')}
                      loading={registering}
                      disabled={!evaluation.granted}
                    >
                      <UserCheck className="mr-1 h-4 w-4" /> Registrar ingreso
                    </Button>
                    <Button
                      variant="outline"
                      onClick={() => register('Qr')}
                      loading={registering}
                      disabled={!evaluation.granted}
                    >
                      <QrCode className="mr-1 h-4 w-4" /> Registrar por QR
                    </Button>
                  </div>
                </div>
              )}
            </div>
          )}
        </Card>
      ) : (
        <Card className="space-y-4 p-4 sm:p-5">
          <div className="flex flex-wrap items-end gap-2">
            <div className="min-w-[9.5rem] space-y-1">
              <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">Desde</span>
              <DatePicker value={from} onChange={(value) => { setFrom(value); setPage(1) }} placeholder="Desde" />
            </div>
            <div className="min-w-[9.5rem] space-y-1">
              <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">Hasta</span>
              <DatePicker value={to} onChange={(value) => { setTo(value); setPage(1) }} placeholder="Hasta" />
            </div>
            <label className="space-y-1">
              <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">Resultado</span>
              <Select value={resultFilter} onChange={(event) => { setResultFilter(event.target.value); setPage(1) }}>
                <option value="">Todos</option>
                <option value="Granted">Permitidos</option>
                <option value="Denied">Denegados</option>
              </Select>
            </label>
            <label className="space-y-1">
              <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">Método</span>
              <Select value={methodFilter} onChange={(event) => { setMethodFilter(event.target.value); setPage(1) }}>
                <option value="">Todos</option>
                <option value="Manual">Manual</option>
                <option value="Qr">QR</option>
                <option value="Nfc">NFC</option>
              </Select>
            </label>
            <label className="min-w-[180px] flex-1 space-y-1">
              <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">Buscar</span>
              <Input
                value={historySearch}
                onChange={(event) => { setHistorySearch(event.target.value); setPage(1) }}
                placeholder="Socio, DNI o modalidad"
              />
            </label>
          </div>

          {historyQuery.isLoading ? (
            <div className="flex justify-center py-12"><Spinner className="h-7 w-7" /></div>
          ) : items.length === 0 ? (
            <EmptyState
              icon={<CheckCircle2 className="h-10 w-10 text-slate-400" />}
              title="Sin asistencias"
              description="No hay registros para los filtros seleccionados."
            />
          ) : (
            <div className="overflow-auto">
              <table className="w-full min-w-[720px] text-left text-sm">
                <thead className="border-b border-slate-200 text-left text-[11px] font-semibold uppercase tracking-[0.4px] text-slate-400 dark:border-slate-800 dark:text-slate-400">
                  <tr>
                    <th className="px-3 py-3 font-semibold">Fecha</th>
                    <th className="px-3 py-3 font-semibold">Socio</th>
                    <th className="px-3 py-3 font-semibold">Modalidad</th>
                    <th className="px-3 py-3 font-semibold">Horario</th>
                    <th className="px-3 py-3 font-semibold">Método</th>
                    <th className="px-3 py-3 text-center font-semibold">Resultado</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {items.map((item: FitnessAttendance) => (
                    <tr key={item.id} className="transition-colors duration-150 hover:bg-slate-50 dark:hover:bg-slate-800/40">
                      <td className="px-3 py-2.5 align-top text-xs text-slate-500 dark:text-slate-400">
                        {localDateLabel(item.attendanceDate)}
                        <span className="block">{new Date(item.occurredAtUtc).toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit' })}</span>
                      </td>
                      <td className="px-3 py-2.5 align-top">
                        <span className="block font-semibold text-slate-800 dark:text-slate-100">{item.studentName}</span>
                        <span className="block text-xs text-slate-400">{item.memberNumber ?? item.dni ?? ''}</span>
                      </td>
                      <td className="px-3 py-2.5 align-top">{item.modalityName ?? '—'}</td>
                      <td className="px-3 py-2.5 align-top text-xs">{item.scheduleLabel ?? '—'}</td>
                      <td className="px-3 py-2.5 align-top text-xs">{attendanceMethodLabel(item.method)}</td>
                      <td className="px-3 py-2.5 align-top">
                        <Badge variant={item.result === 'Granted' ? (item.isWarning ? 'warning' : 'success') : 'danger'}>
                          {attendanceResultLabel(item.result)}
                        </Badge>
                        {item.denialReason && (
                          <span className="mt-1 block text-[11px] text-slate-400">
                            {attendanceDenialLabel(item.denialReason)}
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {history && history.totalCount > 0 && (
            <Pagination
              page={page}
              pageSize={history.pageSize ?? 20}
              totalCount={history.totalCount}
              onPageChange={setPage}
              showPageNumbers
            />
          )}
        </Card>
      )}
    </div>
  )
}
