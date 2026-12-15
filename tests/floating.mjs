import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import sharp from 'sharp'

const body = await readFile(process.env.TEST_HTML || new URL('../index.html', import.meta.url), 'utf8')
for (const gl of [false, true]) {
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH || '/usr/bin/chromium',
    args: ['--disable-dev-shm-usage', gl ? '--enable-unsafe-swiftshader' : '--disable-webgl']
  })
  const issues = []
  try {
    const ctx = await browser.newContext({ viewport: { width: 1080, height: 630 } })
    const address = 'http://127.0.0.1:4321/mini'
    ctx.on('page', (p) => {
      p.on('pageerror', (e) => issues.push(e.message))
      p.on('console', (m) => {
        if (m.type() === 'error') issues.push(m.text().slice(0, 150))
      })
    })
    await ctx.route('**/*', (r) =>
      r.request().url() === address ? r.fulfill({ contentType: 'text/html', body }) : r.abort()
    )
    const host = await ctx.newPage()
    await host.addInitScript(() => {
      window.__testReef = true
    })
    await host.goto(address + '#pair')
    const wait = (fn) => host.waitForFunction(fn, null, { polling: 100, timeout: 20000 })
    const mini = host.locator('[data-do=float-screen]')
    await wait(() => window.ui && tank.time > 0.2)
    await host.locator('[data-open=settings]').first().click()
    if (!(await host.evaluate(() => !!window.documentPictureInPicture?.requestWindow))) {
      assert.equal(await mini.count(), 0)
      console.log('Picture-in-picture not exposed. Verified that the option stays hidden.')
      continue
    }
    const [view] = await Promise.all([host.waitForEvent('popup', { timeout: 16000 }), mini.click()])
    await view.waitForSelector('canvas', { timeout: 16000 })
    await wait(() => !!ui.screen.bar && ui.screen.visible && !ui.screen.pending)
    assert(await mini.isHidden())
    assert(await host.evaluate(() => documentPictureInPicture.window === ui.screen.child))
    assert.equal(await view.locator('button').count(), 4)
    assert.equal(await view.locator('main').count(), 0)
    await view.setViewportSize({ width: 448, height: 282 })
    const key = (id) => view.locator('[data-action=' + id + ']')
    await view.mouse.move(211, 128)
    assert(await view.locator('#hint').isHidden())
    const png = await view.screenshot()
    const { channels } = await sharp(png).stats()
    assert(channels[0].stdev > 25 && channels[1].stdev > 25)
    if (process.env.MINI_SAMPLES) await sharp(png).toFile('scratch/mini' + Number(gl) + '.png')
    await view.mouse.click(224, 141)
    await wait(() => !!tank.curiosity)
    const center = await host.evaluate(() => tank.curiosity)
    assert(Math.abs(center.x) < 0.01 && Math.abs(center.y) < 0.01)
    await view.mouse.click(224, 1)
    assert.equal(
      await host.evaluate(() => tank.curiosity.until),
      center.until,
      'letterbox should not send a second ripple'
    )
    // The tools fade while idle. Move the pointer back like a user
    // approaching the bar, including after slow GPU captures.
    const use = async (id) => {
      const box = await key(id).boundingBox()
      await view.mouse.move(box.x + box.width * 0.5, box.y + box.height * 0.5)
      await key(id).click({ timeout: 6500 })
    }
    await view.keyboard.press('h')
    assert.equal(await view.locator('.mini-tools').evaluate((b) => getComputedStyle(b).pointerEvents), 'none')
    await use('feed')
    await wait(() => tank.lastFeed > 0)
    await use('tour')
    await wait(() => !!display.view.tour)
    await view.waitForFunction(
      () => document.querySelector('[data-action=tour]').getAttribute('aria-pressed') === 'true'
    )
    await key('tour').press('Enter')
    await wait(() => !display.view.tour)
    await host.evaluate(() => {
      tank.keeper.reward(200, 0)
      tank.keeper.purchase('scene1')
      tank.keeper.travel(0)
    })
    await use('scene')
    await wait(() => tank.keeper.place === 1)
    await use('sound')
    await wait(() => ui.audio.active && tank.eco.prefs.sound)
    await view.keyboard.press('m')
    await wait(() => !tank.eco.prefs.sound)
    await view.keyboard.press('z')
    await view.waitForFunction(() => document.querySelector('canvas').style.objectFit === 'cover')
    await view.setViewportSize({ width: 240, height: 150 })
    await view.mouse.move(78, 61)
    assert(
      await view.evaluate(() =>
        Array.from(document.querySelectorAll('button')).every((b) => {
          const r = b.getBoundingClientRect()
          return r.x >= 0 && r.right <= innerWidth && r.top >= 0 && r.bottom <= innerHeight
        })
      )
    )
    if (process.env.MINI_SAMPLES) await view.screenshot({ path: 'scratch/micro' + Number(gl) + '.png' })
    await host.evaluate(() => {
      Object.defineProperty(document, 'hidden', { configurable: true, value: true })
      document.dispatchEvent(new Event('visibilitychange'))
    })
    await wait(() => Math.abs(tank.aspect - 1.6) < 1e-5)
    const clock = await host.evaluate(() => tank.time)
    await host.waitForFunction((prev) => tank.time > prev + 0.25, clock, { polling: 100, timeout: 12000 })
    await host.evaluate(() => {
      delete document.hidden
      document.dispatchEvent(new Event('visibilitychange'))
    })
    await host.locator('[data-do=close-screen]').click()
    await wait(() => !ui.screen.open && !ui.screen.bar && !documentPictureInPicture.window)
    assert(await mini.isVisible())
    const [again] = await Promise.all([host.waitForEvent('popup'), mini.click()])
    await again.waitForSelector('canvas')
    await again.close()
    await wait(() => !ui.screen.open && !ui.screen.bar && !ui.screen.pending)
    await host.evaluate(() => {
      documentPictureInPicture.requestWindow = async () => {
        throw new DOMException('blocked', 'NotAllowedError')
      }
    })
    await mini.click()
    await wait(() => document.querySelector('#toast').innerText.includes('unavailable'))
    assert(await mini.isEnabled())
    assert.deepEqual(issues, [])
    console.log(
      'PASS',
      gl ? 'WebGL' : 'Software',
      'native floating window, ripples, touch-sized tools, music, tours, background handoff, close and reopen'
    )
  } catch (e) {
    console.error(issues)
    throw e
  } finally {
    await browser.close()
  }
}
