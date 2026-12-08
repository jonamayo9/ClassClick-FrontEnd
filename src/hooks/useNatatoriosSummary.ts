import { useQuery } from '@tanstack/react-query'
import { natatoriosApi } from '@/lib/natatorios-api'

export function useNatatoriosSummary(slug: string) {
  return useQuery({
    queryKey: ['natatorios-summary', slug],
    queryFn: () => natatoriosApi.summary(slug),
    enabled: !!slug,
    retry: false,
  })
}
