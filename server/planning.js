import { Router } from 'express'
import { Budget, Goal, Transaction } from './models.js'
import { amount, date, choice, string, month, fail } from './input.js'
import { found } from './ledger.js'
import { categories, monthNow, today, shiftMonth } from '../shared/rules.js'
export function budgetStatus(spent, limit) {
  if (spent > limit) return 'Exceeded'
  if (spent === limit) return 'Limit reached'
  if (spent * 100 >= limit * 80) return 'Warning'
  if (spent * 100 >= limit * 60) return 'Moderate'
  return 'Healthy'
}
export async function budgetActuals(owner, selected) {
  const [limits, groups] = await Promise.all([
    Budget.find({ owner, month: selected }).sort({ scope: -1, category: 1 }).lean(),
    Transaction.aggregate([
      {
        $match: {
          owner,
          type: 'expense',
          date: { $gte: selected + '-01', $lt: shiftMonth(selected, 1) + '-01' },
        },
      },
      { $group: { _id: '$category', sum: { $sum: '$amount' } } },
    ]),
  ])
  const total = groups.reduce((a, b) => a + b.sum, 0)
  return limits.map((b) => {
    const spent =
      b.scope === 'overall' ? total : (groups.find((g) => g._id === b.category)?.sum ?? 0)
    return {
      ...b,
      spent,
      remaining: b.limit - spent,
      utilization: (spent / b.limit) * 100,
      status: budgetStatus(spent, b.limit),
    }
  })
}
function budgetInput(body) {
  const scope = choice(body.scope, ['overall', 'category'], 'scope')
  return {
    scope,
    month: month(body.month),
    category:
      scope === 'overall' ? null : choice(body.category, categories.expense, 'expense category'),
    limit: amount(body.limit),
  }
}
export const budgets = Router(),
  goals = Router()
budgets.get('/', async (req, res) =>
  res.json(await budgetActuals(req.user._id, month(req.query.month ?? monthNow()))),
)
budgets.post('/', async (req, res) =>
  res.status(201).json(await Budget.create({ ...budgetInput(req.body), owner: req.user._id })),
)
budgets.put('/:id', async (req, res) =>
  res.json(
    await found(
      Budget.findOneAndUpdate({ _id: req.params.id, owner: req.user._id }, budgetInput(req.body), {
        returnDocument: 'after',
      }),
    ),
  ),
)
budgets.delete('/:id', async (req, res) => {
  await found(Budget.findOneAndDelete({ _id: req.params.id, owner: req.user._id }))
  res.sendStatus(204)
})
export function goalView(g) {
  const saved = g.contributions.reduce((a, c) => a + c.amount, 0)
  return { ...g, saved, progress: (saved / g.target) * 100, complete: saved >= g.target }
}
function goalInput(b) {
  return {
    title: string(b.title, 'Goal title'),
    target: amount(b.target),
    targetDate: date(b.targetDate),
  }
}
goals.get('/', async (req, res) =>
  res.json((await Goal.find({ owner: req.user._id }).sort({ targetDate: 1 }).lean()).map(goalView)),
)
goals.post('/', async (req, res) =>
  res
    .status(201)
    .json(
      goalView((await Goal.create({ ...goalInput(req.body), owner: req.user._id })).toObject()),
    ),
)
goals.put('/:id', async (req, res) =>
  res.json(
    goalView(
      await found(
        Goal.findOneAndUpdate({ _id: req.params.id, owner: req.user._id }, goalInput(req.body), {
          returnDocument: 'after',
        }).lean(),
      ),
    ),
  ),
)
goals.delete('/:id', async (req, res) => {
  await found(Goal.findOneAndDelete({ _id: req.params.id, owner: req.user._id }))
  res.sendStatus(204)
})
goals.post('/:id/contributions', async (req, res) => {
  const key = string(req.body.key, 'Contribution key', 80),
    value = amount(req.body.amount)
  const where = { _id: req.params.id, owner: req.user._id }
  const updated = await Goal.findOneAndUpdate(
    { ...where, 'contributions.key': { $ne: key } },
    { $push: { contributions: { key, amount: value, date: today() } } },
    { returnDocument: 'after' },
  ).lean()
  const goal = updated ?? (await found(Goal.findOne(where).lean()))
  if (!updated && goal.contributions.find((c) => c.key === key)?.amount !== value)
    fail('This contribution key was used with another amount.', 409)
  res.json(goalView(goal))
})
