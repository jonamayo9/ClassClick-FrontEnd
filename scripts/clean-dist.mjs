import { rmSync } from 'node:fs'
import { resolve } from 'node:path'

// Evita que archivos de builds anteriores (por ejemplo iconos o assets viejos)
// sobrevivan al nuevo despliegue y se sirvan con dimensiones o tamaños erróneos.
rmSync(resolve('dist'), { recursive: true, force: true })
