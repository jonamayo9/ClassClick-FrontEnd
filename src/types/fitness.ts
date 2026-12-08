export type FitnessScheduleKind = 'SpecificSlot' | 'OperatingWindow'
export type FitnessCalendarExceptionType = 'Closed' | 'SpecialHours' | 'CancelledClass'
export type FitnessInstructorAbsenceStatus = 'PendingReplacement' | 'Replaced' | 'Cancelled'
export type FitnessWaitlistStatus = 'Waiting' | 'Notified' | 'Assigned' | 'Cancelled' | 'Expired' | 'Declined'
export type FitnessMembershipStatus = 'Active' | 'Suspended' | 'CancellationRequested' | 'Cancelled' | 'Expired' | 'Converted' | 'Unified'
export type FitnessCoverageStatus = 'Active' | 'Cancelled'
export type FitnessMembershipScheduleStatus = 'Active' | 'Cancelled' | 'Transferred'
export type FitnessMembershipChangeType = 'PlanChange' | 'IndividualToCombined' | 'CombinedToAnotherPlan' | 'Unification'
export type FitnessCancellationRequestStatus = 'Pending' | 'Approved' | 'Rejected'
export type FitnessMembershipAuditType =
  | 'MemberCreated' | 'MemberUpdated' | 'MemberActivated' | 'MemberDeactivated'
  | 'MembershipCreated' | 'PlanChanged' | 'MembershipsUnified' | 'ScheduleAssigned'
  | 'ScheduleChanged' | 'ScheduleReleased' | 'SuspensionCreated' | 'SuspensionEnded'
  | 'CancellationRequested' | 'CancellationApproved' | 'CancellationRejected'
  | 'CancellationApplied' | 'MembershipExpired' | 'CapacityOverrideUsed'
  | 'WaitlistAdded' | 'WaitlistAssigned' | 'WaitlistRemoved' | 'StatusChanged'
  | 'CapacityOverrideAuthorized'
export type FitnessPlanChangeBillingPolicy = 'FullCharge' | 'Prorated' | 'Percentage'

export type FitnessLateFeeFrequency = 'Daily' | 'Weekly' | 'Monthly'
export type FitnessLateFeePolicyMode = 'Inherit' | 'Custom' | 'Disabled'
export type FitnessDiscountSource = 'None' | 'Individual' | 'Family'

export interface FitnessModality {
  id: string
  name: string
  isActive: boolean
  lateFeePolicyMode?: FitnessLateFeePolicyMode
  lateFeePercentage?: number | null
  lateFeeFrequency?: FitnessLateFeeFrequency | null
}

export interface FitnessSchedule {
  id: string
  modalityId: string
  modalityName: string
  kind: FitnessScheduleKind
  dayOfWeek: string
  startTime: string
  endTime: string
  capacity: number | null
  instructorUserId: string | null
  instructorName: string | null
  isActive: boolean
  createdAtUtc: string
  updatedAtUtc: string
}

export interface FitnessScheduleAvailability {
  scheduleId: string
  capacity: number | null
  effectiveCapacity: number | null
  occupied: number | null
  available: number | null
  occupancyAvailable: boolean
  waitlistCount: number
  activeCapacityOverrides: number
  authorizedOverrideSeats: number
  isFull: boolean | null
}

export interface FitnessScheduleAssignment {
  membershipScheduleId: string
  membershipId: string
  memberId: string
  coverageId: string
  studentId: string
  studentName: string
  memberNumber: string | null
  modalityId: string
  modalityName: string
  dayOfWeek: string
  startTime: string
  endTime: string
  instructorName: string | null
  membershipStatus: string
  hasCapacityOverride: boolean
  authorizedOverrideSeats: number
  assignedAtUtc: string
}

export interface FitnessInstructorConflict {
  scheduleId: string
  modalityName: string
  dayOfWeek: string
  startTime: string
  endTime: string
}

export interface FitnessInstructor {
  userId: string
  fullName: string
  firstName?: string
  lastName?: string
  dni?: string | null
  username?: string | null
  email?: string | null
  phone?: string | null
  isActive: boolean
  isAssociated: boolean
  modalityIds: string[]
  scheduleCount?: number
  isLegacyAdmin?: boolean
}

export interface FitnessInstructorModalityAssignment {
  modalityId: string
  modalityName: string
  modalityIsActive: boolean
}

export interface FitnessInstructorScheduleAssignment {
  scheduleId: string
  modalityId: string
  modalityName: string
  dayOfWeek: string
  startTime: string
  endTime: string
  isActive: boolean
}

export interface FitnessInstructorPlan {
  planId: string
  planName: string
  modalityNames: string[]
}

export interface FitnessInstructorDetail {
  userId: string
  fullName: string
  firstName: string
  lastName: string
  dni: string | null
  username: string | null
  email: string | null
  phone: string | null
  isActive: boolean
  hasPassword: boolean
  isLegacyAdmin: boolean
  modalities: FitnessInstructorModalityAssignment[]
  schedules: FitnessInstructorScheduleAssignment[]
  plans: FitnessInstructorPlan[]
  absencesCount: number
}

export interface FitnessInstructorInput {
  firstName: string
  lastName: string
  dni?: string | null
  username: string
  email?: string | null
  phone?: string | null
  isActive: boolean
}

export interface FitnessCalendarException {
  id: string
  modalityId: string | null
  modalityName: string | null
  scheduleId: string | null
  scheduleLabel: string | null
  date: string
  exceptionType: FitnessCalendarExceptionType
  startTime: string | null
  endTime: string | null
  reason: string
  isActive: boolean
  createdByUserName: string | null
  createdAtUtc: string
  updatedAtUtc: string
}

export interface FitnessInstructorAbsence {
  id: string
  scheduleId: string
  scheduleLabel: string
  instructorUserId: string
  instructorName: string
  date: string
  replacementUserId: string | null
  replacementName: string | null
  status: FitnessInstructorAbsenceStatus
  reason: string
  createdByUserName: string | null
  createdAtUtc: string
  updatedAtUtc: string
}

export interface FitnessCalendar {
  from: string
  to: string
  exceptions: FitnessCalendarException[]
  absences: FitnessInstructorAbsence[]
}

export type FitnessOccurrenceStatus =
  | 'Scheduled'
  | 'Cancelled'
  | 'Closed'
  | 'AbsentPending'
  | 'AbsentReplaced'
  | 'AbsentCancelled'

export interface FitnessCalendarOccurrence {
  scheduleId: string
  date: string
  dayOfWeek: string
  modalityId: string
  modalityName: string
  kind: FitnessScheduleKind
  startTime: string
  endTime: string
  instructorUserId: string | null
  instructorName: string | null
  capacity: number | null
  occupied: number | null
  status: FitnessOccurrenceStatus
  exceptionId: string | null
  exceptionReason: string | null
  absenceId: string | null
  absenceReason: string | null
  replacementUserId: string | null
  replacementName: string | null
}

export interface FitnessCalendarOccurrences {
  from: string
  to: string
  occurrences: FitnessCalendarOccurrence[]
  specialHours: FitnessCalendarException[]
}

export interface FitnessWaitlistEntry {
  id: string
  scheduleId: string
  scheduleLabel: string
  modalityId: string
  modalityName: string
  studentId: string
  studentName: string
  memberNumber: string | null
  membershipId: string | null
  status: FitnessWaitlistStatus
  position: number
  requestedAtUtc: string
  notifiedAtUtc: string | null
  assignedAtUtc: string | null
  cancelledAtUtc: string | null
}

export interface FitnessCapacityOverride {
  id: string
  scheduleId: string
  scheduleLabel: string
  studentId: string
  studentName: string
  membershipId: string | null
  membershipScheduleId: string | null
  authorizedByUserId: string
  authorizedByName: string
  authorizedAtUtc: string
  reason: string
  authorizedSeats: number
  capacityAtAuthorization: number | null
  occupancyAtAuthorization: number
  isActive: boolean
  createdAtUtc: string
}

export interface FitnessMember {
  id: string
  studentId: string
  firstName: string
  lastName: string
  fullName: string
  username: string | null
  email: string | null
  dni: string | null
  phone: string | null
  whatsAppNumber: string | null
  dateOfBirth: string | null
  memberNumber: string | null
  isActive: boolean
  joinedOn: string
  administrativeNotes: string | null
  hasLoginAccess: boolean
  activeMembershipsCount: number
  pendingCoveragesCount: number
  activeCoveragesSummary: string
  createdAtUtc: string
  updatedAtUtc: string
}

export interface FitnessMemberList {
  items: FitnessMember[]
  totalCount: number
  page: number
  pageSize: number
  totalPages: number
  totalMembers: number
  activeMembers: number
}

export interface FitnessMembershipCoverage {
  id: string
  modalityId: string
  modalityName: string
  weeklyFrequency: number | null
  isUnlimitedPass: boolean
  allowSameDayMultipleSlots: boolean
  priceAllocationPercent: number | null
  sortOrder: number
  status: FitnessCoverageStatus
  assignedSchedulesCount: number
  assignedDistinctDays: number
  isPendingAssignment: boolean
  schedules: FitnessMembershipSchedule[]
}

export interface FitnessMembershipSchedule {
  id: string
  membershipId: string
  coverageId: string
  modalityId: string
  modalityName: string
  scheduleId: string
  dayOfWeek: string
  startTime: string
  endTime: string
  instructorName: string | null
  status: FitnessMembershipScheduleStatus
  assignedAtUtc: string
  cancelledAtUtc: string | null
  cancellationReason: string | null
}

export type FitnessSuspensionDiscountStatus = 'Pending' | 'Applied' | 'RequiresReview' | 'Skipped'

export interface FitnessSuspensionDiscount {
  id: string
  periodYear: number
  periodMonth: number
  amount: number
  appliedAmount: number | null
  currency: string
  reason: string | null
  status: FitnessSuspensionDiscountStatus
  appliedChargeId: string | null
  appliedAtUtc: string | null
  createdByName: string | null
  createdAtUtc: string
}

export interface FitnessMembershipSuspension {
  id: string
  startDate: string
  endDate: string
  reason: string
  createdAtUtc: string
  endedAtUtc: string | null
  isActive: boolean
  discounts: FitnessSuspensionDiscount[]
}

export interface FitnessMembershipCancellationRequest {
  id: string
  requestedDate: string
  reason: string
  status: FitnessCancellationRequestStatus
  requestedAtUtc: string
  resolvedAtUtc: string | null
  effectiveDate: string | null
  resolutionNotes: string | null
}

export interface FitnessMembershipChange {
  id: string
  changeType: FitnessMembershipChangeType
  targetMembershipId: string
  previousPlanId: string | null
  previousPlanName: string | null
  newPlanId: string
  newPlanName: string
  effectiveDate: string
  billingPolicy: FitnessPlanChangeBillingPolicy
  billingPercentage: number | null
  financialAdjustmentIsManual: boolean
  reason: string | null
  createdAtUtc: string
  sourceMembershipIds: string[]
}

export interface FitnessMembershipAudit {
  id: string
  membershipId: string | null
  studentId: string
  eventType: FitnessMembershipAuditType
  reason: string | null
  previousValuesJson: string | null
  newValuesJson: string | null
  actorUserId: string | null
  actorName: string | null
  occurredAtUtc: string
}

export interface FitnessMembershipSummary {
  id: string
  memberId: string
  studentId: string
  studentName: string
  memberNumber: string | null
  planId: string
  planName: string
  contractedPrice: number
  currency: string
  status: FitnessMembershipStatus
  startDate: string
  endDate: string | null
  effectiveCancellationDate: string | null
  coverageSummary: string
  pendingCoveragesCount: number
  assignedSchedulesCount: number
  createdAtUtc: string
}

export interface FitnessMembership extends FitnessMembershipSummary {
  requestedCancellationDate: string | null
  cancellationAppliedAtUtc: string | null
  notes: string | null
  updatedAtUtc: string
  coverages: FitnessMembershipCoverage[]
  schedules: FitnessMembershipSchedule[]
  suspensions: FitnessMembershipSuspension[]
  cancellationRequests: FitnessMembershipCancellationRequest[]
  changes: FitnessMembershipChange[]
  history: FitnessMembershipAudit[]
}

export interface FitnessMembershipList {
  items: FitnessMembershipSummary[]
  totalCount: number
  page: number
  pageSize: number
  totalPages: number
  activeCount: number
  suspendedCount: number
  cancellationRequestedCount: number
}

export interface FitnessMemberDetail {
  member: FitnessMember
  memberships: FitnessMembershipSummary[]
  membershipDetails: FitnessMembership[]
  history: FitnessMembershipAudit[]
}

export interface FitnessDashboardActivity {
  id: string
  membershipId: string | null
  studentId: string
  studentName: string
  planName: string | null
  eventType: FitnessMembershipAuditType
  reason: string | null
  actorName: string | null
  occurredAtUtc: string
}

export interface FitnessDashboard {
  totalMembers: number
  activeMembers: number
  activeMemberships: number
  suspendedMemberships: number
  pendingAssignmentMemberships: number
  activeModalities: number
  activePlans: number
  configuredSchedules: number
  occupiedSlots: number
  waitlistEntries: number
  pendingCancellationRequests: number
  includesFinancials: boolean
  pendingCharges: number
  overdueCharges: number
  totalBilled: number
  totalCollected: number
  outstandingAmount: number
  totalOverdue: number
  lateFeeAccumulated: number
  lateFeesCollected: number
  lateFeesPending: number
  discountsApplied: number
  pendingTransferProofs: number
  paymentsByMethod: { paymentMethod: string; amount: number; count: number }[]
  generatedAtUtc: string
  recentActivity: FitnessDashboardActivity[]
}

export type FitnessChargeStatus = 'Pending' | 'Overdue' | 'Paid' | 'Cancelled'
export type FitnessChargeAdjustmentType =
  | 'FirstMonthProration' | 'PlanChangeDifference' | 'UnificationAdjustment'
  | 'SuspensionAdjustment' | 'CancellationAdjustment' | 'ManualCorrection'
export type FitnessChargeAuditType =
  | 'GenerationStarted' | 'GenerationCompleted' | 'ChargeGenerated' | 'ChargeSkipped'
  | 'ChargeAdjustmentCreated' | 'ChargeCancelled' | 'ChargeStatusChanged'
  | 'GenerationError' | 'ChargeRequiresReview' | 'SuspensionDiscountScheduled'
  | 'SuspensionDiscountApplied' | 'LateFeeCalculated' | 'DiscountApplied'
  | 'DiscountConfigured' | 'DiscountEnded' | 'FamilyGroupCreated'
  | 'FamilyGroupUpdated' | 'FamilyMemberAdded' | 'FamilyMemberRemoved'
  | 'FamilyDiscountChanged' | 'LateFeePolicyChanged'
  | 'PaymentRegistered' | 'PaymentApplied' | 'PaymentReversed' | 'PaymentRefunded'
  | 'ChargebackRegistered' | 'PaymentProofSubmitted' | 'PaymentProofApproved'
  | 'PaymentProofRejected' | 'MercadoPagoPreferenceCreated'
  | 'MercadoPagoPaymentApproved' | 'ReconciliationCompleted'

export interface FitnessChargeModalityAllocation {
  id: string
  modalityId: string
  modalityName: string
  percentage: number
  amount: number
  discountAmount: number
  lateFeeAmount: number
  lateFeePreservedAmount: number
  lateFeePercentage: number | null
  lateFeePolicySource: string | null
  version: number
  isActive: boolean
}

export interface FitnessChargeAdjustment {
  id: string
  adjustmentType: FitnessChargeAdjustmentType
  eventKey: string | null
  amount: number
  previousTotalAmount: number
  newTotalAmount: number
  percentageApplied: number | null
  baseDifferenceAmount: number | null
  reason: string | null
  effectiveDate: string | null
  sourceMembershipId: string | null
  sourceChangeId: string | null
  sourceSuspensionId: string | null
  sourceCancellationRequestId: string | null
  createdByProcess: string | null
  createdByName: string | null
  createdAtUtc: string
}

export interface FitnessChargeAudit {
  id: string
  chargeId: string | null
  membershipId: string | null
  eventType: FitnessChargeAuditType
  reason: string | null
  dataJson: string | null
  processName: string | null
  actorName: string | null
  occurredAtUtc: string
}

export interface FitnessChargeListItem {
  id: string
  memberId: string
  membershipId: string
  studentId: string
  studentName: string
  memberNumber: string | null
  planId: string
  planName: string
  periodYear: number
  periodMonth: number
  dueDate: string
  currency: string
  discountAmount: number
  lateFeeAmount: number
  totalAmount: number
  outstandingAmount: number
  status: FitnessChargeStatus
  adjustmentCount: number
  generatedAtUtc: string
}

export interface FitnessChargeList {
  items: FitnessChargeListItem[]
  totalCount: number
  page: number
  pageSize: number
  totalPages: number
  pendingCount: number
  overdueCount: number
  paidCount: number
  cancelledCount: number
  totalBilled: number
  outstandingAmount: number
}

export interface FitnessCharge extends FitnessChargeListItem {
  companyId: string
  planNameSnapshot: string
  periodStartDate: string
  periodEndDate: string
  baseAmount: number
  adjustmentAmount: number
  discountPercentage: number
  discountAmount: number
  discountSource: FitnessDiscountSource
  discountSourceId: string | null
  discountSnapshot: string | null
  lateFeeAmount: number
  lateFeePreservedAmount: number
  lateFeeAccrualStartDate: string | null
  lateFeeDays: number
  lateFeeCalculatedAtUtc: string | null
  lateFeePolicySnapshot: string | null
  paidAmount: number
  createdAtUtc: string
  updatedAtUtc: string
  cancelledAtUtc: string | null
  cancellationReason: string | null
  membershipPlanSnapshot: string
  pricingPolicySnapshot: string
  modalityAllocations: FitnessChargeModalityAllocation[]
  adjustments: FitnessChargeAdjustment[]
  payments: FitnessChargePayment[]
  history: FitnessChargeAudit[]
}

export interface FitnessChargePayment {
  paymentId: string
  appliedAmount: number
  reversedAmount: number
  effectiveAmount: number
  paymentMethod: FitnessPaymentMethod
  status: FitnessPaymentStatus
  provider: string
  providerPaymentId: string | null
  paidAtUtc: string | null
  createdAtUtc: string
  proofUrl: string | null
}

export interface FitnessChargeGenerationResult {
  year: number
  month: number
  generated: number
  existing: number
  omitted: number
  errors: number
  messages: string[]
  completedAtUtc: string
}

export interface FitnessMembershipDiscount {
  id: string
  membershipId: string
  studentId: string
  studentName: string
  memberNumber: string | null
  percentage: number
  startDate: string
  endDate: string | null
  isActive: boolean
  reason: string | null
  createdByName: string | null
  createdAtUtc: string
  updatedAtUtc: string
  endedAtUtc: string | null
}

export interface FitnessFamilyMember {
  id: string
  memberId: string
  studentId: string
  memberName: string
  memberNumber: string | null
  joinedOn: string
  leftOn: string | null
  isActive: boolean
  isPaymentResponsible: boolean
}

export interface FitnessFamilyDiscountHistory {
  id: string
  previousPercentage: number
  newPercentage: number
  effectiveFromDate: string
  reason: string | null
  createdByName: string | null
  createdAtUtc: string
}

export interface FitnessFamilyGroup {
  id: string
  name: string
  description: string | null
  discountPercentage: number
  isActive: boolean
  activeMembersCount: number
  createdByName: string | null
  createdAtUtc: string
  updatedAtUtc: string
  members: FitnessFamilyMember[]
  discountHistory: FitnessFamilyDiscountHistory[]
}

export interface FitnessEffectiveLateFeePolicy {
  planId: string
  planName: string
  planMode: FitnessLateFeePolicyMode
  institutionEnabled: boolean
  institutionPercentage: number
  institutionFrequency: FitnessLateFeeFrequency
  newStudentGraceDays: number | null
  modalities: {
    modalityId: string
    modalityName: string
    mode: FitnessLateFeePolicyMode
    percentage: number | null
    frequency: FitnessLateFeeFrequency | null
    effectiveSource: string
  }[]
}

export type FitnessPaymentMethod = 'None' | 'Transfer' | 'DebitCard' | 'CreditCard' | 'MercadoPago' | 'Cash'
export type FitnessPaymentStatus =
  | 'Pending' | 'InReview' | 'Approved' | 'Rejected' | 'Cancelled'
  | 'Refunded' | 'PartiallyRefunded' | 'ChargedBack' | 'Voided'
export type FitnessPaymentOrigin =
  | 'AdminCash' | 'AdminTransfer' | 'TransferProof' | 'MercadoPagoCheckout'
  | 'MercadoPagoSync' | 'Reconciliation'
export type FitnessPaymentProofStatus = 'PendingReview' | 'Approved' | 'Rejected'
export type FitnessPaymentReversalType = 'AdminVoid' | 'Refund' | 'PartialRefund' | 'Chargeback'
export type FitnessPaymentReversalStatus = 'Pending' | 'Confirmed' | 'Rejected' | 'Ambiguous' | 'RequiresReview'
export type FitnessPaymentAuditType =
  | 'PaymentCreated' | 'CashRegistered' | 'TransferRegistered' | 'TransferProofSubmitted'
  | 'TransferProofApproved' | 'TransferProofRejected' | 'PaymentApproved' | 'PaymentRejected'
  | 'PaymentCancelled' | 'PaymentApplied' | 'PaymentVoided' | 'RefundRequested'
  | 'RefundConfirmed' | 'ChargebackRegistered' | 'MercadoPagoPreferenceCreated'
  | 'MercadoPagoReconciled' | 'PaymentRequiresReview' | 'MercadoPagoPaymentApproved'

export interface FitnessPaymentListItem {
  id: string
  companyId: string
  memberId: string | null
  studentId: string | null
  payerName: string
  memberNumber: string | null
  amount: number
  unappliedAmount: number
  reversedAmount: number
  currency: string
  paymentMethod: FitnessPaymentMethod
  status: FitnessPaymentStatus
  origin: FitnessPaymentOrigin
  provider: string
  providerPaymentId: string | null
  providerExternalReference: string | null
  paidAtUtc: string | null
  confirmedAtUtc: string | null
  createdAtUtc: string
  notes: string | null
  reviewNote: string | null
  chargeCount: number
  proofSubmittedAtUtc: string | null
  proofUrl: string | null
  pendingProofId: string | null
  currentRequiredAmount: number | null
}

export interface FitnessPaymentList {
  items: FitnessPaymentListItem[]
  totalCount: number
  page: number
  pageSize: number
  totalPages: number
  totalCollected: number
  totalReversed: number
  pendingReviewCount: number
}

export interface FitnessPaymentAllocation {
  id: string
  chargeId: string
  memberId: string | null
  memberName: string
  planName: string
  periodYear: number
  periodMonth: number
  dueDate: string
  appliedAmount: number
  reversedAmount: number
  effectiveAmount: number
  chargeStatus: FitnessChargeStatus
  chargeTotalAmount: number
  chargeOutstandingAmount: number
}

export interface FitnessPaymentProof {
  id: string
  fileUrl: string
  fileName: string
  contentType: string
  fileSizeBytes: number
  attemptNumber: number
  status: FitnessPaymentProofStatus
  reviewNote: string | null
  uploadedAtUtc: string
  uploadedByName: string | null
  reviewedAtUtc: string | null
  reviewedByName: string | null
  isDeletedFromStorage: boolean
}

export interface FitnessPaymentReversal {
  id: string
  reversalType: FitnessPaymentReversalType
  status: FitnessPaymentReversalStatus
  amount: number
  effectiveDate: string | null
  providerReversalId: string | null
  reason: string | null
  error: string | null
  createdByName: string | null
  createdAtUtc: string
  confirmedAtUtc: string | null
}

export interface FitnessPaymentAudit {
  id: string
  paymentId: string | null
  chargeId: string | null
  eventType: FitnessPaymentAuditType
  reason: string | null
  dataJson: string | null
  processName: string | null
  actorName: string | null
  occurredAtUtc: string
}

export interface FitnessPaymentDetail extends FitnessPaymentListItem {
  allocations: FitnessPaymentAllocation[]
  proofs: FitnessPaymentProof[]
  reversals: FitnessPaymentReversal[]
  history: FitnessPaymentAudit[]
}

export interface FitnessPaymentSummary {
  pendingCharges: number
  overdueCharges: number
  outstandingAmount: number
  lateFeeAmount: number
  currency: string
}

export interface FitnessPaymentMethodOption {
  companyPaymentMethodId: string
  paymentMethod: FitnessPaymentMethod
  paymentMethodName: string
  instructions: string | null
  alias: string | null
  cbu: string | null
  holderName: string | null
  bankName: string | null
  allowsOnlineCheckout: boolean
}

export interface FitnessMercadoPagoCheckout {
  paymentId: string
  paymentAttemptId: string
  preferenceId: string
  initPoint: string | null
  expiresAtUtc: string
}

export interface FitnessMercadoPagoStatus {
  paymentId: string
  status: FitnessPaymentStatus
  message: string
  amount: number
  outstandingAmount: number
}

export interface FitnessPaymentReconciliation {
  paymentId: string
  payerName: string
  amount: number
  status: FitnessPaymentStatus
  providerPaymentId: string | null
  providerExternalReference: string | null
  attemptStatus: string | null
  error: string | null
  createdAtUtc: string
  lastVerifiedAtUtc: string | null
}

export interface FitnessChargeLateFee {
  chargeId: string
  dueDate: string
  accrualStartDate: string
  lateFeeDays: number
  lateFeePreservedAmount: number
  lateFeeAmount: number
  lateFeeCalculatedAtUtc: string | null
  policySnapshot: string | null
  breakdown: {
    modalityId: string | null
    modalityName: string | null
    source: string
    percentage: number
    frequency: FitnessLateFeeFrequency
    baseAmount: number
    preservedAmount: number
    amount: number
  }[]
}

// --- Asistencia Fitness (3D) ---
export type FitnessAttendanceMethod = 'Manual' | 'Qr' | 'Nfc'
export type FitnessAttendanceResult = 'Granted' | 'Denied'
export type FitnessAttendanceDenialReason =
  | 'MemberNotFound'
  | 'MemberInactive'
  | 'MembershipNotFound'
  | 'MembershipInactive'
  | 'MembershipSuspended'
  | 'CoverageNotIncluded'
  | 'ScheduleNotAssigned'
  | 'ScheduleNotAvailable'
  | 'OutsideSchedule'
  | 'CapacityExceeded'
  | 'DebtBlocked'
  | 'Duplicate'
  | 'InvalidCredential'

export interface FitnessAttendanceMember {
  memberId: string
  studentId: string
  fullName: string
  dni?: string | null
  memberNumber?: string | null
  email?: string | null
  phone?: string | null
  isActive: boolean
  photoUrl?: string | null
}

export interface FitnessAttendanceScheduleOption {
  scheduleId: string
  modalityId: string
  modalityName: string
  dayOfWeek: string
  startTime: string
  endTime: string
  kind: 'SpecificSlot' | 'OperatingWindow'
  capacity?: number | null
  isAssigned: boolean
  membershipId?: string | null
  coverageId?: string | null
  instructorName?: string | null
}

export interface FitnessAttendanceOption {
  membershipId: string
  planName: string
  status: string
  startDate: string
  endDate?: string | null
  modalityId: string
  modalityName: string
  coverageId: string
  weeklyFrequency?: number | null
  isUnlimitedPass: boolean
  allowSameDayMultipleSlots: boolean
  debtAmount: number
  hasDebt: boolean
  suspendedToday: boolean
  isCurrentlyValid: boolean
  schedules: FitnessAttendanceScheduleOption[]
}

export interface FitnessAttendanceEvaluation {
  granted: boolean
  isWarning: boolean
  denialReason?: FitnessAttendanceDenialReason | null
  message?: string | null
  warningMessage?: string | null
  member?: FitnessAttendanceMember | null
  membershipId?: string | null
  coverageId?: string | null
  modalityId?: string | null
  scheduleId?: string | null
  membershipName?: string | null
  modalityName?: string | null
  scheduleLabel?: string | null
  hasDebt: boolean
  debtAmount: number
  debtPolicy: string
  attendanceDate: string
  alreadyRegistered: boolean
  attendanceId?: string | null
  occurredAtUtc?: string | null
  options: FitnessAttendanceOption[]
}

export interface FitnessAttendance {
  id: string
  attendanceDate: string
  occurredAtUtc: string
  memberId: string
  studentId: string
  studentName: string
  dni?: string | null
  memberNumber?: string | null
  membershipId?: string | null
  planName?: string | null
  modalityId?: string | null
  modalityName?: string | null
  scheduleId?: string | null
  scheduleLabel?: string | null
  method: FitnessAttendanceMethod
  result: FitnessAttendanceResult
  denialReason?: FitnessAttendanceDenialReason | null
  denialMessage?: string | null
  isWarning: boolean
  warningMessage?: string | null
  registeredByUserId?: string | null
  registeredByName?: string | null
  notes?: string | null
}

export interface FitnessAttendanceList {
  items: FitnessAttendance[]
  totalCount: number
  page: number
  pageSize: number
  totalPages: number
  grantedCount: number
  deniedCount: number
}

export interface FitnessStudentHome {
  memberId: string
  fullName: string
  memberNumber?: string | null
  companyName: string
  companySlug: string
  isActive: boolean
  activeMemberships: FitnessStudentMembership[]
  upcomingSchedules: FitnessStudentSchedule[]
  charges: {
    outstandingAmount: number
    overdueAmount: number
    pendingCount: number
    overdueCount: number
    nextDueDate?: string | null
    currency: string
  }
  pendingDocuments: number
  expiredDocuments: number
  recentNotifications: {
    id: string
    type: string
    title: string
    message: string
    dataJson?: string | null
    isRead: boolean
    createdAtUtc: string
  }[]
}

export interface FitnessStudentMembership {
  id: string
  planName: string
  status: string
  startDate: string
  endDate?: string | null
  contractedPrice: number
  currency: string
  coverages: {
    id: string
    modalityId: string
    modalityName: string
    weeklyFrequency?: number | null
    isUnlimitedPass: boolean
    allowSameDayMultipleSlots: boolean
    status: string
    schedules: FitnessStudentSchedule[]
  }[]
  suspensions: {
    id: string
    startDate: string
    endDate: string
    reason: string
    isCurrentlyActive: boolean
  }[]
}

export interface FitnessStudentSchedule {
  scheduleId: string
  modalityId: string
  modalityName: string
  dayOfWeek: string
  startTime: string
  endTime: string
  kind: 'SpecificSlot' | 'OperatingWindow'
  capacity?: number | null
  isAssigned: boolean
  membershipId?: string | null
  coverageId?: string | null
  planName?: string | null
  instructorName?: string | null
  nextDate?: string | null
}
