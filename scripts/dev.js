import './setup.js'
import { config } from 'dotenv'
import { spawn } from 'node:child_process'
import { resolve } from 'node:path'
import { ensureDatabase } from './database.js'
config({ quiet: true })
await ensureDatabase().catch((error) => console.error('Database unavailable:', error.message))
const children = [
  spawn(process.execPath, ['--watch', 'server/index.js'], { stdio: 'inherit' }),
  spawn(process.execPath, [resolve('node_modules/vite/bin/vite.js')], {
    cwd: 'client',
    stdio: 'inherit',
  }),
]
let stopping = false
function stop(code) {
  if (stopping) return
  stopping = true
  children.forEach((child) => child.kill())
  process.exit(code)
}
children.forEach((child) => child.on('exit', (code) => stop(code ?? 0)))
process.on('SIGINT', () => stop(0))
process.on('SIGTERM', () => stop(0))
