// Lanza Vitest con la letra de unidad en mayúscula.
// En Windows, VS Code puede abrir la terminal en "c:\..." y Vitest termina
// cargando su runner dos veces (c:\ y C:\), fallando con
// "Cannot read properties of undefined (reading 'config')".
import { spawnSync } from 'node:child_process'
import { createRequire } from 'node:module'
import { dirname, join } from 'node:path'

const cwd = process.cwd().replace(/^[a-z]:/, (drive) => drive.toUpperCase())
const require = createRequire(`${cwd}/package.json`)
const vitestBin = join(dirname(require.resolve('vitest/package.json')), 'vitest.mjs')

const result = spawnSync(process.execPath, [vitestBin, ...process.argv.slice(2)], {
  cwd,
  stdio: 'inherit',
})

process.exit(result.status ?? 1)
