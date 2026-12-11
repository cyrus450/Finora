import 'dotenv/config'
import mongoose from 'mongoose'
import { randomUUID } from 'node:crypto'
import { once } from 'node:events'
import { existsSync } from 'node:fs'
import { chromium } from 'playwright'
import { createServer } from 'vite'
import { app } from '../server/app.js'
import { User, Transaction, Budget, Goal } from '../server/models.js'
export async function database() {
  const dbName = 'finora_test_' + randomUUID().replaceAll('-', '')
  await mongoose.connect(process.env.MONGO_URI, { dbName, serverSelectionTimeoutMS: 3000 })
  await Promise.all([User, Transaction, Budget, Goal].map((model) => model.init()))
  return async () => {
    if (mongoose.connection.name !== dbName) throw new Error('Unexpected test database')
    await mongoose.connection.dropDatabase()
    await mongoose.disconnect()
  }
}
export async function browserSession() {
  const cleanup = await database()
  let server, vite, browser
  async function close() {
    try {
      await browser?.close()
      await vite?.close()
      if (server?.listening) await new Promise((resolve) => server.close(resolve))
    } finally {
      await cleanup()
    }
  }
  try {
    server = app.listen(0, '127.0.0.1')
    await once(server, 'listening')
    vite = await createServer({
      configFile: 'client/vite.config.js',
      root: 'client',
      server: {
        port: 5187,
        strictPort: false,
        proxy: { '/api': { target: 'http://127.0.0.1:' + server.address().port } },
      },
    })
    await vite.listen()
    const origin = 'http://127.0.0.1:' + vite.httpServer.address().port
    process.env.APP_ORIGIN = origin
    const macChrome = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
    browser = await chromium.launch({
      executablePath: process.env.CHROME_PATH || (existsSync(macChrome) ? macChrome : undefined),
    })
    return { browser, origin, close }
  } catch (error) {
    await close()
    throw error
  }
}
