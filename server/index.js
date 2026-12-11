import { app } from './app.js'
import mongoose from 'mongoose'
import { User, Transaction, Budget, Goal } from './models.js'
if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32)
  throw new Error('Run npm run setup to configure a JWT secret.')
const port = Number(process.env.PORT || 4100)
app.listen(port, '127.0.0.1', () => console.log('Finora API on http://127.0.0.1:' + port))
async function connect() {
  try {
    await mongoose.connect(process.env.MONGO_URI, { serverSelectionTimeoutMS: 3000 })
    await Promise.all([User, Transaction, Budget, Goal].map((m) => m.init()))
    console.log('MongoDB ready')
  } catch (error) {
    console.error('MongoDB unavailable:', error.message)
    setTimeout(connect, 5000)
  }
}
connect()
