import { apiService } from '@/lib/api'
import { natatoriosApi } from '@/lib/natatorios-api'
import type {
  NatatoriosActivity,
  NatatoriosContract,
  NatatoriosEnrollment,
  NatatoriosFamilyGroupSummary,
  NatatoriosInstructor,
  NatatoriosLevel,
  NatatoriosPaged,
  NatatoriosPlan,
  NatatoriosPool,
  NatatoriosSchedule,
  NatatoriosSpace,
} from '@/types/natatorios'
import type { RemoteComboboxOption, RemoteOptionPage } from '@/components/ui/remote-combobox'
import { dayLabel, scheduleTimeLabel } from './lib'

export const REMOTE_PAGE_SIZE = 20

function activeLabel(isActive: boolean) {
  return isActive ? 'Activo' : 'Inactivo'
}

function toPage<T>(
  result: NatatoriosPaged<T>,
  map: (item: T) => RemoteComboboxOption,
): RemoteOptionPage {
  return {
    items: result.items.map(map),
    page: result.page,
    totalPages: result.totalPages,
  }
}

function adminUrl(slug: string, domain: string) {
  return `/api/admin/${slug}/natatorios/${domain}`
}

function params(values: Record<string, string | number | boolean | null | undefined>) {
  const search = new URLSearchParams()
  for (const [key, value] of Object.entries(values)) {
    if (value === undefined || value === null || value === '') continue
    search.set(key, String(value))
  }
  const text = search.toString()
  return text ? `?${text}` : ''
}

/**
 * Clave de caché estable para RemoteCombobox. Debe incluir todos los filtros
 * usados por fetchPage: dos listas con la misma entidad pero distintos filtros
 * (por ejemplo todas las piletas vs. sólo activas) no pueden compartir clave.
 */
export { remoteLookupKey } from './remote-lookup-key'

export const remoteLookups = {
  members: async (slug: string, search: string, page: number): Promise<RemoteOptionPage> => {
    const result = await natatoriosApi.members.lookup(slug, {
      query: search || undefined,
      page,
      pageSize: REMOTE_PAGE_SIZE,
    })
    return toPage(result, (member) => ({
      value: member.id,
      label: member.fullName,
      description: `DNI ${member.dni} · ${member.status === 'Active' ? 'Activo' : 'Inactivo'}`,
      disabled: member.status !== 'Active',
      data: member,
    }))
  },

  creditMembers: async (slug: string, search: string, page: number): Promise<RemoteOptionPage> => {
    const result = await natatoriosApi.balances.lookupMembers(slug, search, page, REMOTE_PAGE_SIZE)
    return toPage(result, (member) => ({
      value: member.id,
      label: member.fullName,
      description: `DNI ${member.dni} · ${member.status === 'Active' ? 'Activo' : 'Inactivo'}`,
      disabled: member.status !== 'Active',
      data: member,
    }))
  },

  activities: async (
    slug: string,
    search: string,
    page: number,
    options: { isActive?: boolean; isFreeSwim?: boolean } = {},
  ): Promise<RemoteOptionPage> => {
    const result = await apiService.get<NatatoriosPaged<NatatoriosActivity>>(
      `${adminUrl(slug, 'activities')}${params({
        search: search || undefined,
        page,
        pageSize: REMOTE_PAGE_SIZE,
        isActive: options.isActive,
        isFreeSwim: options.isFreeSwim,
      })}`,
    )
    return toPage(result, (activity) => ({
      value: activity.id,
      label: activity.name,
      description: `${activity.usesLevels ? 'Con niveles' : 'Sin niveles'} · ${activeLabel(activity.isActive)}`,
      disabled: !activity.isActive,
      data: activity,
    }))
  },

  levels: async (
    slug: string,
    search: string,
    page: number,
    options: { isActive?: boolean } = {},
  ): Promise<RemoteOptionPage> => {
    const result = await apiService.get<NatatoriosPaged<NatatoriosLevel>>(
      `${adminUrl(slug, 'levels')}${params({
        search: search || undefined,
        page,
        pageSize: REMOTE_PAGE_SIZE,
        isActive: options.isActive,
      })}`,
    )
    return toPage(result, (level) => ({
      value: level.id,
      label: level.name,
      description: activeLabel(level.isActive),
      disabled: !level.isActive,
      data: level,
    }))
  },

  instructors: async (
    slug: string,
    search: string,
    page: number,
    options: { isActive?: boolean; activityId?: string } = {},
  ): Promise<RemoteOptionPage> => {
    const result = await apiService.get<NatatoriosPaged<NatatoriosInstructor>>(
      `${adminUrl(slug, 'instructors')}${params({
        search: search || undefined,
        page,
        pageSize: REMOTE_PAGE_SIZE,
        isActive: options.isActive,
        activityId: options.activityId,
      })}`,
    )
    return toPage(result, (instructor) => ({
      value: instructor.userId,
      label: instructor.fullName,
      description: [instructor.dni ? `DNI ${instructor.dni}` : null, activeLabel(instructor.isActive)]
        .filter(Boolean)
        .join(' · '),
      disabled: !instructor.isActive,
      data: instructor,
    }))
  },

  pools: async (
    slug: string,
    search: string,
    page: number,
    options: { isActive?: boolean } = {},
  ): Promise<RemoteOptionPage> => {
    const result = await apiService.get<NatatoriosPaged<NatatoriosPool>>(
      `${adminUrl(slug, 'pools')}${params({
        search: search || undefined,
        page,
        pageSize: REMOTE_PAGE_SIZE,
        isActive: options.isActive,
      })}`,
    )
    return toPage(result, (pool) => ({
      value: pool.id,
      label: pool.name,
      description: activeLabel(pool.isActive),
      disabled: !pool.isActive,
      data: pool,
    }))
  },

  spaces: async (
    slug: string,
    poolId: string,
    search: string,
    page: number,
  ): Promise<RemoteOptionPage> => {
    const result = await apiService.get<NatatoriosPaged<NatatoriosSpace>>(
      `${adminUrl(slug, `pools/${poolId}/spaces`)}${params({
        search: search || undefined,
        page,
        pageSize: REMOTE_PAGE_SIZE,
      })}`,
    )
    return toPage(result, (space) => ({
      value: space.id,
      label: space.name,
      description: `${space.kind === 'Lane' ? 'Carril' : 'Sector'} · ${activeLabel(space.isActive)}`,
      disabled: !space.isActive,
      data: space,
    }))
  },

  schedules: async (
    slug: string,
    search: string,
    page: number,
    filters: { activityId?: string; levelId?: string; instructorId?: string; poolId?: string; isActive?: boolean } = {},
  ): Promise<RemoteOptionPage> => {
    const result = await apiService.get<NatatoriosPaged<NatatoriosSchedule>>(
      `${adminUrl(slug, 'schedules')}${params({
        search: search || undefined,
        page,
        pageSize: REMOTE_PAGE_SIZE,
        activityId: filters.activityId,
        levelId: filters.levelId,
        instructorId: filters.instructorId,
        poolId: filters.poolId,
        isActive: filters.isActive,
      })}`,
    )
    return toPage(result, (schedule) => ({
      value: schedule.id,
      label: `${schedule.activityName} · ${dayLabel(schedule.dayOfWeek)} ${scheduleTimeLabel(schedule.startTime, schedule.endTime)}`,
      description: [schedule.levelName, schedule.instructorName, schedule.poolName].filter(Boolean).join(' · '),
      disabled: !schedule.isActive,
      data: schedule,
    }))
  },

  plans: async (slug: string, search: string, page: number): Promise<RemoteOptionPage> => {
    const result = await natatoriosApi.plans.list(slug, {
      search: search || undefined,
      isActive: 'true',
      page,
      pageSize: REMOTE_PAGE_SIZE,
    })
    return toPage(result, (plan: NatatoriosPlan) => ({
      value: plan.id,
      label: plan.name,
      description: `${plan.currency} ${plan.monthlyPrice.toLocaleString('es-AR')} · ${activeLabel(plan.isActive)}`,
      disabled: !plan.isActive,
      data: plan,
    }))
  },

  contracts: async (
    slug: string,
    search: string,
    page: number,
    options: { memberId?: string; status?: string } = {},
  ): Promise<RemoteOptionPage> => {
    const result = await natatoriosApi.contracts.list(slug, {
      search: search || undefined,
      memberId: options.memberId,
      status: options.status,
      page,
      pageSize: REMOTE_PAGE_SIZE,
    })
    return toPage(result, (contract: NatatoriosContract) => ({
      value: contract.id,
      label: `${contract.planName} · ${contract.memberFullName}`,
      description: `DNI ${contract.memberDni} · ${contract.status}`,
      disabled: contract.status !== 'Active',
      data: contract,
    }))
  },

  families: async (slug: string, search: string, page: number): Promise<RemoteOptionPage> => {
    const result = await natatoriosApi.families.list(slug, {
      search: search || undefined,
      page,
      pageSize: REMOTE_PAGE_SIZE,
    })
    return toPage(result, (family: NatatoriosFamilyGroupSummary) => ({
      value: family.id,
      label: family.name,
      description: `${family.memberCount} integrante(s) · ${activeLabel(family.isActive)}`,
      disabled: !family.isActive,
      data: family,
    }))
  },

  enrollments: async (
    slug: string,
    search: string,
    page: number,
    options: { memberId?: string; activityId?: string; levelId?: string; status?: string } = {},
  ): Promise<RemoteOptionPage> => {
    const result = await natatoriosApi.enrollments.list(slug, {
      search: search || undefined,
      memberId: options.memberId,
      activityId: options.activityId,
      levelId: options.levelId,
      status: options.status,
      page,
      pageSize: REMOTE_PAGE_SIZE,
    })
    return toPage(result, (enrollment: NatatoriosEnrollment) => ({
      value: enrollment.id,
      label: `${enrollment.activityName}${enrollment.levelName ? ` · ${enrollment.levelName}` : ''}`,
      description: `${enrollment.memberFullName} · DNI ${enrollment.memberDni}`,
      disabled: enrollment.status !== 'Active',
      data: enrollment,
    }))
  },
}
