/**
 * Sólo los métodos idempotentes pueden reenviarse automáticamente tras un 401.
 * Las operaciones de escritura nunca se repiten: si el token expiró, se
 * refresca la sesión pero la mutación original se rechaza para que el usuario
 * decida volver a intentarla.
 */
export function isIdempotentMethod(method?: string): boolean {
  const normalized = (method ?? 'get').toLowerCase()
  return normalized === 'get' || normalized === 'head' || normalized === 'options'
}
