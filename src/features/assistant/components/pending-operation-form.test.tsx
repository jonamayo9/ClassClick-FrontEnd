import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { PendingOperationForm } from './pending-operation-form'
import type { AssistantPendingOperation } from '@/types/assistant'

function buildOperation(overrides: Partial<AssistantPendingOperation> = {}): AssistantPendingOperation {
  return {
    id: 'op-1',
    tool: 'create_student',
    title: 'Alta de alumno',
    status: 'review',
    version: 3,
    expiresAtUtc: new Date(Date.now() + 10 * 60_000).toISOString(),
    requiresPassword: true,
    fields: [
      { key: 'firstName', label: 'Nombre', type: 'text', required: true, secure: false, value: 'Sofía' },
      { key: 'lastName', label: 'Apellido', type: 'text', required: true, secure: false, value: 'Gómez' },
      { key: 'email', label: 'Email', type: 'email', required: true, secure: false, value: 'sofia@example.com' },
      { key: 'password', label: 'Contraseña', type: 'password', required: true, secure: true, hint: 'Mínimo 4 caracteres. No se envía al modelo.' },
    ],
    ...overrides,
  }
}

describe('PendingOperationForm', () => {
  it('envía los campos editados y la contraseña solo al confirmar', async () => {
    const onSave = vi.fn().mockResolvedValue({})
    const onConfirm = vi.fn().mockResolvedValue(true)
    const onCancel = vi.fn().mockResolvedValue(undefined)

    render(
      <PendingOperationForm
        operation={buildOperation()}
        busy={false}
        onSave={onSave}
        onConfirm={onConfirm}
        onCancel={onCancel}
      />,
    )

    const firstName = screen.getByLabelText('Nombre *') as HTMLInputElement
    expect(firstName.value).toBe('Sofía')

    fireEvent.change(firstName, { target: { value: 'Ana María' } })
    fireEvent.click(screen.getByRole('button', { name: /Guardar cambios/i }))

    await waitFor(() => {
      expect(onSave).toHaveBeenCalledWith(expect.objectContaining({ firstName: 'Ana María' }))
    })

    const password = screen.getByPlaceholderText('Mínimo 4 caracteres') as HTMLInputElement
    expect(password.type).toBe('password')
    fireEvent.change(password, { target: { value: 'Clave123' } })

    fireEvent.click(screen.getByRole('button', { name: /^Confirmar$/i }))

    await waitFor(() => {
      expect(onConfirm).toHaveBeenCalledWith(
        expect.objectContaining({ firstName: 'Ana María', email: 'sofia@example.com' }),
        'Clave123',
      )
    })

    expect(screen.queryByText('Clave123')).toBeNull()
  })

  it('no habilita confirmar mientras faltan datos', () => {
    const onSave = vi.fn().mockResolvedValue({})
    const onConfirm = vi.fn().mockResolvedValue(true)
    const onCancel = vi.fn().mockResolvedValue(undefined)

    render(
      <PendingOperationForm
        operation={buildOperation({
          status: 'collecting',
          fields: [
            { key: 'firstName', label: 'Nombre', type: 'text', required: true, secure: false, value: 'Sofía' },
            { key: 'email', label: 'Email', type: 'email', required: true, secure: false, value: null },
            { key: 'password', label: 'Contraseña', type: 'password', required: true, secure: true },
          ],
        })}
        busy={false}
        onSave={onSave}
        onConfirm={onConfirm}
        onCancel={onCancel}
      />,
    )

    expect(screen.getByRole('button', { name: /^Confirmar$/i })).toBeDisabled()
  })
})
