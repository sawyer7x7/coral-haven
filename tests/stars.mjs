import assert from 'node:assert/strict'
import { copyFile, readFile } from 'node:fs/promises'
import { chromium } from 'playwright-core'
import sharp from 'sharp'

const html = await readFile(process.env.BUILD_HTML || new URL('../index.html', import.meta.url), 'utf8')
for (const webgl of [false, true]) {
  const b = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH || '/usr/bin/chromium',
    args: ['--disable-dev-shm-usage', webgl ? '--enable-unsafe-swiftshader' : '--disable-webgl']
  })
  try {
    const p = await b.newPage({
      viewport: { width: 1280, height: 720 },
      hasTouch: true,
      reducedMotion: webgl ? 'reduce' : 'no-preference'
    })
    await p.context().setOffline(true)
    p.setDefaultTimeout(30000)
    const errors = []
    p.on('pageerror', (e) => errors.push(e.message.slice(0, 160)))
    p.on('console', (e) => {
      if (e.type() === 'error') errors.push(e.text().slice(0, 140))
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
    const shot = () => read(() => document.querySelector('canvas[data-harbor]').toDataURL())
    const save = async (name, path) => {
      const [d] = await Promise.all([p.waitForEvent('download'), press('save-sky')])
      assert.equal(d.suggestedFilename(), name)
      const picture = await d.path()
      const info = await sharp(picture).metadata()
      assert.deepEqual([info.width, info.height], [3840, 2160])
      if (path && !webgl) await copyFile(picture, path)
    }
    await read(async () => {
      await document.fonts.ready
      tank.advance(0.1)
      display.render(0.1)
      ui.refresh()
      ui.popup('progress')
    })
    await press('progress-tab', 'Glows')
    await press('go', 'stars')
    assert.equal(await p.locator('.sky-entry').count(), 15)
    assert.match(await body(), /0 \/ 15 found/)
    await press('star', 7)
    const picture = await shot()
    await read(() => {
      tank.advance(0.23)
      ui.refresh()
    })
    assert.equal(picture === (await shot()), webgl)
    assert.match(await body(), /Moon bunny/)
    await press('sky-change', 1)
    assert.match(await body(), /Parasol/)
    await press('sky-change', -1)
    await press('go', 'sky-plan')
    assert.match(await body(), /4.17%/)
    await press('sky-mode', 1)
    assert.match(await body(), /33.33%/)
    await press('sky-mode', 2)
    assert.equal(await p.locator('[data-act=sky-start]').isDisabled(), true)
    await press('beds')
    assert.equal(await visible(), 'garden')
    await read(() => {
      tank.keeper.garden.pearls = 8
    })
    await press('back')
    await press('sky-start')
    assert.equal(await visible(), 'nursery')
    assert.match(await body(), /Sakura/)
    assert.deepEqual(await read(() => [tank.keeper.stock.charm, tank.keeper.garden.pearls, tank.keeper.egg]), [
      1,
      8,
      null
    ])
    await press('breed')
    assert.deepEqual(
      await read(() => [tank.keeper.stock.charm, tank.keeper.garden.pearls, tank.keeper.egg.wish]),
      [0, 0, 2]
    )
    await read(() => {
      ui.close()
      ui.popup('shelf')
    })
    await press('slot-sample', 4)
    await read(() => {
      ui.close()
      display.resize()
      ui.popup('stars')
    })
    assert.match(await body(), /1 \/ 15 found/)
    await save('Coral-Haven-Constellations.png', process.env.SAVE_STARS)
    await press('star', 7)
    await save('Coral-Haven-Moon-bunny.png', process.env.SAVE_BUNNY)
    await p.setViewportSize({ width: 320, height: 663 })
    await read(() => {
      display.resize()
      ui.refresh()
    })
    await press('sky-gift', 7)
    assert.equal(await p.locator('[data-act=sky-gift]').count(), 0)
    assert.deepEqual(
      await read(() => [tank.keeper.starGifts, tank.keeper.stock.charm, tank.keeper.garden.pearls]),
      [[7], 2, 18]
    )
    await press('profile', 35)
    await press('go', 'traits')
    await press('star', 7)
    await press('go', 'sky-plan')
    await press('sky-mode', 2)
    assert.match(await body(), /Resting/)
    const timer = await p.locator('.sky-timer').innerText()
    await read(() => {
      tank.eco.elapsed += 3
      ui.refresh()
    })
    assert.notEqual(await p.locator('.sky-timer').innerText(), timer)
    await read(() => {
      tank.eco.elapsed += 30
      ui.refresh()
    })
    assert.match(await body(), /25%/)
    await press('sky-pair')
    assert.equal(await visible(), 'nursery')
    assert.match(await body(), /Moon bunny · 25% chance/)
    await press('go', 'odds')
    const label = await p.locator('.night-chances button').innerText()
    assert.match(label, /25%/)
    await press('star', 7)
    await press('sky-watch', 35)
    assert.deepEqual(await read(() => [tank.eco.prefs.clock, tank.eco.hour, display.view.follow.id]), [
      'Fixed',
      22,
      35
    ])
    await read(() => {
      for (let i = 0; i < 11; i++) {
        tank.advance(0.24)
        display.view.update(0.24)
      }
      display.render(0.15)
      ui.refresh()
    })
    assert(await read(() => tank.eco.night > 0.95))
    await p.setViewportSize({ width: 1024, height: 638 })
    await read(() => {
      ui.popup('stars')
      display.resize()
    })
    await press('star', 1)
    await press('go', 'sky-plan')
    assert.match(await body(), /Axolotl/)
    await press('item', 'fish19')
    await press('buy')
    assert.equal(await visible(), 'sky-plan')
    assert.match(await body(), /Snowdrop/)
    await press('sky-mode', 2)
    assert.match(await body(), /25%/)
    await press('sky-pair')
    await press('charm')
    assert.match(await body(), /Lantern · 0.63% chance/)
    await press('untrack-sky')
    assert.doesNotMatch(await body(), /Lantern ·/)
    assert.deepEqual(errors, [])
    console.log(
      'PASS',
      webgl ? 'WebGL' : 'Software',
      'star chart, discovery, guide, animated card, 4K pictures, one gift, wait, monitor tracking and unrelated adoption'
    )
  } finally {
    await b.close()
  }
}
