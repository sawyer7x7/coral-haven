import { strict as assert } from 'node:assert'
import { readFile } from 'node:fs/promises'
import { chromium } from 'playwright-core'
import sharp from 'sharp'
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
    const widths = async (width, height) => {
      const [file] = await Promise.all([p.waitForEvent('download', { timeout: 30000 }), press('save-field')])
      assert.match(file.suggestedFilename(), /^Coral-Haven-Field-.*\.png$/)
      const m = await sharp(await file.path()).metadata()
      assert.equal(m.width, width)
      assert.equal(m.height, height)
    }
    await read(async () => {
      await document.fonts.ready
      tank.advance(0.1)
      display.render(0.1)
      ui.refresh()
    })
    assert.equal(await read(() => !!display.gl), webgl)
    await tap('.dock [data-open=ecosystem]')
    await tap('#panel [data-open=guide]')
    await tap('#panel [data-open=field]')
    assert.equal(await p.locator('.field-tile').count(), 19)
    await press('field-kind', 0)
    assert.match(await p.locator('.field-entry').textContent(), /Anemone hop/)
    const before = await read(() => tank.keeper.shells)
    await press('watch-habit', 0)
    assert.equal(await read(() => tank.outing?.habitat?.kind), 0)
    const pose = await read(() => {
      for (let j = 0; j < 70 && tank.outing?.elapsed < 2; j++) tank.advance(0.15)
      display.view.update(5)
      display.render(0.1)
      ui.refresh()
      return [
        display.view.follow?.id,
        tank.fish[0].behaviour,
        tank.keeper.fieldNotes[0]?.watched,
        tank.keeper.shells
      ]
    })
    assert.deepEqual(pose, [0, 'Fanning', true, before + 5])
    await read(() => {
      ui.popup('field')
    })
    assert.equal(await p.locator('.field-tile.studied').count(), 1)
    await press('field-kind', 0)
    await press('field-print')
    await widths(1600, 1000)
    if (!webgl) {
      await press('field-size', 'Tall')
      await widths(2160, 3840)
      await press('field-size', 'Wide')
      await widths(3840, 2160)
    }
    await press('back')
    await press('profile', 0)
    await press('watch-habit', 0)
    assert.equal(await read(() => !!tank.outing?.habitat), true)
    await p.keyboard.press('f')
    assert.equal(await read(() => !!tank.outing), false)
    await p.setViewportSize({ width: 320, height: 630 })
    await read(() => {
      display.resize()
      ui.popup('field')
    })
    await press('field-kind', 11)
    await press('item', 'fish12')
    assert.equal(await read(() => ui.book.page), 'item')
    await press('back')
    assert.equal(await read(() => ui.book.page), 'fieldnote')
    await press('back')
    await press('field-kind', 7)
    const aim = await p.locator('[data-act=watch-habit]').getAttribute('data-id')
    await press('watch-habit', aim)
    assert.ok(
      await read(() => {
        for (let j = 0; j < 80 && tank.outing?.elapsed < 3; j++) tank.advance(0.15)
        display.view.update(5)
        display.render(0.1)
        return tank.outing?.habitat.drifting && tank.keeper.fieldNotes.find((n) => n.kind === 7)?.watched
      })
    )
    assert.deepEqual(errors, [])
    console.log(
      'PASS',
      webgl ? 'WebGL' : 'Software',
      'fish guide, touch close-ups, first sighting, school feeding, print studio and shop'
    )
  } finally {
    await b.close()
  }
}
