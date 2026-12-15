import { strict as assert } from 'node:assert'
import { readFile } from 'node:fs/promises'
import { chromium } from 'playwright-core'
const html = await readFile(new URL('../index.html', import.meta.url), 'utf8')
for (const webgl of [false, true]) {
  const b = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH || '/usr/bin/chromium',
    args: ['--disable-dev-shm-usage', webgl ? '--enable-unsafe-swiftshader' : '--disable-webgl']
  })
  try {
    const p = await b.newPage({ viewport: { width: 1140, height: 670 }, hasTouch: true })
    await p.context().setOffline(true)
    p.setDefaultTimeout(21000)
    const errors = []
    p.on('pageerror', (e) => errors.push(e.message.slice(0, 120)))
    await p.evaluate(() => {
      window.__testReef = true
      window.requestAnimationFrame = () => 0
    })
    await p.evaluate(() => {
      location.hash = 'pair'
    })
    await p.setContent(html)
    const read = (fn) => p.evaluate(fn)
    const tap = (s) => p.locator(s).first().tap()
    const press = (act, id) =>
      tap('[data-act="' + act + '"]' + (id === undefined ? '' : '[data-id="' + id + '"]'))
    const text = () => p.locator('#panel .book-content').innerText()
    const move = (n) =>
      p.evaluate((n) => {
        tank.advance(n)
        display.render(0.2)
        ui.refresh()
      }, n)
    await read(async () => {
      await document.fonts.ready
    })
    await move(0.14)
    assert.equal(await read(() => !!display.gl), webgl)
    await tap('.dock [data-open=light]')
    await tap('#panel [data-open=tides]')
    assert.match(await text(), /Full moon/i)
    assert.equal(await p.locator('.phase-icon').count(), 8)
    await press('phase', 0)
    await move(1)
    assert.equal(await read(() => tank.eco.moon.lit), 0)
    assert.equal(await p.locator('#phase-now').innerText(), 'New moon')
    await tap('.book-head [data-open=light]')
    assert.equal(await read(() => ui.visiblePage), 'light')
    await tap('.dock [data-open=weather]')
    await tap('#panel [data-open=tides]')
    await press('bloom-night')
    await move(4)
    assert.equal(await read(() => tank.eco.prefs.phase), 4)
    assert.match(await text(), /10:00 PM · Fixed/)
    assert.match(await text(), /Coral is spawning/)
    assert.match(await p.locator('#next-high').textContent(), /9:00 AM/)
    assert.match(await p.locator('#next-low').textContent(), /3:00 AM/)
    await press('watch-route')
    assert.equal(await read(() => ui.resting), true)
    await move(14)
    assert(await read(() => tank.bloom.motes.length > 22 && tank.eco.bloom > 0.8))
    await p.keyboard.press('w')
    await move(2)
    assert(await read(() => tank.eco.prefs.sunroom))
    await p.keyboard.press('h')
    await p.setViewportSize({ width: 320, height: 617 })
    await read(() => {
      display.resize()
      ui.popup('tides')
    })
    for (let index = 0; index < 8; index++) {
      await press('phase', index)
      await move(0.2)
      assert.equal(await read(() => tank.eco.moon.index), index)
      assert.equal(await p.locator('[data-act=phase][aria-pressed=true]').count(), 1)
    }
    await press('phase', 0)
    await move(10)
    assert.equal(await read(() => tank.bloom.motes.length), 0)
    assert(
      await read(() => {
        const record = tank.save()
        ui.close()
        tank.eco.prefs.phase = 4
        return tank.restore(record) && tank.eco.prefs.phase === 0
      })
    )
    await read(() => ui.popup('tides'))
    await press('moon-cycle')
    await move(3)
    assert.deepEqual(await read(() => [tank.eco.prefs.clock, tank.eco.prefs.phase, tank.eco.hour > 22]), [
      'Cycle',
      -1,
      true
    ])
    assert.deepEqual(errors, [])
    console.log(
      'PASS',
      webgl ? 'WebGL' : 'Software',
      'tide forecasts, phase choices, bloom display, room, smaller touch screen, restore and auto cycle'
    )
  } finally {
    await b.close()
  }
}
