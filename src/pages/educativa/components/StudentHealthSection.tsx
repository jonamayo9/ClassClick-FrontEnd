import { useEffect, useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { getApiError } from '@/lib/api'
import { educativaFormsApi } from '@/lib/educativa-forms-api'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { Spinner } from '@/components/ui/spinner'
import type {
  EducativaStudentHealth,
  EducativaStudentHealthPayload,
} from '@/types/educativa-forms'

interface HealthForm {
  healthInsuranceName: string
  healthInsuranceMemberNumber: string
  healthInsurancePlan: string
  emergencyContactName: string
  emergencyContactPhone: string
  bloodType: string
  allergies: string
  medications: string
  conditions: string
  notes: string
}

const EMPTY_FORM: HealthForm = {
  healthInsuranceName: '',
  healthInsuranceMemberNumber: '',
  healthInsurancePlan: '',
  emergencyContactName: '',
  emergencyContactPhone: '',
  bloodType: '',
  allergies: '',
  medications: '',
  conditions: '',
  notes: '',
}

const BLOOD_TYPES = ['O+', 'O-', 'A+', 'A-', 'B+', 'B-', 'AB+', 'AB-']

function fromHealth(data: EducativaStudentHealth | null | undefined): HealthForm {
  return {
    healthInsuranceName: data?.healthInsuranceName ?? '',
    healthInsuranceMemberNumber: data?.healthInsuranceMemberNumber ?? '',
    healthInsurancePlan: data?.healthInsurancePlan ?? '',
    emergencyContactName: data?.emergencyContactName ?? '',
    emergencyContactPhone: data?.emergencyContactPhone ?? '',
    bloodType: data?.bloodType ?? '',
    allergies: data?.allergies ?? '',
    medications: data?.medications ?? '',
    conditions: data?.conditions ?? '',
    notes: data?.notes ?? '',
  }
}

function toPayload(form: HealthForm): EducativaStudentHealthPayload {
  const clean = (value: string) => value.trim() || null
  return {
    healthInsuranceName: clean(form.healthInsuranceName),
    healthInsuranceMemberNumber: clean(form.healthInsuranceMemberNumber),
    healthInsurancePlan: clean(form.healthInsurancePlan),
    emergencyContactName: clean(form.emergencyContactName),
    emergencyContactPhone: clean(form.emergencyContactPhone),
    bloodType: clean(form.bloodType),
    allergies: clean(form.allergies),
    medications: clean(form.medications),
    conditions: clean(form.conditions),
    notes: clean(form.notes),
  }
}

function isHealthEmpty(form: HealthForm) {
  return (Object.keys(form) as Array<keyof HealthForm>).every((key) => !form[key].trim())
}

function ReadValue({ label, value }: { label: string; value?: string | null }) {
  return (
    <div className="min-w-0">
      <p className="text-[10px] font-bold uppercase tracking-widest text-slate-500 dark:text-slate-400">{label}</p>
      <p className="mt-0.5 whitespace-pre-wrap break-words text-sm font-semibold text-slate-800 dark:text-slate-200">
        {value?.trim() ? value : '—'}
      </p>
    </div>
  )
}

export function StudentHealthSection({
  slug,
  studentId,
}: {
  slug: string
  studentId: string
}) {
  const qc = useQueryClient()
  const queryKey = ['educativa-student-health', slug, studentId]
  const healthQuery = useQuery({
    queryKey,
    queryFn: () => educativaFormsApi.health.get(slug, studentId),
    enabled: !!slug && !!studentId,
    retry: false,
  })

  const [editing, setEditing] = useState(false)
  const [form, setForm] = useState<HealthForm>(EMPTY_FORM)
  const [errors, setErrors] = useState<{ emergencyContactPhone?: string }>({})
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState<string | null>(null)
  const [saved, setSaved] = useState(false)

  useEffect(() => {
    setForm(fromHealth(healthQuery.data))
  }, [healthQuery.data])

  useEffect(() => {
    setEditing(false)
    setErrors({})
    setSaveError(null)
    setSaved(false)
  }, [slug, studentId])

  function startEdit() {
    setForm(fromHealth(healthQuery.data))
    setErrors({})
    setSaveError(null)
    setSaved(false)
    setEditing(true)
  }

  function cancelEdit() {
    setForm(fromHealth(healthQuery.data))
    setErrors({})
    setSaveError(null)
    setEditing(false)
  }

  async function save() {
    const nextErrors: { emergencyContactPhone?: string } = {}
    const phone = form.emergencyContactPhone.trim()
    if (phone && !/^[0-9+\-()\s]{6,20}$/.test(phone)) {
      nextErrors.emergencyContactPhone =
        'Ingresá un teléfono válido (números, +, -, paréntesis o espacios).'
    }
    setErrors(nextErrors)
    if (nextErrors.emergencyContactPhone) return

    setSaving(true)
    setSaveError(null)
    try {
      const updated = await educativaFormsApi.health.update(slug, studentId, toPayload(form))
      qc.setQueryData(queryKey, updated ?? toPayload(form))
      await qc.invalidateQueries({ queryKey })
      setForm(fromHealth(updated ?? toPayload(form)))
      setEditing(false)
      setSaved(true)
    } catch (err) {
      setSaveError(getApiError(err) || 'No se pudieron guardar los datos de salud.')
    } finally {
      setSaving(false)
    }
  }

  if (healthQuery.isLoading) {
    return (
      <div className="flex justify-center py-6">
        <Spinner />
      </div>
    )
  }

  if (healthQuery.isError) {
    return (
      <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-300">
        <p>No se pudieron cargar los datos de salud.</p>
        <Button
          size="sm"
          variant="outline"
          className="mt-3"
          onClick={() => { void healthQuery.refetch() }}
        >
          Reintentar
        </Button>
      </div>
    )
  }

  if (editing) {
    const bloodTypeOptions = BLOOD_TYPES.includes(form.bloodType) || !form.bloodType
      ? BLOOD_TYPES
      : [...BLOOD_TYPES, form.bloodType]

    return (
      <div className="space-y-4">
        {saveError && (
          <p
            role="alert"
            className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-300"
          >
            {saveError}
          </p>
        )}

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
            Cobertura médica
            <Input
              className="mt-1"
              value={form.healthInsuranceName}
              onChange={(e) => setForm({ ...form, healthInsuranceName: e.target.value })}
              placeholder="Obra social o prepaga"
            />
          </label>
          <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
            Número de socio
            <Input
              className="mt-1"
              value={form.healthInsuranceMemberNumber}
              onChange={(e) => setForm({ ...form, healthInsuranceMemberNumber: e.target.value })}
              placeholder="Afiliado / socio"
            />
          </label>
          <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
            Plan
            <Input
              className="mt-1"
              value={form.healthInsurancePlan}
              onChange={(e) => setForm({ ...form, healthInsurancePlan: e.target.value })}
              placeholder="Plan de cobertura"
            />
          </label>
          <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
            Contacto de emergencia
            <Input
              className="mt-1"
              value={form.emergencyContactName}
              onChange={(e) => setForm({ ...form, emergencyContactName: e.target.value })}
              placeholder="Nombre y vínculo"
            />
          </label>
          <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
            Teléfono de emergencia
            <Input
              className="mt-1"
              value={form.emergencyContactPhone}
              error={!!errors.emergencyContactPhone}
              aria-invalid={!!errors.emergencyContactPhone}
              onChange={(e) => setForm({ ...form, emergencyContactPhone: e.target.value })}
              placeholder="Ej: +54 11 5555-5555"
            />
            {errors.emergencyContactPhone && (
              <span className="mt-1 block text-xs text-rose-700 dark:text-rose-400">
                {errors.emergencyContactPhone}
              </span>
            )}
          </label>
          <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
            Grupo sanguíneo
            <Select
              className="mt-1"
              aria-label="Grupo sanguíneo"
              value={form.bloodType}
              onChange={(e) => setForm({ ...form, bloodType: e.target.value })}
            >
              <option value="">Sin informar</option>
              {bloodTypeOptions.map((type) => (
                <option key={type} value={type}>{type}</option>
              ))}
            </Select>
          </label>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
            Alergias
            <Textarea
              className="mt-1"
              rows={2}
              value={form.allergies}
              onChange={(e) => setForm({ ...form, allergies: e.target.value })}
              placeholder="Alergias medicamentosas o alimentarias"
            />
          </label>
          <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
            Medicación habitual
            <Textarea
              className="mt-1"
              rows={2}
              value={form.medications}
              onChange={(e) => setForm({ ...form, medications: e.target.value })}
              placeholder="Medicamentos y dosis"
            />
          </label>
          <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
            Condiciones de salud
            <Textarea
              className="mt-1"
              rows={2}
              value={form.conditions}
              onChange={(e) => setForm({ ...form, conditions: e.target.value })}
              placeholder="Condiciones preexistentes o crónicas"
            />
          </label>
          <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
            Notas
            <Textarea
              className="mt-1"
              rows={2}
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              placeholder="Observaciones adicionales"
            />
          </label>
        </div>

        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button variant="outline" onClick={cancelEdit} disabled={saving}>
            Cancelar
          </Button>
          <Button variant="violet" loading={saving} onClick={() => { void save() }}>
            Guardar salud
          </Button>
        </div>
      </div>
    )
  }

  const isEmpty = isHealthEmpty(form) && !healthQuery.data

  return (
    <div className="space-y-3">
      {saved && (
        <p
          role="status"
          className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-300"
        >
          Datos de salud guardados.
        </p>
      )}

      {isEmpty ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 py-8 text-center dark:border-slate-700">
          <p className="text-sm font-semibold text-slate-600 dark:text-slate-300">
            Sin datos de salud registrados
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Cargá cobertura, contacto de emergencia, grupo sanguíneo, alergias y medicación.
          </p>
          <Button size="sm" variant="violet" className="mt-3" onClick={startEdit}>
            Cargar datos de salud
          </Button>
        </div>
      ) : (
        <>
          <div className="grid gap-4 rounded-xl border border-slate-200 p-4 sm:grid-cols-2 lg:grid-cols-3 dark:border-slate-700">
            <ReadValue label="Cobertura médica" value={form.healthInsuranceName} />
            <ReadValue label="Número de socio" value={form.healthInsuranceMemberNumber} />
            <ReadValue label="Plan" value={form.healthInsurancePlan} />
            <ReadValue label="Contacto de emergencia" value={form.emergencyContactName} />
            <ReadValue label="Teléfono de emergencia" value={form.emergencyContactPhone} />
            <ReadValue label="Grupo sanguíneo" value={form.bloodType} />
          </div>
          <div className="grid gap-4 rounded-xl border border-slate-200 p-4 sm:grid-cols-2 dark:border-slate-700">
            <ReadValue label="Alergias" value={form.allergies} />
            <ReadValue label="Medicación habitual" value={form.medications} />
            <ReadValue label="Condiciones de salud" value={form.conditions} />
            <ReadValue label="Notas" value={form.notes} />
          </div>
          <div className="flex justify-end">
            <Button size="sm" variant="outline" onClick={startEdit}>
              Editar salud
            </Button>
          </div>
        </>
      )}
    </div>
  )
}
