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
      location.hash = 'classic'
      window.__testReef = true
      window.requestAnimationFrame = () => 0
    })
    await p.setContent(html)
    const read = (fn) => p.evaluate(fn)
    const tap = (s) => p.locator(s).first().tap()
    const press = (act, id) =>
      tap('[data-act="' + act + '"]' + (id === undefined ? '' : '[data-id="' + id + '"]'))
    const text = () => p.locator('#panel .book-content').innerText()
    const page = () => read(() => ui.book.page)
    await read(async () => {
      await document.fonts.ready
      tank.keeper.seed = 294825
      tank.advance(0.1)
      display.render(0.1)
      ui.refresh()
    })
    assert.equal(await read(() => !!display.gl), webgl)
    await tap('.dock [data-open=nursery]')
    await press('go', 'dreams')
    await press('go', 'sketch-kind')
    assert.equal(await p.locator('[data-act=sketch-as]').count(), 19)
    await press('sketch-as', 11)
    assert.match(await text(), /Longnose/)
    await press('go', 'sketch-kind')
    await press('sketch-as', 0)
    await press('sketch-plan')
    assert.match(await text(), /6.25%/)
    await press('revise-dream')
    await press('sketch-gene', 'pattern')
    await press('pick-card', 3)
    await press('pin-sketch')
    await press('go', 'pinned')
    await press('choose-sketch', 0)
    assert.match(await text(), /Starlight/)
    await press('dream-pair', '0-1-natural')
    assert.equal(await page(), 'nursery')
    assert.equal(await read(() => tank.keeper.egg), null)
    assert.match(await text(), /Show · Mint · Starlight/)
    await press('breed')
    await read(() => {
      tank.advance(33)
      ui.refresh()
    })
    assert.equal(await page(), 'arrival')
    assert.match(await text(), /Dream hatch/)
    assert.match(await text(), /Showing · 2\/2/)
    assert.equal(await p.locator('.card-Showing').count(), 2)
    await press('from-fish')
    assert.deepEqual(await read(() => ui.book.view.dream.picks), [3, 3, -1, -1, -1])
    await press('unpin')
    await press('back')
    assert.equal(await read(() => tank.keeper.dreams.length), 1)
    await press('unpin')
    await press('remove-pin')
    assert.equal(await read(() => tank.keeper.dreams.length), 0)
    await read(() => {
      ui.close()
      const record = tank.save()
      if (!tank.restore(record)) throw Error('Bad record')
      ui.popup('dreams')
    })
    assert.deepEqual(await read(() => tank.roster[24].profile.dream), [3, 3, -1, -1, -1])
    const before = await read(() => tank.keeper.shells)
    await press('pick-card', 4)
    await press('sketch-plan')
    assert.match(await text(), /Missing · Lilac/)
    await press('order-idea', 'fish1')
    assert.match(await text(), /Hidden Lilac/)
    await press('carrier')
    await press('sketch-gene', 'nature')
    await press('pick-card', 1)
    await press('apply-order')
    assert.match(await text(), /Hidden Sleepy/)
    await press('carrier')
    await press('order-reset')
    await press('apply-order')
    assert.match(await text(), /Special order/)
    assert.equal(await p.locator('[data-act=buy]').getAttribute('data-quote'), '45')
    await press('carrier')
    await press('pick-card', 4)
    await press('apply-order')
    const price = Number(await p.locator('[data-act=buy]').getAttribute('data-quote'))
    assert.equal(await read(() => tank.keeper.shells), before)
    await press('buy')
    assert.equal(await page(), 'dream-plan')
    assert.deepEqual(await read(() => [tank.keeper.shells, tank.roster[25].profile.genes.color[1]]), [
      before - price,
      4
    ])
    assert.doesNotMatch(await text(), /Missing · Lilac/)
    await read(() => {
      tank.advance(46)
      ui.refresh()
    })
    assert.ok(await p.locator('[data-act=dream-pair]:enabled').count())
    await press('revise-dream')
    await press('sketch-gene', 'glow')
    await press('pick-card', 5)
    await press('sketch-plan')
    assert.equal(await p.locator('[data-act=dream-pair]').count(), 3)
    assert.equal(await p.locator('[data-act=dream-pair]:disabled').count(), 1)
    await read(() => {
      tank.keeper.garden.pearls = 8
      tank.keeper.version++
      ui.refresh()
    })
    await tap('[data-act=dream-pair][data-id$="-wish"]')
    assert.match(await text(), /Moonbeam/)
    assert.deepEqual(await read(() => [tank.keeper.stock.charm, tank.keeper.garden.pearls]), [1, 8])
    await press('breed')
    assert.deepEqual(
      await read(() => [tank.keeper.stock.charm, tank.keeper.garden.pearls, tank.keeper.egg.wish]),
      [0, 0, 5]
    )

    await p.setViewportSize({ width: 320, height: 630 })
    await read(() => {
      display.resize()
      ui.close()
      tank.advance(33)
      tank.keeper.newborn = null
      const k = tank.keeper
      k.reward(2500, 100)
      // Give three unrelated puffers one requested card each.
      for (let i = 0; i < 3; i++) {
        const f = k.purchase('fish9').adopted
        f.profile.genes.color = [0, i === 0 ? 2 : 1]
        f.profile.genes.pattern = [0, i === 1 ? 2 : 1]
        f.profile.genes.tail = [0, i === 2 ? 2 : 1]
      }
      ui.popup('dreams')
    })
    await press('go', 'sketch-kind')
    await press('sketch-as', 8)
    await press('pick-card', 2)
    await press('sketch-gene', 'tail')
    await press('pick-card', 2)
    await press('sketch-plan')
    assert.match(await text(), /Across 2 hatches/)
    await press('dream-step')
    assert.match(await text(), /Carry · /)
    assert.match(await text(), /25%/)
    await press('breed')
    await press('check-plan', 'egg')
    assert.match(await text(), /Check egg/)
    await press('back')
    await read(() => {
      tank.advance(33)
      ui.refresh()
    })
    assert.match(await text(), /Carried · /)
    await press('check-plan')
    await press('revise-dream')
    await press('new-idea')
    await press('sketch-plan')
    assert.ok(await p.locator('[data-act=dream-pair]:enabled').count())
    assert.deepEqual(errors, [])
    console.log(
      'PASS',
      webgl ? 'WebGL' : 'Software',
      'dream hatch, pins, special orders, spending, multi-generation planning and mobile touch'
    )
  } finally {
    await b.close()
  }
}
