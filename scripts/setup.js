import { existsSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { randomBytes } from 'node:crypto'
import { parse } from 'dotenv'
import mongoose from 'mongoose'
mkdirSync('.local', { recursive: true })
const existing = existsSync('.env') ? readFileSync('.env', 'utf8') : ''
const settings = parse(existing)
let configuration = existing
function add(name, value) {
  if (configuration && !configuration.endsWith('\n')) configuration += '\n'
  configuration += name + '=' + value + '\n'
}
if (!settings.JWT_SECRET || settings.JWT_SECRET === 'replace-with-at-least-32-random-characters') {
  const secret = randomBytes(48).toString('hex')
  if (/^JWT_SECRET=/m.test(configuration))
    configuration = configuration.replace(/^JWT_SECRET=.*$/m, 'JWT_SECRET=' + secret)
  else add('JWT_SECRET', secret)
}
if (!settings.MONGO_URI) {
  let uri = 'mongodb://127.0.0.1:27170/finora'
  const native = mongoose.createConnection()
  try {
    await native.openUri('mongodb://127.0.0.1:27017/finora', { serverSelectionTimeoutMS: 800 })
    await native.db.command({ ping: 1 })
    uri = 'mongodb://127.0.0.1:27017/finora'
  } catch {
    /* The project-local instance is the fallback. */
  } finally {
    await native.close()
  }
  add('MONGO_URI', uri)
}
if (!settings.PORT) add('PORT', '4100')
if (!settings.APP_ORIGIN) add('APP_ORIGIN', 'http://127.0.0.1:5173')
if (configuration !== existing) writeFileSync('.env', configuration, { mode: 0o600 })
console.log('Local configuration ready. Existing settings and secret preserved.')
