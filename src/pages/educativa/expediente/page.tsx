import { Link, useParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { apiService } from '@/lib/api'
import { Card } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Spinner } from '@/components/ui/spinner'
import { StudentHealthSection } from '../components/StudentHealthSection'

interface Legajo {
  userId: string
  fullName: string
  dni?: string | null
  email?: string | null
  economicVisible: boolean
  personal: { phone?: string | null; whatsAppNumber?: string | null; dateOfBirth?: string | null; address?: string | null; province?: string | null; country?: string | null }
  access: { isActive: boolean; primarySiteName?: string | null; accessValidUntilUtc?: string | null }
  guardians: Array<{ guardianUserId: string; fullName: string; email?: string | null; phone?: string | null; relationshipType: string; isActive: boolean; canViewGrades: boolean; canViewPayments: boolean; canViewDocuments: boolean; canUploadDocuments: boolean; canAuthorize: boolean }>
  documents: Array<{ id: string; documentTypeName: string; status: string; assignedAtUtc: string; submittedAtUtc?: string | null; expirationDateUtc?: string | null; reviewNote?: string | null }>
  financial?: { totalPaid: number; balanceDue: number; overdueCount: number; currency: string } | null
  movements: Array<{ id: string; type: string; fromStatus?: string | null; toStatus?: string | null; reason?: string | null; createdAtUtc: string }>
  enrollments: Array<{ id: string; trainingName: string; categoryName: string; commissionName: string; status: string; academicSituation: string; enrolledAtUtc: string; balanceDue?: number | null }>
}

const date = (v?: string | null) => v ? new Date(v).toLocaleDateString('es-AR') : '—'
const money = (v: number, c: string) => new Intl.NumberFormat('es-AR', { style: 'currency', currency: c || 'ARS' }).format(v)

export function EducativaExpedientePage() {
  const { companySlug, studentId } = useParams<{ companySlug: string; studentId: string }>()
  const slug = companySlug ?? ''
  const query = useQuery({
    queryKey: ['educativa-expediente', slug, studentId],
    queryFn: () => apiService.get<Legajo>(`/api/educativa/${slug}/students/${studentId}/legajo`),
    enabled: !!slug && !!studentId,
    retry: false,
  })

  if (query.isLoading) return <div className="flex justify-center p-12"><Spinner /></div>
  if (query.isError || !query.data) return <Card className="p-6 text-sm text-red-600">No se pudo cargar el expediente.</Card>
  const d = query.data
  const access = d.access ?? { isActive: false }
  const personal = d.personal ?? {}
  const enrollments = d.enrollments ?? []
  const documents = d.documents ?? []
  const guardians = d.guardians ?? []
  const movements = d.movements ?? []

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-5 text-slate-900 shadow-sm dark:border-slate-700 dark:bg-slate-900 dark:text-white sm:p-6">
        <div>
          <Link className="text-xs font-bold text-violet-600 hover:underline dark:text-violet-400" to={`/educativa/${slug}/alumnos`}>← Alumnos</Link>
          <h1 className="mt-1 text-xl font-black sm:text-2xl">{d.fullName}</h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{d.dni ?? 'Sin DNI'} · {d.email ?? 'Sin email'}</p>
        </div>
        <Badge variant={access.isActive ? 'success' : 'danger'}>{access.isActive ? 'Acceso activo' : 'Acceso inactivo'}</Badge>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="p-4">
          <h2 className="font-black text-slate-800 dark:text-white">Datos personales</h2>
          <dl className="mt-3 grid grid-cols-2 gap-3 text-sm">
            <div><dt className="text-xs text-slate-500 dark:text-slate-400">Teléfono</dt><dd>{personal.phone ?? '—'}</dd></div>
            <div><dt className="text-xs text-slate-500 dark:text-slate-400">WhatsApp</dt><dd>{personal.whatsAppNumber ?? '—'}</dd></div>
            <div><dt className="text-xs text-slate-500 dark:text-slate-400">Nacimiento</dt><dd>{date(personal.dateOfBirth)}</dd></div>
            <div><dt className="text-xs text-slate-500 dark:text-slate-400">Sede</dt><dd>{access.primarySiteName ?? '—'}</dd></div>
            <div className="col-span-2"><dt className="text-xs text-slate-500 dark:text-slate-400">Domicilio</dt><dd>{personal.address ?? '—'}{personal.province ? `, ${personal.province}` : ''}{personal.country ? `, ${personal.country}` : ''}</dd></div>
          </dl>
        </Card>

        <Card className="p-4">
          <h2 className="font-black text-slate-800 dark:text-white">Situación financiera</h2>
          {d.financial ? (
            <div className="mt-3 space-y-2 text-sm">
              <div className="flex justify-between"><span className="text-slate-500 dark:text-slate-400">Total pagado</span><b>{money(d.financial.totalPaid, d.financial.currency)}</b></div>
              <div className="flex justify-between"><span className="text-slate-500 dark:text-slate-400">Saldo</span><b>{money(d.financial.balanceDue, d.financial.currency)}</b></div>
              <div className="flex justify-between"><span className="text-slate-500 dark:text-slate-400">Cuotas vencidas</span><b>{d.financial.overdueCount}</b></div>
            </div>
          ) : <p className="mt-3 text-sm text-slate-500 dark:text-slate-400">Sin permiso para ver información económica.</p>}
        </Card>

        <Card className="p-4">
          <h2 className="font-black text-slate-800 dark:text-white">Responsables</h2>
          {guardians.length === 0 ? <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">Sin responsables vinculados.</p> : (
            <div className="mt-3 space-y-2">
              {guardians.map((g) => (
                <div key={g.guardianUserId} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-100 p-2 dark:border-slate-800">
                  <div><p className="text-sm font-bold">{g.fullName}</p><p className="text-xs text-slate-500 dark:text-slate-400">{g.relationshipType} · {g.email ?? '—'} · {g.phone ?? '—'}</p></div>
                  <div className="flex flex-wrap gap-1 text-[10px]">
                    {g.canViewGrades && <Badge variant="info">Notas</Badge>}
                    {g.canViewPayments && <Badge variant="info">Pagos</Badge>}
                    {g.canViewDocuments && <Badge variant="info">Docs</Badge>}
                    {g.canUploadDocuments && <Badge variant="warning">Carga docs</Badge>}
                    {g.canAuthorize && <Badge variant="violet">Autoriza</Badge>}
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>

        <Card className="p-4">
          <h2 className="font-black text-slate-800 dark:text-white">Documentación</h2>
          {documents.length === 0 ? <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">Sin documentos asignados.</p> : (
            <div className="mt-3 space-y-2">
              {documents.map((doc) => (
                <div key={doc.id} className="flex items-center justify-between gap-2 rounded-lg border border-slate-100 p-2 dark:border-slate-800">
                  <div><p className="text-sm font-bold">{doc.documentTypeName}</p><p className="text-xs text-slate-500 dark:text-slate-400">{date(doc.assignedAtUtc)} · vence {date(doc.expirationDateUtc)}</p></div>
                  <Badge variant={doc.status === 'Approved' ? 'success' : doc.status === 'Rejected' ? 'danger' : 'warning'}>{doc.status}</Badge>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      <Card className="p-4">
        <h2 className="font-black text-slate-800 dark:text-white">Salud</h2>
        <p className="text-xs text-slate-500 dark:text-slate-400">Cobertura, contacto de emergencia y datos clínicos del alumno.</p>
        <div className="mt-3">
          <StudentHealthSection slug={slug} studentId={studentId ?? ''} />
        </div>
      </Card>

      <Card className="p-4">
        <h2 className="font-black text-slate-800 dark:text-white">Inscripciones</h2>
        {enrollments.length === 0 ? <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">Sin inscripciones.</p> : (
          <div className="mt-3 overflow-x-auto">
            <table className="w-full text-sm">
              <thead><tr className="border-b text-left text-xs uppercase text-slate-500 dark:text-slate-400"><th className="py-2">Formación</th><th>Comisión</th><th>Estado</th><th>Situación</th><th>Alta</th></tr></thead>
              <tbody>{enrollments.map((e) => <tr key={e.id} className="border-b border-slate-100 dark:border-slate-800"><td className="py-2">{e.trainingName}<div className="text-xs text-slate-500 dark:text-slate-400">{e.categoryName}</div></td><td>{e.commissionName}</td><td><Badge variant="info">{e.status}</Badge></td><td>{e.academicSituation}</td><td>{date(e.enrolledAtUtc)}</td></tr>)}</tbody>
            </table>
          </div>
        )}
      </Card>

      <Card className="p-4">
        <h2 className="font-black text-slate-800 dark:text-white">Movimientos</h2>
        {movements.length === 0 ? <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">Sin movimientos.</p> : (
          <div className="mt-3 space-y-2">
            {movements.map((m) => (
              <div key={m.id} className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 py-2 text-sm dark:border-slate-800">
                <div><b>{m.type}</b><div className="text-xs text-slate-500 dark:text-slate-400">{m.reason ?? 'Sin motivo'}</div></div>
                <span className="text-xs text-slate-500 dark:text-slate-400">{date(m.createdAtUtc)}</span>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  )
}
