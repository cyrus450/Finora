import { Transaction } from './models.js'
import { monthNow, lastDay, shiftMonth, today } from '../shared/rules.js'
import { month, choice } from './input.js'
import { budgetActuals } from './planning.js'
const totalBy = (key) => ({ $group: { _id: key, value: { $sum: '$amount' } } })
export async function analytics(req, res) {
  const selected = month(req.query.month ?? monthNow()),
    period = Number(choice(String(req.query.period ?? 6), ['3', '6', '12'], 'period'))
  const owner = req.user._id,
    end = shiftMonth(selected, 1) + '-01',
    start = selected + '-01',
    first = shiftMonth(selected, 1 - period)
  const [series, balance, breakdown, daily, budgets, recent] = await Promise.all([
    Transaction.aggregate([
      { $match: { owner, date: { $gte: first + '-01', $lt: end } } },
      totalBy({ month: { $substrBytes: ['$date', 0, 7] }, type: '$type' }),
    ]),
    Transaction.aggregate([{ $match: { owner, date: { $lt: end } } }, totalBy('$type')]),
    Transaction.aggregate([
      { $match: { owner, date: { $gte: start, $lt: end } } },
      totalBy({ type: '$type', category: '$category' }),
      { $sort: { value: -1, '_id.category': 1 } },
    ]),
    Transaction.aggregate([
      { $match: { owner, type: 'expense', date: { $gte: start, $lt: end } } },
      totalBy('$date'),
      { $sort: { _id: 1 } },
    ]),
    budgetActuals(owner, selected),
    Transaction.find({ owner, date: { $gte: start, $lt: end } })
      .sort({ date: -1, _id: -1 })
      .limit(5)
      .lean(),
  ])
  const trend = Array.from({ length: period }, (_, i) => {
    const m = shiftMonth(first, i),
      get = (type) => series.find((s) => s._id.month === m && s._id.type === type)?.value ?? 0
    const income = get('income'),
      expenses = get('expense')
    return {
      month: m,
      income,
      expenses,
      net: income - expenses,
      rate: income ? ((income - expenses) / income) * 100 : null,
    }
  })
  const current = trend.at(-1),
    previous = trend.at(-2),
    parts = (type) =>
      breakdown
        .filter((x) => x._id.type === type)
        .map((x) => ({
          name: x._id.category,
          value: x.value,
          percent: (x.value / (type === 'income' ? current.income : current.expenses)) * 100,
        }))
  const days = Number((selected === monthNow() ? today() : lastDay(selected)).slice(-2))
  const change = (key) =>
    previous[key] ? ((current[key] - previous[key]) / Math.abs(previous[key])) * 100 : null
  res.json({
    ...current,
    cutoff: lastDay(selected),
    recordedBalance: balance.reduce((s, g) => s + (g._id === 'income' ? g.value : -g.value), 0),
    period,
    first,
    trend,
    expenseCategories: parts('expense'),
    incomeCategories: parts('income'),
    days,
    dailyAverage: Math.round(current.expenses / days),
    daily: Array.from({ length: days }, (_, i) => ({
      day: i + 1,
      value: daily.find((d) => Number(d._id.slice(-2)) === i + 1)?.value ?? 0,
    })),
    changes: {
      income: change('income'),
      expenses: change('expenses'),
      net: change('net'),
      rate: current.rate !== null && previous.rate !== null ? current.rate - previous.rate : null,
    },
    budgets,
    recent,
  })
}
