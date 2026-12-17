import { useState } from 'react'
import { useParams } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { apiService, getApiError } from '@/lib/api'
import { useToast } from '@/components/ui/toast'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Spinner } from '@/components/ui/spinner'
import { EmptyState } from '@/components/ui/empty-state'
import { DatePicker } from '@/components/ui/date-picker'

interface Staff {
  id: string
  userId: string
  fullName: string
  email: string
  role: string
  employeeCode?: string | null
  position?: string | null
  phone?: string | null
  isActive: boolean
  primarySiteName?: string | null
}

interface Candidate {
  userId: string
  fullName: string
  email: string
  role: string
}

interface Absence {
  id: string
  staffProfileId: string
  staffName: string
  type: string
  status: string
  startDate: string
  endDate: string
  reason?: string | null
}

export function EducativaStaffPage() {
  const { companySlug } = useParams<{ companySlug: string }>()
  const slug = companySlug ?? ''
  const toast = useToast()
  const qc = useQueryClient()

  const [candidateId, setCandidateId] = useState('')
  const [form, setForm] = useState({ employeeCode: '', position: '', phone: '', notes: '' })
  const [absenceForm, setAbsenceForm] = useState({ staffProfileId: '', type: 'Vacation', startDate: '', endDate: '', reason: '' })

  const staffQuery = useQuery({
    queryKey: ['educativa-staff', slug],
    queryFn: () => apiService.get<Staff[]>(`/api/educativa/${slug}/staff?includeInactive=true`),
    enabled: !!slug,
    retry: false,
  })

  const candidatesQuery = useQuery({
    queryKey: ['educativa-staff-candidates', slug],
    queryFn: () => apiService.get<Candidate[]>(`/api/educativa/${slug}/staff/candidates`),
    enabled: !!slug,
    retry: false,
  })

  const absencesQuery = useQuery({
    queryKey: ['educativa-staff-absences', slug],
    queryFn: () => apiService.get<Absence[]>(`/api/educativa/${slug}/staff/absences`),
    enabled: !!slug,
    retry: false,
  })

  const create = useMutation({
    mutationFn: () =>
      apiService.post(`/api/educativa/${slug}/staff`, {
        userId: candidateId,
        employeeCode: form.employeeCode || null,
        position: form.position || null,
        phone: form.phone || null,
        notes: form.notes || null,
        isActive: true,
      }),
    onSuccess: async () => {
      toast('Legajo de personal creado.')
      setCandidateId('')
      setForm({ employeeCode: '', position: '', phone: '', notes: '' })
      await qc.invalidateQueries({ queryKey: ['educativa-staff', slug] })
      await qc.invalidateQueries({ queryKey: ['educativa-staff-candidates', slug] })
    },
    onError: (err) => toast(getApiError(err), 'error'),
  })

  const createAbsence = useMutation({
    mutationFn: () =>
      apiService.post(`/api/educativa/${slug}/staff/absences`, {
        staffProfileId: absenceForm.staffProfileId,
        type: absenceForm.type,
        startDate: absenceForm.startDate,
        endDate: absenceForm.endDate,
        reason: absenceForm.reason || null,
      }),
    onSuccess: async () => {
      toast('Licencia registrada.')
      setAbsenceForm({ staffProfileId: '', type: 'Vacation', startDate: '', endDate: '', reason: '' })
      await qc.invalidateQueries({ queryKey: ['educativa-staff-absences', slug] })
    },
    onError: (err) => toast(getApiError(err), 'error'),
  })

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-200 bg-white text-slate-900 shadow-sm dark:border-slate-700 dark:bg-slate-900 dark:text-white p-5 sm:p-6">
        <h1 className="text-xl font-black sm:text-2xl">Personal</h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Legajos, disponibilidad, licencias y reemplazos del personal de la institución.
        </p>
      </div>

      <Card className="p-4">
        <h2 className="mb-3 text-sm font-bold text-slate-700 dark:text-slate-200">Nuevo legajo</h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <select
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
            value={candidateId}
            onChange={(e) => setCandidateId(e.target.value)}
          >
            <option value="">Seleccionar usuario</option>
            {(candidatesQuery.data ?? []).map((c) => (
              <option key={c.userId} value={c.userId}>{c.fullName} · {c.role}</option>
            ))}
          </select>
          <Input placeholder="Legajo" value={form.employeeCode} onChange={(e) => setForm({ ...form, employeeCode: e.target.value })} />
          <Input placeholder="Puesto / función" value={form.position} onChange={(e) => setForm({ ...form, position: e.target.value })} />
          <Input placeholder="Teléfono" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
        </div>
        <div className="mt-3">
          <Button loading={create.isPending} disabled={!candidateId} onClick={() => create.mutate()}>
            Crear legajo
          </Button>
        </div>
      </Card>

      <Card className="overflow-hidden">
        {staffQuery.isLoading ? (
          <div className="flex justify-center p-10"><Spinner /></div>
        ) : (staffQuery.data ?? []).length === 0 ? (
          <EmptyState icon="🧑‍💼" title="Sin personal" description="Creá el primer legajo de personal." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500 dark:bg-slate-900/60 dark:text-slate-400">
                <tr>
                  <th className="px-4 py-3">Persona</th>
                  <th className="px-4 py-3">Rol</th>
                  <th className="px-4 py-3">Legajo</th>
                  <th className="px-4 py-3">Puesto</th>
                  <th className="px-4 py-3">Sede</th>
                  <th className="px-4 py-3">Estado</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {(staffQuery.data ?? []).map((s) => (
                  <tr key={s.id}>
                    <td className="px-4 py-3">
                      <p className="font-semibold text-slate-700 dark:text-slate-200">{s.fullName}</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">{s.email}</p>
                    </td>
                    <td className="px-4 py-3 text-slate-500 dark:text-slate-400">{s.role}</td>
                    <td className="px-4 py-3 text-slate-500 dark:text-slate-400">{s.employeeCode ?? '—'}</td>
                    <td className="px-4 py-3 text-slate-500 dark:text-slate-400">{s.position ?? '—'}</td>
                    <td className="px-4 py-3 text-slate-500 dark:text-slate-400">{s.primarySiteName ?? 'Institucional'}</td>
                    <td className="px-4 py-3">
                      <span className={`rounded-full px-2 py-1 text-xs font-bold ${s.isActive ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500 dark:text-slate-400'}`}>
                        {s.isActive ? 'Activo' : 'Inactivo'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <Card className="p-4">
        <h2 className="mb-3 text-sm font-bold text-slate-700 dark:text-slate-200">Licencias / ausencias</h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <select
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
            value={absenceForm.staffProfileId}
            onChange={(e) => setAbsenceForm({ ...absenceForm, staffProfileId: e.target.value })}
          >
            <option value="">Personal</option>
            {(staffQuery.data ?? []).filter((s) => s.isActive).map((s) => (
              <option key={s.id} value={s.id}>{s.fullName}</option>
            ))}
          </select>
          <select
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
            value={absenceForm.type}
            onChange={(e) => setAbsenceForm({ ...absenceForm, type: e.target.value })}
          >
            <option value="Vacation">Vacaciones</option>
            <option value="SickLeave">Licencia médica</option>
            <option value="PersonalLeave">Licencia personal</option>
            <option value="Training">Capacitación</option>
            <option value="Other">Otra</option>
          </select>
          <DatePicker value={absenceForm.startDate} onChange={(value) => setAbsenceForm({ ...absenceForm, startDate: value })} />
          <DatePicker value={absenceForm.endDate} onChange={(value) => setAbsenceForm({ ...absenceForm, endDate: value })} />
          <Button
            loading={createAbsence.isPending}
            disabled={!absenceForm.staffProfileId || !absenceForm.startDate || !absenceForm.endDate}
            onClick={() => createAbsence.mutate()}
          >
            Registrar
          </Button>
        </div>
        <div className="mt-4 space-y-2">
          {(absencesQuery.data ?? []).length === 0 ? (
            <p className="text-sm text-slate-500 dark:text-slate-400">Sin licencias registradas.</p>
          ) : (absencesQuery.data ?? []).map((a) => (
            <div key={a.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-100 px-3 py-2 text-sm dark:border-slate-800">
              <span className="font-medium text-slate-700 dark:text-slate-200">{a.staffName}</span>
              <span className="text-slate-500 dark:text-slate-400">{a.type} · {a.startDate} → {a.endDate}</span>
              <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-bold text-slate-600 dark:text-slate-300">{a.status}</span>
            </div>
          ))}
        </div>
      </Card>
    </div>
  )
}
