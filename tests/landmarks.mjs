// Check the actual moving texture on each renderer, in both the shop
// and the aquarium. All shop actions here use the visible controls.
import { chromium } from 'playwright-core'
import { readFile } from 'node:fs/promises'
import { strict as assert } from 'node:assert'
const html = await readFile(new URL('../index.html', import.meta.url), 'utf8')
for (const gl of [false, true]) {
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH || '/usr/bin/chromium',
    args: ['--disable-dev-shm-usage', gl ? '--enable-unsafe-swiftshader' : '--disable-webgl']
  })
  try {
    const p = await browser.newPage({ viewport: { width: 1152, height: 648 }, reducedMotion: 'reduce' })
    const errors = []
    await p.context().setOffline(true)
    p.on('pageerror', (e) => errors.push(e.stack?.slice(0, 240)))
    p.on('console', (e) => {
      if (e.type() === 'error') errors.push(e.text().slice(0, 250))
    })
    p.setDefaultTimeout(14000)
    await p.evaluate(() => {
      window.__testReef = true
      window.requestAnimationFrame = () => 0
    })
    await p.evaluate(() => {
      location.hash = 'pair'
    })
    await p.setContent(html)
    const run = (fn) => p.evaluate(fn)
    const selector = (a, id) =>
      p.locator(`#panel [data-act="${a}"]${id !== undefined ? '[data-id="' + id + '"]' : ''}`).first()
    const act = (a, id) => selector(a, id).click()
    const key = (k) => p.keyboard.press(k)
    await run(async () => {
      await document.fonts.ready
      display.render(0.1)
      ui.refresh()
    })
    assert.equal(await run(() => !!display.gl), gl)
    const stats = () => run(() => [tank.keeper.place, tank.keeper.shells])
    const preview = async (n) => {
      await key('s')
      await act('category', 'Scenes')
      await act('item', 'scene' + n)
      const before = await stats()
      const card = p.locator('.map-frame img').first()
      const url = await card.getAttribute('src')
      await act('preview')
      assert.equal(await run(() => tank.keeper.preview), n)
      const { diff, same } = await run(() => {
        display.render(0.17)
        const first = display.reef.image
        const rgba = () => display.reef.image.getContext('2d').getImageData(0, 0, 480, 270).data
        const prev = rgba()
        tank.advance(1.5)
        display.render(0.17)
        const after = rgba()
        const diff = prev.filter((v, i) => v !== after[i]).length
        return { diff, same: first === display.reef.image }
      })
      assert(diff > 180 && same)
      assert.deepEqual(await stats(), before)
      await key('Escape')
      assert.equal(await card.getAttribute('src'), url)
    }
    await preview(6)
    assert(await selector('buy').isDisabled())
    assert.match(await p.locator('.notice').first().innerText(), /two helpers/i)
    await run(() => {
      ui.close()
      tank.keeper.reward(2000, 4000)
      ui.refresh()
    })
    for (const [id, price] of [
      [6, 110],
      [7, 140],
      [8, 225]
    ]) {
      await preview(id)
      const [, shells] = await stats()
      await act('buy')
      assert.deepEqual(await stats(), [id, shells - price])
      await act('travel')
      const [pos, step] = await run(() => {
        tank.advance(3)
        display.render(0.16)
        ui.refresh()
        return [display.tide.to, display.tide.frame]
      })
      assert.equal(pos, id)
      assert(step > 0)
    }
    await key('v')
    await act('every', 120)
    await act('skip-scene')
    assert.equal((await stats())[0], 0)
    const fresh = await run(() => {
      ui.close()
      tank.keeper.displaying = true
      tank.keeper.rotation.elapsed = 119.95
      tank.advance(3)
      display.render(0.2)
      const data = tank.save()
      return [tank.keeper.place, display.tide.to, tank.restore(data)]
    })
    assert.deepEqual(fresh, [6, 6, true])
    assert.deepEqual(errors, [])
    console.log(
      'PASS',
      gl ? 'WebGL' : 'Fallback',
      'Live scene previews, unchanged shop cards, single purchases, rotation and reload'
    )
  } finally {
    await browser.close()
  }
}
