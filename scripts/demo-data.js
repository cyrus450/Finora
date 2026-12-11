import { createHash } from 'node:crypto'
import mongoose from 'mongoose'
import { Transaction, Budget, Goal } from '../server/models.js'
import { monthNow, shiftMonth, today, lastDay } from '../shared/rules.js'
export const demoEmail = 'demo@finora.local'
const expenses = [
  ['Apartment rent', 'Rent', 18500, 'Bank transfer'],
  ['Blue Tokai coffee', 'Food', 340, 'UPI'],
  ['Weekly produce', 'Groceries', 1520, 'UPI'],
  ['Metro travel pass', 'Transport', 850, 'UPI'],
  ['Weekend dinner', 'Food', 1280, 'Card'],
  ['Running shoes', 'Shopping', 3200, 'Card'],
  ['Design books', 'Education', 1450, 'Card'],
  ['Broadband bill', 'Utilities', 899, 'UPI'],
  ['Movie night', 'Entertainment', 720, 'UPI'],
  ['Music membership', 'Subscriptions', 119, 'Card'],
  ['Pharmacy essentials', 'Healthcare', 660, 'Cash'],
  ['Lunch at the canteen', 'Food', 260, 'UPI'],
  ['Train tickets', 'Travel', 1420, 'UPI'],
  ['Monthly provisions', 'Groceries', 2710, 'Card'],
  ['Cab ride', 'Transport', 380, 'UPI'],
  ['Farmers market', 'Groceries', 940, 'Cash'],
  ['Team lunch', 'Food', 890, 'UPI'],
  ['Electricity bill', 'Utilities', 1210, 'UPI'],
  ['Studio supplies', 'Shopping', 1850, 'Card'],
  ['Bakery visit', 'Food', 280, 'Cash'],
  ['Book club', 'Education', 480, 'UPI'],
  ['Mobile plan', 'Utilities', 399, 'UPI'],
  ['Weekend brunch', 'Food', 940, 'Card'],
  ['Vegetable delivery', 'Groceries', 715, 'UPI'],
  ['Bus fare', 'Transport', 75, 'Cash'],
  ['Pantry refill', 'Groceries', 1275, 'Card'],
  ['Evening takeaway', 'Food', 540, 'UPI'],
]
export async function populateDemo(user) {
  if (!user.demo || user.email !== demoEmail)
    throw new Error('Demo seed requires the reserved demo identity.')
  const owner = user._id,
    month = monthNow()
  const stable = (key) =>
    new mongoose.Types.ObjectId(
      createHash('sha256')
        .update(owner + ':' + key)
        .digest('hex')
        .slice(0, 24),
    )
  const rows = [],
    limits = []
  for (let i = 0; i < 6; i++) {
    const m = shiftMonth(month, i - 5),
      days = Number((m === month ? today() : lastDay(m)).slice(-2)),
      sequence = Number(m.slice(-2))
    const entries = [
      ['Monthly salary', 'Salary', 74000, 'Bank transfer'],
      ['Brand identity project', 'Freelancing', 8500 + sequence * 400, 'UPI'],
      ['Quarterly dividend', 'Investments', 1250, 'Bank transfer'],
      ...expenses,
    ]
    entries.forEach(([title, category, rupees, method], j) => {
      const id = stable(m + '-' + j),
        day = j === 0 ? 1 : 1 + ((j * 7) % days)
      const document = {
        owner,
        type: j < 3 ? 'income' : 'expense',
        title,
        category,
        amount: (rupees + (j > 3 ? (j * sequence * 13) % 320 : 0)) * 100,
        method,
        date: m + '-' + String(day).padStart(2, '0'),
        note: '',
      }
      rows.push({
        updateOne: { filter: { _id: id, owner }, update: { $setOnInsert: document }, upsert: true },
      })
    })
    for (const [category, limit] of [
      [null, 68000],
      ['Food', 4500],
      ['Shopping', 9500],
      ['Transport', 4200],
    ]) {
      const filter = { owner, month: m, scope: category ? 'category' : 'overall', category }
      limits.push({
        updateOne: {
          filter,
          update: { $setOnInsert: { ...filter, limit: limit * 100 } },
          upsert: true,
        },
      })
    }
  }
  await Transaction.bulkWrite(rows)
  await Budget.bulkWrite(limits)
  const titles = [
    ['Emergency fund', 200000, 126000],
    ['Japan trip', 150000, 62500],
    ['New laptop', 120000, 78000],
    ['Reading nook', 18000, 18000],
  ]
  for (const [i, [title, target, saved]] of titles.entries()) {
    await Goal.updateOne(
      { _id: stable('goal' + i), owner },
      {
        $setOnInsert: {
          owner,
          title,
          target: target * 100,
          targetDate: lastDay(shiftMonth(month, 3 + i)),
          contributions: [{ key: 'opening-allocation', amount: saved * 100, date: today() }],
        },
      },
      { upsert: true },
    )
  }
}
