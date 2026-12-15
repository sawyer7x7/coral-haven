// Exercise actual lost contexts while a real child window mirrors the water.
// No network access, driver emulation, model reload or renderer mocks here.
import { chromium } from 'playwright-core'
import { readFile } from 'node:fs/promises'
import { strict as assert } from 'node:assert'
import sharp from 'sharp'
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || '/usr/bin/chromium',
  args: ['--disable-dev-shm-usage', '--enable-unsafe-swiftshader']
})
try {
  const errors = []
  const html = await readFile(new URL('../index.html', import.meta.url), 'utf8')
  const ctx = await browser.newContext({ viewport: { width: 960, height: 540 } })
  await ctx.setOffline(true)
  ctx.on('page', (p) => {
    p.on('pageerror', (e) => errors.push(e.message.slice(0, 240)))
    p.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text().slice(0, 120))
    })
  })
  const host = await ctx.newPage()
  const wait = (fn) => host.waitForFunction(fn, null, { polling: 100, timeout: 12000 })
  const state = (fn) => host.evaluate(fn)
  await state(() => {
    window.__testReef = true
  })
  await host.evaluate(() => {
    location.hash = 'pair'
  })
  await host.setContent(html)
  await wait(() => window.display && tank.time > 0.12)
  const image = async (data) => {
    const { channels } = await sharp(data).stats()
    assert(channels[0].stdev > 23 && channels[1].stdev > 25, 'Photo or monitor lost the reef')
  }
  assert(await state(() => !!display.gl))
  await host.locator('[data-open=settings]').first().click()
  const [view] = await Promise.all([
    host.waitForEvent('popup'),
    host.locator('[data-do=display-screen]').click()
  ])
  await view.waitForSelector('canvas', { timeout: 8000 })
  await wait(() => ui.screen.visible)
  await host.keyboard.press('Escape')
  await state(() => {
    const k = tank.keeper
    k.reward(1850, 2080)
    k.purchase('scene4')
    k.travel(0)
    k.start(tank.roster[0], tank.roster[1], false)
    window.model = tank
    window.parents = tank.fish.slice(0, 2)
    window.shells = k.shells
  })
  await image(await view.locator('canvas').screenshot())
  const lost = async () => {
    await state(() => {
      window.ext = display.gl.getContext().getExtension('WEBGL_lose_context')
      window.beforeReset = tank.time
      window.beforeX = tank.fish[0].x
      ext.loseContext()
    })
    await wait(
      () =>
        display.software && display.frame.classList.contains('backup-water') && tank.time > beforeReset + 0.35
    )
    assert.equal(await host.locator('.backup-water').count(), 1)
    assert(
      await state(
        () =>
          display.gl.getContext().isContextLost() && display.frame.height === 450 && tank.fish[0].x !== beforeX
      )
    )
    await view.waitForFunction(() => document.querySelector('canvas').height === 450)
    await image(await view.locator('canvas').screenshot())
  }
  const restored = async () => {
    await state(() => ext.restoreContext())
    await wait(
      () => !display.software && display.frame.id === 'ocean' && !display.gl.getContext().isContextLost()
    )
    await view.waitForFunction(() => document.querySelector('canvas').height === 540)
    await image(await view.locator('canvas').screenshot())
    assert.equal(await host.locator('.backup-water').count(), 0)
    assert(
      await state(
        () =>
          tank === model &&
          parents.every((f) => tank.roster[f.id] === f) &&
          tank.keeper.place === 4 &&
          tank.keeper.shells >= shells
      )
    )
  }
  await lost()
  const point = await state(() => display.view.projected(tank.fish[0]))
  await host.mouse.click(point.x, point.y)
  await wait(() => ui.panel === 'fish')
  await host.keyboard.press('Escape')
  await host.setViewportSize({ width: 1176, height: 691 })
  await state(() => {
    const k = tank.keeper
    k.travel(4)
    k.egg.due = k.time
  })
  await wait(() => !tank.keeper.egg && tank.roster.length === 3)
  assert.deepEqual(await state(() => tank.roster.at(-1).profile.parents), [0, 1])
  const [photo] = await Promise.all([
    host.waitForEvent('download', { timeout: 9000 }),
    host.keyboard.press('c')
  ])
  await image(await photo.path())
  await restored()
  await lost()
  await host.keyboard.press('f')
  await wait(() => tank.eco.meals === 1)
  await restored()
  await view.close()
  assert.deepEqual(errors, [])
  console.log(
    'PASS  Two WebGL resets with a live display, touch picking, resizing, travel, hatch, photo, feeding and full recovery'
  )
} finally {
  await browser.close()
}
