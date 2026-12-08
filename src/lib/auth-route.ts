import { useAuth } from '@/stores/auth'
import { hasPermission } from '@/hooks/usePermission'

/**
 * Resolución ÚNICA de la ruta de inicio según el contexto autenticado.
 * Regla de routing:
 *   - StructureType == Group  → /group-admin/{slug}
 *   - Child/Individual Deportiva → /admin
 *   - Child/Individual Educativa → /educativa/{slug}/commissions
 *   - superadmin → /superadmin
 *   - resto de roles → su home.
 * Evita que cualquier flujo (login, restore, landing, notificaciones) caiga
 * en /admin con un Group o una empresa Educativa activos.
 */
export function resolveHomePath(): string {
  const s = useAuth.getState()
  const role = (s.activeRole?.toLowerCase() ?? s.user?.systemRole?.toLowerCase() ?? '')

  if (!s.token || !s.user) return '/login'

  const company = (s.companies ?? []).find((c) => (c.slug ?? c.companySlug) === s.activeCompanySlug)

  if (s.mode === 'group' || company?.structureType === 'Group') {
    return s.activeCompanySlug ? `/group-admin/${s.activeCompanySlug}` : '/login'
  }

  if (role === 'superadmin') return '/superadmin'

  if (company?.vertical === 'Fitness') {
    const slug = s.activeCompanySlug
    if (role === 'admin' && slug) {
      if (hasPermission('fitness-dashboard')) return `/fitness/${slug}/dashboard`
      if (hasPermission('fitness-admin-management')) return `/fitness/${slug}/permissions`
      if (hasPermission('fitness-modalities')) return `/fitness/${slug}/modalities`
      if (hasPermission('fitness-plans')) return `/fitness/${slug}/plans`
      if (hasPermission('fitness-members')) return `/fitness/${slug}/members`
      if (hasPermission('fitness-memberships')) return `/fitness/${slug}/memberships`
      if (hasPermission('fitness-charges')) return `/fitness/${slug}/charges`
      if (hasPermission('fitness-payments')) return `/fitness/${slug}/payments`
      if (hasPermission('fitness-schedules')) return `/fitness/${slug}/schedules`
      if (hasPermission('fitness-waitlist')) return `/fitness/${slug}/waitlist`
      if (hasPermission('fitness-capacity-override')) return `/fitness/${slug}/capacity-overrides`
      if (hasPermission('fitness-settings')) return `/fitness/${slug}/settings`
    }
    if (role === 'student' && slug) return `/fitness/${slug}/student/payments`
    return '/fitness'
  }

  if (company?.vertical === 'Natatorios') {
    const slug = s.activeCompanySlug
    if (role === 'natatoriosinstructor' && slug) return `/natatorios/${slug}/instructor`;
    if (role === 'admin' && slug) {
      if (hasPermission('natatorios-dashboard')) return `/natatorios/${slug}`
      if (hasPermission('natatorios-members')) return `/natatorios/${slug}/members`
      if (hasPermission('natatorios-families')) return `/natatorios/${slug}/families`
      if (hasPermission('natatorios-plans')) return `/natatorios/${slug}/plans`
      if (hasPermission('natatorios-charges') || hasPermission('natatorios-charges-view')) return `/natatorios/${slug}/billing`
      if (hasPermission('natatorios-payments') || hasPermission('natatorios-payments-view')) return `/natatorios/${slug}/payments`
      if (hasPermission('natatorios-credits')) return `/natatorios/${slug}/balances`
      if (hasPermission('natatorios-discounts')) return `/natatorios/${slug}/discounts`
      if (hasPermission('natatorios-debt')) return `/natatorios/${slug}/debt`
      if (hasPermission('natatorios-finance-settings')) return `/natatorios/${slug}/finance/settings`
      if (hasPermission('natatorios-attendance') || hasPermission('natatorios-attendance-view') || hasPermission('natatorios-attendance-justify')) return `/natatorios/${slug}/attendance`
      if (hasPermission('natatorios-attendance-settings')) return `/natatorios/${slug}/attendance/settings`
      if (hasPermission('natatorios-access-validate') || hasPermission('natatorios-access-view')) return `/natatorios/${slug}/access`
      if (hasPermission('natatorios-credentials')) return `/natatorios/${slug}/credentials`
      if (hasPermission('natatorios-recoveries') || hasPermission('natatorios-recoveries-view')) return `/natatorios/${slug}/recoveries`
      if (hasPermission('natatorios-assessments-view') || hasPermission('natatorios-assessments-manage') || hasPermission('natatorios-assessments-teacher') || hasPermission('natatorios-level-changes-authorize')) return `/natatorios/${slug}/assessments`
      if (hasPermission('natatorios-trial-classes-view') || hasPermission('natatorios-trial-classes-manage') || hasPermission('natatorios-trial-classes-teacher')) return `/natatorios/${slug}/trial-classes`
      if (hasPermission('natatorios-free-swim-view') || hasPermission('natatorios-free-swim-manage') || hasPermission('natatorios-free-swim-checkin') || hasPermission('natatorios-free-swim-policies')) return `/natatorios/${slug}/free-swim`
      if (hasPermission('natatorios-calendar')) return `/natatorios/${slug}/calendar`
      if (hasPermission('natatorios-schedules')) return `/natatorios/${slug}/schedules`
      if (hasPermission('natatorios-instructors')) return `/natatorios/${slug}/instructors`
      if (hasPermission('natatorios-activities')) return `/natatorios/${slug}/activities`
      if (hasPermission('natatorios-levels')) return `/natatorios/${slug}/levels`
      if (hasPermission('natatorios-facilities')) return `/natatorios/${slug}/pools`
      if (hasPermission('natatorios-admin-management')) return `/natatorios/${slug}/permissions`
      if (hasPermission('natatorios-settings')) return `/natatorios/${slug}/company`
    }
    if (role === 'student' && slug) return `/natatorios/${slug}/student`
    return '/natatorios'
  }

  if (role === 'admin') {
    if (company?.vertical === 'Educativa') {
      if (!s.activeCompanySlug) return '/admin'
      // Envía al primer módulo permitido según una prioridad clara; nunca a una ruta prohibida.
      const base = `/educativa/${s.activeCompanySlug}`
      const priorities: { code: string; path: string }[] = [
        { code: 'dashboard', path: base },
        { code: 'students', path: `${base}/alumnos` },
        { code: 'records', path: `${base}/records` },
        { code: 'trainings', path: `${base}/formaciones` },
        { code: 'commissions', path: `${base}/commissions` },
        { code: 'teachers', path: `${base}/docentes` },
        { code: 'attendance', path: `${base}/asistencias` },
        { code: 'certifications', path: `${base}/certificaciones` },
        { code: 'graduates', path: `${base}/graduados` },
        { code: 'promotions', path: `${base}/promociones` },
        { code: 'cuotas', path: `${base}/pagos` },
        { code: 'institution-settings', path: `${base}/config-pagos` },
        { code: 'admin-management', path: `${base}/permissions` },
        { code: 'billing', path: `${base}/billing` },
      ]
      const first = priorities.find((p) => hasPermission(p.code))
      return first ? first.path : `${base}/profile`
    }
    return '/admin'
  }

  if (role === 'teacher') return '/teacher'
  if (role === 'docente') return '/docente'
  if (role === 'delegate') return '/delegate'
  if (role === 'eventoperator') return '/event-operator'

  if (role === 'guardian') {
    return company?.vertical === 'Educativa' && s.activeCompanySlug
      ? `/familia/${s.activeCompanySlug}`
      : '/login'
  }

  if (role === 'student') {
    return company?.vertical === 'Educativa' ? '/estudiante' : '/student'
  }

  return '/login'
}