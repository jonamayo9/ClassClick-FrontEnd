import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { natatoriosApi } from '@/lib/natatorios-api'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Spinner } from '@/components/ui/spinner'
import { EmptyState } from '@/components/ui/empty-state'
import { Badge } from '@/components/ui/badge'
import { Pagination } from '@/components/ui/pagination'
import { NatatoriosPageHeader } from '../components/page-header'
import { NatatoriosQueryError } from '../components/query-error'
import { NatatoriosKpiCard, debtPolicyLabel, money, shortDate } from '../components/finance-ui'
import { AlertTriangle, Receipt, Search, Users, Wallet } from 'lucide-react'

export function NatatoriosDebtPage() {
  const { companySlug } = useParams<{ companySlug: string }>()
  const slug = companySlug ?? ''
  const [searchInput, setSearchInput] = useState('')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(20)

  useEffect(() => {
    const timer = window.setTimeout(() => { setSearch(searchInput); setPage(1) }, 300)
    return () => window.clearTimeout(timer)
  }, [searchInput])

  const query = useQuery({
    queryKey: ['natatorios-debt', slug, search, page, pageSize],
    queryFn: () => natatoriosApi.billing.debt(slug, search || undefined, page, pageSize),
    enabled: !!slug,
    retry: false,
  })

  const report = query.data
  const membersOverdue = report?.membersOverdue ?? 0
  const overdueCharges = report?.overdueCharges ?? 0

  return (
    <div className="flex flex-col gap-4 sm:gap-5">
      <NatatoriosPageHeader
        title="Deuda y mora"
        description="Deuda por socio. La política vigente se aplica al control de acceso: Bloquear impide el ingreso con deuda vencida."
      />

      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 sm:gap-3.5">
        <NatatoriosKpiCard icon={<Users className="h-5 w-5" />} value={report?.membersWithDebt ?? 0} label="Socios con deuda" tone="amber" />
        <NatatoriosKpiCard icon={<Wallet className="h-5 w-5" />} value={money(report?.totalDebt ?? 0)} label="Deuda total" tone="rose" />
        <NatatoriosKpiCard icon={<AlertTriangle className="h-5 w-5" />} value={membersOverdue} label="Socios con deuda vencida" tone="rose" />
        <NatatoriosKpiCard icon={<Receipt className="h-5 w-5" />} value={overdueCharges} label="Cuotas vencidas" tone="violet" />
      </div>

      <Card className="p-4 sm:p-5">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <Input value={searchInput} onChange={(e) => setSearchInput(e.target.value)} placeholder="Buscar socio o DNI..." className="pl-10" />
        </div>
        {report && (
          <div className="mt-2 flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
            Política actual: <Badge variant={report.policy === 'Block' ? 'danger' : report.policy === 'Warn' ? 'warning' : 'default'}>{debtPolicyLabel[report.policy]}</Badge>
          </div>
        )}
      </Card>

      {query.isError ? (
        <NatatoriosQueryError error={query.error} fallback="No se pudo cargar la deuda." onRetry={() => void query.refetch()} />
      ) : query.isLoading ? (
        <div className="flex justify-center py-16"><Spinner /></div>
      ) : !report || report.members.length === 0 ? (
        <Card><EmptyState icon={<Wallet className="h-10 w-10 text-slate-400" />} title="Sin deuda registrada" description="No hay socios con cuotas pendientes para el filtro actual." /></Card>
      ) : (
        <Card className="overflow-hidden p-0">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px] text-left text-sm">
              <thead className="border-b border-slate-200 text-[11px] font-semibold uppercase tracking-wide text-slate-400 dark:border-slate-800">
                <tr>
                  <th className="px-4 py-3">Socio</th>
                  <th className="px-4 py-3 text-center">Cuotas vencidas</th>
                  <th className="px-4 py-3 text-right">Deuda total</th>
                  <th className="px-4 py-3">Vencimiento más antiguo</th>
                  <th className="px-4 py-3">Antigüedad</th>
                  <th className="px-4 py-3">Política</th>
                  <th className="px-4 py-3 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {report.members.map((member) => (
                  <tr key={member.memberId} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                    <td className="px-4 py-3">
                      <p className="font-semibold text-slate-800 dark:text-slate-100">{member.memberFullName}</p>
                      <p className="text-xs text-slate-400">DNI {member.memberDni}</p>
                    </td>
                    <td className="px-4 py-3 text-center"><Badge variant={member.overdueCharges > 0 ? 'danger' : 'warning'}>{member.overdueCharges}</Badge></td>
                    <td className="px-4 py-3 text-right font-semibold text-rose-600">{money(member.totalDebt)}</td>
                    <td className="px-4 py-3 text-xs text-slate-500 dark:text-slate-400">{shortDate(member.oldestDueDate)}</td>
                    <td className="px-4 py-3 text-xs text-slate-500 dark:text-slate-400">{member.daysOverdue != null ? `${member.daysOverdue} día(s)` : '-'}</td>
                    <td className="px-4 py-3"><Badge variant={member.policy === 'Block' ? 'danger' : member.policy === 'Warn' ? 'warning' : 'default'}>{debtPolicyLabel[member.policy]}</Badge></td>
                    <td className="px-4 py-3">
                      <div className="flex justify-end gap-1">
                        <Link to={`/natatorios/${slug}/members/${member.memberId}`}><Button variant="ghost" size="sm">Ver socio</Button></Link>
                        <Link to={`/natatorios/${slug}/billing?memberId=${member.memberId}`}><Button variant="ghost" size="sm">Ver cuotas</Button></Link>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pagination
            page={page}
            pageSize={pageSize}
            totalCount={report.membersWithDebt}
            onPageChange={setPage}
            pageSizeOptions={[10, 20, 50, 100]}
            onPageSizeChange={(size) => { setPageSize(size); setPage(1) }}
            showPageNumbers
            loading={query.isFetching}
          />
        </Card>
      )}
    </div>
  )
}
