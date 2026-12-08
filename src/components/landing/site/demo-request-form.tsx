import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { CheckCircle2, Loader2, MessageCircle, Send } from 'lucide-react'
import { CONTACT_EMAIL, whatsappLink } from '@/content/site'
import { verticalList } from '@/content/verticals'

const contactEndpoint = import.meta.env.VITE_CONTACT_ENDPOINT as string | undefined

interface DemoForm {
  name: string
  institution: string
  vertical: string
  email: string
  whatsapp: string
  people: string
  message: string
  consent: boolean
  website: string
}

const initialForm: DemoForm = {
  name: '',
  institution: '',
  vertical: '',
  email: '',
  whatsapp: '',
  people: '',
  message: '',
  consent: false,
  website: '',
}

type DemoErrors = Partial<Record<keyof DemoForm, string>>

export function DemoRequestForm({
  source = 'landing',
  initialVertical,
  compact = false,
  onCancel,
}: {
  source?: string
  initialVertical?: string
  compact?: boolean
  onCancel?: () => void
}) {
  const baseForm = initialVertical ? { ...initialForm, vertical: initialVertical } : initialForm
  const [form, setForm] = useState<DemoForm>(() => baseForm)
  const [errors, setErrors] = useState<DemoErrors>({})
  const [touched, setTouched] = useState<Partial<Record<keyof DemoForm, boolean>>>({})
  const [status, setStatus] = useState<'idle' | 'submitting' | 'sent' | 'whatsapp' | 'error'>('idle')
  const [errorMessage, setErrorMessage] = useState('')
  const whatsappFallback = useRef('')
  const formRef = useRef<HTMLFormElement | null>(null)
  const focusRequestRef = useRef(false)

  useEffect(() => {
    if (!focusRequestRef.current) return
    focusRequestRef.current = false
    const first = (['name', 'institution', 'vertical', 'email', 'whatsapp', 'consent'] as const)
      .find((key) => errors[key])
    if (first) {
      formRef.current?.querySelector<HTMLElement>(`[data-field="${first}"]`)?.focus()
    }
  }, [errors])

  function validateField<K extends keyof DemoForm>(key: K, value: DemoForm[K]): string | undefined {
    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    const digits = typeof value === 'string' ? value.replace(/\D/g, '') : ''

    switch (key) {
      case 'name':
        return String(value).trim().length < 2 ? 'Ingresá tu nombre.' : undefined
      case 'institution':
        return String(value).trim().length < 2 ? 'Ingresá la institución.' : undefined
      case 'vertical':
        return String(value).trim() ? undefined : 'Elegí el tipo de institución.'
      case 'email':
        return emailPattern.test(String(value).trim()) ? undefined : 'Ingresá un email válido.'
      case 'whatsapp':
        return digits.length < 8 ? 'Ingresá un WhatsApp con código de área.' : undefined
      case 'consent':
        return value ? undefined : 'Necesitamos tu aceptación para continuar.'
      case 'website':
        return String(value).trim() ? 'No pudimos validar el formulario.' : undefined
      default:
        return undefined
    }
  }

  function validate(): DemoErrors {
    const next: DemoErrors = {}
    for (const key of ['name', 'institution', 'vertical', 'email', 'whatsapp', 'consent', 'website'] as const) {
      const error = validateField(key, form[key])
      if (error) next[key] = error
    }
    return next
  }

  function markTouched(key: keyof DemoForm) {
    setTouched((current) => ({ ...current, [key]: true }))
    const error = validateField(key, form[key])
    setErrors((current) => ({ ...current, [key]: error }))
  }

  function update<K extends keyof DemoForm>(key: K, value: DemoForm[K]) {
    setForm((current) => ({ ...current, [key]: value }))
    setErrors((current) => ({ ...current, [key]: undefined }))
    if (status === 'error') {
      setStatus('idle')
      setErrorMessage('')
    }
  }

  function buildMessage() {
    return [
      'Hola, quiero solicitar una demo de ClassClick.',
      `Nombre: ${form.name.trim()}`,
      `Institución: ${form.institution.trim()}`,
      `Tipo: ${form.vertical}`,
      `Email: ${form.email.trim()}`,
      `WhatsApp: ${form.whatsapp.trim()}`,
      form.people.trim() ? `Alumnos o socios aproximados: ${form.people.trim()}` : '',
      form.message.trim() ? `Consulta: ${form.message.trim()}` : '',
      `Origen: ${source}`,
    ]
      .filter(Boolean)
      .join('\n')
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (status === 'submitting') return
    setErrorMessage('')

    const next = validate()
    setErrors(next)
    setTouched({
      name: true,
      institution: true,
      vertical: true,
      email: true,
      whatsapp: true,
      consent: true,
      website: true,
    })

    if (Object.keys(next).length > 0) {
      setStatus('idle')
      focusRequestRef.current = true
      return
    }

    const message = buildMessage()

    if (!contactEndpoint) {
      const link = whatsappLink(message)
      whatsappFallback.current = link
      setStatus('whatsapp')
      window.open(link, '_blank', 'noopener,noreferrer')
      return
    }

    setStatus('submitting')
    try {
      const response = await fetch(contactEndpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: form.name.trim(),
          institution: form.institution.trim(),
          vertical: form.vertical,
          email: form.email.trim(),
          whatsapp: form.whatsapp.trim(),
          people: form.people.trim(),
          message: form.message.trim(),
          source,
        }),
      })
      if (!response.ok) throw new Error('No pudimos enviar la solicitud.')
      setStatus('sent')
      setForm(baseForm)
      setErrors({})
      setTouched({})
    } catch (error) {
      setStatus('error')
      setErrorMessage(error instanceof Error ? error.message : 'No pudimos enviar la solicitud.')
    }
  }

  if (status === 'sent' || status === 'whatsapp') {
    return (
      <div className={compact ? 'rounded-[16px] border border-emerald-400/25 bg-emerald-400/[0.06] p-5' : 'rounded-[18px] border border-emerald-400/25 bg-emerald-400/[0.06] p-6 sm:p-8'}>
        <span className="flex h-12 w-12 items-center justify-center rounded-2xl border border-emerald-400/30 bg-emerald-400/10 text-emerald-200">
          <CheckCircle2 className="h-6 w-6" aria-hidden="true" />
        </span>
        <h3 className="mt-4 text-xl font-bold text-white">
          {status === 'sent' ? 'Solicitud enviada' : 'Abrimos WhatsApp con tu solicitud'}
        </h3>
        <p className="mt-2 text-sm leading-6 text-cc-muted">
          {status === 'sent'
            ? 'Recibimos tus datos. El equipo de ClassClick se va a comunicar para coordinar la demo y los próximos pasos.'
            : 'Revisá el mensaje y enviálo para que el equipo reciba tu solicitud. Si la ventana no se abrió, usá el enlace de abajo.'}
        </p>
        {status === 'whatsapp' ? (
          <a
            href={whatsappFallback.current}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-5 inline-flex min-h-11 items-center justify-center gap-2 rounded-[9px] bg-emerald-500 px-5 text-sm font-semibold text-emerald-950 transition hover:bg-emerald-400"
          >
            <MessageCircle className="h-4 w-4" aria-hidden="true" />
            Abrir WhatsApp
          </a>
        ) : null}
        <button
          type="button"
          onClick={() => {
            setStatus('idle')
            setForm(baseForm)
            setErrors({})
            setTouched({})
          }}
          className="mt-4 block text-xs font-semibold text-slate-400 underline underline-offset-2 transition hover:text-white"
        >
          Enviar otra consulta
        </button>
        {onCancel ? (
          <button
            type="button"
            onClick={onCancel}
            className="mt-3 block text-xs font-semibold text-slate-300 underline underline-offset-2 transition hover:text-white"
          >
            Volver al chat
          </button>
        ) : null}
      </div>
    )
  }

  return (
    <form
      ref={formRef}
      noValidate
      onSubmit={handleSubmit}
      className={`rounded-[18px] border border-cc-border bg-cc-card/65 shadow-[0_24px_70px_-48px_rgba(0,0,0,0.9)] ${
        compact ? 'p-4 sm:p-5' : 'p-5 sm:p-7'
      }`}
    >
      <div className="grid gap-4" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))' }}>
        <Field
          id="demo-name"
          label="Tu nombre"
          value={form.name}
          error={touched.name ? errors.name : undefined}
          onChange={(value) => update('name', value)}
          onBlur={() => markTouched('name')}
          autoComplete="name"
          placeholder="Nombre y apellido"
        />
        <Field
          id="demo-institution"
          label="Institución"
          value={form.institution}
          error={touched.institution ? errors.institution : undefined}
          onChange={(value) => update('institution', value)}
          onBlur={() => markTouched('institution')}
          autoComplete="organization"
          placeholder="Nombre de la institución"
        />
        <label className="block min-w-0">
          <span className="mb-1.5 block text-[12px] font-semibold text-slate-200">Tipo de institución</span>
          <select
            id="demo-vertical"
            data-field="vertical"
            value={form.vertical}
            onChange={(event) => update('vertical', event.target.value)}
            onBlur={() => markTouched('vertical')}
            aria-invalid={Boolean(touched.vertical && errors.vertical)}
            aria-describedby={touched.vertical && errors.vertical ? 'demo-vertical-error' : undefined}
            className={`min-h-11 w-full min-w-0 rounded-[9px] border bg-[#06101f] px-3 text-sm text-white outline-none transition focus:ring-2 ${
              touched.vertical && errors.vertical
                ? 'border-red-400 focus:border-red-400 focus:ring-red-400/20'
                : 'border-cc-border focus:border-cc-blue/60 focus:ring-cc-blue/20'
            }`}
          >
            <option value="">Seleccionar...</option>
            {verticalList.map((vertical) => (
              <option key={vertical.slug} value={vertical.shortName}>
                {vertical.shortName}
              </option>
            ))}
            <option value="Otra">Otra / mixta</option>
          </select>
          {touched.vertical && errors.vertical ? (
            <span id="demo-vertical-error" className="mt-1 block break-words text-[11px] font-medium text-red-300">
              {errors.vertical}
            </span>
          ) : null}
        </label>
        <Field
          id="demo-email"
          label="Email"
          type="email"
          value={form.email}
          error={touched.email ? errors.email : undefined}
          onChange={(value) => update('email', value)}
          onBlur={() => markTouched('email')}
          autoComplete="email"
          inputMode="email"
          placeholder="nombre@institucion.com"
        />
        <Field
          id="demo-whatsapp"
          label="WhatsApp"
          type="tel"
          value={form.whatsapp}
          error={touched.whatsapp ? errors.whatsapp : undefined}
          onChange={(value) => update('whatsapp', value)}
          onBlur={() => markTouched('whatsapp')}
          autoComplete="tel"
          inputMode="tel"
          placeholder="+54 9 11 ..."
        />
        <Field
          id="demo-people"
          label="Alumnos o socios (aprox.)"
          type="number"
          value={form.people}
          onChange={(value) => update('people', value)}
          inputMode="numeric"
          min="1"
          placeholder="Ej. 250"
        />
      </div>

      <label className="mt-4 block min-w-0">
        <span className="mb-1.5 block text-[12px] font-semibold text-slate-200">¿Qué querés ordenar primero?</span>
        <textarea
          id="demo-message"
          value={form.message}
          onChange={(event) => update('message', event.target.value)}
          rows={3}
          className="w-full min-w-0 resize-y rounded-[9px] border border-cc-border bg-[#06101f] px-3 py-2.5 text-sm text-white outline-none transition placeholder:text-slate-600 focus:border-cc-blue/60 focus:ring-2 focus:ring-cc-blue/20"
          placeholder="Cuotas, asistencias, documentación, accesos..."
        />
      </label>

      <div className="sr-only" aria-hidden="true">
        <label htmlFor="demo-website">No completar</label>
        <input
          id="demo-website"
          name="website"
          tabIndex={-1}
          autoComplete="off"
          value={form.website}
          onChange={(event) => update('website', event.target.value)}
        />
      </div>

      <label className="mt-4 flex cursor-pointer items-start gap-3 text-[12px] leading-5 text-slate-300">
        <input
          id="demo-consent"
          data-field="consent"
          type="checkbox"
          checked={form.consent}
          onChange={(event) => update('consent', event.target.checked)}
          onBlur={() => markTouched('consent')}
          aria-invalid={Boolean(touched.consent && errors.consent)}
          aria-describedby={touched.consent && errors.consent ? 'demo-consent-error' : undefined}
          className="mt-0.5 h-4 w-4 shrink-0 rounded border-slate-500 accent-cc-blue"
        />
        <span className="min-w-0">
          {'Acepto los '}
          <Link to="/terminos" className="font-semibold text-cc-blue-light underline underline-offset-2 hover:text-white">
            Términos y Condiciones
          </Link>
          {' y la '}
          <Link to="/privacidad" className="font-semibold text-cc-blue-light underline underline-offset-2 hover:text-white">
            Política de Privacidad
          </Link>
          {'.'}
        </span>
      </label>
      {touched.consent && errors.consent ? (
        <p id="demo-consent-error" className="mt-1 break-words text-[11px] font-medium text-red-300">
          {errors.consent}
        </p>
      ) : null}

      {status === 'error' && errorMessage ? (
        <p role="alert" aria-live="polite" className="mt-4 rounded-[9px] border border-red-400/25 bg-red-400/[0.08] px-4 py-3 text-[12px] font-medium text-red-200">
          {errorMessage}
        </p>
      ) : null}

      <button
        type="submit"
        disabled={status === 'submitting'}
        className="mt-5 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-[10px] bg-[linear-gradient(135deg,#0069D9_0%,#00A8FF_100%)] px-6 text-sm font-bold text-white shadow-[0_16px_40px_-18px_rgba(0,140,255,0.8)] transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {status === 'submitting' ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <Send className="h-4 w-4" aria-hidden="true" />}
        {status === 'submitting' ? 'Enviando...' : 'Solicitar demo'}
      </button>
      {onCancel ? (
        <button
          type="button"
          onClick={onCancel}
          className="mt-2 inline-flex min-h-11 w-full items-center justify-center rounded-[10px] border border-cc-border px-6 text-sm font-semibold text-slate-300 transition hover:bg-white/[0.04] hover:text-white"
        >
          Volver al chat
        </button>
      ) : null}
      <p className="mt-3 text-center text-[11px] leading-5 text-slate-400">
        {'Sin tarjeta. También podés escribirnos a '}
        <a href={`mailto:${CONTACT_EMAIL}`} className="font-semibold text-slate-300 underline underline-offset-2 hover:text-white">
          {CONTACT_EMAIL}
        </a>
        {'.'}
      </p>
    </form>
  )
}

function Field({
  id,
  label,
  value,
  onChange,
  onBlur,
  type = 'text',
  error,
  autoComplete,
  inputMode,
  placeholder,
  min,
}: {
  id: string
  label: string
  value: string
  onChange: (value: string) => void
  onBlur?: () => void
  type?: string
  error?: string
  autoComplete?: string
  inputMode?: 'email' | 'tel' | 'numeric'
  placeholder?: string
  min?: string
}) {
  const errorId = `${id}-error`
  return (
    <label className="block min-w-0">
      <span className="mb-1.5 block text-[12px] font-semibold text-slate-200">{label}</span>
      <input
        id={id}
        data-field={id.startsWith('demo-') ? id.slice(5) : undefined}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? errorId : undefined}
        type={type}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        onBlur={onBlur}
        autoComplete={autoComplete}
        inputMode={inputMode}
        placeholder={placeholder}
        min={min}
        className={`min-h-11 w-full min-w-0 rounded-[9px] border bg-[#06101f] px-3 text-sm text-white outline-none transition placeholder:text-slate-600 focus:ring-2 ${
          error ? 'border-red-400 focus:border-red-400 focus:ring-red-400/20' : 'border-cc-border focus:border-cc-blue/60 focus:ring-cc-blue/20'
        }`}
      />
      {error ? (
        <span id={errorId} className="mt-1 block break-words text-[11px] font-medium text-red-300">
          {error}
        </span>
      ) : null}
    </label>
  )
}
