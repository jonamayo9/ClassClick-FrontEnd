import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { natatoriosApi } from '@/lib/natatorios-api'
import { Pagination } from '@/components/ui/pagination'
import { Spinner } from '@/components/ui/spinner'
import { HistoryList } from './finance-ui'
import { NatatoriosQueryError } from './query-error'

interface AuditHistoryProps {
  slug: string
  entityType: string
  entityId?: string | null
  pageSize?: number
}

export function NatatoriosAuditHistory({
  slug,
  entityType,
  entityId,
  pageSize: initialPageSize = 20,
}: AuditHistoryProps) {
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(initialPageSize)

  const query = useQuery({
    queryKey: ['natatorios-audit-history', slug, entityType, entityId, page, pageSize],
    queryFn: () =>
      natatoriosApi.audit.list(slug, {
        entityType,
        entityId: entityId || undefined,
        page,
        pageSize,
      }),
    enabled: !!slug && !!entityId,
    placeholderData: (previous) => previous,
    retry: false,
  })

  if (!entityId) {
    return <p className="py-8 text-center text-sm text-slate-400">Sin historial disponible.</p>
  }

  if (query.isError) {
    return <NatatoriosQueryError error={query.error} fallback="No se pudo cargar el historial." onRetry={() => void query.refetch()} />
  }

  if (query.isLoading) {
    return <div className="flex justify-center py-8"><Spinner /></div>
  }

  return (
    <div>
      <HistoryList entries={query.data?.items ?? []} />
      <Pagination
        page={page}
        pageSize={pageSize}
        totalCount={query.data?.totalCount ?? 0}
        onPageChange={setPage}
        pageSizeOptions={[10, 20, 50, 100]}
        onPageSizeChange={(size) => { setPageSize(size); setPage(1) }}
        showPageNumbers
        loading={query.isFetching}
      />
    </div>
  )
}
