import { strict as assert } from 'node:assert'
import { chromium } from 'playwright-core'
import { readFile } from 'node:fs/promises'
const html = await readFile(new URL('../index.html', import.meta.url), 'utf8')
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || '/usr/bin/chromium',
  args: ['--disable-dev-shm-usage', '--disable-webgl']
})
try {
  const errors = []
  const ctx = await browser.newContext({
    viewport: { width: 1080, height: 612 },
    hasTouch: true,
    reducedMotion: 'reduce'
  })
  await ctx.setOffline(true)
  ctx.on('page', (page) => page.on('pageerror', (e) => errors.push(e.message.slice(0, 180))))
  const p = await ctx.newPage()
  await p.evaluate(() => {
    window.__testReef = true
  })
  p.setDefaultTimeout(14000)
  await p.evaluate(() => {
    location.hash = 'pair'
  })
  await p.setContent(html)
  const read = (fn) => p.evaluate(fn)
  const wait = (fn) => p.waitForFunction(fn, null, { polling: 65 })
  await wait(() => window.tank && tank.time > 0.25)
  const drag = async (page, a, b, c, d) => {
    await page.mouse.move(a, b)
    await page.mouse.down()
    await page.mouse.move(c, d, { steps: 7 })
    await page.mouse.up()
  }
  const fresh = async () => {
    await read(() => {
      tank.advance(3.65)
      ui.refresh()
    })
    assert.equal(await read(() => tank.water.eddy.wakes.length), 0)
  }
  await drag(p, 340, 260, 695, 350)
  await wait(() => tank.water.eddy.specks.length > 0)
  assert.equal(await read(() => ui.panel), null)
  assert.equal(await read(() => tank.eco.meals), 0)
  await fresh()
  const touch = await ctx.newCDPSession(p)
  const send = (type, x, y) =>
    touch.send('Input.dispatchTouchEvent', { type, touchPoints: x == null ? [] : [{ id: 4, x, y }] })
  const brush = async (x, y) => {
    await send('touchStart', x, y)
    await send('touchMove', x + 31, y - 20)
    await send('touchMove', x + 88, y - 30)
    await send('touchMove', x + 144, y - 15)
    await send('touchEnd')
  }
  await brush(450, 300)
  await wait(() => tank.water.eddy.wakes.length > 0)
  await fresh()
  await p.mouse.wheel(0, -501)
  await wait(() => display.view.zoom > 1.18)
  const pose = await read(() => display.view.tx)
  await drag(p, 514, 240, 657, 338)
  assert.notEqual(await read(() => display.view.tx), pose)
  assert.equal(await read(() => tank.water.eddy.wakes.length), 0)
  await p.keyboard.press('0')
  await wait(() => display.view.zoom < 1.024)
  await p.keyboard.press('w')
  await wait(() => !!ui.room.image)
  await brush(459, 284)
  await wait(() => tank.water.eddy.wakes.length > 0)
  assert.equal(await read(() => ui.resting), true)
  assert.equal(await read(() => tank.eco.meals), 0)
  await p.keyboard.press('h')
  await fresh()
  await p.locator('.topbar [data-open=settings]').click()
  const [child] = await Promise.all([p.waitForEvent('popup'), p.locator('[data-do=display-screen]').click()])
  await child.setViewportSize({ width: 590, height: 773 })
  await child.waitForSelector('canvas')
  await wait(() => ui.screen.room?.model?.height > ui.screen.room?.model?.width)
  await drag(child, 212, 384, 365, 407)
  await wait(() => tank.water.eddy.wakes.length > 0)
  await child.keyboard.press('w')
  await wait(() => !ui.screen.roomFrame)
  await fresh()
  await drag(child, 175, 382, 374, 399)
  await wait(() => tank.water.eddy.wakes.length > 0)
  assert.equal(await read(() => tank.eco.meals), 0)
  await child.close()
  // A very slow frame can leave the timer queued until after pointerup.
  // Hold the original timeout back so the release must recognize the gesture.
  await p.bringToFront()
  await p.keyboard.press('Escape')
  await wait(() => !ui.panel && !ui.resting)
  await read(() => {
    const original = window.setTimeout
    window.setTimeout = (fn, ms, ...args) => original.call(window, fn, ms === 550 ? 30000 : ms, ...args)
  })
  for (const room of [false, true]) {
    if (room) {
      await p.keyboard.press('w')
      await wait(() => !!ui.room.image)
      await fresh()
    }
    const before = await read(() => tank.eco.meals)
    await p.mouse.move(635, 250)
    await p.mouse.down()
    await p.waitForTimeout(655)
    await p.mouse.up()
    assert.equal(await read(() => tank.eco.meals), before + 1)
    assert(await read(() => tank.pellets.some((f) => f.x > 0)))
    assert.equal(await read(() => !!ui.panel), false)
    await send('touchStart', 650, 256)
    await p.waitForTimeout(635)
    await send('touchCancel')
    assert.equal(await read(() => tank.eco.meals), before + 1)
  }
  console.log('PASS Held mouse releases feed once on slow frames. Touch cancellation never feeds.')
  assert.deepEqual(errors, [])
  console.log(
    'PASS Current strokes on the reef, touch screen, Sunroom glass and portrait display. Zoomed drag pans, no accidental meals.'
  )
} finally {
  await browser.close()
}
