import { apiService } from './api'
import type {
  CreateNatatoriosEnrollmentRequest,
  CreateNatatoriosMemberRequest,
  CreateNatatoriosPlanRequest,
  NatatoriosAccessCredential,
  NatatoriosAccessCredentialType,
  NatatoriosAccessLog,
  NatatoriosAccessValidation,
  NatatoriosAttendance,
  NatatoriosAttendanceRoster,
  NatatoriosAttendanceSettings,
  NatatoriosAttendanceMethod,
  NatatoriosAttendanceMethodListItem,
  NatatoriosCarnet,
  NatatoriosAvailability,
  NatatoriosCharge,
  NatatoriosChargeList,
  NatatoriosContract,
  NatatoriosContractDetail,
  NatatoriosContractList,
  NatatoriosCreditBalance,
  NatatoriosDebtReport,
  NatatoriosEnrollment,
  NatatoriosEnrollmentDetail,
  NatatoriosEnrollmentList,
  NatatoriosFamilyDiscountScale,
  NatatoriosFamilyGroup,
  NatatoriosFamilyGroupSummary,
  NatatoriosFinanceSettings,
  NatatoriosGenerateChargesResult,
  NatatoriosMember,
  NatatoriosMemberDetail,
  NatatoriosMemberDiscount,
  NatatoriosMemberList,
  NatatoriosMemberLookup,
  NatatoriosMemberStatus,
  NatatoriosPayment,
  NatatoriosPaymentList,
  NatatoriosPlan,
  NatatoriosIssueCredentialResponse,
  NatatoriosPlanPriceHistory,
  NatatoriosPaged,
  NatatoriosRecovery,
  NatatoriosRecoveryStatus,
  NatatoriosReportAttendanceRow,
  NatatoriosReportBalanceRow,
  NatatoriosReportChargeRow,
  NatatoriosReportContractRow,
  NatatoriosReportEnrollmentRow,
  NatatoriosReportFilters,
  NatatoriosReportKey,
  NatatoriosReportMemberRow,
  NatatoriosReportOccupancyRow,
  NatatoriosReportPaymentRow,
  NatatoriosReportRecoveryRow,
  NatatoriosResponsible,
  NatatoriosSaveAttendanceRequest,
  RegisterNatatoriosPaymentRequest,
} from '@/types/natatorios'

function base(slug: string, domain: string) {
  return `/api/admin/${slug}/natatorios/${domain}`
}

function qs(params: Record<string, string | number | boolean | null | undefined>) {
  const search = new URLSearchParams()
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null || value === '') continue
    search.set(key, String(value))
  }
  const text = search.toString()
  return text ? `?${text}` : ''
}

export const natatoriosApi = {
  members: {
    list: (slug: string, params: { search?: string; status?: string; siteId?: string; page?: number; pageSize?: number }) =>
      apiService.get<NatatoriosMemberList>(`${base(slug, 'members')}${qs(params)}`),
    lookup: (
      slug: string,
      params: { query?: string; page?: number; pageSize?: number } = {},
    ) =>
      apiService.get<NatatoriosPaged<NatatoriosMemberLookup>>(
        `${base(slug, 'member-lookup')}${qs(params)}`,
      ),
    get: (slug: string, id: string) =>
      apiService.get<NatatoriosMemberDetail>(`${base(slug, 'members')}/${id}`),
    create: (slug: string, body: CreateNatatoriosMemberRequest) =>
      apiService.post<NatatoriosMemberDetail>(`${base(slug, 'members')}`, body),
    update: (slug: string, id: string, body: CreateNatatoriosMemberRequest) =>
      apiService.put<NatatoriosMemberDetail>(`${base(slug, 'members')}/${id}`, body),
    setStatus: (slug: string, id: string, status: NatatoriosMemberStatus, reason?: string) =>
      apiService.post<NatatoriosMemberDetail>(`${base(slug, 'members')}/${id}/status`, { status, reason }),
    uploadPhoto: (slug: string, id: string, file: File) => {
      const form = new FormData()
      form.append('file', file)
      return apiService.postForm<NatatoriosMemberDetail>(`${base(slug, 'members')}/${id}/photo`, form)
    },
    carnet: (slug: string, id: string) =>
      apiService.get<NatatoriosCarnet>(`${base(slug, 'members')}/${id}/carnet`),
    setAttendanceMethod: (slug: string, id: string, method: NatatoriosAttendanceMethod) =>
      apiService.put<NatatoriosCarnet>(`${base(slug, 'members')}/${id}/attendance-method`, { method }),
  },

  families: {
    list: (
      slug: string,
      params: { search?: string; isActive?: string; page?: number; pageSize?: number; sortBy?: string; sortDirection?: string } = {},
    ) => apiService.get<NatatoriosPaged<NatatoriosFamilyGroupSummary>>(`${base(slug, 'families')}${qs(params)}`),
    get: (slug: string, id: string) =>
      apiService.get<NatatoriosFamilyGroup>(`${base(slug, 'families')}/${id}`),
    create: (slug: string, body: { name: string; description?: string | null; isActive: boolean; memberIds: string[] }) =>
      apiService.post<NatatoriosFamilyGroup>(`${base(slug, 'families')}`, body),
    update: (slug: string, id: string, body: { name: string; description?: string | null; isActive: boolean }) =>
      apiService.put<NatatoriosFamilyGroup>(`${base(slug, 'families')}/${id}`, body),
    setStatus: (slug: string, id: string, isActive: boolean, reason?: string) =>
      apiService.post<NatatoriosFamilyGroup>(`${base(slug, 'families')}/${id}/status`, { isActive, reason }),
    addMember: (slug: string, id: string, memberId: string, joinedOn?: string | null) =>
      apiService.post<NatatoriosFamilyGroup>(`${base(slug, 'families')}/${id}/members`, { memberId, joinedOn }),
    removeMember: (slug: string, id: string, memberId: string, reason?: string) =>
      apiService.del<NatatoriosFamilyGroup>(`${base(slug, 'families')}/${id}/members/${memberId}${qs({ reason })}`),
    addResponsible: (slug: string, id: string, body: Record<string, unknown>) =>
      apiService.post<NatatoriosFamilyGroup>(`${base(slug, 'families')}/${id}/responsibles`, body),
    updateResponsible: (slug: string, id: string, responsibleId: string, body: Record<string, unknown>) =>
      apiService.put<NatatoriosFamilyGroup>(`${base(slug, 'families')}/${id}/responsibles/${responsibleId}`, body),
    removeResponsible: (slug: string, id: string, responsibleId: string, reason?: string) =>
      apiService.del<NatatoriosFamilyGroup>(
        `${base(slug, 'families')}/${id}/responsibles/${responsibleId}${qs({ reason })}`,
      ),
    lookupResponsibles: (slug: string, query: string) =>
      apiService.get<NatatoriosResponsible[]>(`${base(slug, 'families')}/responsibles/lookup${qs({ query })}`),
    lookupUsers: (slug: string, query: string) =>
      apiService.get<import('@/types/natatorios').NatatoriosResponsibleUserLookup[]>(
        `${base(slug, 'families')}/users/lookup${qs({ query })}`,
      ),
  },

  enrollments: {
    list: (
      slug: string,
      params: {
        search?: string
        status?: string
        memberId?: string
        activityId?: string
        levelId?: string
        scheduleId?: string
        page?: number
        pageSize?: number
      } = {},
    ) => apiService.get<NatatoriosEnrollmentList>(`${base(slug, 'enrollments')}${qs(params)}`),
    get: (slug: string, id: string) =>
      apiService.get<NatatoriosEnrollmentDetail>(`${base(slug, 'enrollments')}/${id}`),
    availability: (
      slug: string,
      params: { activityId?: string; levelId?: string; excludeEnrollmentId?: string; page?: number; pageSize?: number },
    ) => apiService.get<NatatoriosPaged<NatatoriosAvailability>>(`${base(slug, 'enrollments')}/availability${qs(params)}`),
    create: (slug: string, body: CreateNatatoriosEnrollmentRequest) =>
      apiService.post<NatatoriosEnrollment>(`${base(slug, 'enrollments')}`, body),
    update: (slug: string, id: string, body: CreateNatatoriosEnrollmentRequest) =>
      apiService.put<NatatoriosEnrollment>(`${base(slug, 'enrollments')}/${id}`, body),
    setStatus: (slug: string, id: string, status: string, endDate?: string | null, reason?: string) =>
      apiService.post<NatatoriosEnrollment>(`${base(slug, 'enrollments')}/${id}/status`, {
        status,
        endDate,
        reason,
      }),
  },

  plans: {
    list: (
      slug: string,
      params: { search?: string; isActive?: string; page?: number; pageSize?: number; sortBy?: string; sortDirection?: string } = {},
    ) => apiService.get<NatatoriosPaged<NatatoriosPlan>>(`${base(slug, 'plans')}${qs(params)}`),
    get: (slug: string, id: string) => apiService.get<NatatoriosPlan>(`${base(slug, 'plans')}/${id}`),
    create: (slug: string, body: CreateNatatoriosPlanRequest) =>
      apiService.post<NatatoriosPlan>(`${base(slug, 'plans')}`, body),
    update: (slug: string, id: string, body: CreateNatatoriosPlanRequest) =>
      apiService.put<NatatoriosPlan>(`${base(slug, 'plans')}/${id}`, body),
    setStatus: (slug: string, id: string, isActive: boolean) =>
      apiService.post<NatatoriosPlan>(`${base(slug, 'plans')}/${id}/status`, { isActive }),
    changePrice: (slug: string, id: string, monthlyPrice: number, reason?: string) =>
      apiService.post<NatatoriosPlan>(`${base(slug, 'plans')}/${id}/price`, {
        monthlyPrice,
        reason,
        effectiveFromDate: new Date().toISOString().slice(0, 10),
      }),
    priceHistory: (slug: string, id: string, params: { page?: number; pageSize?: number } = {}) =>
      apiService.get<NatatoriosPaged<NatatoriosPlanPriceHistory>>(`${base(slug, 'plans')}/${id}/price-history${qs(params)}`),
  },

  contracts: {
    list: (
      slug: string,
      params: { search?: string; status?: string; memberId?: string; planId?: string; page?: number; pageSize?: number } = {},
    ) => apiService.get<NatatoriosContractList>(`${base(slug, 'contracts')}${qs(params)}`),
    get: (slug: string, id: string) =>
      apiService.get<NatatoriosContractDetail>(`${base(slug, 'contracts')}/${id}`),
    create: (slug: string, body: Record<string, unknown>) =>
      apiService.post<NatatoriosContract>(`${base(slug, 'contracts')}`, body),
    update: (slug: string, id: string, body: Record<string, unknown>) =>
      apiService.put<NatatoriosContract>(`${base(slug, 'contracts')}/${id}`, body),
    setStatus: (slug: string, id: string, status: string, reason?: string, endDate?: string | null) =>
      apiService.post<NatatoriosContract>(`${base(slug, 'contracts')}/${id}/status`, {
        status,
        reason,
        endDate,
      }),
  },

  billing: {
    charges: (
      slug: string,
      params: {
        search?: string
        status?: string
        memberId?: string
        contractId?: string
        year?: number
        month?: number
        page?: number
        pageSize?: number
      } = {},
    ) => apiService.get<NatatoriosChargeList>(`${base(slug, 'billing/charges')}${qs(params)}`),
    charge: (slug: string, id: string) =>
      apiService.get<NatatoriosCharge>(`${base(slug, 'billing/charges')}/${id}`),
    history: (slug: string, id: string) =>
      apiService.get<import('@/types/natatorios').NatatoriosAuditEntry[]>(
        `${base(slug, 'billing/charges')}/${id}/history`,
      ),
    generate: (slug: string, body: { year: number; month: number; contractId?: string }) =>
      apiService.post<NatatoriosGenerateChargesResult>(`${base(slug, 'billing/generate')}`, body),
    updateOverdue: (slug: string, asOfDate?: string) =>
      apiService.post<{ updated: number }>(`${base(slug, 'billing/update-overdue')}${qs({ asOfDate })}`),
    cancel: (slug: string, id: string, reason?: string) =>
      apiService.post<NatatoriosCharge>(`${base(slug, 'billing/charges')}/${id}/cancel`, { reason }),
    recalculate: (
      slug: string,
      body: { contractId: string; year?: number; month?: number; reason: string },
    ) => apiService.post<{ updated: number; skipped: number; messages: string[] }>(`${base(slug, 'billing/charges/recalculate')}`, body),
    regenerate: (slug: string, id: string, reason: string) =>
      apiService.post<NatatoriosCharge>(`${base(slug, 'billing/charges')}/${id}/regenerate`, { reason }),
    debt: (slug: string, search?: string, page = 1, pageSize = 20) =>
      apiService.get<NatatoriosDebtReport>(`${base(slug, 'billing/debt')}${qs({ search, page, pageSize })}`),
    availability: (slug: string, memberId: string) =>
      apiService.get<{
        memberId: string
        totalOutstanding: number
        isBlocked: boolean
        policy: string
        charges: import('@/types/natatorios').NatatoriosChargeSummary[]
      }>(`${base(slug, 'billing/members')}/${memberId}/availability`),
  },

  payments: {
    list: (
      slug: string,
      params: {
        search?: string
        status?: string
        memberId?: string
        fromUtc?: string
        toUtc?: string
        page?: number
        pageSize?: number
      } = {},
    ) => apiService.get<NatatoriosPaymentList>(`${base(slug, 'payments')}${qs(params)}`),
    get: (slug: string, id: string) => apiService.get<NatatoriosPayment>(`${base(slug, 'payments')}/${id}`),
    availability: (slug: string, memberId: string) =>
      apiService.get<{
        memberId: string
        totalOutstanding: number
        isBlocked: boolean
        policy: string
        charges: import('@/types/natatorios').NatatoriosChargeSummary[]
      }>(`${base(slug, 'payments/members')}/${memberId}/availability`),
    register: (slug: string, body: RegisterNatatoriosPaymentRequest) =>
      apiService.post<NatatoriosPayment>(`${base(slug, 'payments')}`, body),
    refund: (slug: string, id: string, body: { amount?: number; reversalType: string; reason?: string; idempotencyKey?: string }) =>
      apiService.post<NatatoriosPayment>(`${base(slug, 'payments')}/${id}/refund`, body),
    reconcileRefunds: (slug: string) =>
      apiService.post<{ reconciled: number }>(`${base(slug, 'payments')}/reconcile-refunds`, {}),
    startMercadoPago: (
      slug: string,
      body: { memberId: string; chargeIds: string[]; amount?: number; returnUrl?: string },
    ) =>
      apiService.post<{
        paymentId: string
        paymentAttemptId: string
        preferenceId: string
        initPoint?: string | null
        expiresAtUtc: string
      }>(`${base(slug, 'payments')}/mercadopago/preference`, body),
  },

  discounts: {
    memberDiscounts: (
      slug: string,
      params: { search?: string; memberId?: string; contractId?: string; isActive?: string; page?: number; pageSize?: number } = {},
    ) => apiService.get<NatatoriosPaged<NatatoriosMemberDiscount>>(`${base(slug, 'discounts/member-discounts')}${qs(params)}`),
    createMemberDiscount: (slug: string, body: Record<string, unknown>) =>
      apiService.post<NatatoriosMemberDiscount>(`${base(slug, 'discounts/member-discounts')}`, body),
    updateMemberDiscount: (slug: string, id: string, body: Record<string, unknown>) =>
      apiService.put<NatatoriosMemberDiscount>(`${base(slug, 'discounts/member-discounts')}/${id}`, body),
    deactivateMemberDiscount: (slug: string, id: string, reason?: string) =>
      apiService.post<NatatoriosMemberDiscount>(`${base(slug, 'discounts/member-discounts')}/${id}/deactivate`, {
        reason,
      }),
    familyScales: (slug: string, params: { isActive?: string; page?: number; pageSize?: number } = {}) =>
      apiService.get<NatatoriosPaged<NatatoriosFamilyDiscountScale>>(`${base(slug, 'discounts/family-scales')}${qs(params)}`),
    createFamilyScale: (slug: string, body: Record<string, unknown>) =>
      apiService.post<NatatoriosFamilyDiscountScale>(`${base(slug, 'discounts/family-scales')}`, body),
    updateFamilyScale: (slug: string, id: string, body: Record<string, unknown>) =>
      apiService.put<NatatoriosFamilyDiscountScale>(`${base(slug, 'discounts/family-scales')}/${id}`, body),
    setFamilyScaleStatus: (slug: string, id: string, isActive: boolean) =>
      apiService.post<NatatoriosFamilyDiscountScale>(`${base(slug, 'discounts/family-scales')}/${id}/status`, {
        isActive,
      }),
  },

  balances: {
    availability: (slug: string, memberId: string) =>
      apiService.get<{
        memberId: string
        totalOutstanding: number
        isBlocked: boolean
        policy: string
        charges: import('@/types/natatorios').NatatoriosChargeSummary[]
      }>(`${base(slug, 'balances/members')}/${memberId}/availability`),
    lookupMembers: (slug: string, query: string, page = 1, pageSize = 20) =>
      apiService.get<NatatoriosPaged<import('@/types/natatorios').NatatoriosMemberCreditLookup>>(
        `${base(slug, 'balances')}/members/lookup${qs({ query, page, pageSize })}`,
      ),
    get: (slug: string, memberId: string, params: { page?: number; pageSize?: number } = {}) =>
      apiService.get<NatatoriosCreditBalance>(`${base(slug, 'balances/members')}/${memberId}${qs(params)}`),
    register: (slug: string, memberId: string, amount: number, reason?: string, idempotencyKey?: string) =>
      apiService.post<NatatoriosCreditBalance>(`${base(slug, 'balances/members')}/${memberId}/credit`, {
        amount,
        reason,
        idempotencyKey,
      }),
    apply: (slug: string, memberId: string, chargeIds: string[], amount?: number, reason?: string, idempotencyKey?: string) =>
      apiService.post<NatatoriosCreditBalance>(`${base(slug, 'balances/members')}/${memberId}/apply`, {
        chargeIds,
        amount,
        reason,
        idempotencyKey,
      }),
    refund: (slug: string, memberId: string, amount: number, reason?: string, idempotencyKey?: string) =>
      apiService.post<NatatoriosCreditBalance>(`${base(slug, 'balances/members')}/${memberId}/refund`, {
        amount,
        reason,
        idempotencyKey,
      }),
  },

  summary: (slug: string, params: { from?: string; to?: string } = {}) =>
    apiService.get<import('@/types/natatorios').NatatoriosSummary>(`${base(slug, 'summary')}${qs(params)}`),
  assessments: {
    list: (slug: string, params: { search?: string; status?: string; memberId?: string; activityId?: string; from?: string; to?: string; page?: number; pageSize?: number } = {}) =>
      apiService.get<NatatoriosPaged<import('@/types/natatorios').NatatoriosAssessment>>(`${base(slug, 'assessments')}${qs(params)}`),
    get: (slug: string, id: string) =>
      apiService.get<import('@/types/natatorios').NatatoriosAssessment>(`${base(slug, 'assessments')}/${id}`),
    create: (slug: string, body: Record<string, unknown>) =>
      apiService.post<import('@/types/natatorios').NatatoriosAssessment>(`${base(slug, 'assessments')}`, body),
    update: (slug: string, id: string, body: Record<string, unknown>) =>
      apiService.put<import('@/types/natatorios').NatatoriosAssessment>(`${base(slug, 'assessments')}/${id}`, body),
    approve: (slug: string, id: string, body: Record<string, unknown>) =>
      apiService.post<import('@/types/natatorios').NatatoriosAssessment>(`${base(slug, 'assessments')}/${id}/approve`, body),
    reject: (slug: string, id: string, reason: string) =>
      apiService.post<import('@/types/natatorios').NatatoriosAssessment>(`${base(slug, 'assessments')}/${id}/reject`, { reason }),
    levelHistory: (slug: string, params: { memberId?: string; activityId?: string; page?: number; pageSize?: number } = {}) =>
      apiService.get<NatatoriosPaged<import('@/types/natatorios').NatatoriosMemberLevelHistory>>(`${base(slug, 'assessments')}/level-history${qs(params)}`),
    criteria: (slug: string, activityId?: string) =>
      apiService.get<import('@/types/natatorios').NatatoriosAssessmentCriterion[]>(`${base(slug, 'assessments')}/criteria${qs({ activityId })}`),
    createCriterion: (slug: string, body: Record<string, unknown>) =>
      apiService.post<import('@/types/natatorios').NatatoriosAssessmentCriterion>(`${base(slug, 'assessments')}/criteria`, body),
    updateCriterion: (slug: string, id: string, body: Record<string, unknown>) =>
      apiService.put<import('@/types/natatorios').NatatoriosAssessmentCriterion>(`${base(slug, 'assessments')}/criteria/${id}`, body),
  },

  trialClasses: {
    list: (slug: string, params: { search?: string; status?: string; activityId?: string; scheduleId?: string; from?: string; to?: string; page?: number; pageSize?: number } = {}) =>
      apiService.get<NatatoriosPaged<import('@/types/natatorios').NatatoriosTrialBooking>>(`${base(slug, 'trial-classes')}${qs(params)}`),
    get: (slug: string, id: string) =>
      apiService.get<import('@/types/natatorios').NatatoriosTrialBooking>(`${base(slug, 'trial-classes')}/${id}`),
    availability: (slug: string, activityId: string, date: string) =>
      apiService.get<import('@/types/natatorios').NatatoriosTrialAvailability[]>(`${base(slug, 'trial-classes')}/availability${qs({ activityId, date })}`),
    create: (slug: string, body: Record<string, unknown>) =>
      apiService.post<import('@/types/natatorios').NatatoriosTrialBooking>(`${base(slug, 'trial-classes')}`, body),
    confirm: (slug: string, id: string, body: { paymentReference?: string; markPaid?: boolean } = {}) =>
      apiService.post<import('@/types/natatorios').NatatoriosTrialBooking>(`${base(slug, 'trial-classes')}/${id}/confirm`, body),
    cancel: (
      slug: string,
      id: string,
      body:
        | string
        | {
            reason: string
            paymentResolution?: 'None' | 'Refund' | 'Credit'
            refundReference?: string | null
            creditMemberId?: string | null
            paymentResolutionReason?: string | null
          },
    ) =>
      apiService.post<import('@/types/natatorios').NatatoriosTrialBooking>(
        `${base(slug, 'trial-classes')}/${id}/cancel`,
        typeof body === 'string' ? { reason: body } : body,
      ),
    attendance: (slug: string, id: string, attended: boolean) =>
      apiService.post<import('@/types/natatorios').NatatoriosTrialBooking>(`${base(slug, 'trial-classes')}/${id}/attendance${qs({ attended })}`, {}),
    convert: (slug: string, id: string, body: Record<string, unknown>) =>
      apiService.post<import('@/types/natatorios').NatatoriosTrialBooking>(`${base(slug, 'trial-classes')}/${id}/convert`, body),
    settings: (slug: string, activityId?: string) =>
      apiService.get<import('@/types/natatorios').NatatoriosTrialClassSettings>(`${base(slug, 'trial-classes')}/settings${qs({ activityId })}`),
    updateSettings: (slug: string, activityId: string | undefined, body: Record<string, unknown>) =>
      apiService.put<import('@/types/natatorios').NatatoriosTrialClassSettings>(`${base(slug, 'trial-classes')}/settings${qs({ activityId })}`, body),
  },

  freeSwim: {
    availability: (slug: string, params: { date: string; activityId?: string; poolId?: string }) =>
      apiService.get<import('@/types/natatorios').NatatoriosFreeSwimAvailability[]>(`${base(slug, 'free-swim')}/availability${qs(params)}`),
    reservations: (slug: string, params: { search?: string; status?: string; memberId?: string; activityId?: string; poolId?: string; from?: string; to?: string; page?: number; pageSize?: number } = {}) =>
      apiService.get<NatatoriosPaged<import('@/types/natatorios').NatatoriosFreeSwimReservation>>(`${base(slug, 'free-swim')}/reservations${qs(params)}`),
    create: (slug: string, body: Record<string, unknown>) =>
      apiService.post<import('@/types/natatorios').NatatoriosFreeSwimReservation>(`${base(slug, 'free-swim')}/reservations`, body),
    createRecurring: (slug: string, body: Record<string, unknown>) =>
      apiService.post<{ created: import('@/types/natatorios').NatatoriosFreeSwimReservation[]; skipped: string[] }>(
        `${base(slug, 'free-swim')}/reservations/recurring`,
        body,
      ),
    cancel: (slug: string, id: string, reason: string) =>
      apiService.post<import('@/types/natatorios').NatatoriosFreeSwimReservation>(`${base(slug, 'free-swim')}/reservations/${id}/cancel`, { reason }),
    checkIn: (slug: string, id: string) =>
      apiService.post<import('@/types/natatorios').NatatoriosFreeSwimReservation>(`${base(slug, 'free-swim')}/reservations/${id}/check-in`, {}),
    noShow: (slug: string, id: string) =>
      apiService.post<import('@/types/natatorios').NatatoriosFreeSwimReservation>(`${base(slug, 'free-swim')}/reservations/${id}/no-show`, {}),
    directEntry: (slug: string, body: Record<string, unknown>) =>
      apiService.post<import('@/types/natatorios').NatatoriosFreeSwimReservation>(`${base(slug, 'free-swim')}/direct-entry`, body),
    settings: (slug: string) =>
      apiService.get<import('@/types/natatorios').NatatoriosFreeSwimSettings>(`${base(slug, 'free-swim')}/settings`),
    updateSettings: (slug: string, body: Record<string, unknown>) =>
      apiService.put<import('@/types/natatorios').NatatoriosFreeSwimSettings>(`${base(slug, 'free-swim')}/settings`, body),
  },
  instructor: {
    levels: (slug: string) =>
      apiService.get<import('@/types/natatorios').NatatoriosLevel[]>(`/api/natatorios/${slug}/instructor/levels`),
    agenda: (slug: string, params: { from?: string; to?: string; page?: number; pageSize?: number }) =>
      apiService.get<import('@/types/natatorios').NatatoriosCalendarResponse>(`/api/natatorios/${slug}/instructor/agenda${qs(params)}`),
    attendanceRoster: (slug: string, params: { date: string; activityId: string; scheduleId: string; search?: string; page?: number; pageSize?: number }) =>
      apiService.get<import('@/types/natatorios').NatatoriosAttendanceRoster>(`/api/natatorios/${slug}/instructor/attendance/roster${qs(params)}`),
    saveAttendance: (slug: string, body: Record<string, unknown>) =>
      apiService.post<import('@/types/natatorios').NatatoriosAttendance[]>(`/api/natatorios/${slug}/instructor/attendance`, body),
    assessments: (slug: string, params: { status?: string; from?: string; to?: string; page?: number; pageSize?: number } = {}) =>
      apiService.get<NatatoriosPaged<import('@/types/natatorios').NatatoriosAssessment>>(`/api/natatorios/${slug}/instructor/assessments${qs(params)}`),
    createAssessment: (slug: string, body: Record<string, unknown>) =>
      apiService.post<import('@/types/natatorios').NatatoriosAssessment>(`/api/natatorios/${slug}/instructor/assessments`, body),
    assessmentCriteria: (slug: string, activityId?: string) =>
      apiService.get<import('@/types/natatorios').NatatoriosAssessmentCriterion[]>(`/api/natatorios/${slug}/instructor/assessments/criteria${qs({ activityId })}`),
    updateAssessment: (slug: string, id: string, body: Record<string, unknown>) =>
      apiService.put<import('@/types/natatorios').NatatoriosAssessment>(`/api/natatorios/${slug}/instructor/assessments/${id}`, body),
    trialClasses: (slug: string, params: { from?: string; to?: string; status?: string; page?: number; pageSize?: number } = {}) =>
      apiService.get<NatatoriosPaged<import('@/types/natatorios').NatatoriosTrialBooking>>(`/api/natatorios/${slug}/instructor/trial-classes${qs(params)}`),
    trialAttendance: (slug: string, id: string, attended: boolean) =>
      apiService.post<import('@/types/natatorios').NatatoriosTrialBooking>(`/api/natatorios/${slug}/instructor/trial-classes/${id}/attendance${qs({ attended })}`, {}),
  },
  audit: {
    list: (
      slug: string,
      params: {
        entityType?: string
        entityId?: string
        action?: string
        from?: string
        to?: string
        search?: string
        page?: number
        pageSize?: number
      } = {},
    ) => apiService.get<NatatoriosPaged<import('@/types/natatorios').NatatoriosAuditEntry>>(
      `${base(slug, 'audit')}${qs(params)}`,
    ),
  },
  attendance: {
    list: (
      slug: string,
      params: {
        from?: string
        to?: string
        activityId?: string
        scheduleId?: string
        memberId?: string
        status?: string
        search?: string
        page?: number
        pageSize?: number
      } = {},
    ) => apiService.get<NatatoriosPaged<NatatoriosAttendance>>(`${base(slug, 'attendance')}${qs(params)}`),
    roster: (
      slug: string,
      params: { date: string; activityId: string; scheduleId?: string; search?: string; page?: number; pageSize?: number },
    ) => apiService.get<NatatoriosAttendanceRoster>(`${base(slug, 'attendance')}/roster${qs(params)}`),
    save: (slug: string, body: NatatoriosSaveAttendanceRequest) =>
      apiService.post<NatatoriosAttendance[]>(`${base(slug, 'attendance')}`, body),
    setStatus: (slug: string, id: string, body: { status: string; notes?: string | null; justification?: string | null }) =>
      apiService.post<NatatoriosAttendance>(`${base(slug, 'attendance')}/${id}/status`, body),
    settings: (slug: string) =>
      apiService.get<NatatoriosAttendanceSettings>(`${base(slug, 'attendance')}/settings`),
    updateSettings: (slug: string, body: Record<string, unknown>) =>
      apiService.put<NatatoriosAttendanceSettings>(`${base(slug, 'attendance')}/settings`, body),
  },

  access: {
    validate: (
      slug: string,
      body: { token?: string; memberId?: string; method: string; deviceId?: string; clientScanId?: string },
    ) => apiService.post<NatatoriosAccessValidation>(`${base(slug, 'access')}/validate`, body),
    logs: (
      slug: string,
      params: {
        from?: string
        to?: string
        memberId?: string
        result?: string
        method?: string
        search?: string
        page?: number
        pageSize?: number
      } = {},
    ) => apiService.get<NatatoriosPaged<NatatoriosAccessLog>>(`${base(slug, 'access')}/logs${qs(params)}`),
  },

  credentials: {
    list: (
      slug: string,
      params: { memberId?: string; type?: NatatoriosAccessCredentialType; isActive?: string; search?: string; page?: number; pageSize?: number } = {},
    ) => apiService.get<NatatoriosPaged<NatatoriosAccessCredential>>(`${base(slug, 'credentials')}${qs(params)}`),
    methods: (
      slug: string,
      params: { search?: string; status?: string; method?: string; page?: number; pageSize?: number } = {},
    ) => apiService.get<NatatoriosPaged<NatatoriosAttendanceMethodListItem>>(`${base(slug, 'credentials')}/attendance-methods${qs(params)}`),
    issue: (
      slug: string,
      body: { memberId: string; type: NatatoriosAccessCredentialType; label?: string; expiresAtUtc?: string | null },
    ) => apiService.post<NatatoriosIssueCredentialResponse>(`${base(slug, 'credentials')}`, body),
    revoke: (slug: string, id: string, reason?: string) =>
      apiService.post<NatatoriosAccessCredential>(`${base(slug, 'credentials')}/${id}/revoke`, { reason }),
  },

  recoveries: {
    list: (
      slug: string,
      params: {
        status?: NatatoriosRecoveryStatus
        memberId?: string
        activityId?: string
        from?: string
        to?: string
        search?: string
        page?: number
        pageSize?: number
      } = {},
    ) => apiService.get<NatatoriosPaged<NatatoriosRecovery>>(`${base(slug, 'recoveries')}${qs(params)}`),
    create: (slug: string, body: Record<string, unknown>) =>
      apiService.post<NatatoriosRecovery>(`${base(slug, 'recoveries')}`, body),
    approve: (slug: string, id: string, body: { recoveryDate: string; recoveryScheduleId: string; notes?: string }) =>
      apiService.post<NatatoriosRecovery>(`${base(slug, 'recoveries')}/${id}/approve`, body),
    reject: (slug: string, id: string, reason?: string) =>
      apiService.post<NatatoriosRecovery>(`${base(slug, 'recoveries')}/${id}/reject`, { reason }),
    cancel: (slug: string, id: string, reason?: string) =>
      apiService.post<NatatoriosRecovery>(`${base(slug, 'recoveries')}/${id}/cancel`, { reason }),
    use: (slug: string, id: string) =>
      apiService.post<NatatoriosRecovery>(`${base(slug, 'recoveries')}/${id}/use`, {}),
  },

  portal: {
    me: (slug: string) =>
      apiService.get<import('@/types/natatorios').NatatoriosPortalProfile>(`/api/natatorios/${slug}/portal/me`),
    plan: (slug: string, memberId: string) =>
      apiService.get<import('@/types/natatorios-portal').NatatoriosPortalPlan>(`/api/natatorios/${slug}/portal/members/${memberId}/plan`),
    levels: (slug: string, memberId: string) =>
      apiService.get<import('@/types/natatorios-portal').NatatoriosPortalLevels>(`/api/natatorios/${slug}/portal/members/${memberId}/levels`),
    grid: (slug: string, dayOfWeek?: string, siteId?: string) =>
      apiService.get<import('@/types/natatorios-portal').NatatoriosPortalGridItem[]>(`/api/natatorios/${slug}/portal/schedules${qs({ dayOfWeek, siteId })}`),
    reservations: (slug: string, memberId: string) =>
      apiService.get<import('@/types/natatorios-portal').NatatoriosPortalReservation[]>(`/api/natatorios/${slug}/portal/members/${memberId}/free-swim/reservations`),
    dashboard: (slug: string, memberId: string) =>
      apiService.get<import('@/types/natatorios').NatatoriosPortalDashboard>(`/api/natatorios/${slug}/portal/members/${memberId}/dashboard`),
    chargeDetail: (slug: string, memberId: string, chargeId: string) =>
      apiService.get<import('@/types/natatorios-portal').NatatoriosPortalChargeDetail>(`/api/natatorios/${slug}/portal/members/${memberId}/charges/${chargeId}`),
    paymentDetail: (slug: string, memberId: string, paymentId: string) =>
      apiService.get<import('@/types/natatorios-portal').NatatoriosPortalPaymentDetail>(`/api/natatorios/${slug}/portal/members/${memberId}/payments/${paymentId}`),
    charges: (slug: string, memberId: string, params: { page?: number; pageSize?: number } = {}) =>
      apiService.get<import('@/types/natatorios').NatatoriosPortalChargePage>(`/api/natatorios/${slug}/portal/members/${memberId}/charges${qs(params)}`),
    payments: (slug: string, memberId: string, params: { page?: number; pageSize?: number } = {}) =>
      apiService.get<NatatoriosPaged<import('@/types/natatorios').NatatoriosPortalPayment>>(`/api/natatorios/${slug}/portal/members/${memberId}/payments${qs(params)}`),
    attendance: (slug: string, memberId: string, params: { from?: string; to?: string; page?: number; pageSize?: number } = {}) =>
      apiService.get<NatatoriosPaged<import('@/types/natatorios').NatatoriosPortalAttendance>>(`/api/natatorios/${slug}/portal/members/${memberId}/attendance${qs(params)}`),
    recoveries: (slug: string, memberId: string, params: { page?: number; pageSize?: number } = {}) =>
      apiService.get<NatatoriosPaged<import('@/types/natatorios').NatatoriosPortalRecovery>>(`/api/natatorios/${slug}/portal/members/${memberId}/recoveries${qs(params)}`),
    freeSwimAvailability: (
      slug: string,
      memberId: string,
      params: { date: string; activityId?: string },
    ) =>
      apiService.get<import('@/types/natatorios').NatatoriosFreeSwimAvailability[]>(
        `/api/natatorios/${slug}/portal/members/${memberId}/free-swim/availability${qs(params)}`,
      ),
    requestFreeSwim: (
      slug: string,
      memberId: string,
      body: {
        activityId: string
        scheduleId?: string | null
        reservationDate: string
        seats?: number
        notes?: string | null
      },
    ) =>
      apiService.post<import('@/types/natatorios').NatatoriosFreeSwimReservation>(
        `/api/natatorios/${slug}/portal/members/${memberId}/free-swim`,
        body,
      ),
    requestRecovery: (
      slug: string,
      memberId: string,
      body: {
        originalEnrollmentId: string
        originalScheduleId?: string | null
        originalDate: string
        attendanceId?: string | null
        reason: string
        recoveryDate?: string | null
        recoveryScheduleId?: string | null
        notes?: string | null
      },
    ) =>
      apiService.post<import('@/types/natatorios').NatatoriosPortalRecovery>(
        `/api/natatorios/${slug}/portal/members/${memberId}/recoveries`,
        body,
      ),
    credential: (slug: string, memberId: string) =>
      apiService.get<import('@/types/natatorios').NatatoriosPortalCredential>(`/api/natatorios/${slug}/portal/members/${memberId}/credential`),
    carnet: (slug: string, memberId: string) =>
      apiService.get<NatatoriosCarnet>(`/api/natatorios/${slug}/portal/members/${memberId}/carnet`),
    eligibleCharges: (slug: string, memberIds: string[] = []) => {
      const query = memberIds.map((id) => `memberIds=${encodeURIComponent(id)}`).join('&')
      return apiService.get<import('@/types/natatorios').NatatoriosPortalEligibleCharge[]>(
        `/api/natatorios/${slug}/portal/payment-submissions/eligible-charges${query ? `?${query}` : ''}`,
      )
    },
    bankInfo: (slug: string) =>
      apiService.get<import('@/types/natatorios').NatatoriosPortalBankInfo>(`/api/natatorios/${slug}/portal/payment-submissions/bank-info`),
    submissions: (slug: string, params: { status?: string; page?: number; pageSize?: number } = {}) =>
      apiService.get<NatatoriosPaged<import('@/types/natatorios').NatatoriosPaymentSubmission>>(`/api/natatorios/${slug}/portal/payment-submissions${qs(params)}`),
    submission: (slug: string, id: string) =>
      apiService.get<import('@/types/natatorios').NatatoriosPaymentSubmission>(`/api/natatorios/${slug}/portal/payment-submissions/${id}`),
    createSubmission: (slug: string, formData: FormData) =>
      apiService.postForm<import('@/types/natatorios').NatatoriosPaymentSubmission>(`/api/natatorios/${slug}/portal/payment-submissions`, formData),
    proofUrl: (slug: string, submissionId: string, proofId: string) =>
      apiService.get<{ url: string }>(`/api/natatorios/${slug}/portal/payment-submissions/${submissionId}/proofs/${proofId}`),
  },

  adminSubmissions: {
    list: (slug: string, params: { status?: string; search?: string; page?: number; pageSize?: number } = {}) =>
      apiService.get<NatatoriosPaged<import('@/types/natatorios').NatatoriosPendingPaymentSubmission>>(`${base(slug, 'payment-submissions')}${qs(params)}`),
    get: (slug: string, id: string) =>
      apiService.get<import('@/types/natatorios').NatatoriosPaymentSubmission>(`${base(slug, 'payment-submissions')}/${id}`),
    approve: (slug: string, id: string, body: Record<string, unknown>) =>
      apiService.post<import('@/types/natatorios').NatatoriosPaymentSubmission>(`${base(slug, 'payment-submissions')}/${id}/approve`, body),
    registerExcessRefund: (slug: string, id: string, body: Record<string, unknown>) =>
      apiService.post<import('@/types/natatorios').NatatoriosPaymentSubmission>(`${base(slug, 'payment-submissions')}/${id}/excess-refund`, body),
    reject: (slug: string, id: string, reason: string) =>
      apiService.post<import('@/types/natatorios').NatatoriosPaymentSubmission>(`${base(slug, 'payment-submissions')}/${id}/reject`, { reason }),
    proofUrl: (slug: string, id: string, proofId: string) =>
      apiService.get<{ url: string }>(`${base(slug, 'payment-submissions')}/${id}/proofs/${proofId}`),
  },

  finance: {
    settings: (slug: string) =>
      apiService.get<NatatoriosFinanceSettings>(`${base(slug, 'finance/settings')}`),
    updateSettings: (slug: string, body: Record<string, unknown>) =>
      apiService.put<NatatoriosFinanceSettings>(`${base(slug, 'finance/settings')}`, body),
  },

  reports: {
    members: (slug: string, params: NatatoriosReportFilters = {}) =>
      apiService.get<NatatoriosPaged<NatatoriosReportMemberRow>>(`${base(slug, 'reports')}/members${qs(params)}`),
    enrollments: (slug: string, params: NatatoriosReportFilters = {}) =>
      apiService.get<NatatoriosPaged<NatatoriosReportEnrollmentRow>>(`${base(slug, 'reports')}/enrollments${qs(params)}`),
    contracts: (slug: string, params: NatatoriosReportFilters = {}) =>
      apiService.get<NatatoriosPaged<NatatoriosReportContractRow>>(`${base(slug, 'reports')}/contracts${qs(params)}`),
    charges: (slug: string, params: NatatoriosReportFilters = {}) =>
      apiService.get<NatatoriosPaged<NatatoriosReportChargeRow>>(`${base(slug, 'reports')}/charges${qs(params)}`),
    payments: (slug: string, params: NatatoriosReportFilters = {}) =>
      apiService.get<NatatoriosPaged<NatatoriosReportPaymentRow>>(`${base(slug, 'reports')}/payments${qs(params)}`),
    balances: (slug: string, params: NatatoriosReportFilters = {}) =>
      apiService.get<NatatoriosPaged<NatatoriosReportBalanceRow>>(`${base(slug, 'reports')}/balances${qs(params)}`),
    attendance: (slug: string, params: NatatoriosReportFilters = {}) =>
      apiService.get<NatatoriosPaged<NatatoriosReportAttendanceRow>>(`${base(slug, 'reports')}/attendance${qs(params)}`),
    occupancy: (slug: string, params: NatatoriosReportFilters = {}) =>
      apiService.get<NatatoriosPaged<NatatoriosReportOccupancyRow>>(`${base(slug, 'reports')}/occupancy${qs(params)}`),
    recoveries: (slug: string, params: NatatoriosReportFilters = {}) =>
      apiService.get<NatatoriosPaged<NatatoriosReportRecoveryRow>>(`${base(slug, 'reports')}/recoveries${qs(params)}`),
    exportCsv: (slug: string, report: NatatoriosReportKey, params: NatatoriosReportFilters = {}) =>
      apiService.getBlob(`${base(slug, 'reports')}/export${qs({ report, ...params })}`),
  },
}

export type NatatoriosApi = typeof natatoriosApi
export type NatatoriosMemberModel = NatatoriosMember
export type NatatoriosResponsibleModel = NatatoriosResponsible
