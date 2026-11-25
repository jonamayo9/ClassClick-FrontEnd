/**
 * Clave de caché estable para RemoteCombobox. Debe incluir todos los filtros
 * usados por fetchPage: dos listas con la misma entidad pero distintos filtros
 * (por ejemplo todas las piletas vs. sólo activas) no pueden compartir clave.
 */
export function remoteLookupKey(
  name: string,
  slug: string,
  filters: Record<string, string | number | boolean | null | undefined> = {},
) {
  const suffix = Object.entries(filters)
    .filter(([, value]) => value !== undefined && value !== null && value !== '')
    .sort(([left], [right]) => left.localeCompare(right))
    .map(([key, value]) => `${key}=${value}`)
    .join('&')

  return suffix ? `${name}:${slug}:${suffix}` : `${name}:${slug}`
}
