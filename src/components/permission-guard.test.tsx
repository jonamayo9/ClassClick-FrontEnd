import { act, fireEvent, render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { PermissionGuard } from './permission-guard'
import { useAuth } from '@/stores/auth'
import type { Company } from '@/types/auth'

const company: Company = {
  id: 'company-1',
  slug: 'nat-demo',
  companySlug: 'nat-demo',
  name: 'Natatorio Demo',
  role: 'Admin',
  activeRole: 'Admin',
  structureType: 'Individual',
  vertical: 'Natatorios',
}

function setPermissions(permissions: Record<string, boolean>, fetchCompanies = vi.fn()) {
  useAuth.setState({
    token: 'test-token',
    user: { id: 'user-1', email: 'admin@example.com', systemRole: 'Admin' },
    companies: [{ ...company, permissions }],
    activeCompanySlug: 'nat-demo',
    activeRole: 'Admin',
    mode: 'direct',
    fetchCompanies,
  })
}

describe('PermissionGuard', () => {
  beforeEach(() => {
    setPermissions({})
  })

  it('renderiza el contenido cuando el permiso está habilitado', () => {
    setPermissions({ 'natatorios-credits': true })
    render(
      <PermissionGuard code="natatorios-credits">
        <div>contenido permitido</div>
      </PermissionGuard>,
    )

    expect(screen.getByText('contenido permitido')).toBeInTheDocument()
  })

  it('muestra estado informativo y refresca permisos al reintentar', () => {
    const fetchCompanies = vi.fn().mockResolvedValue(undefined)
    setPermissions({}, fetchCompanies)

    render(
      <PermissionGuard code="natatorios-credits">
        <div>contenido permitido</div>
      </PermissionGuard>,
    )

    expect(screen.queryByText('contenido permitido')).not.toBeInTheDocument()
    expect(screen.getByText('Sin permisos asignados')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Actualizar permisos' }))
    expect(fetchCompanies).toHaveBeenCalledTimes(1)
  })

  it('reacciona a un cambio de permisos sin cerrar sesión', () => {
    setPermissions({ 'natatorios-credits': true })
    render(
      <PermissionGuard code="natatorios-credits">
        <div>contenido permitido</div>
      </PermissionGuard>,
    )

    expect(screen.getByText('contenido permitido')).toBeInTheDocument()

    act(() => {
      setPermissions({})
    })

    expect(screen.queryByText('contenido permitido')).not.toBeInTheDocument()
    expect(screen.getByText('Sin permisos asignados')).toBeInTheDocument()
  })
})
