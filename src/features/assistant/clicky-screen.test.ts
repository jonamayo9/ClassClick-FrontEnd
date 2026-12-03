import { describe, expect, it } from 'vitest'
import { clickyScreenForPath } from './clicky-screen'

describe('clickyScreenForPath', () => {
  it('maps Natatorios screens to their module', () => {
    expect(clickyScreenForPath('/natatorios/aqua')).toEqual({ screen: 'dashboard', moduleKey: 'natatorios_dashboard' })
    expect(clickyScreenForPath('/natatorios/aqua/members/123')).toEqual({ screen: 'members', moduleKey: 'natatorios_members' })
    expect(clickyScreenForPath('/natatorios/aqua/payments')).toEqual({ screen: 'payments', moduleKey: 'natatorios_payments' })
    expect(clickyScreenForPath('/natatorios/aqua/assessments')).toEqual({ screen: 'assessments', moduleKey: 'natatorios_assessments' })
    expect(clickyScreenForPath('/natatorios/aqua/instructor')).toEqual({ screen: 'instructor', moduleKey: 'natatorios_instructors' })
  })

  it('does not confuse student and instructor workspaces', () => {
    expect(clickyScreenForPath('/natatorios/aqua/student').screen).toBe('student')
    expect(clickyScreenForPath('/natatorios/aqua/student/payments').screen).toBe('student')
    expect(clickyScreenForPath('/natatorios/aqua/instructor').screen).toBe('instructor')
  })

  it('falls back to the generic Natatorios context outside the vertical', () => {
    expect(clickyScreenForPath('/admin/students')).toEqual({ screen: 'generic', moduleKey: 'natatorios' })
  })
})
