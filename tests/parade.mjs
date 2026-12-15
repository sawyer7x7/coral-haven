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
    const ctx = await b.newContext({ hasTouch: true, viewport: { width: 1040, height: 646 } })
    await ctx.setOffline(true)
    const errors = []
    ctx.on('page', (p) => {
      p.on('pageerror', (e) => errors.push(e.message.slice(0, 160)))
      p.on('console', (e) => {
        if (e.type() === 'error') errors.push(e.text().slice(0, 160))
      })
    })
    const p = await ctx.newPage()
    p.setDefaultTimeout(26000)
    const run = (fn) => p.evaluate(fn)
    await run(() => {
      location.hash = 'classic'
      window.__testReef = true
      window.queue = []
      window.requestAnimationFrame = (cb) => queue.push(cb)
      window.stamp = 100
      window.step = (s = 0.1) => {
        stamp += 1000 * s
        for (const cb of queue.splice(0)) cb(stamp)
      }
    })
    await p.setContent(html)
    await run(async () => {
      await document.fonts.ready
      step()
      step()
    })
    const key = (k) => p.keyboard.press(k)
    const tap = (a, id) =>
      p
        .locator('[data-act="' + a + '"]' + (id === undefined ? '' : '[data-id="' + id + '"]'))
        .first()
        .tap()
    const ids = () => run(() => tank.fish.map((f) => f.id))
    const spot = () => run(() => tank.keeper.place)
    const visible = () => run(() => ui.visiblePage)
    const home = await ids()
    await key('x')
    assert.equal(await visible(), 'parade')
    await tap('parade-size', 6)
    await tap('parade-timer', 60)
    await tap('parade-start')
    assert(await run(() => ui.resting))
    assert.deepEqual(await ids(), home.slice(0, 6))
    await run(() => {
      tank.advance(4.4)
      step()
    })
    await key('x')
    assert.deepEqual(await ids(), home.slice(6, 12))
    for (const dt of [0, 0.65, 0.75, 0.85, 1, 1.25]) {
      const pose = await p.evaluate((dt) => {
        tank.advance(dt)
        display.render(0.1)
        const meshes = display.school.meshes.filter((m) => m.visible)
        return [
          meshes.length,
          tank.drawnFish.length,
          new Set(meshes.map((m) => m.userData.fish.id)).size,
          meshes.every((m) => m.matrixWorld.elements.every(Number.isFinite))
        ]
      }, dt)
      assert.equal(pose[0], pose[1])
      assert.equal(pose[1], pose[2])
      assert(pose[3])
      if (dt === 0) assert.equal(pose[0], 12)
      if (dt === 1.25) assert.equal(pose[0], 6)
    }
    await key('t')
    await key('Space')
    await run(() => {
      tank.keeper.parade.elapsed = 60
      step()
    })
    assert(await run(() => display.view.tour.held))
    assert.deepEqual(await ids(), home.slice(6, 12))
    await key('x')
    assert.deepEqual(await ids(), home.slice(6, 12))
    await key('Space')
    await run(() => step())
    assert.deepEqual(await ids(), home.slice(6, 12))
    await run(() => {
      display.view.tour.start = tank.time - 28
      step()
    })
    assert.deepEqual(await ids(), home.slice(12, 18))
    await key('h')
    await key('l')
    await tap('go', 'parade')
    await tap('parade-end', 'restore')
    assert.deepEqual(await ids(), home)
    assert(!(await run(() => tank.keeper.parade.home)))
    await run(() => {
      ui.files.switchTo(4, 'sample')
      ui.close()
      display.resize()
      display.view.reset()
      step()
    })
    const pond = await ids()
    const there = await spot()
    await key('v')
    await tap('go', 'parade')
    await tap('parade-mode', 'Schools')
    await tap('parade-check', 0)
    await tap('parade-check', 2)
    await tap('parade-start')
    assert.equal(await spot(), 2)
    const group = await run(() => tank.keeper.schools.groups[1].members)
    assert.deepEqual(await ids(), group)
    await run(() => {
      tank.advance(4.4)
      step()
    })
    await key('h')
    await p.locator('[data-open=settings]').first().tap()
    const [child] = await Promise.all([p.waitForEvent('popup'), p.locator('[data-do=display-screen]').click()])
    await child.waitForSelector('canvas')
    await run(() => step())
    assert(await run(() => ui.screen.open && ui.screen.visible))
    await child.keyboard.press('x')
    assert.equal(await spot(), 9)
    await run(() => {
      tank.advance(1.65)
      step()
    })
    const shot = await child.locator('canvas').screenshot()
    assert((await sharp(shot).stats()).channels[1].stdev > 18)
    await key('x')
    assert.equal(await visible(), 'parade')
    await child.keyboard.press('x')
    assert.equal(await spot(), 9)
    await child.close()
    await tap('parade-next')
    await run(() => {
      tank.advance(5)
      step()
    })
    assert.equal(await spot(), 0)
    await key('h')
    await key('x')
    await tap('parade-end', 'keep')
    assert.deepEqual(await ids(), home)
    assert.deepEqual(await run(() => tank.keeper.schools.previous), { place: there, members: pond })
    await key('l')
    await tap('show-school', -1)
    assert.deepEqual(await ids(), pond)
    assert.equal(await spot(), there)
    await run(() => {
      tank.eco.prefs.reducedFlash = true
      display.view.reset()
    })
    await p.setViewportSize({ width: 320, height: 660 })
    await key('x')
    await tap('parade-mode', 'Families')
    await tap('parade-start')
    const family = await ids()
    assert(family.length >= 3)
    assert(!(await run(() => tank.change)))
    assert.deepEqual([...family.slice(0, 2)].sort(), (await run(() => tank.fish[2].profile.parents)).sort())
    assert.deepEqual(errors, [])
    console.log(
      'PASS',
      gl ? 'WebGL' : 'Software',
      'school and family turns, motion, held tour, second window, linked scenes, touch and return'
    )
  } finally {
    await b.close()
  }
}
