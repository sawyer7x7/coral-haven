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
    const p = await b.newPage({
      viewport: { width: 1152, height: 700 },
      hasTouch: true,
      reducedMotion: 'reduce'
    })
    await p.context().setOffline(true)
    p.setDefaultTimeout(13000)
    const errors = []
    p.on('pageerror', (e) => errors.push(e.message.slice(0, 120)))
    p.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(msg.text().slice(0, 150))
    })
    await p.evaluate(() => {
      location.hash = 'classic'
      window.__testReef = true
      window.requestAnimationFrame = () => 0
    })
    await p.setContent(html)
    const read = (fn) => p.evaluate(fn)
    const tap = (s) => p.locator(s).first().tap()
    const press = (act, id) =>
      tap('[data-act="' + act + '"]' + (id === undefined ? '' : '[data-id="' + id + '"]'))
    const body = () => p.locator('#panel').innerText()
    await read(async () => {
      await document.fonts.ready
      tank.advance(0.1)
      display.render(0.1)
      ui.refresh()
    })
    await p.keyboard.press('s')
    await press('fish-aisle', 'pond')
    assert.equal(await p.locator('.merch').count(), 5)
    await press('item', 'fish15')
    assert(await p.locator('[data-act=buy]').isDisabled())
    assert.match(await body(), /plant a coral/i)
    await press('jump', 'garden')
    await press('garden-plant', 0)
    await press('back')
    assert.match(await body(), /Unlocked early/)
    await press('buy')
    assert.equal(await read(() => tank.roster[24].kind), 14)
    await press('breed-with')
    await press('match-shop')
    assert.match(await body(), /Maple koi/)
    await press('buy')
    await press('breed')
    assert.deepEqual(await read(() => tank.keeper.egg.parents), [24, 25])
    await read(() => {
      tank.advance(33)
      display.render(0.1)
      ui.refresh()
    })
    assert.deepEqual(
      await read(() => [tank.roster[26].kind, tank.keeper.counts.pond, tank.keeper.counts.offshore]),
      [14, 1, 0]
    )
    await read(() => {
      ui.close()
      ui.popup('shelf')
    })
    await press('slot-sample', 4)
    assert.equal(await read(() => tank.aquarium), 'Willow Pond')
    assert.equal(await read(() => tank.fish.length), 9)
    await p.setViewportSize({ width: 418, height: 824 })
    await read(() => display.resize())
    for (let i = 0; i < 5; i++) {
      await read(() => {
        ui.popup('field')
      })
      await press('field-kind', 14 + i)
      const who = await p.locator('[data-act=watch-habit]').getAttribute('data-id')
      await press('watch-habit', who)
      assert.equal(await read(() => tank.outing?.habitat?.kind), 14 + i)
      const seen = await read(() => {
        const o = tank.outing
        for (let j = 0; j < 110 && o.elapsed < 3; j++) {
          tank.advance(0.17)
          display.view.update(0.17)
        }
        display.render(0.1)
        ui.refresh()
        return [
          tank.outing === o,
          o.habitat.touched,
          tank.keeper.fieldNotes.some((q) => q.kind === o.fish.kind && q.watched)
        ]
      })
      assert.deepEqual(seen, [true, true, true])
    }
    await p.keyboard.press('a')
    await press('slot-open', 0)
    assert.equal(await read(() => tank.roster[26].profile.generation), 2)
    assert.equal(await read(() => tank.keeper.counts.pond), 1)
    assert.deepEqual(errors, [])
    console.log(
      'PASS',
      webgl ? 'WebGL' : 'Software',
      'Pond shop, early adoption, koi hatch, separate Willow Pond, all five visits and saved family'
    )
  } finally {
    await b.close()
  }
}
