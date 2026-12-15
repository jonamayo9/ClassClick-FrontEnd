import { useQuery } from '@tanstack/react-query'
import { Card } from '@/components/ui/card'
import { TableSkeleton } from '@/components/ui/skeleton'
import { ToastProvider } from '@/components/ui/toast'
import { apiService } from '@/lib/api'
import { StudentsTab } from './students-tab'

interface CompanyOption { id: string; name: string; slug?: string }

export default function SuperAdminStudentsPage() {
  const { data: companies = [], isLoading } = useQuery({
    queryKey: ['superadmin-company-options-students-page'],
    queryFn: () => apiService.get<CompanyOption[]>('/api/superadmin/companies/options'),
  })

  return (
    <ToastProvider>
      <div className="space-y-5 pb-8">
        <div className="rounded-2xl bg-gradient-to-br from-slate-800 to-slate-900 p-5 text-white sm:p-6">
          <h1 className="text-xl font-black sm:text-2xl">Alumnos</h1>
          <p className="mt-1 text-sm text-slate-400">Gestión centralizada de alumnos, membresías, jobs masivos y eliminación definitiva.</p>
        </div>
        {isLoading ? <Card><TableSkeleton rows={6} /></Card> : <StudentsTab companies={companies} />}
      </div>
    </ToastProvider>
  )
}
