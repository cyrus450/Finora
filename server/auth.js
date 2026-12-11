import { Router } from 'express'
import jwt from 'jsonwebtoken'
import bcrypt from 'bcrypt'
import { rateLimit } from 'express-rate-limit'
import { User } from './models.js'
import { fail, string, choice } from './input.js'
export const auth = Router()
export const profile = Router()
const safe = (u) => ({ id: u.id, name: u.name, email: u.email, theme: u.theme, demo: u.demo })
const options = () => ({
  httpOnly: true,
  sameSite: 'strict',
  secure: process.env.APP_ORIGIN?.startsWith('https:'),
  path: '/',
})
export function session(res, user) {
  const token = jwt.sign({ sub: user.id, v: user.sessionVersion }, process.env.JWT_SECRET, {
    expiresIn: '8h',
    algorithm: 'HS256',
  })
  res.cookie('finora', token, { ...options(), maxAge: 28800000 }).json(safe(user))
}
export async function protect(req, res, next) {
  let decoded
  try {
    decoded = jwt.verify(req.cookies.finora, process.env.JWT_SECRET, { algorithms: ['HS256'] })
  } catch {
    fail('Please sign in to continue.', 401)
  }
  const user = await User.findById(decoded.sub)
  if (!user || user.sessionVersion !== decoded.v) fail('Your session expired. Please sign in.', 401)
  req.user = user
  next()
}
function checkPassword(value) {
  if (typeof value !== 'string' || value.length < 8 || Buffer.byteLength(value) > 72)
    fail('Use a password of at least 8 characters and at most 72 bytes.')
  return value
}
auth.use(
  rateLimit({
    windowMs: 60000,
    limit: 30,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    message: { error: 'Too many sign-in attempts. Try again in one minute.' },
  }),
)
auth.post('/register', async (req, res) => {
  const email = string(req.body.email, 'Email', 254).toLowerCase()
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) fail('Enter a valid email address.')
  const user = await User.create({
    name: string(req.body.name, 'Display name', 60),
    email,
    passwordHash: await bcrypt.hash(checkPassword(req.body.password), 12),
  })
  res.status(201)
  session(res, user)
})
auth.post('/login', async (req, res) => {
  const user = await User.findOne({ email: string(req.body.email, 'Email', 254).toLowerCase() })
  if (
    !user ||
    typeof req.body.password !== 'string' ||
    !(await bcrypt.compare(req.body.password, user.passwordHash))
  )
    fail('Email or password is incorrect.', 401)
  session(res, user)
})
auth.post('/demo', async (req, res) => {
  if (process.env.NODE_ENV === 'production')
    fail('Demo access is available in local development.', 404)
  const user = await User.findOne({ email: 'demo@finora.local', demo: true })
  if (!user) fail('Run npm run seed to prepare the local demo.', 503)
  session(res, user)
})
auth.post('/logout', (req, res) => res.clearCookie('finora', options()).sendStatus(204))
profile.use(protect)
profile.get('/', (req, res) => res.json(safe(req.user)))
profile.patch('/', async (req, res) => {
  if (req.body.name !== undefined) req.user.name = string(req.body.name, 'Display name', 60)
  if (req.body.theme !== undefined)
    req.user.theme = choice(req.body.theme, ['light', 'dark'], 'theme')
  res.json(safe(await req.user.save()))
})
profile.put('/password', async (req, res) => {
  if (
    typeof req.body.currentPassword !== 'string' ||
    !(await bcrypt.compare(req.body.currentPassword, req.user.passwordHash))
  )
    fail('Current password is incorrect.')
  const hash = await bcrypt.hash(checkPassword(req.body.password), 12)
  const changed = await User.updateOne(
    { _id: req.user._id, sessionVersion: req.user.sessionVersion },
    { $set: { passwordHash: hash }, $inc: { sessionVersion: 1 } },
  )
  if (!changed.matchedCount) fail('Your session changed. Sign in again.', 401)
  res.clearCookie('finora', options()).sendStatus(204)
})
