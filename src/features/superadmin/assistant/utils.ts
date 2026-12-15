export function formatMoney(value: number, currency?: string | null) {
  try {
    return new Intl.NumberFormat('es-AR', { style: 'currency', currency: currency || 'USD', maximumFractionDigits: 4 }).format(value)
  } catch {
    return `${currency ?? 'USD'} ${value}`
  }
}

export function formatNumber(value: number) {
  return new Intl.NumberFormat('es-AR').format(value)
}
