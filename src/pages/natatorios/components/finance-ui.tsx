// oxlint-disable react/only-export-components
import { useEffect, useId, useRef, type ReactNode } from 'react'
import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'
import type {
  NatatoriosAuditEntry,
  NatatoriosChargeStatus,
  NatatoriosContractStatus,
  NatatoriosDebtPolicy,
  NatatoriosDiscountSource,
  NatatoriosDiscountType,
  NatatoriosEnrollmentStatus,
  NatatoriosMemberStatus,
  NatatoriosPaymentMethod,
  NatatoriosPaymentStatus,
  NatatoriosCreditTransactionType,
} from '@/types/natatorios'

export function money(value?: number | null, currency = 'ARS') {
  if (value == null || Number.isNaN(value)) return '-'
  return new Intl.NumberFormat('es-AR', {
    style: 'currency',
    currency,
    maximumFractionDigits: 2,
  }).format(value)
}

export function shortDate(value?: string | null) {
  if (!value) return '-'
  const date = new Date(value.length <= 10 ? `${value}T00:00:00` : value)
  if (Number.isNaN(date.getTime())) return '-'
  return new Intl.DateTimeFormat('es-AR', { dateStyle: 'short' }).format(date)
}

export function dateTime(value?: string | null) {
  if (!value) return '-'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '-'
  return new Intl.DateTimeFormat('es-AR', { dateStyle: 'short', timeStyle: 'short' }).format(date)
}

export function monthLabel(year: number, month: number) {
  return new Intl.DateTimeFormat('es-AR', { month: 'long', year: 'numeric' }).format(
    new Date(year, month - 1, 1),
  )
}

export const memberStatusLabel: Record<NatatoriosMemberStatus, string> = {
  Active: 'Activo',
  Inactive: 'Inactivo',
  Suspended: 'Suspendido',
}

export const enrollmentStatusLabel: Record<NatatoriosEnrollmentStatus, string> = {
  Active: 'Activa',
  Cancelled: 'Cancelada',
  Completed: 'Finalizada',
}

export const contractStatusLabel: Record<NatatoriosContractStatus, string> = {
  Active: 'Activa',
  Suspended: 'Suspendida',
  Cancelled: 'Cancelada',
  Finished: 'Finalizada',
}

export const chargeStatusLabel: Record<NatatoriosChargeStatus, string> = {
  Pending: 'Pendiente',
  PartiallyPaid: 'Parcialmente pagada',
  Paid: 'Pagada',
  Overdue: 'Vencida',
  Cancelled: 'Cancelada',
}

export const paymentStatusLabel: Record<NatatoriosPaymentStatus, string> = {
  Pending: 'Pendiente',
  Approved: 'Aprobado',
  Rejected: 'Rechazado',
  Cancelled: 'Cancelado',
  Refunded: 'Devuelto',
  Voided: 'Anulado',
  ChargedBack: 'Contracargo',
}

export const paymentMethodLabel: Record<NatatoriosPaymentMethod, string> = {
  Cash: 'Efectivo',
  Transfer: 'Transferencia',
  MercadoPago: 'Mercado Pago',
  CreditBalance: 'Saldo a favor',
  Other: 'Otro',
}

export const discountSourceLabel: Record<NatatoriosDiscountSource, string> = {
  None: 'Sin descuento',
  Individual: 'Individual',
  Family: 'Familiar',
}

export const discountTypeLabel: Record<NatatoriosDiscountType, string> = {
  Percentage: 'Porcentaje',
  FixedAmount: 'Importe fijo',
}

export const debtPolicyLabel: Record<NatatoriosDebtPolicy, string> = {
  None: 'Sin política',
  Warn: 'Advertir',
  Block: 'Bloquear',
}

export const creditTypeLabel: Record<NatatoriosCreditTransactionType, string> = {
  ManualCredit: 'Crédito manual',
  Overpayment: 'Sobre pago',
  AppliedToCharge: 'Aplicado a cuota',
  Refund: 'Devolución',
  Adjustment: 'Ajuste',
}

type BadgeVariant = 'success' | 'warning' | 'danger' | 'info' | 'default' | 'violet'

function toneForStatus(status: string): BadgeVariant {
  if (['Active', 'Approved', 'Paid', 'Scheduled'].includes(status)) return 'success'
  if (['Pending', 'PartiallyPaid', 'Warn', 'Suspended'].includes(status)) return 'warning'
  if (['Overdue', 'Rejected', 'Cancelled', 'ChargedBack', 'Block'].includes(status)) return 'danger'
  if (['Refunded', 'Voided', 'Finished', 'Completed'].includes(status)) return 'default'
  return 'info'
}

export function StatusBadge({ status, label }: { status: string; label?: string }) {
  return <Badge variant={toneForStatus(status)}>{label ?? status}</Badge>
}

export function NatatoriosKpiCard({
  icon,
  value,
  label,
  hint,
  tone = 'blue',
}: {
  icon: ReactNode
  value: ReactNode
  label: string
  hint?: string
  tone?: 'blue' | 'green' | 'amber' | 'rose' | 'violet' | 'cyan'
}) {
  const tones = {
    blue: 'bg-blue-100 text-blue-600 dark:bg-blue-500/15 dark:text-blue-400',
    green: 'bg-emerald-100 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-400',
    amber: 'bg-amber-100 text-amber-600 dark:bg-amber-500/15 dark:text-amber-400',
    rose: 'bg-rose-100 text-rose-600 dark:bg-rose-500/15 dark:text-rose-400',
    violet: 'bg-violet-100 text-violet-600 dark:bg-violet-500/15 dark:text-violet-400',
    cyan: 'bg-cyan-100 text-cyan-600 dark:bg-cyan-500/15 dark:text-cyan-400',
  }

  return (
    <div className="flex items-center gap-2.5 rounded-xl border border-slate-200 bg-white p-3 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:gap-3 sm:p-4">
      <div className={cn('flex h-9 w-9 shrink-0 items-center justify-center rounded-full sm:h-10 sm:w-10', tones[tone])}>
        {icon}
      </div>
      <div className="min-w-0 flex-1">
        <p className="truncate text-[15px] font-bold leading-tight text-slate-900 tabular-nums dark:text-white sm:text-lg lg:text-2xl">
          {value}
        </p>
        <p className="text-[11px] font-medium leading-tight text-slate-500 dark:text-slate-400 sm:text-xs">
          {label}
        </p>
        {hint && (
          <p className="mt-0.5 text-[11px] font-semibold leading-tight text-cyan-600 dark:text-cyan-400">
            {hint}
          </p>
        )}
      </div>
    </div>
  )
}

export function FormError({ message }: { message?: string | null }) {
  if (!message) return null
  return (
    <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700 dark:border-rose-900 dark:bg-rose-950/30 dark:text-rose-300">
      {message}
    </div>
  )
}

export function FieldLabel({ children, required }: { children: ReactNode; required?: boolean }) {
  const labelId = useId()
  const labelRef = useRef<HTMLLabelElement>(null)

  // Asocia el texto visible con el control inmediato del mismo bloque.
  // Evita depender de ids manuales en cada formulario y mantiene los
  // lectores de pantalla alineados con la etiqueta que ve el usuario.
  useEffect(() => {
    const container = labelRef.current?.parentElement
    const control = container?.querySelector<HTMLElement>(
      'input:not([type="hidden"]), select, textarea, button[aria-haspopup]',
    )
    if (!control) return
    if (!control.getAttribute('aria-label') && !control.getAttribute('aria-labelledby')) {
      control.setAttribute('aria-labelledby', labelId)
    }
  })

  return (
    <label ref={labelRef} id={labelId} className="mb-1.5 block text-xs font-semibold text-slate-600 dark:text-slate-300">
      {children}
      {required && <span className="ml-0.5 text-rose-500">*</span>}
    </label>
  )
}

export function SectionTabs<T extends string>({
  value,
  onChange,
  tabs,
}: {
  value: T
  onChange: (value: T) => void
  tabs: { value: T; label: string; count?: number }[]
}) {
  const containerRef = useRef<HTMLDivElement>(null)

  // Mantiene visible la pestaña activa cuando se navega desde la barra inferior
  // o un enlace profundo en pantallas angostas.
  useEffect(() => {
    const active = containerRef.current?.querySelector<HTMLElement>('[data-active="true"]')
    active?.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'smooth' })
  }, [value])

  return (
    <div
      ref={containerRef}
      role="tablist"
      className="scrollbar-hide flex gap-1 overflow-x-auto overscroll-x-contain rounded-xl border border-slate-200 bg-slate-50 p-1 dark:border-slate-800 dark:bg-slate-900/60"
    >
      {tabs.map((tab) => (
        <button
          key={tab.value}
          type="button"
          role="tab"
          aria-selected={value === tab.value}
          data-active={value === tab.value}
          onClick={() => onChange(tab.value)}
          className={cn(
            'shrink-0 whitespace-nowrap rounded-lg px-3.5 py-2 text-xs font-semibold transition',
            'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3478FF]/50 focus-visible:ring-offset-1 dark:focus-visible:ring-offset-slate-900',
            value === tab.value
              ? 'bg-white text-[#3478FF] shadow-sm dark:bg-slate-800 dark:text-[#3B9EFF]'
              : 'text-slate-500 hover:bg-white/60 hover:text-slate-800 dark:text-slate-400 dark:hover:bg-slate-800/60 dark:hover:text-slate-200',
          )}
        >
          {tab.label}
          {tab.count != null && (
            <span className="ml-1.5 rounded-full bg-slate-200 px-1.5 py-0.5 text-[10px] text-slate-600 dark:bg-slate-700 dark:text-slate-300">
              {tab.count}
            </span>
          )}
        </button>
      ))}
    </div>
  )
}

export function HistoryList({ entries }: { entries: NatatoriosAuditEntry[] }) {
  if (entries.length === 0) {
    return <p className="py-8 text-center text-sm text-slate-400">Sin movimientos registrados.</p>
  }

  return (
    <div className="divide-y divide-slate-100 dark:divide-slate-800">
      {entries.map((entry) => (
        <div key={entry.id} className="flex flex-col gap-1 py-3 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0">
            <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">{entry.action}</p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {entry.reason || entry.newValuesJson || 'Sin detalle adicional'}
            </p>
          </div>
          <div className="shrink-0 text-left text-[11px] text-slate-400 sm:text-right">
            <p>{dateTime(entry.createdAtUtc)}</p>
            {entry.actorUserName && <p>{entry.actorUserName}</p>}
          </div>
        </div>
      ))}
    </div>
  )
}
