import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { getApiError } from '@/lib/api'
import { natatoriosApi } from '@/lib/natatorios-api'
import { useToast } from '@/components/ui/toast'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Spinner } from '@/components/ui/spinner'
import { Switch } from '@/components/ui/switch'
import { NatatoriosPageHeader } from '../../components/page-header'
import { NatatoriosQueryError } from '../../components/query-error'
import { FieldLabel, FormError } from '../../components/finance-ui'
import type { NatatoriosAttendanceSettings } from '@/types/natatorios'
import { ArrowLeft, Save, Settings2 } from 'lucide-react'

interface FormState {
  accessEarlyMinutes: string
  accessLateMinutes: string
  requireScheduleForAccess: boolean
  recoveryRulesEnabled: boolean
  requireRecoveryApproval: boolean
  allowRecoveryInOtherSchedule: boolean
  maxRecoveriesPerMonth: string
  recoveryValidityDays: string
}

const EMPTY: FormState = {
  accessEarlyMinutes: '30',
  accessLateMinutes: '30',
  requireScheduleForAccess: true,
  recoveryRulesEnabled: false,
  requireRecoveryApproval: true,
  allowRecoveryInOtherSchedule: true,
  maxRecoveriesPerMonth: '',
  recoveryValidityDays: '',
}

function toForm(settings: NatatoriosAttendanceSettings): FormState {
  return {
    accessEarlyMinutes: String(settings.accessEarlyMinutes),
    accessLateMinutes: String(settings.accessLateMinutes),
    requireScheduleForAccess: settings.requireScheduleForAccess,
    recoveryRulesEnabled: settings.recoveryRulesEnabled,
    requireRecoveryApproval: settings.requireRecoveryApproval,
    allowRecoveryInOtherSchedule: settings.allowRecoveryInOtherSchedule,
    maxRecoveriesPerMonth: settings.maxRecoveriesPerMonth != null ? String(settings.maxRecoveriesPerMonth) : '',
    recoveryValidityDays: settings.recoveryValidityDays != null ? String(settings.recoveryValidityDays) : '',
  }
}

function ToggleRow({ label, description, checked, onChange }: { label: string; description: string; checked: boolean; onChange: (value: boolean) => void }) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 p-3 dark:border-slate-700">
      <div>
        <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">{label}</p>
        <p className="text-xs text-slate-500 dark:text-slate-400">{description}</p>
      </div>
      <Switch checked={checked} onCheckedChange={onChange} />
    </div>
  )
}

export function NatatoriosAttendanceSettingsPage() {
  const { companySlug } = useParams<{ companySlug: string }>()
  const slug = companySlug ?? ''
  const toast = useToast()
  const navigate = useNavigate()
  const [form, setForm] = useState<FormState>(EMPTY)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  const query = useQuery({
    queryKey: ['natatorios-attendance-settings', slug],
    queryFn: () => natatoriosApi.attendance.settings(slug),
    enabled: !!slug,
    retry: false,
  })

  useEffect(() => {
    if (query.data) setForm(toForm(query.data))
  }, [query.data])

  async function save() {
    const early = Number(form.accessEarlyMinutes)
    const late = Number(form.accessLateMinutes)
    const maxRecoveries = form.maxRecoveriesPerMonth.trim() ? Number(form.maxRecoveriesPerMonth) : null
    const validity = form.recoveryValidityDays.trim() ? Number(form.recoveryValidityDays) : null

    if (!Number.isInteger(early) || early < 0 || !Number.isInteger(late) || late < 0) {
      setError('Los minutos de la ventana de acceso deben ser números enteros mayores o iguales a cero.')
      return
    }
    if (maxRecoveries != null && (!Number.isInteger(maxRecoveries) || maxRecoveries < 1)) {
      setError('El máximo de recuperaciones por mes debe ser un entero mayor a cero o quedar vacío.')
      return
    }
    if (validity != null && (!Number.isInteger(validity) || validity < 1)) {
      setError('La vigencia de la recuperación debe ser un entero mayor a cero o quedar vacía.')
      return
    }

    setSaving(true)
    setError('')
    try {
      await natatoriosApi.attendance.updateSettings(slug, {
        accessEarlyMinutes: early,
        accessLateMinutes: late,
        requireScheduleForAccess: form.requireScheduleForAccess,
        recoveryRulesEnabled: form.recoveryRulesEnabled,
        requireRecoveryApproval: form.requireRecoveryApproval,
        allowRecoveryInOtherSchedule: form.allowRecoveryInOtherSchedule,
        maxRecoveriesPerMonth: maxRecoveries,
        recoveryValidityDays: validity,
      })
      toast('Configuración de asistencia actualizada.')
      await query.refetch()
    } catch (saveError) {
      setError(getApiError(saveError) || 'No se pudo guardar la configuración.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="flex flex-col gap-4 sm:gap-5">
      <NatatoriosPageHeader
        title="Configuración de asistencia"
        description="Ventana horaria de acceso y reglas de recuperación."
        actions={
          <Button variant="outline" className="h-10" onClick={() => navigate(`/natatorios/${slug}/attendance`)}>
            <ArrowLeft className="h-4 w-4" /> Volver
          </Button>
        }
      />

      {query.isError ? (
        <NatatoriosQueryError error={query.error} fallback="No se pudo cargar la configuración de asistencia." onRetry={() => void query.refetch()} />
      ) : query.isLoading ? (
        <div className="flex justify-center py-16"><Spinner /></div>
      ) : (
        <>
          <Card className="p-4 sm:p-5">
            <div className="mb-3 flex items-center gap-2">
              <Settings2 className="h-5 w-5 text-slate-400" />
              <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100">Ventana de acceso</h3>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <FieldLabel>Minutos antes del horario</FieldLabel>
                <Input type="number" min="0" value={form.accessEarlyMinutes} onChange={(event) => setForm({ ...form, accessEarlyMinutes: event.target.value })} />
              </div>
              <div>
                <FieldLabel>Minutos después del horario</FieldLabel>
                <Input type="number" min="0" value={form.accessLateMinutes} onChange={(event) => setForm({ ...form, accessLateMinutes: event.target.value })} />
              </div>
            </div>
            <div className="mt-3 space-y-2">
              <ToggleRow
                label="Exigir horario para el acceso"
                description="Si está activo, la credencial debe coincidir con un horario vigente."
                checked={form.requireScheduleForAccess}
                onChange={(value) => setForm({ ...form, requireScheduleForAccess: value })}
              />
            </div>
          </Card>

          <Card className="p-4 sm:p-5">
            <h3 className="mb-3 text-sm font-bold text-slate-800 dark:text-slate-100">Reglas de recuperación</h3>
            <div className="space-y-2">
              <ToggleRow
                label="Habilitar reglas automáticas"
                description="Permite aplicar límites y vigencia de recuperaciones."
                checked={form.recoveryRulesEnabled}
                onChange={(value) => setForm({ ...form, recoveryRulesEnabled: value })}
              />
              <ToggleRow
                label="Requerir aprobación"
                description="Las solicitudes quedan pendientes hasta que un administrador las apruebe."
                checked={form.requireRecoveryApproval}
                onChange={(value) => setForm({ ...form, requireRecoveryApproval: value })}
              />
              <ToggleRow
                label="Permitir otro horario"
                description="Habilita recuperar en un horario distinto al original, dentro de la misma actividad."
                checked={form.allowRecoveryInOtherSchedule}
                onChange={(value) => setForm({ ...form, allowRecoveryInOtherSchedule: value })}
              />
            </div>
            <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <FieldLabel>Máximo de recuperaciones por mes</FieldLabel>
                <Input type="number" min="0" value={form.maxRecoveriesPerMonth} onChange={(event) => setForm({ ...form, maxRecoveriesPerMonth: event.target.value })} placeholder="Sin límite" />
              </div>
              <div>
                <FieldLabel>Vigencia (días)</FieldLabel>
                <Input type="number" min="0" value={form.recoveryValidityDays} onChange={(event) => setForm({ ...form, recoveryValidityDays: event.target.value })} placeholder="Sin vencimiento" />
              </div>
            </div>
          </Card>

          {error && <FormError message={error} />}

          <div className="flex justify-end">
            <Button className="bg-[#3478FF] text-white hover:bg-[#2563EB]" loading={saving} onClick={save}>
              <Save className="h-4 w-4" /> Guardar configuración
            </Button>
          </div>
        </>
      )}
    </div>
  )
}
