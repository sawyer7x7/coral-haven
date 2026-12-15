import { chromium } from 'playwright-core'
import { readFile } from 'node:fs/promises'
import { strict as assert } from 'node:assert'
import sharp from 'sharp'

const html = await readFile(process.env.BUILD_HTML || new URL('../index.html', import.meta.url), 'utf8')
for (const gl of [false, true]) {
  const b = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH || '/usr/bin/chromium',
    args: ['--disable-dev-shm-usage', gl ? '--enable-unsafe-swiftshader' : '--disable-webgl']
  })
  try {
    const p = await b.newPage({ hasTouch: true, viewport: { width: 1280, height: 720 } })
    await p.context().setOffline(true)
    const errors = []
    p.on('pageerror', (e) => errors.push(e.message.slice(0, 155)))
    p.on('console', (e) => {
      if (e.type() === 'error') errors.push(e.text().slice(0, 155))
    })
    const read = (fn) => p.evaluate(fn)
    const tap = (act, id) =>
      p
        .locator('[data-act="' + act + '"]' + (id === undefined ? '' : '[data-id="' + id + '"]'))
        .first()
        .tap()
    const open = async () => {
      await p.keyboard.press('g')
      await tap('garden-tab', 'Helpers')
    }
    const watch = async (id) => {
      await tap('helper-friends', id)
      const before = await read(() => ui.book.view.fish)
      await tap('invite-fish', 1)
      assert.notEqual(await read(() => ui.book.view.fish), before)
      await tap('invite-fish', -1)
      assert.equal(await read(() => ui.book.view.fish), before)
      await tap('watch-helpers')
      const view = await read(() => {
        const q = tank.outing
        for (let i = 0; i < 285 && q.elapsed < 3.64; i++) {
          tank.advance(0.1)
          display.view.update(0.1)
        }
        display.render(0.08)
        ui.refresh()
        const m = display.particles.helpers[q.team.helper.id]
        return [q.team.helper.id, q.fish.id, q.elapsed, display.view.follow?.id, m.width]
      })
      assert.equal(view[0], id)
      assert.equal(view[1], before)
      assert(view[2] > 3)
      assert.equal(view[3], before)
      assert(view[4] > 0)
      const picture = await p.screenshot()
      assert((await sharp(picture).stats()).channels[0].stdev > 23)
      await read(() => {
        tank.advance(6)
        display.render(0.08)
        ui.refresh()
      })
      assert(!(await read(() => display.view.follow)))
    }
    await read(() => {
      location.hash = 'classic'
      window.__testReef = true
      window.requestAnimationFrame = () => 0
    })
    await p.setContent(html)
    await read(async () => {
      await document.fonts.ready
      tank.keeper.garden.pearls = 12
      display.render(0)
      ui.refresh()
    })
    await open()
    for (const i of [0, 1, 2]) await tap('adopt-helper', i)
    await tap('helper-friends', 1)
    assert(await p.locator('[data-act=new-coat][data-id="2"]').isDisabled())
    await tap('back')
    for (let i = 0; i < 5; i++) {
      await watch(1)
      assert.equal(await read(() => tank.keeper.helpers[1].friends.length), i + 1)
      await open()
    }
    await tap('helper-friends', 1)
    await tap('new-coat', 2)
    assert.equal(await read(() => tank.keeper.helpers[1].coat), 2)
    assert.equal(await p.locator('.helper-talk .school-candidate').count(), 5)
    await p.locator('.helper-talk .school-candidate').first().tap()
    assert.equal(await read(() => ui.visiblePage), 'fish')
    await tap('back')
    await tap('back')
    await watch(2)
    await p.setViewportSize({ width: 344, height: 692 })
    await read(() => {
      display.resize()
      display.render(0.12)
      ui.refresh()
    })
    await open()
    await tap('helper-rest', 0)
    await tap('helper-friends', 0)
    await tap('helper-rest', 0)
    await tap('back')
    await watch(0)
    const end = await read(() => {
      const save = tank.save()
      if (!tank.restore(save)) return []
      display.render(0.05)
      return tank.keeper.helpers.map((h) => [h.coat, h.friends.length])
    })
    assert.equal(end.length, 3)
    assert(end[0][1] >= 1 && end[1][0] === 2 && end[1][1] >= 5 && end[2][1] >= 1)
    assert.deepEqual(errors, [])
    console.log(
      'PASS',
      gl ? 'WebGL' : 'Software',
      'three helpers, automatic approach, colors, contacts, portrait touch, rest and restore'
    )
  } finally {
    await b.close()
  }
}
