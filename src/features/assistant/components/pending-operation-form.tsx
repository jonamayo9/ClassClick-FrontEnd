import { useEffect, useMemo, useState } from 'react'
import { AlertCircle, CheckCircle2, Loader2, Lock, ShieldCheck, X } from 'lucide-react'
import type { AssistantPendingOperation } from '@/types/assistant'
import { cn } from '@/lib/utils'

interface PendingOperationFormProps {
  operation: AssistantPendingOperation
  busy: boolean
  onSave: (fields: Record<string, string>) => Promise<Record<string, string>>
  onConfirm: (fields: Record<string, string>, password?: string) => Promise<boolean>
  onCancel: () => Promise<void>
}

function initialValues(operation: AssistantPendingOperation) {
  const values: Record<string, string> = {}
  for (const field of operation.fields) {
    if (!field.secure) values[field.key] = field.value ?? ''
  }
  return values
}

export function PendingOperationForm({
  operation,
  busy,
  onSave,
  onConfirm,
  onCancel,
}: PendingOperationFormProps) {
  const [values, setValues] = useState<Record<string, string>>(() => initialValues(operation))
  const [password, setPassword] = useState('')
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [localError, setLocalError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    setValues(initialValues(operation))
    setPassword('')
    setErrors({})
    setLocalError(null)
  }, [operation])

  const expired = operation.status === 'expired' || operation.status === 'cancelled'
  const canExecute = operation.canExecute !== false
  const canConfirm = !expired && operation.status === 'review' && canExecute
  const disabled = busy || saving

  const expiry = useMemo(() => {
    try {
      return new Date(operation.expiresAtUtc).toLocaleTimeString('es-AR', {
        hour: '2-digit',
        minute: '2-digit',
      })
    } catch {
      return ''
    }
  }, [operation.expiresAtUtc])

  function update(key: string, value: string) {
    setValues((previous) => ({ ...previous, [key]: value }))
    setErrors((previous) => {
      if (!previous[key]) return previous
      const next = { ...previous }
      delete next[key]
      return next
    })
  }

  function validate() {
    const next: Record<string, string> = {}
    for (const field of operation.fields) {
      if (field.secure) continue
      const value = (values[field.key] ?? '').trim()
      if (field.required && !value) {
        next[field.key] = 'Obligatorio'
        continue
      }
      if (field.type === 'email' && value && !/^[^@\s]+@[^@\s]+\.[a-zA-Z]{2,}$/.test(value)) {
        next[field.key] = 'Email inválido'
      }
      if (field.type === 'select' && field.required && field.options && !field.options.includes(value)) {
        next[field.key] = 'Elegí una opción'
      }
    }

    if (operation.requiresPassword) {
      if (!password) next.__password = 'La contraseña es obligatoria'
      else if (password.length < 4) next.__password = 'Mínimo 4 caracteres'
    }

    setErrors(next)
    return Object.keys(next).length === 0
  }

  async function handleSave() {
    setLocalError(null)
    setSaving(true)
    try {
      const serverErrors = await onSave(values)
      setErrors(serverErrors ?? {})
      if (serverErrors && Object.keys(serverErrors).length > 0) {
        setLocalError('Revisá los campos marcados.')
      }
    } finally {
      setSaving(false)
    }
  }

  async function handleConfirm() {
    setLocalError(null)
    if (!validate()) {
      setLocalError('Revisá los campos marcados antes de confirmar.')
      return
    }

    setSaving(true)
    try {
      const ok = await onConfirm(values, operation.requiresPassword ? password : undefined)
      if (!ok) setLocalError('No se pudo confirmar la operación. Revisá el aviso.')
    } finally {
      setSaving(false)
    }
  }

  if (expired) {
    return (
      <div className="rounded-2xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/25 dark:text-amber-200">
        <div className="flex items-center gap-2 font-bold">
          <AlertCircle className="h-4 w-4" />
          {operation.status === 'expired' ? 'La operación expiró' : 'La operación fue cancelada'}
        </div>
        <p className="mt-1 leading-relaxed">
          Por seguridad, este borrador ya no admite cambios ni ejecución. Podés pedir la operación de nuevo.
        </p>
      </div>
    )
  }

  return (
    <section
      aria-label={`Formulario de ${operation.title}`}
      className="rounded-2xl border border-[#DCE6F5] bg-[#F8FAFE] p-3 dark:border-slate-700 dark:bg-slate-800/60"
    >
      <header className="flex items-start gap-2">
        <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#1762FF]/10 text-[#1762FF] dark:bg-blue-500/15 dark:text-blue-300">
          <ShieldCheck className="h-4 w-4" />
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-bold text-[#0B1730] dark:text-slate-100">{operation.title}</p>
          <p className="text-[11px] text-[#7185A5] dark:text-slate-400">
            Revisá y editá los datos. Nada se ejecuta sin tu confirmación.
            {expiry ? ` Borrador válido hasta las ${expiry}.` : ''}
          </p>
        </div>
        <button
          type="button"
          onClick={() => void onCancel()}
          disabled={disabled}
          aria-label="Cancelar operación"
          className="rounded-lg p-1.5 text-[#7185A5] transition hover:bg-white disabled:opacity-40 dark:hover:bg-slate-700"
        >
          <X className="h-4 w-4" />
        </button>
      </header>

      <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
        {operation.fields.map((field) => {
          if (field.secure) {
            return (
              <label key={field.key} className="block">
                <span className="mb-1 block text-[10px] font-bold uppercase tracking-wide text-[#7185A5] dark:text-slate-400">
                  {field.label}
                </span>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-[#7185A5]" />
                  <input
                    type="password"
                    value={password}
                    autoComplete="new-password"
                    onChange={(event) => setPassword(event.target.value)}
                    disabled={disabled}
                    aria-invalid={Boolean(errors.__password)}
                    placeholder="Mínimo 4 caracteres"
                    className={cn(
                      'w-full rounded-xl border bg-white py-2 pl-8 pr-2 text-sm text-[#0B1730] outline-none focus:ring-2 focus:ring-[#1762FF]/20 dark:bg-slate-900 dark:text-white',
                      errors.__password
                        ? 'border-red-400'
                        : 'border-[#DCE6F5] focus:border-[#1762FF] dark:border-slate-700',
                    )}
                  />
                </div>
                {field.hint && (
                  <span className="mt-1 block text-[10px] text-[#7185A5] dark:text-slate-500">{field.hint}</span>
                )}
                {errors.__password && (
                  <span className="mt-1 block text-[10px] font-bold text-red-600 dark:text-red-400">
                    {errors.__password}
                  </span>
                )}
              </label>
            )
          }

          return (
            <label key={field.key} className="block">
              <span className="mb-1 block text-[10px] font-bold uppercase tracking-wide text-[#7185A5] dark:text-slate-400">
                {field.label}
                {field.required ? ' *' : ''}
              </span>
              {field.type === 'select' ? (
                <select
                  value={values[field.key] ?? ''}
                  onChange={(event) => update(field.key, event.target.value)}
                  disabled={disabled}
                  aria-invalid={Boolean(errors[field.key])}
                  className={cn(
                    'w-full rounded-xl border bg-white px-2.5 py-2 text-sm text-[#0B1730] outline-none focus:ring-2 focus:ring-[#1762FF]/20 dark:bg-slate-900 dark:text-white',
                    errors[field.key]
                      ? 'border-red-400'
                      : 'border-[#DCE6F5] focus:border-[#1762FF] dark:border-slate-700',
                  )}
                >
                  <option value="">Elegí…</option>
                  {(field.options ?? []).map((option) => (
                    <option key={option} value={option}>
                      {option}
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  type={field.type === 'email' ? 'email' : 'text'}
                  value={values[field.key] ?? ''}
                  onChange={(event) => update(field.key, event.target.value)}
                  disabled={disabled}
                  aria-invalid={Boolean(errors[field.key])}
                  className={cn(
                    'w-full rounded-xl border bg-white px-2.5 py-2 text-sm text-[#0B1730] outline-none focus:ring-2 focus:ring-[#1762FF]/20 dark:bg-slate-900 dark:text-white',
                    errors[field.key]
                      ? 'border-red-400'
                      : 'border-[#DCE6F5] focus:border-[#1762FF] dark:border-slate-700',
                  )}
                />
              )}
              {field.hint && !field.secure && (
                <span className="mt-1 block text-[10px] text-[#7185A5] dark:text-slate-500">{field.hint}</span>
              )}
              {errors[field.key] && (
                <span className="mt-1 block text-[10px] font-bold text-red-600 dark:text-red-400">
                  {errors[field.key]}
                </span>
              )}
            </label>
          )
        })}
      </div>

      {localError && (
        <p className="mt-2 flex items-start gap-1.5 text-[11px] font-semibold text-red-600 dark:text-red-400">
          <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          {localError}
        </p>
      )}

      <div className="mt-3 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => void handleConfirm()}
          disabled={disabled || !canConfirm}
          title={
            !canExecute
              ? 'La ejecución de esta operación está deshabilitada hasta validar las reglas financieras'
              : !canConfirm
                ? 'Completá y guardá los datos antes de confirmar'
                : undefined
          }
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#1762FF] px-3 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-[#0750EA] disabled:cursor-not-allowed disabled:opacity-40"
        >
          {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <CheckCircle2 className="h-3.5 w-3.5" />}
          Confirmar
        </button>
        <button
          type="button"
          onClick={() => void handleSave()}
          disabled={disabled}
          className="rounded-xl border border-[#DCE6F5] bg-white px-3 py-2 text-xs font-bold text-[#0B1730] transition hover:bg-[#F0F5FF] disabled:opacity-40 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
        >
          Guardar cambios
        </button>
        <button
          type="button"
          onClick={() => void onCancel()}
          disabled={disabled}
          className="rounded-xl px-3 py-2 text-xs font-bold text-[#7185A5] transition hover:text-[#0B1730] disabled:opacity-40 dark:hover:text-white"
        >
          Cancelar
        </button>
      </div>

      {operation.status === 'collecting' && (
        <p className="mt-2 text-[10px] text-[#7185A5] dark:text-slate-400">
          Podés completar los datos acá o seguir escribiéndolos en el chat. Guardá los cambios para habilitar la confirmación.
        </p>
      )}

      {!canExecute && (
        <p className="mt-2 rounded-lg bg-amber-50 px-2 py-1.5 text-[10px] leading-relaxed text-amber-800 dark:bg-amber-950/25 dark:text-amber-200">
          La operación queda preparada y revisada. La ejecución de pagos permanece deshabilitada hasta validar las reglas financieras de la institución.
        </p>
      )}
    </section>
  )
}
