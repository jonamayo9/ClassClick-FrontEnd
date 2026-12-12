export type NatatoriosSpaceKind = 'Lane' | 'Sector'

export interface NatatoriosPool {
  id: string
  name: string
  description?: string | null
  poolType?: string | null
  lengthMeters?: number | null
  widthMeters?: number | null
  depthMeters?: number | null
  capacity?: number | null
  isActive: boolean
  notes?: string | null
  sortOrder: number
  spacesCount: number
  schedulesCount: number
  createdAtUtc: string
  updatedAtUtc: string
  siteId?: string | null
  siteName?: string | null
}

export interface NatatoriosSpace {
  id: string
  poolId: string
  poolName: string
  name: string
  description?: string | null
  kind: NatatoriosSpaceKind
  capacity?: number | null
  sortOrder: number
  isActive: boolean
  schedulesCount: number
  createdAtUtc: string
  updatedAtUtc: string
}

export interface NatatoriosActivityInstructor {
  userId: string
  fullName: string
  email?: string | null
  isActive: boolean
}

export interface NatatoriosActivity {
  id: string
  name: string
  description?: string | null
  isActive: boolean
  color: string
  usesLevels: boolean
  isFreeSwim: boolean
  sortOrder: number
  schedulesCount: number
  instructors: NatatoriosActivityInstructor[]
  createdAtUtc: string
  updatedAtUtc: string
}

export interface NatatoriosLevel {
  id: string
  name: string
  description?: string | null
  sortOrder: number
  isActive: boolean
  schedulesCount: number
  createdAtUtc: string
  updatedAtUtc: string
}

export interface NatatoriosInstructor {
  userId: string
  firstName: string
  lastName: string
  fullName: string
  username?: string | null
  email?: string | null
  dni?: string | null
  phone?: string | null
  isActive: boolean
  schedulesCount: number
  activityIds: string[]
  activities: NatatoriosInstructorActivity[]
  createdAtUtc: string
}

export interface NatatoriosInstructorActivity {
  activityId: string
  activityName: string
  isActive: boolean
}

export interface NatatoriosInstructorSchedule {
  scheduleId: string
  activityId: string
  activityName: string
  levelId?: string | null
  levelName?: string | null
  poolId?: string | null
  poolName?: string | null
  dayOfWeek: string
  startTime: string
  endTime: string
  capacity?: number | null
  isActive: boolean
}

export interface NatatoriosInstructorDetail {
  instructor: NatatoriosInstructor
  activities: NatatoriosInstructorActivity[]
  schedules: NatatoriosInstructorSchedule[]
  pendingAbsencesCount: number
}

export interface NatatoriosInstructorOverlap {
  scheduleId: string
  activityName: string
  poolName?: string | null
  dayOfWeek: string
  startTime: string
  endTime: string
}

export interface NatatoriosInstructorOverlaps {
  hasConflicts: boolean
  conflicts: NatatoriosInstructorOverlap[]
}

export interface NatatoriosScheduleSpace {
  spaceId: string
  spaceName: string
  kind: NatatoriosSpaceKind
  poolId: string
  poolName: string
}

export interface NatatoriosSchedule {
  id: string
  activityId: string
  activityName: string
  activityColor: string
  levelId?: string | null
  levelName?: string | null
  instructorUserId?: string | null
  instructorName?: string | null
  poolId?: string | null
  poolName?: string | null
  dayOfWeek: string
  startTime: string
  endTime: string
  capacity?: number | null
  isActive: boolean
  notes?: string | null
  spaces: NatatoriosScheduleSpace[]
  createdAtUtc: string
  updatedAtUtc: string
}

export type NatatoriosOccurrenceStatus =
  | 'Scheduled'
  | 'Cancelled'
  | 'Closed'
  | 'AbsentPending'
  | 'AbsentReplaced'
  | 'AbsentCancelled'

export interface NatatoriosOccurrence {
  scheduleId: string
  date: string
  dayOfWeek: string
  activityId: string
  activityName: string
  activityColor: string
  isFreeSwim: boolean
  levelId?: string | null
  levelName?: string | null
  instructorUserId?: string | null
  instructorName?: string | null
  poolId?: string | null
  poolName?: string | null
  spaces: NatatoriosScheduleSpace[]
  startTime: string
  endTime: string
  originalStartTime?: string | null
  originalEndTime?: string | null
  isSpecialHours?: boolean
  capacity?: number | null
  occupied?: number | null
  recoveryOccupied?: number
  trialOccupied?: number
  freeSwimOccupied?: number
  available?: number | null
  occupancyAvailable: boolean
  status: NatatoriosOccurrenceStatus
  exceptionId?: string | null
  exceptionReason?: string | null
  absenceId?: string | null
  absenceReason?: string | null
  replacementUserId?: string | null
  replacementName?: string | null
}

export type NatatoriosCalendarExceptionType =
  | 'Closed'
  | 'SpecialHours'
  | 'CancelledClass'
  | 'PoolClosed'
  | 'SpaceClosed'

export interface NatatoriosCalendarException {
  id: string
  date: string
  exceptionType: NatatoriosCalendarExceptionType
  poolId?: string | null
  poolName?: string | null
  spaceId?: string | null
  spaceName?: string | null
  scheduleId?: string | null
  scheduleLabel?: string | null
  startTime?: string | null
  endTime?: string | null
  reason: string
  isActive: boolean
  createdByUserName?: string | null
  createdAtUtc: string
  updatedAtUtc: string
}

export type NatatoriosInstructorAbsenceStatus =
  | 'PendingReplacement'
  | 'Replaced'
  | 'Cancelled'

export interface NatatoriosInstructorAbsence {
  id: string
  scheduleId: string
  scheduleLabel: string
  instructorUserId: string
  instructorName: string
  date: string
  replacementUserId?: string | null
  replacementName?: string | null
  status: NatatoriosInstructorAbsenceStatus
  reason: string
  createdByUserName?: string | null
  createdAtUtc: string
  updatedAtUtc: string
}

export interface NatatoriosCalendarResponse {
  from: string
  to: string
  occupancyAvailable: boolean
  totalOccurrences: number
  page: number
  pageSize: number
  limit: number
  hasMore: boolean
  occurrences: NatatoriosOccurrence[]
  specialHours: NatatoriosCalendarException[]
  exceptions: NatatoriosCalendarException[]
}

export type NatatoriosConflictType = 'Space' | 'Instructor'

export interface NatatoriosScheduleConflict {
  conflictType: NatatoriosConflictType
  scheduleId: string
  activityName: string
  instructorUserId?: string | null
  instructorName?: string | null
  poolId?: string | null
  poolName?: string | null
  spaceNames: string[]
  dayOfWeek: string
  startTime: string
  endTime: string
}

export interface NatatoriosScheduleConflicts {
  hasConflicts: boolean
  conflicts: NatatoriosScheduleConflict[]
}

export interface NatatoriosDashboardModuleState {
  code: string
  isEnabled: boolean
  isOperative: boolean
}

export interface NatatoriosDashboard {
  companyId: string
  companyName: string
  companySlug: string
  createdAtUtc: string
  adminCount: number
  usersByRole: Record<string, number>
  modules: NatatoriosDashboardModuleState[]
}

export type NatatoriosMemberStatus = 'Active' | 'Inactive' | 'Suspended'
export type NatatoriosAttendanceMethod = 'Disabled' | 'Manual' | 'Qr' | 'Nfc'
export type NatatoriosEnrollmentStatus = 'Active' | 'Cancelled' | 'Completed'
export type NatatoriosContractStatus = 'Active' | 'Suspended' | 'Cancelled' | 'Finished'
export type NatatoriosChargeStatus = 'Pending' | 'PartiallyPaid' | 'Paid' | 'Overdue' | 'Cancelled'
export type NatatoriosDiscountSource = 'None' | 'Individual' | 'Family'
export type NatatoriosDiscountType = 'Percentage' | 'FixedAmount'
export type NatatoriosPaymentMethod = 'Cash' | 'Transfer' | 'MercadoPago' | 'CreditBalance' | 'Other'
export type NatatoriosPaymentStatus = 'Pending' | 'Approved' | 'Rejected' | 'Cancelled' | 'Refunded' | 'Voided' | 'ChargedBack'
export type NatatoriosPaymentOrigin = 'ManualCash' | 'ManualTransfer' | 'MercadoPagoCheckout' | 'MercadoPagoWebhook' | 'CreditBalance' | 'Adjustment'
export type NatatoriosPaymentReversalType = 'Void' | 'Refund' | 'Chargeback'
export type NatatoriosDebtPolicy = 'None' | 'Warn' | 'Block'
export type NatatoriosCreditTransactionType = 'ManualCredit' | 'Overpayment' | 'AppliedToCharge' | 'Refund' | 'Adjustment'

export interface NatatoriosMember {
  id: string
  userId?: string | null
  hasPortalAccess: boolean
  firstName: string
  lastName: string
  fullName: string
  dni: string
  dateOfBirth?: string | null
  gender?: string | null
  email?: string | null
  phone?: string | null
  address?: string | null
  photoUrl?: string | null
  status: NatatoriosMemberStatus
  attendanceMethod: NatatoriosAttendanceMethod
  isActive: boolean
  administrativeNotes?: string | null
  joinedOn: string
  emergencyContactName?: string | null
  emergencyContactPhone?: string | null
  emergencyContactRelationship?: string | null
  familyGroupId?: string | null
  familyGroupName?: string | null
  activeEnrollmentsCount: number
  createdAtUtc: string
  updatedAtUtc: string
  siteId?: string | null
  siteName?: string | null
}

export interface NatatoriosPaged<T> {
  items: T[]
  totalCount: number
  page: number
  pageSize: number
  totalPages: number
}

export interface NatatoriosMemberList extends NatatoriosPaged<NatatoriosMember> {
  totalMembers: number
  activeMembers: number
}

export interface NatatoriosEnrollmentSummary {
  id: string
  activityId: string
  activityName: string
  levelId?: string | null
  levelName?: string | null
  startDate: string
  endDate?: string | null
  status: NatatoriosEnrollmentStatus
  activeSchedulesCount: number
  schedulesSummary: string
}

export interface NatatoriosMemberDetail {
  member: NatatoriosMember
  family?: NatatoriosFamilyGroupSummary | null
  responsibles: NatatoriosResponsible[]
  enrollments: NatatoriosEnrollmentSummary[]
  history: NatatoriosAuditEntry[]
}

export interface NatatoriosMemberLookup {
  id: string
  fullName: string
  dni: string
  email?: string | null
  phone?: string | null
  status: NatatoriosMemberStatus
  familyGroupId?: string | null
}

export interface NatatoriosMemberCreditLookup {
  id: string
  fullName: string
  dni: string
  status: NatatoriosMemberStatus
}

export interface CreateNatatoriosMemberRequest {
  userId?: string | null
  firstName: string
  lastName: string
  dni: string
  dateOfBirth?: string | null
  gender?: string | null
  email?: string | null
  phone?: string | null
  address?: string | null
  photoUrl?: string | null
  status: NatatoriosMemberStatus
  administrativeNotes?: string | null
  joinedOn?: string | null
  emergencyContactName?: string | null
  emergencyContactPhone?: string | null
  emergencyContactRelationship?: string | null
  siteId?: string | null
}

export interface NatatoriosFamilyGroupSummary {
  id: string
  name: string
  description?: string | null
  isActive: boolean
  memberCount: number
  responsibleCount: number
  primaryResponsibleName?: string | null
  createdAtUtc: string
  updatedAtUtc: string
}

export interface NatatoriosFamilyMember {
  linkId: string
  memberId: string
  fullName: string
  dni: string
  email?: string | null
  phone?: string | null
  status: NatatoriosMemberStatus
  joinedOn: string
  leftOn?: string | null
  isActive: boolean
}

export interface NatatoriosResponsibleUserLookup {
  userId: string
  fullName: string
  email?: string | null
  dni?: string | null
}

export interface NatatoriosResponsible {
  id: string
  familyLinkId?: string | null
  memberId?: string | null
  userId?: string | null
  fullName: string
  firstName: string
  lastName: string
  dni?: string | null
  email?: string | null
  phone?: string | null
  relationship?: string | null
  isPortalEnabled: boolean
  hasPortalAccess: boolean
  isActive: boolean
  isPrimary: boolean
  joinedOn?: string | null
  leftOn?: string | null
  isLinkActive: boolean
}

export interface NatatoriosFamilyGroup extends NatatoriosFamilyGroupSummary {
  members: NatatoriosFamilyMember[]
  responsibles: NatatoriosResponsible[]
}

export interface NatatoriosEnrollmentSchedule {
  id: string
  scheduleId: string
  activityId: string
  activityName: string
  levelId?: string | null
  levelName?: string | null
  instructorUserId?: string | null
  instructorName?: string | null
  poolId?: string | null
  poolName?: string | null
  spaces: NatatoriosScheduleSpace[]
  dayOfWeek: string
  startTime: string
  endTime: string
  capacity?: number | null
  occupied: number
  available?: number | null
  assignedOn: string
  unassignedOn?: string | null
  isActive: boolean
}

export interface NatatoriosEnrollment {
  id: string
  memberId: string
  memberFullName: string
  memberDni: string
  activityId: string
  activityName: string
  activityColor: string
  levelId?: string | null
  levelName?: string | null
  startDate: string
  endDate?: string | null
  status: NatatoriosEnrollmentStatus
  notes?: string | null
  cancellationReason?: string | null
  schedules: NatatoriosEnrollmentSchedule[]
  scheduleHistory: NatatoriosEnrollmentSchedule[]
  createdAtUtc: string
  updatedAtUtc: string
}

export interface NatatoriosEnrollmentList extends NatatoriosPaged<NatatoriosEnrollment> {}

export interface NatatoriosEnrollmentDetail {
  enrollment: NatatoriosEnrollment
  history: NatatoriosAuditEntry[]
}

export interface CreateNatatoriosEnrollmentRequest {
  memberId: string
  activityId: string
  levelId?: string | null
  startDate: string
  endDate?: string | null
  notes?: string | null
  scheduleIds: string[]
  allowCapacityOverride: boolean
  capacityOverrideReason?: string | null
}

export interface NatatoriosAvailability {
  scheduleId: string
  activityId: string
  activityName: string
  levelId?: string | null
  levelName?: string | null
  instructorUserId?: string | null
  instructorName?: string | null
  poolId?: string | null
  poolName?: string | null
  spaces: NatatoriosScheduleSpace[]
  dayOfWeek: string
  startTime: string
  endTime: string
  capacity?: number | null
  occupied: number
  available?: number | null
  isFull: boolean
  isActive: boolean
}

export interface NatatoriosPlanActivity {
  activityId: string
  activityName: string
  isActive: boolean
}

export interface NatatoriosPlan {
  id: string
  name: string
  description?: string | null
  monthlyPrice: number
  currency: string
  isActive: boolean
  allowsMultipleActivities: boolean
  requiresActiveEnrollment: boolean
  isFamilyDiscountEligible: boolean
  unlimitedClasses: boolean
  monthlyClassLimit?: number | null
  availableFrom?: string | null
  availableTo?: string | null
  maxActiveContractsPerMember?: number | null
  activities: NatatoriosPlanActivity[]
  activeContractsCount: number
  createdAtUtc: string
  updatedAtUtc: string
}

export interface CreateNatatoriosPlanRequest {
  name: string
  description?: string | null
  monthlyPrice: number
  currency: string
  isActive: boolean
  allowsMultipleActivities: boolean
  requiresActiveEnrollment: boolean
  isFamilyDiscountEligible: boolean
  unlimitedClasses: boolean
  monthlyClassLimit?: number | null
  availableFrom?: string | null
  availableTo?: string | null
  maxActiveContractsPerMember?: number | null
  activityIds: string[]
}

export interface NatatoriosPlanPriceHistory {
  previousPrice: number
  newPrice: number
  effectiveFromDate: string
  reason?: string | null
  createdByUserName?: string | null
  createdAtUtc: string
}

export interface NatatoriosContract {
  id: string
  memberId: string
  memberFullName: string
  memberDni: string
  planId: string
  planName: string
  monthlyPriceSnapshot: number
  currency: string
  startDate: string
  endDate?: string | null
  status: NatatoriosContractStatus
  billingDayOverride?: number | null
  notes?: string | null
  cancellationReason?: string | null
  activities: NatatoriosContractActivity[]
  chargesCount: number
  outstandingAmount: number
  createdAtUtc: string
  updatedAtUtc: string
}

export interface NatatoriosContractActivity {
  activityId: string
  activityName: string
}

export interface NatatoriosContractList extends NatatoriosPaged<NatatoriosContract> {}

export interface NatatoriosChargeSummary {
  id: string
  memberId: string
  contractId: string
  planName: string
  periodYear: number
  periodMonth: number
  dueDate: string
  originalAmount: number
  discountAmount: number
  finalAmount: number
  lateFeeAmount: number
  totalAmount: number
  paidAmount: number
  outstandingAmount: number
  currency: string
  status: NatatoriosChargeStatus
  discountSource: NatatoriosDiscountSource
  replacesChargeId?: string | null
}

export interface NatatoriosCharge extends NatatoriosChargeSummary {
  memberFullName: string
  memberDni: string
  currency: string
  periodStartDate: string
  periodEndDate: string
  discountPercentage: number
  discountSourceId?: string | null
  discountSnapshotJson?: string | null
  issuedAtUtc: string
  generatedAutomatically: boolean
  cancelledAtUtc?: string | null
  cancellationReason?: string | null
  replacementReason?: string | null
  createdAtUtc: string
  updatedAtUtc: string
}

export interface NatatoriosChargeList extends NatatoriosPaged<NatatoriosCharge> {
  totalOutstanding: number
}

export interface NatatoriosContractDetail {
  contract: NatatoriosContract
  charges: NatatoriosChargeSummary[]
  discounts: NatatoriosMemberDiscount[]
  history: NatatoriosAuditEntry[]
}

export interface NatatoriosMemberDiscount {
  id: string
  memberId: string
  memberFullName: string
  memberDni: string
  contractId: string
  planName: string
  discountType: NatatoriosDiscountType
  value: number
  startDate: string
  endDate?: string | null
  isActive: boolean
  reason?: string | null
  createdAtUtc: string
  deactivatedAtUtc?: string | null
  deactivationReason?: string | null
}

export interface NatatoriosFamilyDiscountScale {
  id: string
  minMembers: number
  percentage: number
  description?: string | null
  isActive: boolean
  createdAtUtc: string
  updatedAtUtc: string
}

export interface NatatoriosPaymentAllocation {
  id: string
  chargeId: string
  periodYear: number
  periodMonth: number
  appliedAmount: number
  reversedAmount: number
}

export interface NatatoriosPaymentProof {
  id: string
  fileUrl?: string | null
  fileName?: string | null
  notes?: string | null
  uploadedAtUtc: string
}

export interface NatatoriosPaymentReversal {
  id: string
  reversalType: NatatoriosPaymentReversalType
  amount: number
  reason?: string | null
  createdAtUtc: string
}

export interface NatatoriosPayment {
  id: string
  memberId: string
  memberFullName: string
  memberDni: string
  amount: number
  appliedAmount: number
  unappliedAmount: number
  reversedAmount: number
  currency: string
  paymentMethod: NatatoriosPaymentMethod
  status: NatatoriosPaymentStatus
  origin: NatatoriosPaymentOrigin
  provider: string
  providerPaymentId?: string | null
  providerPreferenceId?: string | null
  providerExternalReference?: string | null
  providerStatusDetail?: string | null
  providerRefundId?: string | null
  providerRefundStatus?: string | null
  providerRefundAmount?: number | null
  paidAtUtc?: string | null
  confirmedAtUtc?: string | null
  notes?: string | null
  reviewNote?: string | null
  idempotencyKey?: string | null
  createdAtUtc: string
  updatedAtUtc: string
  allocations: NatatoriosPaymentAllocation[]
  proofs: NatatoriosPaymentProof[]
  reversals: NatatoriosPaymentReversal[]
}

export interface NatatoriosPaymentList extends NatatoriosPaged<NatatoriosPayment> {
  totalApproved: number
}

export interface RegisterNatatoriosPaymentRequest {
  memberId: string
  chargeIds: string[]
  amount: number
  paymentMethod: NatatoriosPaymentMethod
  paidAtUtc?: string | null
  externalReference?: string | null
  notes?: string | null
  idempotencyKey?: string | null
  proofUrl?: string | null
  proofFileName?: string | null
  proofContentType?: string | null
}

export interface NatatoriosCreditTransaction {
  id: string
  transactionType: NatatoriosCreditTransactionType
  amount: number
  balanceAfter: number
  paymentId?: string | null
  chargeId?: string | null
  reason?: string | null
  createdByUserName?: string | null
  createdAtUtc: string
}

export interface NatatoriosCreditBalance {
  memberId: string
  memberFullName: string
  availableAmount: number
  totalTransactions: number
  page: number
  pageSize: number
  totalPages: number
  transactions: NatatoriosCreditTransaction[]
}

export interface NatatoriosDebtMember {
  memberId: string
  memberFullName: string
  memberDni: string
  totalDebt: number
  overdueCharges: number
  pendingCharges: number
  oldestDueDate?: string | null
  daysOverdue?: number | null
  policy: NatatoriosDebtPolicy
}

export interface NatatoriosDebtReport {
  totalDebt: number
  membersWithDebt: number
  membersOverdue: number
  overdueCharges: number
  policy: NatatoriosDebtPolicy
  page: number
  pageSize: number
  totalPages: number
  members: NatatoriosDebtMember[]
}

export interface NatatoriosFinanceSettings {
  id: string
  dueDay: number
  graceDays: number
  lateFeeEnabled: boolean
  lateFeePercentage: number
  lateFeeFixedAmount: number
  debtPolicy: NatatoriosDebtPolicy
  allowAdvanceCredit: boolean
  familyDiscountEnabled: boolean
  updatedAtUtc: string
}

export interface NatatoriosGenerateChargesResult {
  year: number
  month: number
  generated: number
  existing: number
  omitted: number
  errors: number
  messages: string[]
}

export interface NatatoriosAuditEntry {
  id: string
  entityType: string
  entityId: string
  action: string
  previousValuesJson?: string | null
  newValuesJson?: string | null
  reason?: string | null
  actorUserId?: string | null
  actorUserName?: string | null
  createdAtUtc: string
}

export type NatatoriosAttendanceStatus = 'Present' | 'Absent' | 'JustifiedAbsence' | 'Cancelled' | 'Recovered'

export interface NatatoriosAttendance {
  id: string
  companyId: string
  memberId: string
  memberFullName: string
  memberDni: string
  enrollmentId: string
  activityId: string
  activityName: string
  scheduleId?: string | null
  dayOfWeek?: string | null
  startTime?: string | null
  endTime?: string | null
  occurrenceDate: string
  status: NatatoriosAttendanceStatus
  notes?: string | null
  justification?: string | null
  recordedByUserId?: string | null
  recordedByUserName?: string | null
  recordedAtUtc: string
  updatedAtUtc: string
}

export interface NatatoriosAttendanceRosterItem {
  memberId: string
  memberFullName: string
  memberDni: string
  enrollmentId: string
  activityId: string
  scheduleId?: string | null
  status?: NatatoriosAttendanceStatus | null
  attendanceId?: string | null
  notes?: string | null
  justification?: string | null
}

export interface NatatoriosAttendanceRoster {
  date: string
  activityId: string
  activityName: string
  scheduleId?: string | null
  scheduleLabel: string
  classCancelled: boolean
  classCancellationReason?: string | null
  members: NatatoriosPaged<NatatoriosAttendanceRosterItem>
}

export interface NatatoriosSaveAttendanceItem {
  memberId: string
  enrollmentId: string
  scheduleId?: string | null
  status: NatatoriosAttendanceStatus
  notes?: string | null
  justification?: string | null
}

export interface NatatoriosSaveAttendanceRequest {
  date: string
  activityId: string
  scheduleId?: string | null
  items: NatatoriosSaveAttendanceItem[]
}

export interface NatatoriosAttendanceSettings {
  id: string
  accessEarlyMinutes: number
  accessLateMinutes: number
  requireScheduleForAccess: boolean
  recoveryRulesEnabled: boolean
  requireRecoveryApproval: boolean
  allowRecoveryInOtherSchedule: boolean
  maxRecoveriesPerMonth?: number | null
  recoveryValidityDays?: number | null
  updatedAtUtc: string
}

export type NatatoriosAccessCredentialType = 'Qr' | 'Nfc'
export type NatatoriosAccessMethod = 'Qr' | 'Nfc' | 'Manual'
export type NatatoriosAccessResult = 'Allowed' | 'Denied'
export type NatatoriosAccessReason =
  | 'Allowed'
  | 'MemberInactive'
  | 'NoValidEnrollment'
  | 'OutsideSchedule'
  | 'ClassCancelled'
  | 'PoolClosed'
  | 'CredentialInvalid'
  | 'CredentialRevoked'
  | 'DebtBlocked'
  | 'NoSchedule'
  | 'DuplicateScan'

export interface NatatoriosAccessCredential {
  id: string
  memberId: string
  memberFullName: string
  memberDni: string
  type: NatatoriosAccessCredentialType
  label: string
  isActive: boolean
  issuedAtUtc: string
  expiresAtUtc?: string | null
  revokedAtUtc?: string | null
  revokedReason?: string | null
  lastUsedAtUtc?: string | null
}

export interface NatatoriosIssueCredentialResponse {
  credential: NatatoriosAccessCredential
  token: string
}

export interface NatatoriosAttendanceMethodOption {
  method: NatatoriosAttendanceMethod
  label: string
  enabled: boolean
  description: string
}

export interface NatatoriosCarnet {
  memberId: string
  companyName: string
  companyLogoUrl?: string | null
  fullName: string
  dni: string
  photoUrl?: string | null
  status: NatatoriosMemberStatus
  attendanceMethod: NatatoriosAttendanceMethod
  attendanceMethodLabel: string
  allowedMethods: NatatoriosAttendanceMethodOption[]
  hasActiveCredential: boolean
  credentialType?: NatatoriosAccessCredentialType | null
  credentialIssuedAtUtc?: string | null
  credentialExpiresAtUtc?: string | null
  lastUsedAtUtc?: string | null
  qrToken?: string | null
  qrExpiresAtUtc?: string | null
  qrSeconds: number
  nfcInstructions?: string | null
  methodMessage?: string | null
}

export interface NatatoriosAttendanceMethodListItem {
  memberId: string
  fullName: string
  dni: string
  status: NatatoriosMemberStatus
  attendanceMethod: NatatoriosAttendanceMethod
  hasActiveCredential: boolean
  credentialType?: NatatoriosAccessCredentialType | null
  credentialId?: string | null
  issuedAtUtc?: string | null
  lastUsedAtUtc?: string | null
}

export interface NatatoriosAccessValidation {
  allowed: boolean
  message: string
  reasonCode: NatatoriosAccessReason
  memberId?: string | null
  memberFullName?: string | null
  memberDni?: string | null
  activityId?: string | null
  activityName?: string | null
  scheduleId?: string | null
  scheduleLabel?: string | null
  occurrenceDate?: string | null
  hasDebtWarning: boolean
  debtWarning?: string | null
  occurredAtUtc: string
  accessLogId?: string | null
}

export interface NatatoriosAccessLog {
  id: string
  memberId?: string | null
  memberFullName?: string | null
  memberDni?: string | null
  credentialId?: string | null
  method: NatatoriosAccessMethod
  result: NatatoriosAccessResult
  reasonCode: NatatoriosAccessReason
  reason?: string | null
  activityId?: string | null
  activityName?: string | null
  scheduleId?: string | null
  scheduleLabel?: string | null
  occurrenceDate?: string | null
  deviceId?: string | null
  operatorUserName?: string | null
  occurredAtUtc: string
}

export type NatatoriosRecoveryStatus =
  | 'Pending'
  | 'Approved'
  | 'Rejected'
  | 'Used'
  | 'Expired'
  | 'Cancelled'

export interface NatatoriosRecovery {
  id: string
  memberId: string
  memberFullName: string
  memberDni: string
  originalEnrollmentId: string
  originalActivityId: string
  originalActivityName: string
  originalScheduleId?: string | null
  originalScheduleLabel?: string | null
  originalDate: string
  attendanceId?: string | null
  reason: string
  status: NatatoriosRecoveryStatus
  recoveryDate?: string | null
  recoveryScheduleId?: string | null
  recoveryScheduleLabel?: string | null
  approvedByUserId?: string | null
  approvedByUserName?: string | null
  approvedAtUtc?: string | null
  usedAtUtc?: string | null
  expiresAtUtc?: string | null
  reviewReason?: string | null
  notes?: string | null
  requestedAtUtc: string
  createdAtUtc: string
  updatedAtUtc: string
}

export type NatatoriosAssessmentStatus = 'Draft' | 'Submitted' | 'Approved' | 'Rejected'

export interface NatatoriosAssessmentCriterion {
  id: string
  activityId?: string | null
  activityName?: string | null
  name: string
  description?: string | null
  sortOrder: number
  isActive: boolean
}

export interface NatatoriosAssessmentItem {
  id: string
  criterionId?: string | null
  criterionName: string
  score?: number | null
  achieved: boolean
  notes?: string | null
}

export interface NatatoriosAssessment {
  id: string
  memberId: string
  memberFullName: string
  memberDni: string
  activityId: string
  activityName: string
  enrollmentId?: string | null
  currentLevelId?: string | null
  currentLevelName?: string | null
  evaluatorUserId?: string | null
  evaluatorName?: string | null
  assessmentDate: string
  status: NatatoriosAssessmentStatus
  generalResult?: string | null
  recommendedLevelId?: string | null
  recommendedLevelName?: string | null
  approvedLevelId?: string | null
  approvedLevelName?: string | null
  notes?: string | null
  reviewReason?: string | null
  approvedByUserId?: string | null
  approvedByName?: string | null
  submittedAtUtc?: string | null
  approvedAtUtc?: string | null
  createdAtUtc: string
  updatedAtUtc: string
  items: NatatoriosAssessmentItem[]
  observationsVisibleToMember: boolean
}

export interface NatatoriosMemberLevelHistory {
  id: string
  memberId: string
  memberFullName: string
  activityId: string
  activityName: string
  fromLevelId?: string | null
  fromLevelName?: string | null
  toLevelId: string
  toLevelName: string
  effectiveDate: string
  assessmentId?: string | null
  changedByName?: string | null
  reason?: string | null
  createdAtUtc: string
}

export type NatatoriosTrialBookingStatus = 'Pending' | 'Confirmed' | 'Attended' | 'NoShow' | 'Cancelled' | 'Converted'
export type NatatoriosTrialPaymentStatus = 'NotRequired' | 'Pending' | 'Paid' | 'Cancelled' | 'Rejected' | 'Refunded' | 'PaidWithoutCapacity'

export interface NatatoriosTrialClassSettings {
  id: string
  activityId?: string | null
  activityName?: string | null
  isEnabled: boolean
  isPaid: boolean
  price: number
  currency: string
  maxTrialsPerPerson?: number | null
  requireApproval: boolean
  publicRequestsEnabled: boolean
  paymentHoldMinutes: number
  updatedAtUtc: string
}

export interface NatatoriosTrialBooking {
  id: string
  activityId: string
  activityName: string
  scheduleId?: string | null
  scheduleLabel?: string | null
  poolId?: string | null
  poolName?: string | null
  spaceId?: string | null
  spaceName?: string | null
  trialDate: string
  startTime: string
  endTime: string
  prospectFirstName: string
  prospectLastName: string
  prospectFullName: string
  dni?: string | null
  phone?: string | null
  email?: string | null
  dateOfBirth?: string | null
  responsibleName?: string | null
  responsiblePhone?: string | null
  responsibleUserId?: string | null
  memberId?: string | null
  memberFullName?: string | null
  instructorUserId?: string | null
  instructorName?: string | null
  status: NatatoriosTrialBookingStatus
  paymentStatus: NatatoriosTrialPaymentStatus
  amount: number
  currency: string
  paymentReference?: string | null
  paidAtUtc?: string | null
  paymentAttemptId?: string | null
  holdExpiresAtUtc?: string | null
  isPublicRequest: boolean
  paymentResolution?: 'None' | 'Refund' | 'Credit'
  refundReference?: string | null
  creditMemberId?: string | null
  paymentResolutionReason?: string | null
  paymentResolvedAtUtc?: string | null
  paymentResolvedByUserId?: string | null
  notes?: string | null
  cancellationReason?: string | null
  convertedMemberId?: string | null
  convertedEnrollmentId?: string | null
  confirmedAtUtc?: string | null
  attendedAtUtc?: string | null
  cancelledAtUtc?: string | null
  createdAtUtc: string
  updatedAtUtc: string
}

export interface PublicNatatoriosTrialActivity {
  activityId: string
  activityName: string
  description?: string | null
  isPaid: boolean
  price: number
  currency: string
  schedules: NatatoriosTrialAvailability[]
}

export interface NatatoriosTrialAvailability {
  scheduleId: string
  activityId: string
  activityName: string
  poolId?: string | null
  poolName?: string | null
  date: string
  startTime: string
  endTime: string
  capacity: number
  occupied: number
  available: number
  isAvailable: boolean
}

export type NatatoriosFreeSwimReservationStatus = 'Pending' | 'Confirmed' | 'CheckedIn' | 'Cancelled' | 'NoShow'
export type NatatoriosFreeSwimSource = 'Admin' | 'Portal' | 'Qr' | 'DirectEntry'

export interface NatatoriosFreeSwimSettings {
  id: string
  allowReservations: boolean
  allowDirectEntry: boolean
  requireActiveContract: boolean
  requireDebtCheck: boolean
  shareCapacityWithClasses: boolean
  allowRecurringReservations: boolean
  recurringReservationHorizonWeeks: number
  maxReservationsPerDay?: number | null
  maxReservationsPerWeek?: number | null
  cancellationWindowHours?: number | null
  updatedAtUtc: string
}

export interface NatatoriosFreeSwimAvailability {
  scheduleId: string
  activityId: string
  activityName: string
  poolId?: string | null
  poolName?: string | null
  spaceId?: string | null
  spaceName?: string | null
  date: string
  startTime: string
  endTime: string
  capacity: number
  occupied: number
  available: number
  isAvailable: boolean
  isBlockedByCalendar: boolean
  blockReason?: string | null
}

export interface NatatoriosFreeSwimReservation {
  id: string
  memberId: string
  memberFullName: string
  memberDni: string
  activityId: string
  activityName: string
  scheduleId?: string | null
  scheduleLabel?: string | null
  poolId: string
  poolName: string
  spaceId?: string | null
  spaceName?: string | null
  reservationDate: string
  startTime: string
  endTime: string
  seats: number
  status: NatatoriosFreeSwimReservationStatus
  source: NatatoriosFreeSwimSource
  notes?: string | null
  cancellationReason?: string | null
  accessLogId?: string | null
  checkedInAtUtc?: string | null
  cancelledAtUtc?: string | null
  createdAtUtc: string
  updatedAtUtc: string
}

export interface NatatoriosSummary {
  poolsTotal: number
  poolsActive: number
  spacesTotal: number
  spacesActive: number
  activitiesTotal: number
  activitiesActive: number
  levelsTotal: number
  levelsActive: number
  instructorsTotal: number
  instructorsActive: number
  membersTotal: number
  membersActive: number
  familiesTotal: number
  familiesActive: number
  enrollmentsTotal: number
  enrollmentsActive: number
  plansTotal: number
  plansActive: number
  plansCombined: number
  contractsTotal: number
  contractsActive: number
  chargesPending: number
  chargesOverdue: number
  outstandingTotal: number
  paymentsApproved: number
  paymentsApprovedAmount: number
  memberDiscountsActive: number
  familyScalesActive: number
  creditAvailableTotal: number
  debtMembers: number
  debtTotal: number
  attendancePresent: number
  attendanceAbsent: number
  recoveriesPending: number
  recoveriesApproved: number
  assessmentsPending: number
  assessmentsApproved: number
  trialsPending: number
  trialsConfirmed: number
  freeSwimActive: number
  freeSwimCheckedInToday: number
}

export interface NatatoriosPortalMember {
  memberId: string
  fullName: string
  dni: string
  status: 'Active' | 'Inactive' | 'Suspended'
  isOwn: boolean
}

export interface NatatoriosPortalProfile {
  memberId?: string | null
  memberFullName?: string | null
  memberDni?: string | null
  status?: 'Active' | 'Inactive' | 'Suspended' | null
  isResponsible: boolean
  responsibleName?: string | null
  familyGroupNames: string[]
  members: NatatoriosPortalMember[]
}

export interface NatatoriosPortalSchedule {
  scheduleId: string
  activityId: string
  activityName: string
  levelName?: string | null
  dayOfWeek: string
  startTime: string
  endTime: string
  instructorName?: string | null
  poolName?: string | null
  nextDate: string
}

export interface NatatoriosPortalActivity {
  enrollmentId: string
  activityId: string
  activityName: string
  levelName?: string | null
  startDate: string
  endDate?: string | null
  schedules: NatatoriosPortalSchedule[]
}

export interface NatatoriosPortalCredential {
  memberId: string
  hasActiveCredential: boolean
  type?: 'Qr' | 'Nfc' | null
  issuedAtUtc?: string | null
  expiresAtUtc?: string | null
  lastUsedAtUtc?: string | null
}

export interface NatatoriosPortalPayment {
  id: string
  amount: number
  status: NatatoriosPaymentStatus
  paymentMethod: string
  provider: string
  paidAtUtc?: string | null
  createdAtUtc: string
  reversedAmount: number
}

export interface NatatoriosPortalAttendance {
  id: string
  occurrenceDate: string
  status: NatatoriosAttendanceStatus
  activityName: string
  scheduleLabel?: string | null
  scheduleId?: string | null
  instructorName?: string | null
  poolName?: string | null
  siteName?: string | null
  notes?: string | null
  justification?: string | null
}

export interface NatatoriosPortalRecovery {
  id: string
  status: NatatoriosRecoveryStatus
  recoveryDate?: string | null
  recoveryScheduleId?: string | null
  recoveryScheduleLabel?: string | null
  originalDate: string
  reason: string
  requestedAtUtc: string
  approvedAtUtc?: string | null
  usedAtUtc?: string | null
  expiresAtUtc?: string | null
  reviewReason?: string | null
}

export interface NatatoriosPortalDashboard {
  member: NatatoriosPortalMember
  activities: NatatoriosPortalActivity[]
  upcomingClasses: NatatoriosPortalSchedule[]
  totalOutstanding: number
  totalOverdue: number
  pendingCharges: number
  overdueCharges: number
  nextDueDate?: string | null
  nextDueAmount?: number | null
  recentPayments: NatatoriosPortalPayment[]
  recentAttendances: NatatoriosPortalAttendance[]
  pendingRecoveries: number
  approvedRecoveries: number
  credential?: NatatoriosPortalCredential | null
}

export interface NatatoriosPortalChargePage extends NatatoriosPaged<NatatoriosChargeSummary> {
  totalOutstanding: number
}

export type NatatoriosPaymentSubmissionStatus = 'PendingReview' | 'Approved' | 'Rejected'
export type NatatoriosExcessResolution = 'None' | 'Credit' | 'Refund'

export interface NatatoriosPortalEligibleCharge {
  chargeId: string
  memberId: string
  memberFullName: string
  periodYear: number
  periodMonth: number
  dueDate: string
  outstandingAmount: number
  planName: string
  status: NatatoriosChargeStatus
}

export interface NatatoriosPortalBankInfo {
  canPay: boolean
  cbu?: string | null
  alias?: string | null
  holder?: string | null
  bankName?: string | null
}

export interface NatatoriosPaymentSubmissionItem {
  chargeId: string
  memberId: string
  memberFullName: string
  periodYear: number
  periodMonth: number
  amount: number
}

export interface NatatoriosPaymentSubmissionProof {
  id: string
  fileName: string
  contentType: string
  sizeBytes: number
  uploadedAtUtc: string
}

export interface NatatoriosPaymentSubmission {
  id: string
  companyId: string
  familyGroupId?: string | null
  familyGroupName?: string | null
  submittedByUserId: string
  submittedByUserName: string
  payerMemberId?: string | null
  payerMemberName?: string | null
  status: NatatoriosPaymentSubmissionStatus
  totalAmount: number
  currentTotalAmount?: number | null
  declaredAmount: number
  receivedAmount?: number | null
  excessAmount: number
  excessResolution: NatatoriosExcessResolution
  creditMemberId?: string | null
  creditMemberName?: string | null
  refundReference?: string | null
  excessRefundStatus?: 'Pending' | 'Completed' | 'Cancelled' | null
  excessRefundAmount?: number | null
  excessRefundReference?: string | null
  excessRefundMemberId?: string | null
  excessRefundMemberName?: string | null
  excessRefundConfirmedAtUtc?: string | null
  reviewNote?: string | null
  reviewedByUserId?: string | null
  reviewedByUserName?: string | null
  reviewedAtUtc?: string | null
  createdAtUtc: string
  updatedAtUtc: string
  items: NatatoriosPaymentSubmissionItem[]
  proofs: NatatoriosPaymentSubmissionProof[]
}

export interface NatatoriosPendingPaymentSubmission {
  id: string
  submittedByUserName: string
  payerMemberName?: string | null
  familyGroupName?: string | null
  status: NatatoriosPaymentSubmissionStatus
  totalAmount: number
  declaredAmount: number
  receivedAmount?: number | null
  excessAmount: number
  excessResolution: NatatoriosExcessResolution
  refundReference?: string | null
  createdAtUtc: string
  chargeCount: number
  memberCount: number
  proofCount: number
}

// ---------------------------------------------------------------------------
// Reportes (DF-17)
// ---------------------------------------------------------------------------

export type NatatoriosReportKey =
  | 'members'
  | 'enrollments'
  | 'contracts'
  | 'charges'
  | 'payments'
  | 'balances'
  | 'attendance'
  | 'occupancy'
  | 'recoveries'

export type NatatoriosReportFilters = {
  from?: string
  to?: string
  search?: string
  status?: string
  activityId?: string
  scheduleId?: string
  memberId?: string
  date?: string
  overdueOnly?: boolean
  page?: number
  pageSize?: number
}

export interface NatatoriosReportMemberRow {
  memberId: string
  fullName: string
  dni: string
  status: NatatoriosMemberStatus
  joinedOn: string
  email?: string | null
  phone?: string | null
  activeEnrollments: number
  activeContracts: number
  outstandingAmount: number
  creditAvailable: number
}

export interface NatatoriosReportEnrollmentRow {
  enrollmentId: string
  memberId: string
  memberFullName: string
  memberDni: string
  activityId: string
  activityName: string
  levelName?: string | null
  startDate: string
  endDate?: string | null
  status: NatatoriosEnrollmentStatus
  activeSchedules: number
  createdAtUtc: string
}

export interface NatatoriosReportContractRow {
  contractId: string
  memberId: string
  memberFullName: string
  memberDni: string
  planId: string
  planName: string
  monthlyPrice: number
  currency: string
  startDate: string
  endDate?: string | null
  status: NatatoriosContractStatus
  chargesCount: number
  outstandingAmount: number
  createdAtUtc: string
}

export interface NatatoriosReportChargeRow {
  chargeId: string
  memberId: string
  memberFullName: string
  memberDni: string
  contractId: string
  planName: string
  periodYear: number
  periodMonth: number
  periodStartDate: string
  dueDate: string
  currency: string
  totalAmount: number
  paidAmount: number
  outstandingAmount: number
  status: NatatoriosChargeStatus
}

export interface NatatoriosReportPaymentRow {
  paymentId: string
  memberId: string
  memberFullName: string
  memberDni: string
  amount: number
  appliedAmount: number
  unappliedAmount: number
  reversedAmount: number
  currency: string
  paymentMethod: NatatoriosPaymentMethod
  status: NatatoriosPaymentStatus
  origin: NatatoriosPaymentOrigin
  provider: string
  paidAtUtc?: string | null
  confirmedAtUtc?: string | null
  createdAtUtc: string
}

export interface NatatoriosReportBalanceRow {
  memberId: string
  fullName: string
  dni: string
  status: NatatoriosMemberStatus
  creditAvailable: number
  outstandingDebt: number
  overdueDebt: number
  outstandingCharges: number
  overdueCharges: number
}

export interface NatatoriosReportAttendanceRow {
  attendanceId: string
  memberId: string
  memberFullName: string
  memberDni: string
  enrollmentId: string
  activityId: string
  activityName: string
  scheduleId?: string | null
  occurrenceDate: string
  status: NatatoriosAttendanceStatus
  notes?: string | null
}

export interface NatatoriosReportOccupancyRow {
  date: string
  scheduleId: string
  activityId: string
  activityName: string
  poolId?: string | null
  poolName?: string | null
  startTime: string
  endTime: string
  capacity?: number | null
  occupied: number
  available: number
  blocked: boolean
  blockReason?: string | null
}

export interface NatatoriosReportRecoveryRow {
  recoveryId: string
  memberId: string
  memberFullName: string
  memberDni: string
  originalActivityId: string
  originalActivityName: string
  originalScheduleId?: string | null
  originalDayOfWeek?: string | null
  originalStartTime?: string | null
  originalEndTime?: string | null
  originalDate: string
  recoveryScheduleId?: string | null
  recoveryDayOfWeek?: string | null
  recoveryStartTime?: string | null
  recoveryEndTime?: string | null
  recoveryDate?: string | null
  status: NatatoriosRecoveryStatus
  reason: string
  requestedAtUtc: string
  approvedAtUtc?: string | null
  usedAtUtc?: string | null
  expiresAtUtc?: string | null
}


export interface NatatoriosSiteOption {
  id: string
  name: string
  code?: string | null
}
