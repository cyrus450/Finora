import { test, before, after } from 'node:test'
import assert from 'node:assert/strict'
import request from 'supertest'
import jwt from 'jsonwebtoken'
import { app } from '../server/app.js'
import { database } from './harness.js'
import { User } from '../server/models.js'
import { budgetStatus } from '../server/planning.js'
import { parseRupees, money, validDate, shiftMonth, monthNow, today } from '../shared/rules.js'
let close, a, b, food, overall, goal
const origin = process.env.APP_ORIGIN
function call(agent, method, path, body) {
  let r = agent[method]('/api' + path)
    .set('Origin', origin)
    .set('X-Finora-Request', '1')
  return body ? r.send(body) : r
}
function tx(title, type, amount, date, category) {
  return { title, type, amount, date, category, method: 'UPI', note: '' }
}
before(async () => {
  await request(app).get('/api/health').expect(503, { database: 'unavailable' })
  await request(app).get('/api/profile').expect(503)
  close = await database()
  a = request.agent(app)
  b = request.agent(app)
})
after(async () => {
  await close?.()
})
test('exact decimal parsing, INR grouping and date boundaries', () => {
  assert.equal(parseRupees('1,25,000.50'), 12500050)
  assert.equal(money(12500050), '₹1,25,000.50')
  for (const v of ['0', '1.111', '-1', 'NaN', '1e3', '10,00', '1000000000', ''])
    assert.throws(() => parseRupees(v))
  assert.equal(shiftMonth('2024-12', 1), '2025-01')
  assert.ok(validDate('2024-02-29'))
  assert.equal(validDate('2025-02-29'), false)
})
test('budget status uses exact thresholds before rounding', () => {
  for (const [n, status] of [
    [5999, 'Healthy'],
    [6000, 'Moderate'],
    [7999, 'Moderate'],
    [8000, 'Warning'],
    [9999, 'Warning'],
    [10000, 'Limit reached'],
    [10001, 'Exceeded'],
  ])
    assert.equal(budgetStatus(n, 10000), status)
})
test('registration, normalized duplicate, sign-in, cookie policy and origin checks', async () => {
  await request(app).get('/api/health').expect(200, { database: 'ready' })
  const reg = await call(a, 'post', '/auth/register', {
    name: 'A',
    email: ' Alpha@example.test ',
    password: 'test-pass-A',
  }).expect(201)
  assert.match(reg.headers['set-cookie'][0], /HttpOnly/i)
  assert.match(reg.headers['set-cookie'][0], /SameSite=Strict/i)
  await call(b, 'post', '/auth/register', {
    name: 'A2',
    email: 'alpha@example.test',
    password: 'test-pass-2',
  }).expect(409)
  await call(b, 'post', '/auth/register', {
    name: 'B',
    email: 'beta@example.test',
    password: 'test-pass-B',
  }).expect(201)
  await call(a, 'post', '/auth/logout').expect(204)
  await a.get('/api/profile').expect(401)
  await call(a, 'post', '/auth/login', {
    email: 'alpha@example.test',
    password: 'incorrect',
  }).expect(401)
  await call(a, 'post', '/auth/login', {
    email: 'alpha@example.test',
    password: 'test-pass-A',
  }).expect(200)
  await a.patch('/api/profile').send({ name: 'Ignored' }).expect(403)
  await a
    .patch('/api/profile')
    .set('Origin', 'http://different.invalid')
    .set('X-Finora-Request', '1')
    .send({ name: 'Ignored' })
    .expect(403)
  await call(a, 'patch', '/profile', { name: 'Student', theme: 'light' })
    .expect(200)
    .expect((r) => assert.equal(r.body.theme, 'light'))
})
test('acceptance fixture and MongoDB aggregates across December–January', async () => {
  for (const row of [
    tx('December income', 'income', '3000', '2024-12-01', 'Salary'),
    tx('December expenses', 'expense', '1000', '2024-12-31', 'Food'),
    tx('January salary', 'income', '10000', '2025-01-01', 'Salary'),
    tx('Lunch', 'expense', '1200', '2025-01-01', 'Food'),
    tx('Metro', 'expense', '800', '2025-01-31', 'Transport'),
  ]) {
    const r = await call(a, 'post', '/transactions', row).expect(201)
    if (row.title === 'Lunch') food = r.body._id
  }
  overall = (
    await call(a, 'post', '/budgets', { month: '2025-01', scope: 'overall', limit: '5000' }).expect(
      201,
    )
  ).body._id
  await call(a, 'post', '/budgets', {
    month: '2025-01',
    scope: 'category',
    category: 'Food',
    limit: '1500',
  }).expect(201)
  await call(a, 'post', '/budgets', {
    month: '2025-01',
    scope: 'category',
    category: 'Food',
    limit: '999',
  }).expect(409)
  goal = (
    await call(a, 'post', '/goals', {
      title: 'Laptop',
      target: '10000',
      targetDate: '2030-04-01',
    }).expect(201)
  ).body._id
  await Promise.all(
    [1, 2].map(() =>
      call(a, 'post', '/goals/' + goal + '/contributions', {
        key: 'allocation-1',
        amount: '2000',
      }).expect(200),
    ),
  )
  const g = (
    await call(a, 'put', '/goals/' + goal, {
      title: 'College laptop',
      target: '10000',
      targetDate: '2030-05-01',
    }).expect(200)
  ).body
  assert.equal(g.progress, 20)
  assert.equal(g.contributions.length, 1)
  await call(a, 'post', '/goals/' + goal + '/contributions', {
    key: 'allocation-1',
    amount: '3000',
  }).expect(409)
  const s = (await a.get('/api/analytics?month=2025-01').expect(200)).body
  assert.deepEqual(
    [s.income, s.expenses, s.net, s.rate, s.recordedBalance],
    [1000000, 200000, 800000, 80, 1000000],
  )
  assert.deepEqual(
    s.expenseCategories.map((c) => [c.name, c.percent]),
    [
      ['Food', 60],
      ['Transport', 40],
    ],
  )
  assert.deepEqual(
    s.budgets.map((b) => b.utilization),
    [40, 80],
  )
  assert.equal(s.budgets[1].remaining, 30000)
  assert.equal(s.days, 31)
  assert.equal(s.dailyAverage, 6452)
  assert.equal(s.trend.length, 6)
  assert.equal(s.trend[0].income, 0)
  assert.equal(s.changes.income, ((1000000 - 300000) / 300000) * 100)
  assert.ok(Math.abs(s.changes.rate - 13.333333333333) < 1e-8)
})
test('edit updates summaries, budgets, drill-down and CSV while preserving goals', async () => {
  await call(
    a,
    'put',
    '/transactions/' + food,
    tx('Lunch', 'expense', '1500', '2025-01-01', 'Food'),
  ).expect(200)
  const s = (await a.get('/api/analytics?month=2025-01')).body
  assert.deepEqual(
    [s.expenses, s.net, s.budgets[0].utilization, s.budgets[1].utilization],
    [230000, 770000, 46, 100],
  )
  assert.equal(s.budgets[1].status, 'Limit reached')
  assert.equal((await a.get('/api/goals')).body[0].progress, 20)
  const filter = '?from=2025-01-01&to=2025-01-31&type=expense&category=Food&method=UPI'
  const list = (await a.get('/api/transactions' + filter)).body
  assert.equal(list.total, 1)
  assert.equal(list.items[0].amount, 150000)
  const csv = (await a.get('/api/transactions/export' + filter)).text
  assert.match(csv, /"Lunch","expense","1500.00"/)
  assert.equal(csv.trim().split('\r\n').length, 2)
})
test('two owners are isolated in reads, writes, aggregate totals and CSV', async () => {
  const empty = (await b.get('/api/analytics?month=2025-01')).body
  assert.equal(empty.recordedBalance, 0)
  assert.deepEqual(empty.expenseCategories, [])
  assert.equal(empty.rate, null)
  assert.equal((await b.get('/api/transactions')).body.total, 0)
  assert.equal((await b.get('/api/budgets?month=2025-01')).body.length, 0)
  assert.equal((await b.get('/api/goals')).body.length, 0)
  assert.doesNotMatch((await b.get('/api/transactions/export')).text, /Lunch/)
  await b.get('/api/transactions/' + food).expect(404)
  await call(
    b,
    'put',
    '/transactions/' + food,
    tx('Other', 'expense', '1', '2025-01-01', 'Food'),
  ).expect(404)
  await call(b, 'put', '/budgets/' + overall, {
    month: '2025-01',
    scope: 'overall',
    limit: '2',
  }).expect(404)
  await call(b, 'put', '/goals/' + goal, {
    title: 'Other',
    target: '1',
    targetDate: '2027-01-01',
  }).expect(404)
  for (const [path, id] of [
    ['transactions', food],
    ['budgets', overall],
    ['goals', goal],
  ])
    await call(b, 'delete', '/' + path + '/' + id).expect(404)
  await call(b, 'post', '/goals/' + goal + '/contributions', {
    key: 'isolated',
    amount: '1',
  }).expect(404)
})
test('filtering, stable pagination, search escaping and multi-page CSV', async () => {
  for (const title of ['=SUM(1,2)', 'He said "hello"', 'Invoice [2]', 'Fourth row'])
    await call(b, 'post', '/transactions', {
      ...tx(title, 'expense', '100', '2025-04-01', 'Shopping'),
      note: 'synthetic',
    }).expect(201)
  const list = async (page) =>
    (
      await b.get(
        '/api/transactions?from=2025-04-01&to=2025-04-01&limit=2&page=' + page + '&sort=amount-asc',
      )
    ).body
  const p1 = await list(1),
    p2 = await list(2)
  assert.equal(p1.total, 4)
  assert.equal(new Set([...p1.items, ...p2.items].map((t) => t._id)).size, 4)
  assert.deepEqual(p1.items, (await list(1)).items)
  const csv = (await b.get('/api/transactions/export?limit=2&page=2')).text
  assert.match(csv, /"'=SUM\(1,2\)"/)
  assert.match(csv, /"He said ""hello"""/)
  assert.equal(csv.trim().split('\r\n').length, 5)
  assert.equal((await b.get('/api/transactions?search=' + encodeURIComponent('[2]'))).body.total, 1)
  for (const q of [
    'limit=101',
    'sort=owner',
    'method=wire',
    'from=2025-02-30',
    'from=2025-04-02&to=2025-04-01',
  ])
    await b.get('/api/transactions?' + q).expect(400)
  const n = (await b.get('/api/analytics?month=2025-04')).body
  assert.equal(n.rate, null)
  assert.equal(n.net, -40000)
  assert.equal(n.changes.income, null)
  assert.equal(
    (await b.get('/api/analytics?month=' + monthNow())).body.days,
    Number(today().slice(-2)),
  )
})
test('validates amounts, category/type, dates, limits and goal targets', async () => {
  for (const value of ['0', '-1', '1.999', '1000000000'])
    await call(
      a,
      'post',
      '/transactions',
      tx('Invalid', 'expense', value, '2025-04-01', 'Food'),
    ).expect(400)
  await call(
    a,
    'post',
    '/transactions',
    tx('Wrong type', 'income', '1', '2025-01-01', 'Food'),
  ).expect(400)
  await call(a, 'post', '/transactions', tx('Future', 'expense', '1', '2099-01-01', 'Food')).expect(
    400,
  )
  await call(a, 'post', '/budgets', { scope: 'overall', month: '2025-01', limit: 0 }).expect(400)
  await call(a, 'post', '/goals', { title: 'Test', target: '-1', targetDate: '2027-01-01' }).expect(
    400,
  )
})
test('budget editing, goal completion and confirmed-resource deletion endpoints', async () => {
  await call(a, 'put', '/budgets/' + overall, {
    month: '2025-01',
    scope: 'overall',
    limit: '1000',
  }).expect(200)
  assert.equal((await a.get('/api/budgets?month=2025-01')).body[0].status, 'Exceeded')
  assert.equal(
    (await call(a, 'post', '/goals/' + goal + '/contributions', { amount: '8000', key: 'finish' }))
      .body.complete,
    true,
  )
  for (const [path, id] of [
    ['transactions', food],
    ['budgets', overall],
    ['goals', goal],
  ])
    await call(a, 'delete', '/' + path + '/' + id).expect(204)
  await a.get('/api/transactions/' + food).expect(404)
})
test('expired token, current-password check and invalidation across sessions', async () => {
  const u = await User.findOne({ email: 'alpha@example.test' })
  const expired = jwt.sign({ sub: u.id, v: u.sessionVersion }, process.env.JWT_SECRET, {
    expiresIn: -2,
  })
  await request(app)
    .get('/api/profile')
    .set('Cookie', 'finora=' + expired)
    .expect(401)
  const second = request.agent(app)
  await call(second, 'post', '/auth/login', { email: u.email, password: 'test-pass-A' }).expect(200)
  await call(a, 'put', '/profile/password', {
    currentPassword: 'wrong',
    password: 'changed-pass-A',
  }).expect(400)
  await call(a, 'put', '/profile/password', {
    currentPassword: 'test-pass-A',
    password: 'changed-pass-A',
  }).expect(204)
  await second.get('/api/profile').expect(401)
  await a.get('/api/profile').expect(401)
  await call(a, 'post', '/auth/login', { email: u.email, password: 'changed-pass-A' }).expect(200)
})
