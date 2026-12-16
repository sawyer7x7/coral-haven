// Use the shipped animation loop, including the worker when available.
// There are no test flags or accelerated clocks in this browser session.
import { chromium } from 'playwright-core'
import { strict as a } from 'node:assert'
import { readFile } from 'node:fs/promises'
const body = await readFile(new URL('../index.html', import.meta.url))
const origin = 'http://127.0.0.1:8765/'
const b = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || '/usr/bin/chromium',
  args: ['--disable-dev-shm-usage', '--disable-webgl']
})
const errors = []
try {
  for (const fallback of [false, true]) {
    const ctx = await b.newContext({ viewport: { width: 1152, height: 648 }, offline: true })
    const p = await ctx.newPage()
    const workers = []
    p.setDefaultTimeout(16000)
    p.on('pageerror', (e) => errors.push(e.message.slice(0, 155)))
    p.on('worker', (w) => workers.push(w.url().split(':')[0]))
    await p.route(origin, (r) => r.fulfill({ body, contentType: 'text/html; charset=utf-8' }))
    if (fallback)
      await p.addInitScript(() => {
        window.Worker = class {
          constructor() {
            throw new Error('Worker unavailable')
          }
        }
      })
    const saved = () => p.evaluate(() => JSON.parse(localStorage.getItem('coral-haven-save-v2')))
    const key = (k) => p.keyboard.press(k)
    const spot = async (n) => a.equal(await p.locator('#visiting').getAttribute('data-tank'), String(n))
    const none = async () => a.equal(await saved(), null)
    const open = async (hash) => {
      await p.goto(origin + '#' + hash)
      await p.reload()
    }
    await p.goto(origin + (fallback ? '' : '#watch'))
    if (fallback) await p.locator('[data-watch]').click()
    await p.locator('#visiting[open]').waitFor()
    await spot(0)
    await none()
    await p.locator('#visiting.quiet-tour').waitFor()
    if (!fallback) {
      a.ok(workers.includes('blob'), 'A local worker drew the remaining landscapes')
      // Natural auto-tour transition, including any time taken by a busy host.
      await p.locator('#visiting[data-tank="1"]').waitFor({ timeout: 90000 })
      await p.waitForFunction(() => document.querySelector('#visiting').classList.contains('quiet-tour'))
    } else a.equal(workers.length, 0)
    await key('h')
    a.equal(await p.locator('.quiet-tour').count(), 0)
    await key('t')
    a.equal(await p.locator('[data-visit=auto]').innerText(), 'Start tour')
    await key('Space')
    a.equal(await p.locator('[data-visit=auto]').innerText(), 'Pause tour')
    for (let id = 1; id <= 6; id++) {
      await key(String(id))
      await spot(id - 1)
    }
    await key('ArrowRight')
    await spot(0)
    await key('ArrowLeft')
    await spot(5)
    await key('e')
    await spot(-1)
    await p.mouse.click(155, 112)
    await spot(0)
    await p.locator('[data-visit=all]').click()
    await spot(-1)
    await key('m')
    await p.locator('[data-visit=music][aria-pressed=true]').waitFor()
    const heading = p.locator('#visiting .visitor-head span')
    // The overview holds the last selected home (the first tile clicked above).
    await heading.filter({ hasText: 'Skipping Stones' }).waitFor()
    for (const [digit, title] of [
      ['2', 'Fernsong'],
      ['3', 'Mother of Pearl'],
      ['4', 'Bridge Lights'],
      ['5', 'Paper Kites'],
      ['6', 'Silver Tide']
    ]) {
      await key(digit)
      await heading.filter({ hasText: title }).waitFor()
    }
    await key('e')
    a.match(await heading.innerText(), /Silver Tide/)
    await key('m')
    await heading.filter({ hasText: 'Sample tour' }).waitFor()
    await p.locator('[data-visit=music][aria-pressed=false]').waitFor()
    for (const [width, height] of [
      [1536, 864],
      [760, 400],
      [600, 790],
      [591, 670],
      [576, 330],
      [390, 844],
      [383, 410],
      [320, 568],
      [280, 653]
    ]) {
      await p.setViewportSize({ width, height })
      await p.evaluate(() => document.fonts.ready)
      await key('5')
      const outside = await p.evaluate(() =>
        [...document.querySelectorAll('#visiting button,#visiting .pond-select span')]
          .filter((el) => {
            const r = el.getBoundingClientRect()
            return r.x < 0 || r.y < 0 || r.right > innerWidth || r.bottom > innerHeight
          })
          .map((el) => el.dataset.visit || el.textContent)
      )
      a.deepEqual(outside, [], width + '×' + height + ' visitor controls')
    }
    await none()
    if (fallback) await p.locator('[data-visit=back]').click()
    else await key('Escape')
    await p.locator('#founder[open]').waitFor()
    a.equal(await p.locator('#visiting').count(), 0)
    await none()
    await p.setViewportSize({ width: 960, height: 540 })
    await p.click('[data-starter="14"]')
    await p.fill('#founder-name', 'Twilight')
    await p.click('#land [type=submit]')
    await p.waitForSelector('body[data-storage=saved]')
    const before = await saved()
    a.equal(before.residents.length, 1)
    a.equal(before.residents[0].profile.name, 'Twilight')
    await open('watch')
    await p.waitForSelector('body.resting[data-storage=saved]')
    a.equal(await p.locator('#visiting').count(), 0)
    const after = await saved()
    a.equal(after.residents.length, 1)
    a.deepEqual(after.residents[0].profile.genes, before.residents[0].profile.genes)
    await p.evaluate(() => localStorage.clear())
    await open('room')
    await p.waitForSelector('body.resting[data-storage=saved]')
    await none()
    await open('start')
    await p.locator('#founder[open]').waitFor()
    await none()
    await ctx.close()
    console.log(
      'Tour checked across nine viewports, returning and new aquariums, sunroom first, ' +
        (fallback ? 'worker fallback' : 'background rendering & automatic advance')
    )
  }
  a.deepEqual(errors, [])
} finally {
  await b.close()
}
