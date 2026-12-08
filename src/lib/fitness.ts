import type {
  FitnessCalendarExceptionType,
  FitnessCancellationRequestStatus,
  FitnessChargeAdjustmentType,
  FitnessChargeAuditType,
  FitnessChargeStatus,
  FitnessDiscountSource,
  FitnessInstructorAbsenceStatus,
  FitnessLateFeeFrequency,
  FitnessLateFeePolicyMode,
  FitnessMembershipAuditType,
  FitnessMembershipStatus,
  FitnessPaymentAuditType,
  FitnessPaymentMethod,
  FitnessPaymentOrigin,
  FitnessPaymentProofStatus,
  FitnessPaymentReversalStatus,
  FitnessPaymentReversalType,
  FitnessPaymentStatus,
  FitnessPlanChangeBillingPolicy,
  FitnessSuspensionDiscountStatus,
  FitnessWaitlistStatus,
} from '@/types/fitness'

export type BadgeVariant = 'success' | 'warning' | 'danger' | 'info' | 'default' | 'violet'

export const FITNESS_DAYS = [
  { value: 'Monday', label: 'Lunes' },
  { value: 'Tuesday', label: 'Martes' },
  { value: 'Wednesday', label: 'Miércoles' },
  { value: 'Thursday', label: 'Jueves' },
  { value: 'Friday', label: 'Viernes' },
  { value: 'Saturday', label: 'Sábado' },
  { value: 'Sunday', label: 'Domingo' },
]

const DAY_LABELS: Record<string, string> = Object.fromEntries(
  FITNESS_DAYS.map((day) => [day.value, day.label]),
)

export function dayLabel(day?: string | null) {
  if (!day) return ''
  return DAY_LABELS[day] ?? day
}

export function timeLabel(value?: string | null) {
  if (!value) return ''
  return value.slice(0, 5)
}

export function scheduleTimeLabel(startTime?: string | null, endTime?: string | null) {
  return `${timeLabel(startTime)} - ${timeLabel(endTime)}`
}

export function localDateLabel(value?: string | null) {
  if (!value) return ''
  const [year, month, day] = value.slice(0, 10).split('-').map(Number)
  if (!year || !month || !day) return value
  return new Date(year, month - 1, day).toLocaleDateString('es-AR')
}

export function dateTimeLabel(value?: string | null) {
  if (!value) return ''
  return new Date(value).toLocaleString('es-AR')
}

export function todayIsoDate() {
  const now = new Date()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  return `${now.getFullYear()}-${month}-${day}`
}

export function firstDayOfMonthIso(date = new Date()) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-01`
}

export function lastDayOfMonthIso(date = new Date()) {
  const last = new Date(date.getFullYear(), date.getMonth() + 1, 0)
  return `${last.getFullYear()}-${String(last.getMonth() + 1).padStart(2, '0')}-${String(last.getDate()).padStart(2, '0')}`
}

export function exceptionTypeLabel(type: FitnessCalendarExceptionType) {
  switch (type) {
    case 'Closed': return 'Cerrado'
    case 'SpecialHours': return 'Horario especial'
    case 'CancelledClass': return 'Clase cancelada'
  }
}

export function exceptionTypeVariant(type: FitnessCalendarExceptionType): BadgeVariant {
  switch (type) {
    case 'Closed': return 'danger'
    case 'SpecialHours': return 'warning'
    case 'CancelledClass': return 'info'
  }
}

export function absenceStatusLabel(status: FitnessInstructorAbsenceStatus) {
  switch (status) {
    case 'PendingReplacement': return 'Pendiente de reemplazo'
    case 'Replaced': return 'Reemplazada'
    case 'Cancelled': return 'Clase cancelada'
  }
}

export function absenceStatusVariant(status: FitnessInstructorAbsenceStatus): BadgeVariant {
  switch (status) {
    case 'PendingReplacement': return 'warning'
    case 'Replaced': return 'success'
    case 'Cancelled': return 'danger'
  }
}

export function waitlistStatusLabel(status: FitnessWaitlistStatus) {
  switch (status) {
    case 'Waiting': return 'Esperando'
    case 'Notified': return 'Notificado'
    case 'Assigned': return 'Asignado'
    case 'Cancelled': return 'Cancelado'
    case 'Expired': return 'Expirado'
    case 'Declined': return 'Rechazado'
  }
}

export function waitlistStatusVariant(status: FitnessWaitlistStatus): BadgeVariant {
  switch (status) {
    case 'Waiting': return 'info'
    case 'Notified': return 'warning'
    case 'Assigned': return 'success'
    case 'Cancelled': return 'default'
    case 'Expired': return 'default'
    case 'Declined': return 'danger'
  }
}

export function membershipStatusLabel(status: FitnessMembershipStatus | string) {
  switch (status) {
    case 'Active': return 'Activa'
    case 'Suspended': return 'Suspendida'
    case 'CancellationRequested': return 'Cancelación solicitada'
    case 'Cancelled': return 'Cancelada'
    case 'Expired': return 'Vencida'
    case 'Converted': return 'Convertida'
    case 'Unified': return 'Unificada'
    default: return status
  }
}

export function membershipStatusVariant(status: FitnessMembershipStatus | string): BadgeVariant {
  switch (status) {
    case 'Active': return 'success'
    case 'Suspended': return 'warning'
    case 'CancellationRequested': return 'warning'
    case 'Cancelled': return 'default'
    case 'Expired': return 'default'
    case 'Converted': return 'info'
    case 'Unified': return 'violet'
    default: return 'default'
  }
}

export function cancellationStatusLabel(status: FitnessCancellationRequestStatus) {
  switch (status) {
    case 'Pending': return 'Pendiente'
    case 'Approved': return 'Aprobada'
    case 'Rejected': return 'Rechazada'
  }
}

export function cancellationStatusVariant(status: FitnessCancellationRequestStatus): BadgeVariant {
  switch (status) {
    case 'Pending': return 'warning'
    case 'Approved': return 'success'
    case 'Rejected': return 'danger'
  }
}

export function auditTypeLabel(type: FitnessMembershipAuditType) {
  switch (type) {
    case 'MemberCreated': return 'Socio creado'
    case 'MemberUpdated': return 'Socio actualizado'
    case 'MemberActivated': return 'Socio activado'
    case 'MemberDeactivated': return 'Socio desactivado'
    case 'MembershipCreated': return 'Membres?a creada'
    case 'PlanChanged': return 'Cambio de plan'
    case 'MembershipsUnified': return 'Unificación'
    case 'ScheduleAssigned': return 'Horario asignado'
    case 'ScheduleChanged': return 'Horario cambiado'
    case 'ScheduleReleased': return 'Horario liberado'
    case 'SuspensionCreated': return 'Suspensión'
    case 'SuspensionEnded': return 'Fin de suspensión'
    case 'CancellationRequested': return 'Cancelación solicitada'
    case 'CancellationApproved': return 'Cancelación aprobada'
    case 'CancellationRejected': return 'Cancelación rechazada'
    case 'CancellationApplied': return 'Cancelación efectiva'
    case 'MembershipExpired': return 'Membres?a vencida'
    case 'CapacityOverrideUsed': return 'Sobrecupo utilizado'
    case 'WaitlistAdded': return 'Alta en espera'
    case 'WaitlistAssigned': return 'Asignación desde espera'
    case 'WaitlistRemoved': return 'Retiro de espera'
    case 'StatusChanged': return 'Cambio de estado'
    case 'CapacityOverrideAuthorized': return 'Sobrecupo autorizado'
  }
}

export function billingPolicyLabel(policy: FitnessPlanChangeBillingPolicy) {
  switch (policy) {
    case 'FullCharge': return 'Cuota completa'
    case 'Prorated': return 'Prorrateo'
    case 'Percentage': return 'Porcentaje'
  }
}

export function chargeStatusLabel(status: FitnessChargeStatus) {
  switch (status) {
    case 'Pending': return 'Pendiente'
    case 'Overdue': return 'Vencida'
    case 'Paid': return 'Pagada'
    case 'Cancelled': return 'Cancelada'
  }
}

export function chargeStatusVariant(status: FitnessChargeStatus): BadgeVariant {
  switch (status) {
    case 'Pending': return 'info'
    case 'Overdue': return 'danger'
    case 'Paid': return 'success'
    case 'Cancelled': return 'default'
  }
}

export function chargeAdjustmentTypeLabel(type: FitnessChargeAdjustmentType) {
  switch (type) {
    case 'FirstMonthProration': return 'Prorrateo de alta'
    case 'PlanChangeDifference': return 'Diferencia por cambio de plan'
    case 'UnificationAdjustment': return 'Ajuste por unificación'
    case 'SuspensionAdjustment': return 'Ajuste por suspensión'
    case 'CancellationAdjustment': return 'Ajuste por cancelación'
    case 'ManualCorrection': return 'Corrección manual'
  }
}

export function chargeAuditTypeLabel(type: FitnessChargeAuditType) {
  switch (type) {
    case 'GenerationStarted': return 'Generación iniciada'
    case 'GenerationCompleted': return 'Generación completada'
    case 'ChargeGenerated': return 'Cuota generada'
    case 'ChargeSkipped': return 'Cuota omitida'
    case 'ChargeAdjustmentCreated': return 'Ajuste creado'
    case 'ChargeCancelled': return 'Cuota cancelada'
    case 'ChargeStatusChanged': return 'Cambio de estado'
    case 'GenerationError': return 'Error de generación'
    case 'ChargeRequiresReview': return 'Requiere revisión'
    case 'SuspensionDiscountScheduled': return 'Descuento por suspensión programado'
    case 'SuspensionDiscountApplied': return 'Descuento por suspensión aplicado'
    case 'LateFeeCalculated': return 'Mora calculada'
    case 'DiscountApplied': return 'Descuento aplicado'
    case 'DiscountConfigured': return 'Descuento configurado'
    case 'DiscountEnded': return 'Descuento finalizado'
    case 'FamilyGroupCreated': return 'Grupo familiar creado'
    case 'FamilyGroupUpdated': return 'Grupo familiar actualizado'
    case 'FamilyMemberAdded': return 'Integrante agregado'
    case 'FamilyMemberRemoved': return 'Integrante retirado'
    case 'FamilyDiscountChanged': return 'Descuento familiar modificado'
    case 'LateFeePolicyChanged': return 'Política de mora modificada'
    case 'PaymentRegistered': return 'Pago registrado'
    case 'PaymentApplied': return 'Pago aplicado'
    case 'PaymentReversed': return 'Pago revertido'
    case 'PaymentRefunded': return 'Pago reembolsado'
    case 'ChargebackRegistered': return 'Contracargo registrado'
    case 'PaymentProofSubmitted': return 'Comprobante presentado'
    case 'PaymentProofApproved': return 'Comprobante aprobado'
    case 'PaymentProofRejected': return 'Comprobante rechazado'
    case 'MercadoPagoPreferenceCreated': return 'Preferencia Mercado Pago creada'
    case 'MercadoPagoPaymentApproved': return 'Pago Mercado Pago aprobado'
    case 'ReconciliationCompleted': return 'Conciliación completada'
  }
}

export function paymentMethodLabel(method: FitnessPaymentMethod) {
  switch (method) {
    case 'Cash': return 'Efectivo'
    case 'Transfer': return 'Transferencia'
    case 'MercadoPago': return 'Mercado Pago'
    case 'DebitCard': return 'Tarjeta de débito'
    case 'CreditCard': return 'Tarjeta de crédito'
    default: return 'Sin medio'
  }
}

export function paymentStatusLabel(status: FitnessPaymentStatus) {
  switch (status) {
    case 'Pending': return 'Pendiente'
    case 'InReview': return 'En revisión'
    case 'Approved': return 'Acreditado'
    case 'Rejected': return 'Rechazado'
    case 'Cancelled': return 'Cancelado'
    case 'Refunded': return 'Reembolsado'
    case 'PartiallyRefunded': return 'Reembolso parcial'
    case 'ChargedBack': return 'Contracargo'
    case 'Voided': return 'Anulado'
  }
}

export function paymentStatusVariant(status: FitnessPaymentStatus): BadgeVariant {
  switch (status) {
    case 'Approved': return 'success'
    case 'PartiallyRefunded': return 'warning'
    case 'Pending':
    case 'InReview': return 'info'
    case 'Rejected':
    case 'ChargedBack': return 'danger'
    case 'Refunded':
    case 'Cancelled':
    case 'Voided': return 'default'
  }
}

export function paymentOriginLabel(origin: FitnessPaymentOrigin) {
  switch (origin) {
    case 'AdminCash': return 'Efectivo administrativo'
    case 'AdminTransfer': return 'Transferencia administrativa'
    case 'TransferProof': return 'Comprobante del socio'
    case 'MercadoPagoCheckout': return 'Mercado Pago'
    case 'MercadoPagoSync': return 'Mercado Pago conciliado'
    case 'Reconciliation': return 'Conciliación'
  }
}

export function paymentProofStatusLabel(status: FitnessPaymentProofStatus) {
  switch (status) {
    case 'PendingReview': return 'Pendiente de revisión'
    case 'Approved': return 'Aprobado'
    case 'Rejected': return 'Rechazado'
  }
}

export function paymentProofStatusVariant(status: FitnessPaymentProofStatus): BadgeVariant {
  switch (status) {
    case 'Approved': return 'success'
    case 'Rejected': return 'danger'
    case 'PendingReview': return 'warning'
  }
}

export function paymentReversalTypeLabel(type: FitnessPaymentReversalType) {
  switch (type) {
    case 'AdminVoid': return 'Anulación administrativa'
    case 'Refund': return 'Reembolso total'
    case 'PartialRefund': return 'Reembolso parcial'
    case 'Chargeback': return 'Contracargo'
  }
}

export function paymentReversalStatusLabel(status: FitnessPaymentReversalStatus) {
  switch (status) {
    case 'Pending': return 'Pendiente'
    case 'Confirmed': return 'Confirmada'
    case 'Rejected': return 'Rechazada'
    case 'Ambiguous': return 'Requiere revisión'
    case 'RequiresReview': return 'Requiere revisión administrativa'
  }
}

export function paymentAuditTypeLabel(type: FitnessPaymentAuditType) {
  switch (type) {
    case 'PaymentCreated': return 'Pago creado'
    case 'CashRegistered': return 'Efectivo registrado'
    case 'TransferRegistered': return 'Transferencia registrada'
    case 'TransferProofSubmitted': return 'Comprobante presentado'
    case 'TransferProofApproved': return 'Comprobante aprobado'
    case 'TransferProofRejected': return 'Comprobante rechazado'
    case 'PaymentApproved': return 'Pago acreditado'
    case 'PaymentRejected': return 'Pago rechazado'
    case 'PaymentCancelled': return 'Pago cancelado'
    case 'PaymentApplied': return 'Pago aplicado'
    case 'PaymentVoided': return 'Pago anulado'
    case 'RefundRequested': return 'Reembolso solicitado'
    case 'RefundConfirmed': return 'Reembolso confirmado'
    case 'ChargebackRegistered': return 'Contracargo registrado'
    case 'MercadoPagoPreferenceCreated': return 'Preferencia Mercado Pago creada'
    case 'MercadoPagoReconciled': return 'Conciliación Mercado Pago'
    case 'PaymentRequiresReview': return 'Pago requiere revisión'
    case 'MercadoPagoPaymentApproved': return 'Pago Mercado Pago aprobado'
  }
}

export function lateFeeFrequencyLabel(frequency: FitnessLateFeeFrequency) {
  switch (frequency) {
    case 'Daily': return 'Diaria'
    case 'Weekly': return 'Semanal'
    case 'Monthly': return 'Mensual'
  }
}

export function lateFeePolicyModeLabel(mode: FitnessLateFeePolicyMode) {
  switch (mode) {
    case 'Inherit': return 'Sin configurar'
    case 'Custom': return 'Con mora'
    case 'Disabled': return 'Sin mora'
    default: return 'Sin configurar'
  }
}

export function discountSourceLabel(source: FitnessDiscountSource) {
  switch (source) {
    case 'None': return 'Sin descuento'
    case 'Individual': return 'Individual'
    case 'Family': return 'Familiar'
  }
}

export function suspensionDiscountStatusLabel(status: FitnessSuspensionDiscountStatus) {
  switch (status) {
    case 'Pending': return 'Pendiente'
    case 'Applied': return 'Aplicado'
    case 'RequiresReview': return 'Requiere revisión'
    case 'Skipped': return 'Omitido'
  }
}

export function suspensionDiscountStatusVariant(status: FitnessSuspensionDiscountStatus): BadgeVariant {
  switch (status) {
    case 'Pending': return 'warning'
    case 'Applied': return 'success'
    case 'RequiresReview': return 'danger'
    case 'Skipped': return 'default'
  }
}

export interface SuspensionPeriodInfo {
  key: string
  year: number
  month: number
  periodStart: string
  periodEnd: string
  days: number
  isFullMonth: boolean
}

export function suspensionPeriods(startIso: string, endIso: string): SuspensionPeriodInfo[] {
  if (!startIso || !endIso || endIso < startIso) return []
  const start = new Date(`${startIso}T00:00:00`)
  const end = new Date(`${endIso}T00:00:00`)
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return []

  const result: SuspensionPeriodInfo[] = []
  let cursor = new Date(start.getFullYear(), start.getMonth(), 1)
  const last = new Date(end.getFullYear(), end.getMonth(), 1)

  while (cursor <= last) {
    const year = cursor.getFullYear()
    const month = cursor.getMonth() + 1
    const periodStart = new Date(year, month - 1, 1)
    const periodEnd = new Date(year, month, 0)
    const overlapStart = start > periodStart ? start : periodStart
    const overlapEnd = end < periodEnd ? end : periodEnd
    const days = Math.max(Math.floor((overlapEnd.getTime() - overlapStart.getTime()) / 86400000) + 1, 0)
    result.push({
      key: `${year}-${String(month).padStart(2, '0')}`,
      year,
      month,
      periodStart: `${year}-${String(month).padStart(2, '0')}-01`,
      periodEnd: `${year}-${String(month).padStart(2, '0')}-${String(periodEnd.getDate()).padStart(2, '0')}`,
      days,
      isFullMonth: days >= periodEnd.getDate(),
    })
    cursor = new Date(year, month, 1)
  }

  return result
}

export function periodLabel(year: number, month: number) {
  return new Date(year, month - 1, 1).toLocaleDateString('es-AR', { month: 'long', year: 'numeric' })
}

export function attendanceMethodLabel(method: string) {
  switch (method) {
    case 'Manual': return 'Manual'
    case 'Qr': return 'QR'
    case 'Nfc': return 'NFC'
    default: return method
  }
}

export function attendanceResultLabel(result: string) {
  switch (result) {
    case 'Granted': return 'Permitido'
    case 'Denied': return 'Denegado'
    default: return result
  }
}

export function attendanceDenialLabel(reason?: string | null) {
  switch (reason) {
    case 'MemberNotFound': return 'Socio no encontrado'
    case 'MemberInactive': return 'Socio inactivo'
    case 'MembershipNotFound': return 'Sin membresía vigente'
    case 'MembershipInactive': return 'Membresía inactiva'
    case 'MembershipSuspended': return 'Membresía suspendida'
    case 'CoverageNotIncluded': return 'Modalidad no incluida'
    case 'ScheduleNotAssigned': return 'Horario no asignado'
    case 'ScheduleNotAvailable': return 'Horario no disponible'
    case 'OutsideSchedule': return 'Fuera de horario'
    case 'CapacityExceeded': return 'Cupo agotado'
    case 'DebtBlocked': return 'Bloqueado por deuda'
    case 'Duplicate': return 'Ingreso duplicado'
    case 'InvalidCredential': return 'Credencial inválida'
    default: return reason ?? ''
  }
}
