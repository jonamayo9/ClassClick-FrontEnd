import { createContext, useContext } from 'react'

export interface SuperAdminFiltersState {
  companyId: string
  groupId: string
  vertical: string
  range: string
}

export const SUPERADMIN_VERTICALS = ['Deportiva', 'Educativa', 'Fitness', 'Natatorios'] as const

export const SUPERADMIN_RANGE_LABELS: Record<string, string> = {
  '7': 'Últimos 7 días',
  '30': 'Últimos 30 días',
  '90': 'Últimos 90 días',
  month: 'Mes actual',
}

export const EMPTY_SUPERADMIN_FILTERS: SuperAdminFiltersState = {
  companyId: '',
  groupId: '',
  vertical: '',
  range: '30',
}

export interface SuperAdminFiltersContextValue {
  filters: SuperAdminFiltersState
  setFilter: (key: keyof SuperAdminFiltersState, value: string) => void
  clearFilter: (key: keyof SuperAdminFiltersState) => void
  clearAll: () => void
  isActive: boolean
}

export const SuperAdminFiltersContext = createContext<SuperAdminFiltersContextValue>({
  filters: EMPTY_SUPERADMIN_FILTERS,
  setFilter: () => {},
  clearFilter: () => {},
  clearAll: () => {},
  isActive: false,
})

export function useSuperAdminFilters() {
  return useContext(SuperAdminFiltersContext)
}
