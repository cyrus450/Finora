import 'dotenv/config'
import mongoose from 'mongoose'
import { MongoBinary } from 'mongodb-memory-server-core'
import { mkdirSync } from 'node:fs'
import { resolve } from 'node:path'
import { spawnSync } from 'node:child_process'
import { pathToFileURL } from 'node:url'
export async function ensureDatabase() {
  const uri = process.env.MONGO_URI
  try {
    const connection = await mongoose
      .createConnection(uri, { serverSelectionTimeoutMS: 1000 })
      .asPromise()
    await connection.close()
    return
  } catch (error) {
    if (uri !== 'mongodb://127.0.0.1:27170/finora') throw error
  }
  const dbPath = resolve('.local/data')
  const downloadDir = resolve('.local/bin')
  mkdirSync(dbPath, { recursive: true })
  mkdirSync(downloadDir, { recursive: true })
  const binary = await MongoBinary.getPath({ version: '8.0.12', downloadDir })
  const result = spawnSync(
    binary,
    [
      '--bind_ip',
      '127.0.0.1',
      '--port',
      '27170',
      '--dbpath',
      dbPath,
      '--logpath',
      resolve('.local/mongod.log'),
      '--logappend',
      '--fork',
    ],
    { stdio: 'inherit' },
  )
  if (result.status !== 0) throw new Error('MongoDB startup failed. Inspect .local/mongod.log.')
}
if (import.meta.url === pathToFileURL(process.argv[1]).href) await ensureDatabase()
