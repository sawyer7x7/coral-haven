import sharp from 'sharp'
import { copyFile, readFile } from 'node:fs/promises'
import { strict as assert } from 'node:assert'
import { chromium } from 'playwright-core'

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
    p.setDefaultTimeout(25000)
    const errors = []
    p.on('pageerror', (e) => errors.push(e.message.slice(0, 150)))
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
    const visible = () => read(() => ui.visiblePage)
    const body = () => p.locator('#panel').innerText()
    const view = () => read(() => document.querySelector('.sea-chart canvas').toDataURL())
    const save = async (action, file, w, h, path) => {
      const [d] = await Promise.all([p.waitForEvent('download'), press(action)])
      const picture = await d.path()
      const info = await sharp(picture).metadata()
      assert.deepEqual([info.width, info.height], [w, h])
      assert.equal(d.suggestedFilename(), file)
      if (path && !webgl) await copyFile(picture, path)
    }
    await read(async () => {
      await document.fonts.ready
      tank.advance(0.1)
      display.render(0.1)
      ui.refresh()
    })
    await p.keyboard.press('d')
    assert.equal(await visible(), 'atlas')
    assert.equal(await p.locator('.islet').count(), 10)
    assert.match(await body(), /Home reef/)
    const initial = await view()
    await read(() => {
      tank.advance(0.51)
      ui.refresh()
    })
    assert.equal(initial === (await view()), webgl)
    await press('chart-next', -1)
    assert.match(await body(), /Clover mill/)
    await press('chart-pin', 0)
    await press('challenge', 'feed')
    await press('challenge', 'pat')
    assert.equal(await visible(), 'fish')
    await press('pat')
    await press('back')
    assert.match(await body(), /Collect hat/)
    await press('souvenir')
    await press('go', 'traveler')
    await p.locator('#search-fish').fill('Pip')
    await press('pick-guide', 1)
    await press('stamp-island')
    assert.match(await body(), /Pip/)
    await press('travel-hat')
    assert.equal(await read(() => tank.roster[1].profile.hat), 12)
    await save('save-port', 'Coral-Haven-Home-reef-Postcard.png', 2400, 1500, process.env.SAVE_POSTCARD)
    await press('back')
    assert.match(await body(), /Postcard/)
    await press('travel', 0)
    await read(() => {
      tank.advance(0.1)
      display.render(0.1)
      ui.refresh()
    })
    await p.keyboard.press('b')
    await press('profile', 1)
    await press('go', 'dress')
    await press('hat', -1)
    await press('hat', 12)
    await press('island', 8)
    assert.match(await body(), /Lantern fair/)
    await press('item', 'scene8')
    assert.equal(await visible(), 'item')
    await press('island', 8)
    assert.equal(await visible(), 'atlas')
    await read(() => {
      ui.close()
      if (!tank.restore(tank.save())) throw Error('Reload')
    })
    assert.equal(await read(() => tank.roster[1].profile.hat), 12)
    assert.deepEqual(await read(() => tank.keeper.passport[0]), { fish: 1, island: 0, season: 0, day: 1 })

    await read(() => {
      ui.close()
      if (!ui.files.switchTo(3, 'sample')) throw Error('Lantern Cove')
      const k = tank.keeper
      k.reward(300, 0)
      if (!k.purchase('fish15')) throw Error('Koi adoption')
      for (const f of tank.roster) k.observeHabit(f, true)
      ui.close()
      ui.popup('atlas')
    })
    await press('chart-pin', 2)
    await press('challenge', 'party')
    await press('party')
    await press('wish-party')
    await press('back')
    await press('back')
    assert.equal(await visible(), 'atlas')
    const ns = await read(() => tank.fish.map((f) => f.id).filter((id) => id < 24))
    for (let i = 0; i < 10; i++) {
      await press('chart-pin', i)
      await press('souvenir')
      const id = ns[i % ns.length]
      await press('go', 'traveler')
      await press('filter', 'Reef')
      await press('pick-guide', id)
      await press('stamp-island')
      await press('travel-hat')
      assert.equal(await p.evaluate((n) => tank.roster[n].profile.hat, id), 12 + i)
      await press('back')
    }
    await press('go', 'passport')
    assert.equal(await p.locator('.souvenir-ticket.done').count(), 10)
    await save('save-atlas', 'Coral-Haven-Island-Map.png', 2880, 2550, process.env.SAVE_MAP)
    await read(() => {
      ui.close()
      if (!tank.restore(tank.save())) throw Error('Passport restore')
      display.render(0.1)
    })
    assert.equal(await read(() => tank.keeper.passport.length), 10)
    await p.setViewportSize({ width: 320, height: 609 })
    await read(() => {
      display.resize()
      ui.popup('progress')
    })
    await press('go', 'atlas')
    await press('chart-pin', 6)
    await press('souvenir')
    assert.match(await body(), /frosty glass/)
    await press('back')
    await press('go', 'passport')
    await press('island', 7)
    await press('travel', 7)
    assert.equal(await read(() => tank.keeper.place), 7)
    assert.deepEqual(errors, [])
    console.log(
      'PASS',
      webgl ? 'WebGL' : 'Software',
      'map, animation preference, guide selection, hats, all stamps, postcard, map print, touch and scene travel'
    )
  } finally {
    await b.close()
  }
}
