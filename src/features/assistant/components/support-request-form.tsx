import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { SUPPORT_CATEGORY_OPTIONS } from '../assistant-labels'

interface SupportRequestFormProps {
  defaultSummary: string
  loading?: boolean
  onSubmit: (payload: { category: string; summary: string; description?: string | null }) => Promise<boolean>
  onCancel: () => void
}

export function SupportRequestForm({ defaultSummary, loading, onSubmit, onCancel }: SupportRequestFormProps) {
  const [category, setCategory] = useState('technical')
  const [summary, setSummary] = useState(defaultSummary.slice(0, 180))
  const [description, setDescription] = useState('')
  const [confirmed, setConfirmed] = useState(false)
  const [validationError, setValidationError] = useState('')

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault()
    if (!category || !summary.trim()) {
      setValidationError('Elegí una categoría y escribí un resumen.')
      return
    }
    if (!confirmed) {
      setValidationError('Confirmá que querés enviar la solicitud al equipo de soporte.')
      return
    }
    setValidationError('')
    const created = await onSubmit({
      category,
      summary: summary.trim(),
      description: description.trim() || null,
    })
    if (!created) setValidationError('No se pudo crear la solicitud. Revisá el mensaje de error e intentá nuevamente.')
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-3 rounded-2xl border border-amber-200 bg-amber-50/80 p-3.5 dark:border-amber-900/60 dark:bg-amber-950/20">
      <div>
        <p className="text-sm font-bold text-amber-900 dark:text-amber-200">Derivar a soporte humano</p>
        <p className="mt-0.5 text-xs leading-relaxed text-amber-800/80 dark:text-amber-300/80">
          Clicky enviará el caso al equipo de ClassClick. La conversación quedará en pausa hasta que lo revisen.
        </p>
      </div>

      <label className="block">
        <span className="mb-1 block text-xs font-bold text-amber-900 dark:text-amber-200">Categoría</span>
        <Select value={category} onChange={(event) => setCategory(event.target.value)}>
          {SUPPORT_CATEGORY_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>{option.label}</option>
          ))}
        </Select>
      </label>

      <label className="block">
        <span className="mb-1 block text-xs font-bold text-amber-900 dark:text-amber-200">Resumen</span>
        <Input
          value={summary}
          maxLength={180}
          onChange={(event) => setSummary(event.target.value)}
          placeholder="Contá brevemente qué necesitás"
          className="bg-white dark:bg-slate-900"
        />
      </label>

      <label className="block">
        <span className="mb-1 block text-xs font-bold text-amber-900 dark:text-amber-200">Detalle (opcional)</span>
        <Textarea
          value={description}
          maxLength={4000}
          rows={3}
          onChange={(event) => setDescription(event.target.value)}
          placeholder="Agregá datos útiles para el equipo de soporte"
          className="bg-white dark:bg-slate-900"
        />
      </label>

      <label className="flex items-start gap-2 text-xs leading-relaxed text-amber-900 dark:text-amber-200">
        <input
          type="checkbox"
          checked={confirmed}
          onChange={(event) => setConfirmed(event.target.checked)}
          className="mt-0.5 h-4 w-4 rounded border-amber-300 text-amber-600 focus:ring-amber-500"
        />
        <span>Confirmo que quiero enviar esta solicitud y compartir el contexto de esta conversación con soporte.</span>
      </label>

      {validationError && <p className="text-xs font-semibold text-red-600 dark:text-red-400">{validationError}</p>}

      <div className="flex flex-wrap gap-2">
        <Button type="submit" size="sm" loading={loading} className="bg-amber-600 text-white hover:bg-amber-500">
          Enviar a soporte
        </Button>
        <Button type="button" size="sm" variant="outline" onClick={onCancel} disabled={loading}>
          Cancelar
        </Button>
      </div>
    </form>
  )
}
