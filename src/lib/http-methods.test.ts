import { describe, expect, it } from 'vitest'
import { isIdempotentMethod } from './http-methods'

describe('isIdempotentMethod', () => {
  it('permite reintentar sólo lecturas', () => {
    expect(isIdempotentMethod(undefined)).toBe(true)
    expect(isIdempotentMethod('get')).toBe(true)
    expect(isIdempotentMethod('HEAD')).toBe(true)
    expect(isIdempotentMethod('options')).toBe(true)
  })

  it('nunca permite reintentar escrituras', () => {
    expect(isIdempotentMethod('post')).toBe(false)
    expect(isIdempotentMethod('PUT')).toBe(false)
    expect(isIdempotentMethod('patch')).toBe(false)
    expect(isIdempotentMethod('DELETE')).toBe(false)
  })
})
