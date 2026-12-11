import 'dotenv/config'
import { randomBytes } from 'node:crypto'
import { readFileSync, existsSync, writeFileSync } from 'node:fs'
import mongoose from 'mongoose'
import bcrypt from 'bcrypt'
import { ensureDatabase } from './database.js'
import { User, Budget, Transaction, Goal } from '../server/models.js'
import { demoEmail, populateDemo } from './demo-data.js'
if (process.env.NODE_ENV === 'production') throw new Error('Seeding is for local development only.')
await ensureDatabase()
await mongoose.connect(process.env.MONGO_URI)
try {
  await Promise.all([User, Budget, Transaction, Goal].map((model) => model.init()))
  const path = '.local/demo-credentials.json'
  const credentials = existsSync(path)
    ? JSON.parse(readFileSync(path, 'utf8'))
    : { email: demoEmail, password: randomBytes(18).toString('base64url') }
  let user = await User.findOne({ email: demoEmail })
  if (user && !user.demo)
    throw new Error('Reserved email belongs to a non-demo user. Seed cancelled.')
  if (!existsSync(path))
    writeFileSync(path, JSON.stringify(credentials, null, 2) + '\n', { flag: 'wx', mode: 0o600 })
  if (!user)
    user = await User.create({
      email: demoEmail,
      name: 'Aanya Sharma',
      demo: true,
      passwordHash: await bcrypt.hash(credentials.password, 12),
    })
  else if (!(await bcrypt.compare(credentials.password, user.passwordHash)))
    throw new Error(
      'Saved credentials differ from the demo password. Update the local credentials file first.',
    )
  await populateDemo(user)
  console.log(
    'Demo ready:',
    await Transaction.countDocuments({ owner: user._id }),
    'transactions. Credentials: ' + path,
  )
} finally {
  await mongoose.disconnect()
}
