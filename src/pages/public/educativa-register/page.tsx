import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { apiService, getApiError } from '@/lib/api'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Input } from '@/components/ui/input'

export function EducativaPublicRegistrationPage() {
  const { companySlug } = useParams<{ companySlug: string }>()
  const slug = companySlug ?? ''
  const navigate = useNavigate()
  const [form, setForm] = useState({
    firstName: '',
    lastName: '',
    email: '',
    password: '',
    confirm: '',
    dni: '',
    phone: '',
    whatsAppNumber: '',
    dateOfBirth: '',
    country: '',
    province: '',
  })
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  async function submit() {
    setError('')
    if (!slug) return setError('Institución inválida.')
    if (form.password !== form.confirm) return setError('Las contraseñas no coinciden.')
    if (form.password.length < 8) return setError('La contraseña debe tener al menos 8 caracteres.')
    if (!form.firstName.trim() || !form.lastName.trim() || !form.email.trim() || !form.dateOfBirth || !form.country.trim() || !form.province.trim()) {
      return setError('Completá nombre, apellido, email, fecha de nacimiento, país y provincia.')
    }

    setSaving(true)
    try {
      await apiService.post(`/api/public/educativa/${slug}/register`, {
        firstName: form.firstName,
        lastName: form.lastName,
        email: form.email,
        password: form.password,
        dni: form.dni || null,
        phone: form.phone || null,
        whatsAppNumber: form.whatsAppNumber || null,
        dateOfBirth: form.dateOfBirth,
        country: form.country,
        province: form.province,
      })
      navigate('/login', { replace: true, state: { message: 'Registro completado. Ya podés iniciar sesión.' } })
    } catch (err) {
      setError(getApiError(err))
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-10 dark:bg-slate-950">
      <Card className="w-full max-w-2xl p-6">
        <h1 className="text-2xl font-black text-slate-800 dark:text-white">Registro de alumno</h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Completá tus datos para crear tu acceso a la institución.
        </p>

        <div className="mt-5 grid gap-3 sm:grid-cols-2">
          <Input placeholder="Nombre *" value={form.firstName} onChange={(e) => setForm({ ...form, firstName: e.target.value })} />
          <Input placeholder="Apellido *" value={form.lastName} onChange={(e) => setForm({ ...form, lastName: e.target.value })} />
          <Input type="email" placeholder="Email *" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
          <Input placeholder="DNI" value={form.dni} onChange={(e) => setForm({ ...form, dni: e.target.value })} />
          <Input type="password" placeholder="Contraseña *" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
          <Input type="password" placeholder="Repetir contraseña *" value={form.confirm} onChange={(e) => setForm({ ...form, confirm: e.target.value })} />
          <Input type="date" value={form.dateOfBirth} onChange={(e) => setForm({ ...form, dateOfBirth: e.target.value })} />
          <Input placeholder="País *" value={form.country} onChange={(e) => setForm({ ...form, country: e.target.value })} />
          <Input placeholder="Provincia *" value={form.province} onChange={(e) => setForm({ ...form, province: e.target.value })} />
          <Input placeholder="Teléfono" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
          <Input placeholder="WhatsApp" value={form.whatsAppNumber} onChange={(e) => setForm({ ...form, whatsAppNumber: e.target.value })} />
        </div>

        {error && <p className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600 dark:bg-red-950/40">{error}</p>}

        <div className="mt-5 flex items-center justify-between gap-3">
          <Button variant="outline" onClick={() => navigate('/login')}>Ya tengo cuenta</Button>
          <Button loading={saving} onClick={() => void submit()}>Registrarme</Button>
        </div>
      </Card>
    </div>
  )
}
