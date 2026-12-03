export interface NatatoriosDashboardMoney {
  currency: string
  amount: number
}

export interface NatatoriosDashboardSegment {
  key: string
  label: string
  count: number
  percentage: number
  color?: string
  navigateTo?: string
}

export interface NatatoriosDashboardScoreFactor {
  name: string
  value: number | null
  weight: number
  effectiveWeight: number
  contribution: number
  status: 'ok' | 'warning' | 'danger'
}

export interface NatatoriosDashboardScorePenalty {
  type: string
  description: string
  count: number
  points: number
  maxPoints: number
}

export interface NatatoriosDashboardScore {
  hasData: boolean
  partial: boolean
  value: number
  label: string
  severity: 'ok' | 'warning' | 'danger' | 'insufficient'
  factors: NatatoriosDashboardScoreFactor[]
  penalties: NatatoriosDashboardScorePenalty[]
}

export interface NatatoriosDashboardKpis {
  activeMembers: number
  newMembers: number
  activeEnrollments: number
  enrolledMembers: number
  income: NatatoriosDashboardMoney[]
  debt: NatatoriosDashboardMoney[]
  debtMembers: number
  occupancy: number | null
  collectionRate: number | null
  billedAmount: number
  collectedOnBilledAmount: number
  billingCurrency: string
}

export interface NatatoriosDashboardDistributions {
  members: NatatoriosDashboardSegment[]
  charges: NatatoriosDashboardSegment[]
  enrollmentsByActivity: NatatoriosDashboardSegment[]
  attendance: NatatoriosDashboardSegment[]
}

export interface NatatoriosDashboardOperations {
  accessAllowed: number
  accessDenied: number
  accessManual: number
  includeManualAccess: boolean
  attendance: number
  freeSwimReservations: number
  trials: number
  occupancyNow: number | null
}

export interface NatatoriosDashboardCapture {
  trialsPending: number
  trialsConfirmed: number
  trialsConverted: number
  trialsPaidWithoutCapacity: number
  recoveriesPending: number
  recoveriesUsed: number
  assessmentsPending: number
  levelChanges: number
}

export interface NatatoriosDashboardOccupancyPool {
  poolId: string
  poolName: string
  capacity: number
  occupied: number
  percentage: number
  hasCapacity: boolean
}

export interface NatatoriosDashboardOccupancySchedule {
  scheduleId: string
  activityName: string
  poolName: string
  timeLabel: string
  capacity: number
  occupied: number
  percentage: number
  hasCapacity: boolean
}

export interface NatatoriosDashboardOccupancy {
  period: number | null
  todayByPool: NatatoriosDashboardOccupancyPool[]
  todayBySchedule: NatatoriosDashboardOccupancySchedule[]
}

export interface NatatoriosDashboardAlert {
  type: string
  label: string
  count: number
  amount: number | null
  currency: string | null
  severity: 'critical' | 'high' | 'medium' | 'low' | string
}

export interface NatatoriosDashboardUpcomingItem {
  chargeId: string
  memberId: string
  memberName: string
  planName: string
  periodYear: number
  periodMonth: number
  dueDate: string
  totalAmount: number
  outstandingAmount: number
  currency: string
  status: string
}

export interface NatatoriosDashboardUpcoming {
  total: number
  items: NatatoriosDashboardUpcomingItem[]
}

export interface NatatoriosDashboardCapabilities {
  members: boolean
  enrollments: boolean
  payments: boolean
  charges: boolean
  attendance: boolean
  access: boolean
  trials: boolean
  recoveries: boolean
  assessments: boolean
  occupancy: boolean
  credentials: boolean
  financeSettings: boolean
  includeManualAccess: boolean
}

export interface NatatoriosDashboardOverview {
  generatedAtUtc: string
  period: {
    from: string
    to: string
    today: string
    timeZone: string
  }
  capabilities: NatatoriosDashboardCapabilities
  score: NatatoriosDashboardScore
  kpis: NatatoriosDashboardKpis
  distributions: NatatoriosDashboardDistributions
  operationsToday: NatatoriosDashboardOperations
  capture: NatatoriosDashboardCapture
  occupancy: NatatoriosDashboardOccupancy
  alerts: NatatoriosDashboardAlert[]
  upcoming: NatatoriosDashboardUpcoming
  occupancyRangeClamped: boolean
}

export interface NatatoriosDashboardEvolutionPoint {
  period: string
  value: number
}

export interface NatatoriosDashboardEvolution {
  income: NatatoriosDashboardEvolutionPoint[]
  membersJoined: NatatoriosDashboardEvolutionPoint[]
  membersLeft: NatatoriosDashboardEvolutionPoint[]
}

export interface NatatoriosDashboardDetailPage<T = Record<string, unknown>> {
  total: number
  page: number
  pageSize: number
  items: T[]
}
