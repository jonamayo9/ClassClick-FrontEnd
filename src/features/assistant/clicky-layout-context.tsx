import { createContext, useContext } from 'react'

export interface ClickyLayoutControls {
  /**
   * Reserva (en px) que el layout administrativo agrega al final del
   * contenido desplazable. Clicky lo actualiza según su posición real.
   */
  setBottomReserve: (value: number) => void
}

export const ClickyLayoutContext = createContext<ClickyLayoutControls | null>(null)

export function useClickyLayout() {
  return useContext(ClickyLayoutContext)
}
