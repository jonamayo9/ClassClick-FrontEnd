// oxlint-disable react/only-export-components
import type { NatatoriosPaymentMethod } from '@/types/natatorios'
import { Input } from '@/components/ui/input'
import { Select } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { FieldLabel, FormError, money } from './finance-ui'

export interface PaymentDraft {
  amount: string
  method: NatatoriosPaymentMethod
  reference: string
  notes: string
  proofUrl: string
}

export const EMPTY_PAYMENT_DRAFT: PaymentDraft = {
  amount: '',
  method: 'Cash',
  reference: '',
  notes: '',
  proofUrl: '',
}

export const MANUAL_PAYMENT_METHODS: { value: NatatoriosPaymentMethod; label: string }[] = [
  { value: 'Cash', label: 'Efectivo' },
  { value: 'Transfer', label: 'Transferencia' },
  { value: 'Other', label: 'Otro' },
]

export interface PaymentValidationContext {
  hasMember: boolean
  chargeIds: string[]
  total: number
  canManageCredits: boolean
  requireProofUrl?: boolean
}

/**
 * Validaciones compartidas por el registro de pagos desde Cuotas y desde Pagos.
 * El backend conserva la validación definitiva de saldos, sobrepagos y permisos.
 */
export function validatePaymentDraft(
  draft: PaymentDraft,
  context: PaymentValidationContext,
): string | null {
  if (!context.hasMember) return 'Seleccioná un socio.'
  if (context.chargeIds.length === 0) return 'Seleccioná al menos una cuota.'

  const amount = Number(draft.amount)
  if (!Number.isFinite(amount) || amount <= 0) return 'Ingresá un importe válido.'

  if (draft.method === 'MercadoPago' || draft.method === 'CreditBalance') {
    return 'Para Mercado Pago usá el botón de preferencia. El saldo a favor se aplica desde Saldos.'
  }

  if (amount > context.total + 0.009 && !context.canManageCredits) {
    return 'El importe supera el total seleccionado. Para generar saldo a favor necesitás permiso para administrar créditos.'
  }

  if (context.requireProofUrl && !draft.proofUrl.trim()) {
    return 'Ingresá la URL del comprobante.'
  }

  return null
}

interface PaymentFormFieldsProps {
  draft: PaymentDraft
  onChange: (next: PaymentDraft) => void
  error?: string
  total: number
  summary?: string
  showProofUrl?: boolean
  disabled?: boolean
  currency?: string
}

export function PaymentFormFields({
  draft,
  onChange,
  error,
  total,
  summary,
  showProofUrl = true,
  disabled = false,
  currency = 'ARS',
}: PaymentFormFieldsProps) {
  const patch = (next: Partial<PaymentDraft>) => onChange({ ...draft, ...next })

  return (
    <div className="space-y-3">
      {error && <FormError message={error} />}

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div>
          <FieldLabel required>Importe</FieldLabel>
          <Input
            type="number"
            min="0"
            step="0.01"
            value={draft.amount}
            disabled={disabled}
            onChange={(event) => patch({ amount: event.target.value })}
          />
        </div>
        <div>
          <FieldLabel>Método</FieldLabel>
          <Select
            value={draft.method}
            disabled={disabled}
            onChange={(event) => patch({ method: event.target.value as NatatoriosPaymentMethod })}
          >
            {MANUAL_PAYMENT_METHODS.map((method) => (
              <option key={method.value} value={method.value}>{method.label}</option>
            ))}
          </Select>
        </div>
        <div>
          <FieldLabel>Referencia</FieldLabel>
          <Input
            value={draft.reference}
            disabled={disabled}
            onChange={(event) => patch({ reference: event.target.value })}
            placeholder="Nro. de operación, recibo o transferencia"
          />
        </div>
        {showProofUrl && (
          <div>
            <FieldLabel>Comprobante (URL)</FieldLabel>
            <Input
              value={draft.proofUrl}
              disabled={disabled}
              onChange={(event) => patch({ proofUrl: event.target.value })}
              placeholder="https://..."
            />
          </div>
        )}
      </div>

      <div>
        <FieldLabel>Observaciones</FieldLabel>
        <Textarea
          rows={2}
          value={draft.notes}
          disabled={disabled}
          onChange={(event) => patch({ notes: event.target.value })}
        />
      </div>

      <p className="text-xs text-slate-500 dark:text-slate-400">
        Total seleccionado: {money(total, currency)}.
        {' '}{summary ?? 'El backend valida saldo, sobrepagos, idempotencia y permisos.'}
      </p>
    </div>
  )
}
