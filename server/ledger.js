import { Router } from 'express'
import { Transaction } from './models.js'
import { choice, date, fail, transaction } from './input.js'
import { categories, methods } from '../shared/rules.js'
export const ledger = Router()
function integer(value, fallback, max) {
  if (value === undefined) return fallback
  const n = Number(value)
  if (!Number.isSafeInteger(n) || n < 1 || n > max) fail('Invalid pagination.')
  return n
}
function query(req) {
  const { from, to, type, category, method, search, sort = 'date-desc' } = req.query
  const match = { owner: req.user._id }
  if (from || to) {
    match.date = {}
    if (from) match.date.$gte = date(from)
    if (to) match.date.$lte = date(to)
    if (from && to && from > to) fail('Start date must be on or before end date.')
  }
  if (type) match.type = choice(type, ['income', 'expense'], 'type')
  if (category)
    match.category = choice(
      category,
      type ? categories[type] : Object.values(categories).flat(),
      'category',
    )
  if (method) match.method = choice(method, methods, 'payment method')
  if (search) {
    if (typeof search !== 'string' || search.length > 100)
      fail('Search must be at most 100 characters.')
    const pattern = search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    match.$or = ['title', 'note', 'category'].map((key) => ({
      [key]: { $regex: pattern, $options: 'i' },
    }))
  }
  choice(sort, ['date-desc', 'date-asc', 'amount-desc', 'amount-asc'], 'sort order')
  const [field, direction] = sort.split('-')
  return {
    match,
    order: { [field]: direction === 'desc' ? -1 : 1, _id: direction === 'desc' ? -1 : 1 },
  }
}
export function csvCell(value) {
  let text = String(value ?? '')
  if (/^[\s]*[=+@-]|^[\t\r\n]/.test(text)) text = "'" + text
  return '"' + text.replaceAll('"', '""') + '"'
}
ledger.get('/export', async (req, res) => {
  const { match, order } = query(req)
  res.attachment('finora-transactions.csv').type('text/csv')
  res.write('\uFEFFTitle,Type,Amount (INR),Category,Payment method,Date,Note\r\n')
  for await (const t of Transaction.find(match).sort(order).lean().cursor()) {
    res.write(
      [t.title, t.type, (t.amount / 100).toFixed(2), t.category, t.method, t.date, t.note]
        .map(csvCell)
        .join(',') + '\r\n',
    )
  }
  res.end()
})
ledger.get('/', async (req, res) => {
  const { match, order } = query(req),
    page = integer(req.query.page, 1, 1000000),
    limit = integer(req.query.limit, 10, 100)
  const total = await Transaction.countDocuments(match)
  const currentPage = Math.min(page, Math.max(1, Math.ceil(total / limit)))
  const items = await Transaction.find(match)
    .sort(order)
    .skip((currentPage - 1) * limit)
    .limit(limit)
    .lean()
  res.json({ items, total, page: currentPage, limit })
})
ledger.post('/', async (req, res) =>
  res.status(201).json(await Transaction.create({ ...transaction(req.body), owner: req.user._id })),
)
export async function found(promise) {
  const value = await promise
  if (!value) fail('Record not found.', 404)
  return value
}
ledger.get('/:id', async (req, res) =>
  res.json(await found(Transaction.findOne({ _id: req.params.id, owner: req.user._id }))),
)
ledger.put('/:id', async (req, res) =>
  res.json(
    await found(
      Transaction.findOneAndUpdate(
        { _id: req.params.id, owner: req.user._id },
        transaction(req.body),
        { returnDocument: 'after', runValidators: true },
      ),
    ),
  ),
)
ledger.delete('/:id', async (req, res) => {
  await found(Transaction.findOneAndDelete({ _id: req.params.id, owner: req.user._id }))
  res.sendStatus(204)
})
