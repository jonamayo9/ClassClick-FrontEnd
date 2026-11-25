import type { Page } from '@playwright/test'

export type Vertical = 'Deportiva' | 'Educativa' | 'Fitness' | 'Natatorios'
export type Role =
  | 'admin'
  | 'student'
  | 'guardian'
  | 'docente'
  | 'teacher'
  | 'delegate'
  | 'natatoriosinstructor'
  | 'superadmin'

export interface SessionOptions {
  role: Role
  vertical: Vertical
  slug: string
  name?: string
  structureType?: 'Individual' | 'Group'
  mode?: 'direct' | 'group'
}

const DEPORTIVA_MODULES = [
  'documents', 'payments', 'access', 'matches', 'tournaments', 'clothing',
  'news', 'sponsors', 'events', 'public_page',
]

const EDUCATIVE_PERMISSIONS = [
  'dashboard', 'students', 'records', 'attendance', 'cuotas', 'news', 'promotions',
  'trainings', 'commissions', 'teachers', 'certifications', 'graduates',
  'institution-settings', 'admin-management', 'billing',
]

const FITNESS_PERMISSIONS = [
  'fitness-dashboard', 'fitness-admin-management', 'fitness-settings',
  'fitness-modalities', 'fitness-plans', 'fitness-members', 'fitness-memberships',
  'fitness-charges', 'fitness-payments', 'fitness-schedules', 'fitness-waitlist',
  'fitness-capacity-override', 'fitness-attendance', 'fitness-documents',
]

const NATATORIOS_PERMISSIONS = [
  'natatorios-dashboard', 'natatorios-members', 'natatorios-families',
  'natatorios-facilities', 'natatorios-activities', 'natatorios-levels',
  'natatorios-instructors', 'natatorios-schedules', 'natatorios-calendar',
  'natatorios-plans', 'natatorios-charges', 'natatorios-charges-view',
  'natatorios-payments', 'natatorios-payments-view', 'natatorios-credits',
  'natatorios-discounts', 'natatorios-debt', 'natatorios-finance-settings',
  'natatorios-attendance', 'natatorios-attendance-view', 'natatorios-attendance-justify',
  'natatorios-attendance-settings', 'natatorios-access-validate', 'natatorios-access-view',
  'natatorios-credentials', 'natatorios-recoveries', 'natatorios-recoveries-view',
  'natatorios-assessments-view', 'natatorios-assessments-manage',
  'natatorios-assessments-teacher', 'natatorios-level-changes-authorize',
  'natatorios-trial-classes-view', 'natatorios-trial-classes-manage',
  'natatorios-trial-classes-teacher', 'natatorios-free-swim-view',
  'natatorios-free-swim-manage', 'natatorios-free-swim-checkin',
  'natatorios-free-swim-policies', 'natatorios-reports', 'natatorios-admin-management',
  'natatorios-settings',
]

const FITNESS_MODULES = [
  'documents', 'payments', 'access', 'clothing', 'news', 'public_page',
  'fitness_memberships', 'fitness_modalities', 'fitness_waitlist', 'fitness_attendance',
]

const NATATORIOS_MODULES = [
  'documents', 'payments', 'access', 'clothing', 'news', 'public_page',
  'natatorios_dashboard', 'natatorios_facilities', 'natatorios_activities',
  'natatorios_levels', 'natatorios_instructors', 'natatorios_schedules',
  'natatorios_calendar', 'natatorios_attendance', 'natatorios_makeups',
  'natatorios_members', 'natatorios_families', 'natatorios_plans',
  'natatorios_payments', 'natatorios_assessments', 'natatorios_trial_classes',
  'natatorios_free_swim', 'natatorios_reports',
]

function allTrue(codes: string[]) {
  return Object.fromEntries(codes.map((code) => [code, true]))
}

export function buildCompany({ role, vertical, slug, name, structureType = 'Individual' }: SessionOptions) {
  const modules = vertical === 'Fitness'
    ? FITNESS_MODULES
    : vertical === 'Natatorios'
      ? NATATORIOS_MODULES
      : DEPORTIVA_MODULES
  const permissions = vertical === 'Educativa'
    ? EDUCATIVE_PERMISSIONS
    : vertical === 'Fitness'
      ? FITNESS_PERMISSIONS
      : vertical === 'Natatorios'
        ? NATATORIOS_PERMISSIONS
        : []

  return {
    id: `company-${slug}`,
    companyId: `company-${slug}`,
    slug,
    companySlug: slug,
    name: name ?? `Institución ${vertical}`,
    companyName: name ?? `Institución ${vertical}`,
    role,
    activeRole: role,
    logoUrl: '',
    LogoUrl: '',
    modules: allTrue(modules),
    permissions: allTrue(permissions),
    isActive: true,
    operationalStatus: 'Active',
    structureType,
    vertical,
    children: [],
  }
}

export function buildSession(options: SessionOptions) {
  const company = buildCompany(options)
  const user = {
    id: 'e2e-user',
    email: `${options.role}@e2e.local`,
    name: `Usuario ${options.role}`,
    firstName: 'Usuario',
    lastName: options.role,
    systemRole: options.role,
    isSuperAdmin: options.role === 'superadmin',
    companies: [company],
  }
  return {
    company,
    user,
    storage: {
      token: 'e2e-token',
      refreshToken: 'e2e-refresh-token',
      expiresAt: new Date(Date.now() + 60 * 60 * 1000).toISOString(),
      slug: options.slug,
      role: options.role,
      mode: options.mode ?? 'direct',
    },
  }
}

/** Inyecta una sesión sintética completa antes de que la app arranque. */
export async function seedSession(page: Page, options: SessionOptions) {
  const session = buildSession(options)
  await page.addInitScript((data) => {
    localStorage.setItem('classclick_browser_session_id', 'e2e-session')
    sessionStorage.setItem('classclick_tab_session_id', 'e2e-session')
    localStorage.setItem('classclick_token', data.storage.token)
    localStorage.setItem('classclick_refresh_token', data.storage.refreshToken)
    localStorage.setItem('classclick_access_token_expires_at_utc', data.storage.expiresAt)
    localStorage.setItem('classclick_user', JSON.stringify(data.user))
    localStorage.setItem('classclick_companies', JSON.stringify([data.company]))
    localStorage.setItem('classclick_active_company_slug', data.storage.slug)
    localStorage.setItem('classclick_active_role', data.storage.role)
    localStorage.setItem('classclick_active_context', JSON.stringify({
      companySlug: data.storage.slug,
      role: data.storage.role,
      mode: data.storage.mode,
    }))
  }, session)
  return session
}
