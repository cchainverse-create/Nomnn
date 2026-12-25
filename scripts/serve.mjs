// Runs `next dev` or `next start`, correcting the time inside the server when the computer's clock is wrong.
import { spawn } from 'node:child_process'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'
import { measureClockOffset } from './clock-offset.mjs'

const env = { ...process.env }
try {
  const offset = await measureClockOffset()
  if (offset) {
    const preload = fileURLToPath(new URL('./clock.cjs', import.meta.url)).replaceAll('\\', '/')
    env.NOM_CLOCK_OFFSET_MS = String(offset)
    env.NODE_OPTIONS = `${env.NODE_OPTIONS ?? ''} --require "${preload}"`.trim()
    console.warn(`Компьютерын цаг ${Math.round(Math.abs(offset) / 60_000)} минут ${offset < 0 ? 'түрүүлж' : 'хоцорч'} байна. Сервер зөв цагийг ашиглана. Windows-ийн цагаа Sync now хийж тааруулаарай.`)
  }
} catch {
  // Offline or blocked: start with the system clock.
}

const next = createRequire(import.meta.url).resolve('next/dist/bin/next')
const child = spawn(process.execPath, [next, ...process.argv.slice(2)], { stdio: 'inherit', env })
for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => child.kill(signal))
child.on('exit', code => process.exit(code ?? 0))
