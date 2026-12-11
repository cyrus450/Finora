import 'dotenv/config'
import assert from 'node:assert/strict'
import { readFileSync, existsSync } from 'node:fs'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { setTimeout as delay } from 'node:timers/promises'
import { chromium } from 'playwright'

const credentials = JSON.parse(readFileSync('.local/demo-credentials.json', 'utf8'))
const origin = 'http://127.0.0.1:4173'
const macChrome = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH || (existsSync(macChrome) ? macChrome : undefined),
})
const child = spawn(process.execPath, ['server/index.js'], {
  env: { ...process.env, PORT: '4173', APP_ORIGIN: origin, NODE_ENV: 'production' },
  stdio: 'inherit',
})
const finished = once(child, 'exit')
try {
  let ready = false
  for (let attempt = 0; attempt < 50 && !ready; attempt++) {
    if (child.exitCode !== null) throw new Error('Preview server exited before becoming ready.')
    ready = await fetch(origin + '/api/health')
      .then((r) => r.ok)
      .catch(() => false)
    if (!ready) await delay(100)
  }
  assert.ok(ready)
  for (const url of [process.env.APP_ORIGIN, origin]) {
    const context = await browser.newContext()
    const page = await context.newPage(),
      errors = []
    page.on('pageerror', (e) => errors.push(e.message))
    await page.goto(url + '/login')
    await page.getByLabel('Email', { exact: true }).fill(credentials.email)
    await page.getByLabel('Password', { exact: true }).fill(credentials.password)
    await page.getByRole('button', { name: 'Sign in', exact: true }).click()
    await page.getByRole('heading', { name: 'Financial dashboard' }).waitFor()
    await page.reload()
    await page.getByRole('heading', { name: 'Cash flow' }).waitFor()
    const result = await page.evaluate(async () => ({
      profile: await (await fetch('/api/profile')).json(),
      ledger: await (await fetch('/api/transactions?limit=1')).json(),
    }))
    assert.ok(result.profile.demo)
    assert.ok(result.ledger.total >= 150)
    assert.deepEqual(errors, [])
    console.log(
      'PASS local demo sign-in, reload, charts and ' +
        result.ledger.total +
        ' ledger records at ' +
        url,
    )
    await context.close()
  }
} finally {
  await browser.close()
  if (child.exitCode === null) child.kill()
  await finished
}
