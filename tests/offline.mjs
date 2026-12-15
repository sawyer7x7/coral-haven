// Check a real browser profile with networking disabled, no test hooks,
// the extracted HTML, and no server or resources alongside the aquarium.
import { chromium } from 'playwright-core'
import { strict as assert } from 'node:assert'
import { resolve } from 'node:path'
import { readFile } from 'node:fs/promises'
import { isSave } from '../src/saves.ts'
const target = 'http://127.0.0.1:8765/'
const bytes = await readFile(
  process.env.BUILD_HTML ? resolve(process.env.BUILD_HTML) : new URL('../index.html', import.meta.url)
)
const b = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || '/usr/bin/chromium',
  args: ['--disable-dev-shm-usage', '--disable-webgl']
})
try {
  const ctx = await b.newContext({
    offline: true,
    acceptDownloads: true,
    viewport: { width: 1366, height: 768 }
  })
  // Supply the bytes in memory at the local app's origin. This gives the
  // game a real browser storage area even on machines that disallow file URLs.
  await ctx.route(target, (r) =>
    r.fulfill({ status: 200, contentType: 'text/html; charset=utf-8', body: bytes })
  )
  const p = await ctx.newPage(),
    external = [],
    errors = []
  p.on('request', (e) => {
    if (![target].includes(e.url()) && !/^(data|blob):/.test(e.url())) external.push(e.url().slice(0, 140))
  })
  p.on('pageerror', (e) => errors.push(e.message.slice(0, 160)))
  const here = () => p.evaluate(() => JSON.parse(localStorage.getItem('coral-haven-save-v2')))
  const press = (key) => p.keyboard.press(key)
  const click = (sel) => p.locator(sel).first().click()
  const act = (verb) => click('[data-act="' + verb + '"]')
  await p.goto(target + '#pair')
  await p.evaluate(() => document.fonts.ready)
  assert.equal(
    await p.evaluate(() => ['__testReef', 'ui', 'tank', 'display'].some((name) => name in window)),
    false
  )
  assert.equal(await p.locator('body').getAttribute('data-storage'), 'saved')
  const first = await here()
  assert(isSave(first))
  assert.deepEqual(
    first.residents.map((f) => f.profile.name),
    ['Mochi', 'Pip']
  )
  assert.equal(first.keeper.shells, 55)
  await click('.tank-hud')
  assert.match(await p.locator('#panel').innerText(), /Fern Hollow/)
  assert(await p.locator('button[data-act=tank-buy]').isDisabled())
  await click('.tank-feet [data-id=nursery]')
  await act('breed')
  await p.waitForSelector('#hatching')
  await act('cuddle')
  await press('Escape')
  await p.reload()
  assert((await here()).keeper.egg)
  await press('n')
  await p.waitForSelector('#hatching')
  console.log('PASS  Loaded game offline, two starters, saved egg, no globals or network')
  await p.waitForSelector('.baby-name', { timeout: 75000 })
  await click('#panel [data-do=close]')
  await press('k')
  await act('claim-all')
  await act('tank-buy')
  await p.waitForSelector('#panel', { state: 'hidden' })
  await p.reload()
  const after = await here()
  assert(isSave(after))
  assert.equal(after.keeper.journey.current, 1)
  assert.equal(after.residents.length, 3)
  assert.deepEqual(after.residents[2].profile.parents, [0, 1])
  await click('.topbar [data-open=settings]')
  await click('#panel [data-open=files]')
  const [download] = await Promise.all([p.waitForEvent('download'), click('[data-do=save-json]')])
  const saved = JSON.parse(await readFile(await download.path(), 'utf8'))
  assert(isSave(saved))
  assert.deepEqual(saved.keeper.journey, after.keeper.journey)
  assert.deepEqual(external, [])
  assert.deepEqual(errors, [])
  console.log('PASS  Real-time hatch, claim, upgrade, reload and offline backup')
} finally {
  await b.close()
}
