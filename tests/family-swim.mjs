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
      viewport: gl ? { width: 1272, height: 696 } : { width: 390, height: 844 },
      reducedMotion: 'reduce'
    })
    const errors = []
    await p.context().setOffline(true)
    p.on('pageerror', (e) => errors.push(e.stack?.slice(0, 240)))
    p.on('console', (e) => {
      if (e.type() === 'error') errors.push(e.text().slice(0, 250))
    })
    p.setDefaultTimeout(15500)
    await p.evaluate(() => {
      location.hash = 'classic'
      window.__testReef = true
      window.requestAnimationFrame = () => 0
    })
    await p.setContent(html)
    const read = (fn) => p.evaluate(fn)
    const selector = (a, id) =>
      p.locator(`#panel [data-act="${a}"]${id !== undefined ? '[data-id="' + id + '"]' : ''}`).first()
    const act = (a, id) => selector(a, id).click()
    const key = (k) => p.keyboard.press(k)
    const update = (seconds) =>
      p.evaluate((dt) => {
        tank.advance(dt)
        display.view.update(2)
        display.render(0.1)
        ui.refresh()
      }, seconds)
    const settle = () =>
      read(() => {
        let wait = 0
        while (tank.reunion && tank.reunion.seconds < 3.11 && wait++ < 200) tank.advance(0.1)
        display.view.update(3)
        display.render(0.1)
        ui.refresh()
        return [tank.reunion?.child.id, display.view.follow?.id, tank.reunion?.left.happy > 0]
      })
    const active = () => read(() => tank.fish.map((g) => g.id))
    await read(async () => {
      await document.fonts.ready
      display.render(0.1)
      ui.refresh()
    })
    assert.equal(await read(() => !!display.gl), gl)
    await key('b')
    await act('branch', 23)
    await act('family-swim', 23)
    assert.deepEqual(await settle(), [23, 23, true])
    assert.match(await p.locator('.tracking').textContent(), /Noodle’s family/)
    await p.locator('.tracking [data-do=freeze-follow]').click()
    const picture = () => read(() => document.querySelector('#shot').toDataURL())
    const before = await picture()
    assert(before.length > 500)
    assert.equal(await p.locator('#inscription').inputValue(), 'Noodle’s family')
    assert.equal(await p.locator('#shutter').textContent(), 'Frozen')
    await update(21)
    assert(!(await read(() => tank.reunion || display.view.follow)))
    assert.equal(await picture(), before)
    await p.locator('#inscription').fill('Morning together')
    assert.notEqual(await picture(), before)
    const [download] = await Promise.all([p.waitForEvent('download'), p.locator('[data-booth=save]').click()])
    const photo = sharp(await download.path())
    const { width, height, format } = await photo.metadata()
    assert.equal(format, 'png')
    assert.equal(Math.max(width, height), 3840)
    assert((await photo.stats()).channels[0].stdev > 20)
    await key('Escape')
    await key('b')
    await act('profile', 20)
    await act('move')
    await key('Escape')
    assert.equal(await read(() => ui.visiblePage), 'myfish')
    await act('branch', 23)
    const school = await active()
    assert(!school.includes(20))
    await act('family-swim', 23)
    assert.equal(await read(() => ui.visiblePage), 'reunion')
    await act('back')
    assert.deepEqual(await active(), school)
    await act('family-swim', 23)
    await act('bring-family', 23)
    assert.deepEqual(await active(), [20, 21, 23])
    assert.deepEqual(await settle(), [23, 23, true])
    await key('l')
    await act('show-school', -1)
    assert.deepEqual(await active(), school)
    await update(0.2)
    assert(!(await read(() => tank.reunion || display.view.follow)))
    await read(() => tank.keeper.start(tank.roster[0], tank.roster[1], true))
    await update(33)
    await key('n')
    assert.equal(await read(() => ui.visiblePage), 'arrival')
    await act('family-swim', 24)
    assert.equal(await read(() => tank.keeper.newborn), null)
    assert.deepEqual(await settle(), [24, 24, true])
    await p.locator('.tracking [data-do=unfollow]').click()
    assert(await read(() => !display.view.follow && !!tank.reunion))
    await key('f')
    assert(await read(() => !tank.reunion && tank.feeding))
    assert.deepEqual(errors, [])
    console.log(
      'PASS',
      gl ? 'WebGL' : 'Software',
      'family swim, frozen portrait, lagoon choice, previous school, hatchling, feeding'
    )
  } finally {
    await browser.close()
  }
}
