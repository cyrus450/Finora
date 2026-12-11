import mongoose from 'mongoose'
import { categories, methods } from '../shared/rules.js'
const { Schema, model } = mongoose
const owner = { type: Schema.Types.ObjectId, ref: 'User', required: true }
const requiredText = { type: String, required: true }
const paise = {
  type: Number,
  required: true,
  min: 1,
  max: 99999999999,
  validate: Number.isSafeInteger,
}
const userSchema = new Schema(
  {
    name: requiredText,
    email: { ...requiredText, unique: true, lowercase: true, trim: true },
    passwordHash: requiredText,
    sessionVersion: { type: Number, default: 0 },
    theme: { type: String, enum: ['light', 'dark'], default: 'dark' },
    demo: { type: Boolean, default: false },
  },
  { timestamps: true },
)
const transactionSchema = new Schema(
  {
    owner,
    type: { ...requiredText, enum: ['income', 'expense'] },
    title: requiredText,
    amount: paise,
    category: { ...requiredText, enum: [...categories.income, ...categories.expense] },
    method: { ...requiredText, enum: methods },
    date: requiredText,
    note: { type: String, default: '' },
  },
  { timestamps: true },
)
transactionSchema.index({ owner: 1, date: -1, _id: -1 })
const budgetSchema = new Schema(
  {
    owner,
    month: requiredText,
    scope: { ...requiredText, enum: ['overall', 'category'] },
    category: { type: String, default: null },
    limit: paise,
  },
  { timestamps: true },
)
budgetSchema.index({ owner: 1, month: 1, scope: 1, category: 1 }, { unique: true })
const goalSchema = new Schema(
  {
    owner,
    title: requiredText,
    target: paise,
    targetDate: requiredText,
    contributions: [
      new Schema({ key: requiredText, amount: paise, date: requiredText }, { _id: false }),
    ],
  },
  { timestamps: true },
)
goalSchema.index({ owner: 1 })
export const User = model('User', userSchema),
  Transaction = model('Transaction', transactionSchema),
  Budget = model('Budget', budgetSchema),
  Goal = model('SavingsGoal', goalSchema)
