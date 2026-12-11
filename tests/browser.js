import assert from 'node:assert/strict'
import { readFileSync, mkdirSync } from 'node:fs'
import { randomBytes } from 'node:crypto'
import bcrypt from 'bcrypt'
import { browserSession } from './harness.js'
import { User, Transaction } from '../server/models.js'
import { populateDemo, demoEmail } from '../scripts/demo-data.js'
import { money, monthNow, today } from '../shared/rules.js'
const { browser, origin, close } = await browserSession()
const errors = [],
  screens = 'docs/screenshots'
mkdirSync(screens, { recursive: true })
try {
  const page = await browser.newPage({
    viewport: { width: 1440, height: 960 },
    reducedMotion: 'reduce',
    acceptDownloads: true,
  })
  page.setDefaultTimeout(10000)
  page.on('pageerror', (e) => errors.push(e.message))
  const goto = (path) => page.goto(origin + path)
  const click = (name) => page.getByRole('button', { name, exact: true }).click()
  const field = (name, value) => page.getByLabel(name, { exact: true }).fill(value)
  const stat = async (name, value) => {
    await page
      .locator('.stat')
      .filter({ hasText: name })
      .locator('.stat-amount')
      .getByText(value, { exact: true })
      .waitFor()
  }
  const shot = async (name) => {
    await page.evaluate(() => document.fonts.ready)
    await page.screenshot({ path: screens + '/' + name + '.png', animations: 'disabled' })
  }
  async function fits() {
    assert.ok(
      await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
      'Horizontal overflow at ' + JSON.stringify(page.viewportSize()),
    )
  }
  await goto('/')
  await page.getByRole('heading', { name: 'Financial overview' }).waitFor()
  await shot('landing-desktop')
  await page.getByRole('link', { name: 'Get started' }).click()
  await field('Display name', 'Student review')
  await field('Email', 'student@example.test')
  await field('Password', 'student-pass-123')
  await click('Create account')
  await stat('Monthly expenses', '₹0')
  await shot('empty-account')
  await click('Add transaction')
  await field('Title', 'Weekly groceries')
  await field('Amount (₹)', '1250.50')
  await click('Save transaction')
  await stat('Monthly expenses', '₹1,250.50')
  await page.reload()
  await stat('Monthly expenses', '₹1,250.50')
  assert.equal((await Transaction.findOne({ title: 'Weekly groceries' })).amount, 125050)
  await page.getByRole('link', { name: 'Transactions', exact: true }).click()
  await click('Edit Weekly groceries')
  await field('Amount (₹)', '1500.75')
  await click('Save transaction')
  await page.getByText('−₹1,500.75', { exact: true }).waitFor()
  await page.getByRole('link', { name: 'Dashboard', exact: true }).click()
  await stat('Net savings', '-₹1,500.75')
  console.log(
    'PASS registration, create, refresh, MongoDB amount, edit and negative dashboard total',
  )
  await page.getByRole('link', { name: 'Budgets', exact: true }).click()
  await click('New budget')
  await field('Monthly limit (₹)', '1000')
  await click('Save budget')
  await page.getByText('Exceeded', { exact: true }).waitFor()
  await page.getByRole('link', { name: 'Savings goals', exact: true }).click()
  await click('New goal')
  await field('Goal title', 'Laptop')
  await field('Target amount (₹)', '10000')
  await field('Target date', '2030-01-01')
  await click('Save goal')
  await click('Add contribution')
  await field('Contribution (₹)', '2000')
  await click('Save contribution')
  await page.getByText('20%', { exact: true }).waitFor()
  await click('Edit Laptop')
  await field('Goal title', 'College laptop')
  await click('Save goal')
  await page.getByText('20%', { exact: true }).waitFor()
  await click('Delete College laptop')
  await click('Cancel')
  await page.getByRole('heading', { name: 'College laptop' }).waitFor()
  await click('Sign out')
  const password = randomBytes(20).toString('hex')
  const demo = await User.create({
    name: 'Aanya Sharma',
    email: demoEmail,
    passwordHash: await bcrypt.hash(password, 10),
    demo: true,
  })
  await populateDemo(demo)
  await populateDemo(demo)
  assert.equal(await Transaction.countDocuments({ owner: demo._id }), 180)
  await field('Email', demoEmail)
  await field('Password', password)
  await click('Sign in')
  await page.getByRole('heading', { name: 'Financial dashboard' }).waitFor()
  const category = page.locator('#spending button[title="View Food transactions"]'),
    name = (await category.getAttribute('title')).replace('View ', '').replace(' transactions', '')
  await category.focus()
  await page.keyboard.press('Enter')
  await page.getByRole('heading', { name: 'Transactions', exact: true }).waitFor()
  assert.equal(new URL(page.url()).searchParams.get('category'), name)
  await page.locator('.record').first().waitFor()
  const downloadEvent = page.waitForEvent('download')
  await page.getByRole('link', { name: 'Export CSV' }).click()
  const file = await downloadEvent,
    csv = readFileSync(await file.path(), 'utf8')
  const ownerRows = await Transaction.find({
    owner: demo._id,
    category: name,
    type: 'expense',
    date: { $gte: monthNow() + '-01', $lte: today() },
  })
  assert.equal(csv.trim().split('\r\n').length, ownerRows.length + 1)
  for (const r of ownerRows) assert.ok(csv.includes('"' + (r.amount / 100).toFixed(2) + '"'))
  await click('Reset filters')
  await page.getByText('180 matching records').waitFor()
  await click('Next page')
  await page.getByText('Page 2 of 18').waitFor()
  console.log(
    'PASS goal allocation, budget status, demo password login, keyboard category drill-down, filtered CSV and pagination',
  )
  for (const width of [1440, 1280, 768, 390]) {
    await page.setViewportSize({ width, height: width < 500 ? 844 : 960 })
    for (const theme of ['dark', 'light']) {
      await goto('/app')
      await page.getByRole('heading', { name: 'Financial dashboard' }).waitFor()
      if ((await page.locator('html').getAttribute('data-theme')) !== theme)
        await click('Switch theme')
      await page.waitForFunction((t) => document.documentElement.dataset.theme === t, theme)
      await fits()
      if (
        (width === 1440 && theme === 'dark') ||
        (width === 1280 && theme === 'light') ||
        (width === 768 && theme === 'dark') ||
        width === 390
      )
        await shot('dashboard-' + width + '-' + theme)
      for (const route of [
        'transactions',
        'income',
        'expenses',
        'budgets',
        'goals',
        'analytics',
        'settings',
      ]) {
        await goto('/app/' + route)
        await page.locator('.heading h1').waitFor()
        if (['income', 'expenses', 'transactions'].includes(route))
          await page.locator('.record').first().waitFor()
        if (route === 'analytics')
          await page.getByRole('heading', { name: 'Daily spending' }).waitFor()
        if (['goals', 'budgets'].includes(route)) await page.locator('.plan-card').first().waitFor()
        await fits()
        if (width === 1440 && theme === 'dark' && route === 'analytics')
          await shot('analytics-desktop')
        if (width === 390 && theme === 'light' && route === 'budgets')
          await shot('budgets-phone-light')
      }
      await click('Add transaction')
      await page.getByRole('dialog').waitFor()
      await fits()
      if (width === 390 && theme === 'dark') await shot('entry-phone')
      await page.keyboard.press('Escape')
      assert.equal(
        await page
          .getByRole('button', { name: 'Add transaction', exact: true })
          .evaluate((el) => el === document.activeElement),
        true,
      )
    }
    console.log('PASS all workspace routes at ' + width + 'px in dark and light themes')
  }
  await click('Open navigation')
  await page.getByRole('dialog').getByRole('link', { name: 'Transactions', exact: true }).click()
  await page.locator('.record').first().waitFor()
  await click('Add transaction')
  const longTitle = 'Portfolio review ' + 'December statement '.repeat(4).trim()
  await field('Title', longTitle)
  await field('Amount (₹)', '999999999.99')
  await click('Save transaction')
  await page.getByLabel('Search transactions').fill(longTitle)
  await page.getByText('−' + money(99999999999), { exact: true }).waitFor()
  await fits()
  await goto('/app')
  await stat(
    'Monthly expenses',
    money(
      (
        await Transaction.aggregate([
          {
            $match: {
              owner: demo._id,
              type: 'expense',
              date: { $gte: monthNow() + '-01', $lte: today() },
            },
          },
          { $group: { _id: null, sum: { $sum: '$amount' } } },
        ])
      )[0].sum,
    ),
  )
  await fits()
  await shot('large-amount-phone')
  await click('Open navigation')
  await page.getByRole('dialog').getByRole('button', { name: 'Sign out' }).click()
  await page.getByRole('heading', { name: 'Welcome back' }).waitFor()
  await goto('/')
  await page.getByRole('button', { name: 'Explore demo' }).waitFor()
  await fits()
  await shot('landing-phone')
  await click('Explore demo')
  await page.getByRole('heading', { name: 'Financial dashboard' }).waitFor()
  const touch = await browser.newContext({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
  })
  const phone = await touch.newPage()
  await phone.goto(origin)
  await phone.getByRole('button', { name: 'Explore demo', exact: true }).tap()
  await phone.locator('#spending button[title="View Food transactions"]').tap()
  await phone.locator('.record').first().waitFor()
  assert.equal(new URL(phone.url()).searchParams.get('category'), 'Food')
  await touch.close()
  assert.deepEqual(errors, [])
  console.log(
    'PASS phone navigation, maximum amount, long title, demo shortcut and zero browser exceptions',
  )
} finally {
  await close()
}
