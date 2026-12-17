import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { apiService, getApiError } from '@/lib/api'
import { useToast } from '@/components/ui/toast'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Spinner } from '@/components/ui/spinner'

interface InstitutionSettings {
  companyId: string
  legalName?: string | null
  taxId?: string | null
  countryCode: string
  currency: string
  timeZoneId: string
  defaultDueDay: number
  academicSettingsJson: string
  enrollmentSettingsJson: string
  operationalStatus: string
  activatedAtUtc?: string | null
}

export function EducativaInstitutionSettingsPage() {
  const { companySlug } = useParams<{ companySlug: string }>()
  const slug = companySlug ?? ''
  const toast = useToast()
  const qc = useQueryClient()
  const [form, setForm] = useState<InstitutionSettings | null>(null)

  const settingsQuery = useQuery({
    queryKey: ['educativa-institution-settings', slug],
    queryFn: () => apiService.get<InstitutionSettings>(`/api/educativa/${slug}/institution-settings`),
    enabled: !!slug,
    retry: false,
  })

  useEffect(() => {
    if (settingsQuery.data) setForm(settingsQuery.data)
  }, [settingsQuery.data])

  const save = useMutation({
    mutationFn: () => {
      if (!form) throw new Error('Sin datos')
      return apiService.put(`/api/educativa/${slug}/institution-settings`, {
        legalName: form.legalName || null,
        taxId: form.taxId || null,
        countryCode: form.countryCode,
        currency: form.currency,
        timeZoneId: form.timeZoneId,
        defaultDueDay: form.defaultDueDay,
        academicSettingsJson: form.academicSettingsJson || '{}',
        enrollmentSettingsJson: form.enrollmentSettingsJson || '{}',
      })
    },
    onSuccess: async () => {
      toast('Configuración institucional guardada.')
      await qc.invalidateQueries({ queryKey: ['educativa-institution-settings', slug] })
    },
    onError: (err) => toast(getApiError(err), 'error'),
  })

  if (settingsQuery.isLoading) return <div className="flex justify-center p-12"><Spinner /></div>
  if (settingsQuery.isError || !form) {
    return <Card className="p-6 text-sm text-red-600">No se pudo cargar la configuración institucional.</Card>
  }

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-200 bg-white text-slate-900 shadow-sm dark:border-slate-700 dark:bg-slate-900 dark:text-white p-5 sm:p-6">
        <h1 className="text-xl font-black sm:text-2xl">Configuración institucional</h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Datos legales, país, moneda, zona horaria y parámetros base.
        </p>
        <p className="mt-1 text-xs font-bold uppercase tracking-wide text-violet-600">
          Estado operativo: {form.operationalStatus}
        </p>
      </div>

      <Card className="p-4">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <label className="text-xs font-semibold text-slate-500 dark:text-slate-400">
            Razón social
            <Input value={form.legalName ?? ''} onChange={(e) => setForm({ ...form, legalName: e.target.value })} />
          </label>
          <label className="text-xs font-semibold text-slate-500 dark:text-slate-400">
            CUIT / Tax ID
            <Input value={form.taxId ?? ''} onChange={(e) => setForm({ ...form, taxId: e.target.value })} />
          </label>
          <label className="text-xs font-semibold text-slate-500 dark:text-slate-400">
            Código de país
            <Input value={form.countryCode} onChange={(e) => setForm({ ...form, countryCode: e.target.value.toUpperCase() })} />
          </label>
          <label className="text-xs font-semibold text-slate-500 dark:text-slate-400">
            Moneda (ISO)
            <Input value={form.currency} onChange={(e) => setForm({ ...form, currency: e.target.value.toUpperCase() })} />
          </label>
          <label className="text-xs font-semibold text-slate-500 dark:text-slate-400">
            Zona horaria
            <Input value={form.timeZoneId} onChange={(e) => setForm({ ...form, timeZoneId: e.target.value })} />
          </label>
          <label className="text-xs font-semibold text-slate-500 dark:text-slate-400">
            Día de vencimiento por defecto
            <Input
              type="number"
              min={1}
              max={31}
              value={form.defaultDueDay}
              onChange={(e) => setForm({ ...form, defaultDueDay: Number(e.target.value) || 10 })}
            />
          </label>
        </div>

        <div className="mt-4 grid gap-3 lg:grid-cols-2">
          <label className="text-xs font-semibold text-slate-500 dark:text-slate-400">
            Parámetros académicos (JSON)
            <textarea
              className="mt-1 min-h-32 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 font-mono text-xs dark:border-slate-700 dark:bg-slate-900"
              value={form.academicSettingsJson}
              onChange={(e) => setForm({ ...form, academicSettingsJson: e.target.value })}
            />
          </label>
          <label className="text-xs font-semibold text-slate-500 dark:text-slate-400">
            Parámetros de inscripción (JSON)
            <textarea
              className="mt-1 min-h-32 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 font-mono text-xs dark:border-slate-700 dark:bg-slate-900"
              value={form.enrollmentSettingsJson}
              onChange={(e) => setForm({ ...form, enrollmentSettingsJson: e.target.value })}
            />
          </label>
        </div>

        <div className="mt-4">
          <Button loading={save.isPending} onClick={() => save.mutate()}>Guardar configuración</Button>
        </div>
      </Card>
    </div>
  )
}
