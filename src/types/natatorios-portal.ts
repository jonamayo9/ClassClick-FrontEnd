export interface NatatoriosPortalPlanSchedule {
  scheduleId: string
  dayOfWeek: string
  startTime: string
  endTime: string
  poolName?: string | null
  siteName?: string | null
}

export interface NatatoriosPortalPlanActivity {
  activityId: string
  activityName: string
  levelId?: string | null
  levelName?: string | null
  instructorName?: string | null
  schedules: NatatoriosPortalPlanSchedule[]
}

export interface NatatoriosPortalPlan {
  contractId: string
  planId: string
  planName: string
  status: string
  startDate: string
  endDate?: string | null
  billingDay?: number | null
  monthlyPrice: number
  currency: string
  notes?: string | null
  weeklyClasses: number
  unlimitedClasses: boolean
  monthlyClassLimit?: number | null
  classesUsed: number
  classesAvailable?: number | null
  activities: NatatoriosPortalPlanActivity[]
}

export interface NatatoriosPortalAssessmentSkill {
  name: string
  score?: number | null
  achieved: boolean
  notes?: string | null
}

export interface NatatoriosPortalAssessment {
  id: string
  date: string
  activityId: string
  activityName: string
  levelName?: string | null
  recommendedLevelName?: string | null
  generalResult?: string | null
  achievedSkills: number
  totalSkills: number
  evaluatorName?: string | null
  observations?: string | null
  skills: NatatoriosPortalAssessmentSkill[]
}

export interface NatatoriosPortalLevelHistory {
  id: string
  date: string
  fromLevelName?: string | null
  toLevelName: string
  reason?: string | null
  changedByName?: string | null
}

export interface NatatoriosPortalLevels {
  totalLevels: number
  activities: { activityId: string; activityName: string; levelId?: string | null; levelName?: string | null }[]
  history: NatatoriosPortalLevelHistory[]
  assessments: NatatoriosPortalAssessment[]
}

export interface NatatoriosPortalGridItem {
  scheduleId: string
  activityId: string
  activityName: string
  levelName?: string | null
  dayOfWeek: string
  startTime: string
  endTime: string
  instructorName?: string | null
  poolName?: string | null
  siteName?: string | null
  capacity?: number | null
}

export interface NatatoriosPortalReservation {
  id: string
  activityId: string
  activityName: string
  date: string
  startTime: string
  endTime: string
  poolName: string
  siteName?: string | null
  spaceName?: string | null
  seats: number
  status: string
  source: string
  createdAtUtc: string
}

export interface NatatoriosPortalChargeDetail {
  id: string
  contractId: string
  planName: string
  periodYear: number
  periodMonth: number
  dueDate: string
  originalAmount: number
  discountPercentage: number
  discountAmount: number
  discountSource: string
  lateFeeAmount: number
  totalAmount: number
  paidAmount: number
  outstandingAmount: number
  currency: string
  status: string
  payments: { id: string; amount: number; appliedAmount: number; method: string; status: string; provider: string; paidAtUtc?: string | null }[]
  submissions: { id: string; declaredAmount: number; totalAmount: number; status: string; createdAtUtc: string; reviewNote?: string | null; proofs: { id: string; fileName?: string | null }[] }[]
}

export interface NatatoriosPortalPaymentDetail {
  id: string
  amount: number
  appliedAmount: number
  reversedAmount: number
  currency: string
  status: string
  method: string
  provider: string
  paidAtUtc?: string | null
  createdAtUtc: string
  submissionId?: string | null
  allocations: { chargeId: string; periodYear: number; periodMonth: number; planName: string; appliedAmount: number }[]
  proofs: { id: string; fileName?: string | null }[]
}
