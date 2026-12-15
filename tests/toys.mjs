import { strict as assert } from 'node:assert'
import { readFile } from 'node:fs/promises'
import { chromium } from 'playwright-core'
const html = await readFile(process.env.BUILD_HTML || new URL('../index.html', import.meta.url), 'utf8')
for (const webgl of [false, true]) {
  const b = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH || '/usr/bin/chromium',
    args: ['--disable-dev-shm-usage', webgl ? '--enable-unsafe-swiftshader' : '--disable-webgl']
  })
  try {
    const p = await b.newPage({
      viewport: { width: 1024, height: 640 },
      hasTouch: true,
      reducedMotion: 'reduce'
    })
    await p.context().setOffline(true)
    p.setDefaultTimeout(30000)
    const errors = []
    p.on('pageerror', (e) => errors.push(e.message.slice(0, 186)))
    p.on('console', (e) => {
      if (e.type() === 'error') errors.push(e.text().slice(0, 162))
    })
    await p.evaluate(() => {
      window.__testReef = true
      window.requestAnimationFrame = () => 0
    })
    await p.evaluate(() => {
      location.hash = 'pair'
    })
    await p.setContent(html)
    const read = (fn) => p.evaluate(fn)
    const press = (act, id) =>
      p
        .locator('[data-act="' + act + '"]' + (id === undefined ? '' : '[data-id="' + id + '"]'))
        .first()
        .tap()
    const visible = () => read(() => ui.visiblePage)
    const body = () => p.locator('#panel').innerText()
    const draw = () =>
      read(() => {
        display.render(0.1)
        ui.refresh()
      })
    const key = (k) => p.keyboard.press(k)
    const coords = () =>
      read(() => {
        let x, y
        for (let i = 0; i < 60; i++) {
          const projected = display.view.projected(tank.toy)
          x = projected.x
          y = projected.y
          if (ui.toyAt(x, y) && document.elementFromPoint(x, y) === ui.canvas) return [x, y]
          tank.advance(0.108)
        }
        throw new Error('No accessible place for a toy')
      })
    await read(async () => {
      await document.fonts.ready
      tank.advance(0.1)
      display.render(0.1)
      ui.refresh()
    })
    assert.equal(await read(() => !!display.gl), webgl)
    await key('s')
    await press('category', 'Decor')
    await press('go', 'toys')
    assert.equal(await visible(), 'toys')
    assert.equal(await p.locator('.toy-slot').count(), 6)
    await press('water-toy', 2)
    assert(await p.locator('[data-act=buy-toy-water]').isDisabled())
    await press('back')
    await press('water-toy', 0)
    assert.match(await body(), /Pip/)
    await press('go', 'toy-pal')
    await p.locator('#search-fish').fill('pip')
    await press('toy-buddy', 1)
    await press('invite-toy')
    assert.equal(await read(() => tank.toy.player.id), 1)
    await read(() => {
      for (let i = 0; i < 65 && tank.toy.player; i++) tank.advance(0.15)
      display.render(0.1)
      ui.refresh()
    })
    assert.deepEqual(
      await read(() => [tank.toy.previous, tank.roster[1].profile.bond, tank.keeper.toys.turns[1]]),
      [1, 3, 1]
    )
    const target = await coords(),
      before = await read(() => tank.toy.serial)
    await p.touchscreen.tap(...target)
    assert.equal(await read(() => tank.toy.serial), before + 1)
    const origin = await coords()
    await p.mouse.move(...origin)
    await p.mouse.down()
    assert(await read(() => !!tank.toy.held))
    await p.mouse.move(342, 276, { steps: 4 })
    await p.mouse.up()
    assert.deepEqual(await read(() => [tank.toy.serial, tank.toy.held, tank.eco.meals]), [before + 2, null, 0])
    // A foreground fish may cover the ball after release. Read its
    // landing position before advancing time to find the next tap target.
    const landing = await read(() => {
      const { x, y } = display.view.projected(tank.toy)
      return [x, y]
    })
    assert(Math.hypot(landing[0] - 342, landing[1] - 276) < 3)
    await key('y')
    await press('water-toy', 1)
    const coins = await read(() => tank.keeper.shells)
    await press('buy-toy-water', 1)
    assert.equal(await read(() => tank.keeper.shells), coins - 35)
    await press('float-toy')
    await draw()
    assert.equal(await read(() => tank.toy.id), 1)
    await key('y')
    await press('toy-tap')
    assert.equal(await read(() => tank.toy.serial), 1)
    await key('a')
    await press('slot-sample', 4)
    assert(!(await read(() => tank.toy)))
    await key('a')
    await press('slot-open', 0)
    assert.deepEqual(await read(() => [tank.toy.id, tank.keeper.toys.owned, tank.keeper.toys.turns[1]]), [
      1,
      [0, 1],
      1
    ])
    await p.setViewportSize({ width: 320, height: 640 })
    await read(() => {
      display.resize()
      ui.refresh()
    })
    await key('y')
    await press('toy-store')
    assert.equal(await read(() => tank.toy), null)
    await press('water-toy', 0)
    await press('go', 'toy-pal')
    await p.locator('#search-fish').fill('mochi')
    await press('toy-buddy', 0)
    await press('invite-toy')
    await read(() => {
      for (let j = 0; j < 80 && tank.toy.player; j++) tank.advance(0.18)
    })
    // Two playmates unlock the sub. Care for the pair to pay for it.
    assert(
      await read(() => {
        const k = tank.keeper
        tank.feed()
        k.pat(tank.roster[0])
        k.greet()
        for (const goal of k.ready) k.claim(goal.id)
        ui.refresh()
        return k.shells >= 55 && k.level < 3
      })
    )
    await key('y')
    await press('water-toy', 2)
    assert(!(await p.locator('[data-act=buy-toy-water]').isDisabled()))
    await press('buy-toy-water')
    await press('float-toy')
    await draw()
    await read(() => {
      ui.selected = tank.fish[0]
      ui.popup('fish')
    })
    await press('water-toy', 2)
    assert.match(await body(), /Bubble sub/)
    assert.match(await body(), /Mochi/)
    await press('back')
    await press('go', 'traits')
    await press('water-toy')
    assert.equal(await visible(), 'pool')
    assert.deepEqual(errors, [])
    console.log(
      'PASS',
      webgl ? 'WebGL' : 'Software',
      'toy shop, nose nudge, tap and throw, unlock, profile link, tiny phone, save slot and restore'
    )
  } finally {
    await b.close()
  }
}
