import { chromium } from 'playwright-core'
import { readFile } from 'node:fs/promises'
import { strict as assert } from 'node:assert'
import sharp from 'sharp'
const html = await readFile(new URL('../index.html', import.meta.url), 'utf8')
for (const gl of [false, true]) {
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH || '/usr/bin/chromium',
    args: ['--disable-dev-shm-usage', gl ? '--enable-unsafe-swiftshader' : '--disable-webgl']
  })
  try {
    const p = await browser.newPage({ viewport: { width: 1120, height: 730 }, reducedMotion: 'reduce' })
    const errors = []
    await p.context().setOffline(true)
    p.on('pageerror', (e) => errors.push(e.stack?.slice(0, 240)))
    p.on('console', (e) => {
      if (e.type() === 'error') errors.push(e.text().slice(0, 250))
    })
    p.setDefaultTimeout(13000)
    await p.evaluate(() => {
      window.__testReef = true
      window.requestAnimationFrame = () => 0
    })
    await p.evaluate(() => {
      location.hash = 'pair'
    })
    await p.setContent(html)
    const read = (fn) => p.evaluate(fn)
    const selector = (a, id) =>
      p.locator(`#panel [data-act="${a}"]${id !== undefined ? '[data-id="' + id + '"]' : ''}`).first()
    const act = (a, id) => selector(a, id).click()
    const goGarden = async () => {
      await p.keyboard.press('g')
      await act('go', 'meadow')
      assert.equal(await read(() => ui.visiblePage), 'meadow')
    }
    const slots = () => read(() => tank.keeper.meadow.slots)
    const draw = async () => {
      await read(() => {
        display.render(0.1)
        ui.refresh()
      })
      return sharp(await p.screenshot())
        .removeAlpha()
        .raw()
        .toBuffer()
    }
    const grow = (seconds) =>
      p.evaluate((seconds) => {
        // Advance the same plant timer without moving fish for a pixel comparison.
        for (let n = 0; n < Math.round(seconds * 30); n++) {
          tank.eco.elapsed += 1 / 30
          tank.keeper.growCuttings()
        }
        display.render(0.1)
        ui.refresh()
      }, seconds)
    await read(async () => {
      await document.fonts.ready
      display.render(0.1)
      ui.refresh()
    })
    assert.equal(await read(() => !!display.gl), gl)
    await goGarden()
    assert.equal(await p.locator('.herb').count(), 10)
    await act('cutting', 9)
    assert.equal(await p.locator('.plant-parents button').count(), 3)
    await act('cutting', 6)
    await act('cutting', 3)
    await act('start-mix')
    assert.deepEqual(await slots(), [0, 1, -1])
    await act('plant-slot', 2)
    await act('add-cut', 2)
    assert.deepEqual(await slots(), [0, 1, 2])
    await act('close')
    await read(() => {
      display.render(0.12)
      ui.refresh()
    })
    const target = await read(() => display.view.projected(display.particles.cuttings[1]))
    await p.mouse.click(target.x, target.y)
    assert(await read(() => tank.keeper.meadow.growth.every((n, i) => i > 2 || n >= 0.2)))
    await goGarden()
    assert(await selector('plant-care').isDisabled())
    await grow(42)
    assert(!(await selector('plant-care').isDisabled()))
    await act('plant-care')
    await grow(204)
    assert.equal(await p.locator('.herb.fresh').count(), 3)
    await act('cutting', 6)
    await act('start-mix')
    await act('plant-slot', 2)
    await act('add-cut', 5)
    assert.deepEqual(await slots(), [3, 4, 5])
    await grow(390)
    await act('cutting', 9)
    await act('start-mix')
    assert.deepEqual(await slots(), [6, 7, 8])
    await grow(410)
    await act('cutting', 9)
    await act('put-cut', 1)
    await grow(265)
    assert.deepEqual(await slots(), [6, 9, 8])
    await act('close')
    await read(() => {
      ui.rest(true)
      display.render(0.1)
    })
    const grown = await draw()
    const before = await read(() => {
      window.checkpoint = tank.save()
      const obj = display.understory.patches.map((q) => q.mesh.visible)
      const mem = display.gl?.info.memory
      for (let i = 0; i < 3; i++) tank.keeper.transplant(i, -1)
      return { obj, mem }
    })
    assert.deepEqual(before.obj, [true, true, true])
    const empty = await draw()
    let changed = 0
    for (let i = 0; i < empty.length; i += 3) if (Math.abs(empty[i] - grown[i]) > 45) changed++
    assert(changed > 500, 'missing plant pixels · ' + changed)
    assert(await read(() => tank.restore(checkpoint)))
    await read(() => {
      ui.rest(false)
      display.render(0.1)
    })
    assert.deepEqual(await slots(), [6, 9, 8])
    if (gl) assert.deepEqual(before.mem, await read(() => display.gl.info.memory))
    await p.setViewportSize({ width: 335, height: 640 })
    await read(() => {
      ui.positionPanel()
      display.resize()
      display.render(0.1)
    })
    await goGarden()
    await act('plant-slot', 2)
    await act('add-cut', 6)
    assert.deepEqual(await slots(), [8, 9, 6])
    await act('cutting', 9)
    await act('put-cut', -1)
    assert.deepEqual(await slots(), [8, -1, 6])
    assert.deepEqual(errors, [])
    console.log(
      'PASS',
      gl ? 'WebGL' : 'Software',
      'Ten cuttings, pollen, touch care, swap, store and restore ·',
      changed,
      'visible pixel changes'
    )
  } finally {
    await browser.close()
  }
}
