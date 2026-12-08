export type ClickyScreenKey =
  | 'dashboard'
  | 'members'
  | 'families'
  | 'enrollments'
  | 'plans'
  | 'contracts'
  | 'billing'
  | 'payments'
  | 'submissions'
  | 'debt'
  | 'discounts'
  | 'finance-settings'
  | 'pools'
  | 'activities'
  | 'levels'
  | 'instructors'
  | 'schedules'
  | 'calendar'
  | 'attendance'
  | 'access'
  | 'credentials'
  | 'recoveries'
  | 'assessments'
  | 'trials'
  | 'free-swim'
  | 'reports'
  | 'audit'
  | 'permissions'
  | 'company'
  | 'instructor'
  | 'student'
  | 'generic'

interface ScreenContext {
  screen: ClickyScreenKey
  moduleKey: string
}

const MODULE_BY_SCREEN: Record<ClickyScreenKey, string> = {
  dashboard: 'natatorios_dashboard',
  members: 'natatorios_members',
  families: 'natatorios_families',
  enrollments: 'natatorios_members',
  plans: 'natatorios_plans',
  contracts: 'natatorios_plans',
  billing: 'natatorios_payments',
  payments: 'natatorios_payments',
  submissions: 'natatorios_payments',
  debt: 'natatorios_debt',
  discounts: 'natatorios_plans',
  'finance-settings': 'natatorios_finance',
  pools: 'natatorios_facilities',
  activities: 'natatorios_activities',
  levels: 'natatorios_levels',
  instructors: 'natatorios_instructors',
  schedules: 'natatorios_schedules',
  calendar: 'natatorios_calendar',
  attendance: 'natatorios_attendance',
  access: 'natatorios_access',
  credentials: 'natatorios_credentials',
  recoveries: 'natatorios_recoveries',
  assessments: 'natatorios_assessments',
  trials: 'natatorios_trial_classes',
  'free-swim': 'natatorios_free_swim',
  reports: 'natatorios_reports',
  audit: 'natatorios_audit',
  permissions: 'natatorios_permissions',
  company: 'natatorios_company',
  instructor: 'natatorios_instructors',
  student: 'natatorios_portal',
  generic: 'natatorios',
}

const SCREEN_PATTERNS: Array<{ pattern: RegExp; screen: ClickyScreenKey }> = [
  { pattern: /\/natatorios\/[^/]+\/student(?:\/|$)/, screen: 'student' },
  { pattern: /\/natatorios\/[^/]+\/instructor(?:\/|$)/, screen: 'instructor' },
  { pattern: /\/natatorios\/[^/]+\/pools(?:\/|$)/, screen: 'pools' },
  { pattern: /\/natatorios\/[^/]+\/activities(?:\/|$)/, screen: 'activities' },
  { pattern: /\/natatorios\/[^/]+\/levels(?:\/|$)/, screen: 'levels' },
  { pattern: /\/natatorios\/[^/]+\/instructors(?:\/|$)/, screen: 'instructors' },
  { pattern: /\/natatorios\/[^/]+\/schedules(?:\/|$)/, screen: 'schedules' },
  { pattern: /\/natatorios\/[^/]+\/calendar(?:\/|$)/, screen: 'calendar' },
  { pattern: /\/natatorios\/[^/]+\/attendance(?:\/|$)/, screen: 'attendance' },
  { pattern: /\/natatorios\/[^/]+\/access(?:\/|$)/, screen: 'access' },
  { pattern: /\/natatorios\/[^/]+\/credentials(?:\/|$)/, screen: 'credentials' },
  { pattern: /\/natatorios\/[^/]+\/recoveries(?:\/|$)/, screen: 'recoveries' },
  { pattern: /\/natatorios\/[^/]+\/assessments(?:\/|$)/, screen: 'assessments' },
  { pattern: /\/natatorios\/[^/]+\/trial-classes(?:\/|$)/, screen: 'trials' },
  { pattern: /\/natatorios\/[^/]+\/free-swim(?:\/|$)/, screen: 'free-swim' },
  { pattern: /\/natatorios\/[^/]+\/members(?:\/|$)/, screen: 'members' },
  { pattern: /\/natatorios\/[^/]+\/families(?:\/|$)/, screen: 'families' },
  { pattern: /\/natatorios\/[^/]+\/enrollments(?:\/|$)/, screen: 'enrollments' },
  { pattern: /\/natatorios\/[^/]+\/plans(?:\/|$)/, screen: 'plans' },
  { pattern: /\/natatorios\/[^/]+\/contracts(?:\/|$)/, screen: 'contracts' },
  { pattern: /\/natatorios\/[^/]+\/billing(?:\/|$)/, screen: 'billing' },
  { pattern: /\/natatorios\/[^/]+\/payments(?:\/|$)/, screen: 'payments' },
  { pattern: /\/natatorios\/[^/]+\/payment-submissions(?:\/|$)/, screen: 'submissions' },
  { pattern: /\/natatorios\/[^/]+\/debt(?:\/|$)/, screen: 'debt' },
  { pattern: /\/natatorios\/[^/]+\/discounts(?:\/|$)/, screen: 'discounts' },
  { pattern: /\/natatorios\/[^/]+\/finance\/settings(?:\/|$)/, screen: 'finance-settings' },
  { pattern: /\/natatorios\/[^/]+\/reports(?:\/|$)/, screen: 'reports' },
  { pattern: /\/natatorios\/[^/]+\/audit(?:\/|$)/, screen: 'audit' },
  { pattern: /\/natatorios\/[^/]+\/permissions(?:\/|$)/, screen: 'permissions' },
  { pattern: /\/natatorios\/[^/]+\/company(?:\/|$)/, screen: 'company' },
  { pattern: /\/natatorios\/[^/]+\/?(?:$|\?)/, screen: 'dashboard' },
]

export function clickyScreenForPath(pathname: string): ScreenContext {
  for (const entry of SCREEN_PATTERNS) {
    if (entry.pattern.test(pathname)) {
      return { screen: entry.screen, moduleKey: MODULE_BY_SCREEN[entry.screen] }
    }
  }

  return { screen: 'generic', moduleKey: MODULE_BY_SCREEN.generic }
}
