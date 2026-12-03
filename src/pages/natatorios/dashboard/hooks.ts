import { useQuery } from '@tanstack/react-query'
import { apiService } from '@/lib/api'
import type {
  NatatoriosDashboardEvolution,
  NatatoriosDashboardOverview,
} from '@/types/natatorios-dashboard'

export interface NatatoriosDashboardFilters {
  from: string
  to: string
  activityId?: string
  poolId?: string
}

function queryString(filters: NatatoriosDashboardFilters) {
  const params = new URLSearchParams()
  if (filters.from) params.set('from', filters.from)
  if (filters.to) params.set('to', filters.to)
  if (filters.activityId) params.set('activityId', filters.activityId)
  if (filters.poolId) params.set('poolId', filters.poolId)
  const value = params.toString()
  return value ? `?${value}` : ''
}

export function useNatatoriosDashboardOverview(
  slug: string,
  filters: NatatoriosDashboardFilters,
) {
  return useQuery({
    queryKey: ['natatorios-dashboard-overview', slug, filters],
    queryFn: ({ signal }) =>
      apiService.get<NatatoriosDashboardOverview>(
        `/api/admin/${slug}/natatorios/dashboard/overview${queryString(filters)}`,
        { signal },
      ),
    enabled: !!slug && !!filters.from && !!filters.to,
    staleTime: 30_000,
    refetchOnWindowFocus: false,
    refetchInterval: () =>
      typeof document !== 'undefined' && document.visibilityState === 'visible'
        ? 60_000
        : false,
    refetchIntervalInBackground: false,
    retry: 1,
  })
}

export function useNatatoriosDashboardEvolution(
  slug: string,
  filters: NatatoriosDashboardFilters,
  enabled: boolean,
) {
  return useQuery({
    queryKey: ['natatorios-dashboard-evolution', slug, filters],
    queryFn: ({ signal }) =>
      apiService.get<NatatoriosDashboardEvolution>(
        `/api/admin/${slug}/natatorios/dashboard/evolution?months=12${filters.from ? `&from=${filters.from}` : ''}${filters.to ? `&to=${filters.to}` : ''}${filters.activityId ? `&activityId=${filters.activityId}` : ''}`,
        { signal },
      ),
    enabled: !!slug && enabled,
    staleTime: 120_000,
    refetchOnWindowFocus: false,
    retry: 1,
  })
}

export function useNatatoriosLookups(slug: string) {
  const activities = useQuery({
    queryKey: ['natatorios-dashboard-activities', slug],
    queryFn: ({ signal }) =>
      apiService.get<{ items: Array<{ id: string; name: string }> }>(
        `/api/admin/${slug}/natatorios/activities?page=1&pageSize=100`,
        { signal },
      ),
    enabled: !!slug,
    staleTime: 10 * 60_000,
    refetchOnWindowFocus: false,
  })

  const pools = useQuery({
    queryKey: ['natatorios-dashboard-pools', slug],
    queryFn: ({ signal }) =>
      apiService.get<{ items: Array<{ id: string; name: string }> }>(
        `/api/admin/${slug}/natatorios/pools?page=1&pageSize=100`,
        { signal },
      ),
    enabled: !!slug,
    staleTime: 10 * 60_000,
    refetchOnWindowFocus: false,
  })

  return {
    activities: activities.data?.items ?? [],
    pools: pools.data?.items ?? [],
  }
}
