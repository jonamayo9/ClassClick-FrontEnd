export const MODALITY_LABELS: Record<number, string> = {
  1: 'Presencial',
  2: 'Virtual',
  3: 'Híbrido',
}

const MODALITY_BY_NAME: Record<string, number> = {
  InPerson: 1,
  Virtual: 2,
  Hybrid: 3,
}

export function normalizeModality(value?: number | string | null): number | null {
  if (value === null || value === undefined || value === '') return null
  if (typeof value === 'number') return value
  const numeric = Number(value)
  if (!Number.isNaN(numeric)) return numeric
  return MODALITY_BY_NAME[value] ?? null
}

export function modalityLabel(value?: number | string | null): string | null {
  const normalized = normalizeModality(value)
  return normalized ? MODALITY_LABELS[normalized] ?? null : null
}

export function isRemoteModality(value?: number | string | null): boolean {
  const normalized = normalizeModality(value)
  return normalized === 2 || normalized === 3
}

export function isHttpsUrl(value?: string | null): boolean {
  if (!value) return false
  try {
    const parsed = new URL(value)
    return parsed.protocol === 'https:'
  } catch {
    return false
  }
}
