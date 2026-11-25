import { beforeEach, describe, expect, it } from 'vitest'
import { resolveHomePath } from '@/lib/auth-route'
import { useAuth } from '@/stores/auth'
import type { Company } from '@/types/auth'

const natatoriosCompany: Company = {
  id: 'company-1',
  slug: 'nat-demo',
  companySlug: 'nat-demo',
  name: 'Natatorio Demo',
  role: 'Admin',
  activeRole: 'Admin',
  structureType: 'Individual',
  vertical: 'Natatorios',
}

function setSession(company: Company, role: string, permissions: Record<string, boolean>) {
  useAuth.setState({
    token: 'test-token',
    user: {
      id: 'user-1',
      email: 'admin@example.com',
      systemRole: role,
    },
    companies: [{ ...company, permissions }],
    activeCompanySlug: company.slug ?? company.companySlug ?? null,
    activeRole: role,
    mode: 'direct',
  })
}

describe('resolveHomePath para Natatorios', () => {
  beforeEach(() => {
    useAuth.setState({
      token: null,
      user: null,
      companies: [],
      activeCompanySlug: null,
      activeRole: null,
      mode: null,
    })
  })

  it('deja al admin sin permisos en /natatorios para mostrar el estado informativo', () => {
    setSession(natatoriosCompany, 'Admin', {})
    expect(resolveHomePath()).toBe('/natatorios')
  })

  it('envía al módulo de créditos cuando es el único permiso', () => {
    setSession(natatoriosCompany, 'Admin', { 'natatorios-credits': true })
    expect(resolveHomePath()).toBe('/natatorios/nat-demo/balances')
  })

  it('conserva la ruta de pagos cuando sólo tiene permisos de pagos', () => {
    setSession(natatoriosCompany, 'Admin', { 'natatorios-payments': true })
    expect(resolveHomePath()).toBe('/natatorios/nat-demo/payments')
  })

  it('acepta justificar asistencia como permiso de acceso al módulo', () => {
    setSession(natatoriosCompany, 'Admin', { 'natatorios-attendance-justify': true })
    expect(resolveHomePath()).toBe('/natatorios/nat-demo/attendance')
  })

  it('un administrador general con todos los permisos entra al inicio', () => {
    setSession(natatoriosCompany, 'Admin', { 'natatorios-dashboard': true })
    expect(resolveHomePath()).toBe('/natatorios/nat-demo')
  })

  it('un alumno de Natatorios va a su portal', () => {
    setSession(natatoriosCompany, 'Student', {})
    expect(resolveHomePath()).toBe('/natatorios/nat-demo/student')
  })

  it('no aplica el fallback de Natatorios a otra vertical', () => {
    const fitness: Company = {
      ...natatoriosCompany,
      slug: 'fit-demo',
      companySlug: 'fit-demo',
      vertical: 'Fitness',
    }
    setSession(fitness, 'Admin', {})
    expect(resolveHomePath()).toBe('/fitness')
  })
})
