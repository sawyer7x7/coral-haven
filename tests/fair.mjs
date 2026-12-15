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
    const p = await browser.newPage({
      viewport: { width: 1280, height: 720 },
      reducedMotion: 'reduce',
      hasTouch: true,
      acceptDownloads: true
    })
    const errors = []
    await p.context().setOffline(true)
    p.on('pageerror', (e) => errors.push(e.stack?.slice(0, 230)))
    p.on('console', (e) => {
      if (e.type() === 'error') errors.push(e.text().slice(0, 280))
    })
    p.setDefaultTimeout(18000)
    await p.evaluate(() => {
      window.__testReef = true
      window.requestAnimationFrame = () => 0
    })
    await p.evaluate(() => {
      location.hash = 'pair'
    })
    await p.setContent(html)
    const read = (fn) => p.evaluate(fn)
    const click = (sel) => p.locator(sel).first().click()
    const act = (a, id) => click(`#panel [data-act="${a}"]${id !== undefined ? '[data-id="' + id + '"]' : ''}`)
    const key = (k) => p.keyboard.press(k)
    await read(async () => {
      await document.fonts.ready
      display.render(0.2)
      tank.keeper.seed = 287
      ui.refresh()
    })
    await key('n')
    await act('go', 'fair')
    assert.equal(await p.locator('.medal').count(), 12)
    await act('show', 3)
    await act('pair-show')
    assert.match(await p.locator('.wish-row').first().innerText(), /12.5%/)
    await act('show-mode', 1)
    assert.match(await p.locator('.wish-row').first().innerText(), /100%/)
    const cash = await read(() => tank.keeper.shells)
    await act('show-pair')
    assert.equal(await read(() => tank.keeper.stock.charm), 1)
    assert.equal(await read(() => tank.keeper.egg), null)
    assert.match(await p.locator('.fair-odds').innerText(), /100%/)
    await act('charm')
    assert.match(await p.locator('.fair-odds').innerText(), /12.5%/)
    await act('charm')
    await act('breed')
    assert.equal(await read(() => tank.keeper.stock.charm), 0)
    assert.equal(await read(() => tank.keeper.shells), cash)
    await read(() => {
      tank.advance(33)
      display.render(0.2)
      ui.refresh()
    })
    assert.equal(await read(() => ui.book.page), 'arrival')
    await act('go', 'fair')
    await act('show', 3)
    await act('nominate')
    assert.equal(await read(() => tank.keeper.awards.length), 0)
    const old = await read(() => tank.keeper.shells)
    await act('award')
    const who = await read(() => tank.keeper.awards[0].fish)
    assert.equal(await read(() => tank.roster.at(-1).profile.ribbon), 3)
    assert.equal(await read(() => tank.keeper.shells), old + 30 + 25)
    const [file] = await Promise.all([p.waitForEvent('download'), act('print-ribbon')])
    const src = await file.path()
    assert.match(file.suggestedFilename(), /Ribbon-4\.png$/)
    const meta = await sharp(src).metadata()
    assert.equal(meta.width, 1600)
    assert.equal(meta.height, 1000)
    const pixels = await sharp(src).stats()
    assert(pixels.channels[0].stdev > 44)
    await act('pin')
    assert.equal(await read(() => tank.roster.at(-1).profile.ribbon), undefined)
    await act('pin')
    assert.equal(await read(() => tank.roster.at(-1).profile.ribbon), 3)
    await act('profile', who)
    assert.equal(await p.locator('.tank-tile .award-pin').count(), 1)
    await click('[data-do=close]')
    // Equal simulation time and camera. The pin is drawn in both renderers.
    const change = await read(() => {
      const f = tank.roster.at(-1)
      f.age = 400
      f.happy = 0
      ui.view.track(f)
      for (let i = 0; i < 24; i++) {
        tank.advance(0.12)
        ui.view.update(0.12)
      }
      for (let i = 0; i < 3; i++) display.render(0)
      const image = () => {
        display.render(0)
        return display.frame.toDataURL()
      }
      const a = image()
      tank.keeper.wearRibbon(3)
      const b = image()
      tank.keeper.wearRibbon(3)
      const c = image()
      return [a !== b, b !== c, a === c]
    })
    assert.deepEqual(change, [true, true, true])
    await read(() => {
      const file = JSON.parse(JSON.stringify(tank.save()))
      if (!tank.restore(file)) throw Error('Restore failed')
      ui.refresh()
    })
    await p.setViewportSize({ width: 335, height: 680 })
    await p.locator('.topbar [data-open=progress]').tap()
    await p.locator('[data-act=go][data-id=fair]').tap()
    await p.locator('[data-act=show][data-id="0"]').tap()
    await act('nominate')
    await act('award')
    assert.equal(await read(() => tank.keeper.awards.length), 2)
    assert.equal(await read(() => tank.roster.at(-1).profile.ribbon), 3)
    await act('pin')
    assert.equal(await read(() => tank.roster.at(-1).profile.ribbon), 0)
    await key('Escape')
    assert.equal(await p.locator('.medal.won').count(), 2)
    await act('show', 10)
    await act('pair-show')
    await act('show-mode', 2)
    assert.equal(await p.locator('.wish-row:enabled').count(), 0)
    assert.deepEqual(errors, [])
    console.log(
      'PASS',
      gl ? 'WebGL' : 'Fallback',
      'Forecast, hatching, awards, portrait export, pin visibility, reload and multiple ribbons'
    )
  } finally {
    await browser.close()
  }
}
