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
    await tap('.dock [data-open=weather]')
    await tap('#panel [data-open=seasons]')
    assert.match(await text(), /Day 1 of 8/)
    assert.equal(await p.locator('.season-samples .merch').count(), 4)
    await press('calendar', 'Winter')
    assert.match(await text(), /Season held/)
    await tap('.book-head [data-open=weather]')
    await tap('#panel [data-open=seasons]')
    await press('item', 'scene9')
    const stats = () =>
      read(() => [tank.keeper.place, tank.keeper.shells, tank.eco.prefs.season, tank.keeper.preview])
    const original = await stats()
    assert.match(await text(), /two different pond friends/)
    assert(await p.locator('[data-act=buy]').isDisabled())
    for (let i = 0; i < 4; i++) {
      await press('preview-season', i)
      await move(0.21)
      assert.equal(await read(() => display.tide.to), 9 + i)
      assert.deepEqual(await stats(), [...original.slice(0, 3), 9])
      assert.deepEqual(await read(() => [tank.save().keeper.place, tank.save().ecology.prefs.season]), [
        0,
        'Winter'
      ])
      if (i % 2) await tap('#viewing button')
      else await p.keyboard.press('Escape')
      await move(0.21)
      assert.deepEqual(await stats(), original)
      assert.equal(await read(() => document.activeElement?.dataset.id), String(i))
    }
    await press('jump', 'pond')
    assert.equal(await p.locator('.merch').count(), 5)
    await read(() => {
      ui.close()
      ui.popup('shelf')
    })
    await press('slot-sample', 4)
    await read(() => {
      ui.close()
      ui.popup('shop')
    })
    await press('category', 'Scenes')
    await press('item', 'scene9')
    await press('travel', 9)
    await move(3.5)
    assert.equal(await read(() => tank.keeper.place), 9)
    await p.setViewportSize({ width: 348, height: 736 })
    await read(() => {
      display.resize()
      ui.popup('light')
    })
    await tap('[data-open=seasons]')
    for (const [id, name] of ['Spring', 'Summer', 'Autumn', 'Winter'].entries()) {
      await press('calendar', name)
      await move(0.1)
      assert.equal(await read(() => display.tide.to), 9 + id)
      if (id) assert(await read(() => display.tide.last >= 0))
      await move(2.6)
      assert.equal(await read(() => display.tide.last), -1)
      assert.equal(await p.locator('[data-act=calendar][aria-pressed=true]').count(), 1)
      assert.equal(await read(() => tank.keeper.place), 9)
    }
    await read(() => {
      const k = tank.keeper
      k.purchase('decor0')
      k.rememberSpot(tank.fish[0], 3)
      tank.eco.setHour(23.99)
      tank.eco.day = 2
    })
    await press('calendar', 'Reef')
    await press('year-cycle')
    await move(2)
    assert.equal(await read(() => tank.eco.day), 3)
    assert.equal(await read(() => tank.keeper.season), 1)
    assert.match(await text(), /Day 3 of 8/)
    await press('calendar', 'South')
    assert.match(await text(), /Southern hemisphere/)
    assert(
      await read(() => {
        ui.close()
        const data = tank.save()
        tank.eco.prefs.season = 'Autumn'
        return (
          tank.restore(data) &&
          tank.eco.prefs.season === 'South' &&
          tank.keeper.place === 9 &&
          tank.keeper.moments.find((m) => m.spot === 3)?.season === 3
        )
      })
    )
    await read(() => ui.popup('seasons'))
    await press('watch-route')
    assert.equal(await read(() => ui.resting), true)
    await p.keyboard.press('w')
    await move(1.4)
    assert(await read(() => tank.eco.prefs.sunroom))
    assert.deepEqual(errors, [])
    console.log(
      'PASS',
      webgl ? 'WebGL' : 'Software',
      'free seasonal previews, saved calendar, pond unlock link, midnight transition, cozy memories, Sunroom and small touch screen'
    )
  } finally {
    await b.close()
  }
}
