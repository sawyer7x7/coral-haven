// The monitor window is a view. Opening it cannot double the aquariums'
// time or income, change the current home or initiate a purchase.
import { chromium } from 'playwright-core'
import { strict as a } from 'node:assert'
import { readFile } from 'node:fs/promises'
import { sanctuary } from './sanctuary.mjs'
import { arrangement } from '../src/gallery.ts'
import { isSave } from '../src/saves.ts'

for (const [w, h] of [
  [768, 1344],
  [1920, 1080],
  [3840, 1080],
  [600, 900],
  [470, 250],
  [345, 670],
  [320, 320],
  [2520, 1360]
]) {
  for (let count = 1; count <= 6; count++) {
    const cells = arrangement(count, w, h)
    let sum = 0
    a.equal(cells.length, count)
    for (const r of cells) {
      a.ok(r.w >= 75 && r.h >= 75)
      a.ok(r.x >= 0 && r.y >= 0 && r.x + r.w <= w && r.y + r.h <= h)
      sum += r.w * r.h
      for (const b of cells)
        if (b !== r) a.ok(r.x + r.w <= b.x || r.y + r.h <= b.y || b.x + b.w <= r.x || b.y + b.h <= r.y)
    }
    a.ok(sum / (w * h) > 0.95)
  }
}
const html = await readFile(process.env.BUILD_HTML || new URL('../index.html', import.meta.url))
const address = 'http://127.0.0.1:8765/'
const final = sanctuary().at(-1)
for (const gl of [false, true]) {
  const b = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH || '/usr/bin/chromium',
    args: ['--disable-dev-shm-usage', gl ? '--enable-unsafe-swiftshader' : '--disable-webgl']
  })
  try {
    const context = await b.newContext({ offline: true, viewport: { width: 1366, height: 768 } })
    await context.route(address, (r) =>
      r.fulfill({ status: 200, body: html, contentType: 'text/html;charset=utf-8' })
    )
    const host = await context.newPage(),
      errors = []
    host.on('pageerror', (e) => errors.push(e.message.slice(0, 180)))
    // Use fixed render steps to verify that the second window cannot
    // advance via its own clock when the original is visible.
    await host.addInitScript((s) => {
      window.__testReef = true
      window.requestAnimationFrame = () => 0
      localStorage.setItem('coral-haven-save-v2', JSON.stringify(s))
      window.tick = (dt = 0.11) => {
        tank.advance(dt)
        display.render(0.03)
        ui.screen.present()
        ui.update(performance.now())
        ui.refresh()
      }
    }, final)
    await host.goto(address)
    const tick = (dt) => host.evaluate((dt) => tick(dt), dt)
    const htmlState = () => host.evaluate(() => tank.save())
    const check = () => host.evaluate(() => [ui.screen.watching, ui.screen.spotlight, ui.screen.nextView > 0])
    await tick()
    a.equal(await host.evaluate(() => !!display.gl), gl)
    await host.keyboard.press('e')
    await host.click('[data-act=hab-tab][data-id="Tank room"]')
    const [view] = await Promise.all([host.waitForEvent('popup'), host.click('[data-do=display-tanks]')])
    view.on('pageerror', (e) => errors.push(e.message.slice(0, 180)))
    await view.waitForSelector('canvas')
    await view.setViewportSize({ width: 1280, height: 720 })
    await tick()
    a.equal(await view.locator('main,button,input').count(), 0)
    a.deepEqual(await check(), [true, -1, false])
    const before = await htmlState()
    const perMinute = await host.evaluate(() => tank.keeper.perMinute)
    const key = (key) => view.keyboard.press(key)
    const ink = () =>
      view.evaluate(() => {
        const c = document.querySelector('canvas')
        const { width: w, height: h } = c
        const bytes = c.getContext('2d').getImageData(0, 0, w, h).data
        let hash = 0
        for (let i = 0; i < bytes.length; i += 172) hash = (31 * hash + bytes[i]) | 0
        return [w, h, hash]
      })
    const initial = await ink()
    a.deepEqual(initial.slice(0, 2), [1280, 720])
    a.notEqual(initial[2], 0)
    await tick(0.63)
    a.notEqual((await ink())[2], initial[2])
    await view.mouse.click(670, 180)
    a.deepEqual(await check(), [true, 1, false])
    a.equal(await host.evaluate(() => ui.screen.featuredHome), 1)
    // Leave the keeper working in Moon Palace. The same audio context
    // must follow the featured tank and return to Moon Palace on the grid.
    await host.evaluate(async () => {
      tank.eco.prefs.music = 'Day'
      await ui.sound(true)
    })
    const hear = (home) =>
      host.waitForFunction(
        (home) => {
          ui.update(performance.now())
          return tank.keeper.journey.current === 5 && ui.audio.soundtrack?.ensemble?.home === home
        },
        home,
        { polling: 80, timeout: 8000 }
      )
    await hear(1)
    await key('3')
    a.deepEqual(await check(), [true, 2, false])
    await key('t')
    a.deepEqual(await check(), [true, 2, true])
    await tick(45.5)
    a.deepEqual(await check(), [true, 3, true])
    a.equal(await host.evaluate(() => ui.screen.featuredHome), 3)
    await hear(3)
    await key('Space')
    a.deepEqual(await check(), [true, 3, false])
    await key('ArrowRight')
    a.deepEqual(await check(), [true, 4, false])
    await key('5')
    a.deepEqual(await check(), [true, -1, false])
    a.equal(await host.evaluate(() => ui.screen.featuredHome), undefined)
    await hear(5)
    await host.evaluate(() => ui.sound(false))
    await view.setViewportSize({ width: 620, height: 970 })
    await tick()
    a.deepEqual((await ink()).slice(0, 2), [620, 970])
    await view.mouse.click(200, 860)
    a.deepEqual(await check(), [true, 4, false])
    await key('e')
    a.deepEqual(await check(), [false, -1, false])
    await key('e')
    await tick()
    const after = await htmlState()
    a.ok(isSave(after))
    a.equal(after.keeper.journey.current, 5)
    a.ok(Math.abs(after.ecology.elapsed - before.ecology.elapsed - 46.35) < 0.04)
    a.deepEqual(after.keeper.life.addresses, before.keeper.life.addresses)
    a.deepEqual(after.active, before.active)
    a.equal(after.keeper.shells, before.keeper.shells + (before.keeper.life.paid + 46.35 >= 60 ? perMinute : 0))
    a.equal(after.keeper.counts.purchases, before.keeper.counts.purchases)
    await view.close()
    await tick()
    a.equal(await host.evaluate(() => ui.screen.open), false)
    a.deepEqual(errors, [])
    console.log(
      'PASS',
      gl ? 'WebGL' : 'Software',
      'collection, independent spotlight and music, tour, portrait, single time and income, close'
    )
  } finally {
    await b.close()
  }
}
