import 'dotenv/config'
import express from 'express'
import cookieParser from 'cookie-parser'
import mongoose from 'mongoose'
import { resolve } from 'node:path'
import { existsSync } from 'node:fs'
import { auth, profile, protect } from './auth.js'
import { ledger } from './ledger.js'
import { budgets, goals } from './planning.js'
import { analytics } from './analytics.js'
import { fail } from './input.js'
export const app = express()
app.disable('x-powered-by')
app.use('/api', (req, res, next) => {
  res.set('Cache-Control', 'no-store')
  if (
    !['GET', 'HEAD', 'OPTIONS'].includes(req.method) &&
    (req.get('Origin') !== process.env.APP_ORIGIN || req.get('X-Finora-Request') !== '1')
  )
    return res.status(403).json({ error: 'Request origin could not be verified.' })
  next()
})
app.get('/api/health', (req, res) => {
  const ready = mongoose.connection.readyState === 1
  res.status(ready ? 200 : 503).json({ database: ready ? 'ready' : 'unavailable' })
})
app.use('/api', express.json({ limit: '24kb' }), cookieParser(), (req, res, next) => {
  if (mongoose.connection.readyState !== 1)
    fail('MongoDB is unavailable. Check the local database service.', 503)
  next()
})
app.use('/api', (req, res, next) => {
  if (['POST', 'PUT', 'PATCH'].includes(req.method)) {
    if (req.body === undefined) req.body = {}
    if (!req.body || typeof req.body !== 'object' || Array.isArray(req.body))
      fail('Send a JSON object.')
  }
  next()
})
app.use('/api/auth', auth)
app.use('/api/profile', profile)
app.use('/api', protect)
app.use('/api/transactions', ledger)
app.use('/api/budgets', budgets)
app.use('/api/goals', goals)
app.get('/api/analytics', analytics)
app.use('/api', (req, res) => res.status(404).json({ error: 'API route not found.' }))
if (existsSync('client/dist/index.html')) {
  app.use(express.static('client/dist'))
  app.get('/{*path}', (req, res) => res.sendFile(resolve('client/dist/index.html')))
}
app.use((error, req, res, next) => {
  if (res.headersSent) return next(error)
  const duplicate = error.code === 11000
  const status = duplicate ? 409 : (error.status ?? (error.name === 'CastError' ? 400 : 500))
  if (status === 500) console.error(error)
  res.status(status).json({
    error: duplicate
      ? error.keyPattern?.email
        ? 'This email is already registered.'
        : 'A budget already exists for this month and category.'
      : status === 500
        ? 'The server could not complete this request.'
        : error.message,
  })
})
