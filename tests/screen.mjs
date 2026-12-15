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
  const issues = []
  try {
    const ctx = await browser.newContext({ viewport: { width: 1080, height: 630 } })
    await ctx.setOffline(true)
    ctx.on('page', (p) => {
      p.on('pageerror', (e) => issues.push(e.message))
      p.on('console', (m) => {
        if (m.type() === 'error') issues.push(m.text().slice(0, 150))
      })
    })
    const host = await ctx.newPage()
    await host.evaluate(() => {
      window.__testReef = true
    })
    await host.evaluate(() => {
      location.hash = 'pair'
    })
    await host.setContent(html)
    const state = (fn) => host.evaluate(fn)
    const wait = (fn) => host.waitForFunction(fn, null, { polling: 100, timeout: 12500 })
    await wait(() => window.display && tank.time > 0.25)
    await host.locator('[data-open=settings]').first().click()
    const [view] = await Promise.all([
      host.waitForEvent('popup'),
      host.locator('[data-do=display-screen]').click()
    ])
    await view.waitForSelector('canvas', { timeout: 8000 })
    await view.setViewportSize({ width: 939, height: 584 })
    await wait(() => ui.screen.open && ui.screen.visible)
    assert.equal(await view.locator('button').count(), 0)
    assert.equal(await view.locator('main').count(), 0)
    const colored = async () => {
      const data = await view.locator('canvas').screenshot()
      const { channels } = await sharp(data).stats()
      assert(channels[0].stdev > 23 && channels[1].stdev > 25)
    }
    await colored()
    // Exercise a real session timer, then move the wall clock origin so
    // the test reaches the fade and pause without waiting fifteen minutes.
    await host.locator('[data-open=desk]').click()
    await host.locator('[data-choice=desk][data-value="12h"]').click()
    await host.locator('[data-choice=position][data-value=Right]').click()
    await host.locator('#brightness').press('Home')
    await wait(() => tank.eco.prefs.brightness === 0.15)
    assert(await view.locator('.desk-clock.east').isVisible())
    assert(!(await host.locator('.desk-clock').isVisible()))
    await host.locator('[data-choice=timer][data-value="15"]').click()
    await host.locator('[data-do=desk-start]').click()
    await wait(() => ui.resting && ui.bedtime.armed)
    assert(await host.locator('.desk-clock').isVisible())
    assert.equal(await view.locator('.desk-clock').innerText(), await host.locator('.desk-clock').innerText())
    await state(() => ui.bedtime.arm(15, Date.now() - 880000))
    await wait(() => +document.querySelector('.desk-shade').style.opacity > 0.915)
    await state(() => ui.bedtime.arm(15, Date.now() - 900050))
    await wait(() => ui.asleep)
    assert(await view.locator('.desk-hint').isVisible())
    assert(!(await view.locator('.desk-clock').isVisible()))
    const frozen = await state(() => tank.time)
    await state(
      () =>
        new Promise((done) =>
          requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(done)))
        )
    )
    assert.equal(await state(() => tank.time), frozen)
    await view.keyboard.press('h')
    await wait(() => !ui.asleep && !ui.resting && !ui.bedtime.armed)
    assert(!(await host.locator('.desk-hint').isVisible()))
    assert(await view.locator('.desk-clock').isVisible())
    await host.locator('[data-open=settings]').first().click()
    await host.locator('[data-open=desk]').click()
    await host.locator('#brightness').press('End')
    await host.locator('[data-choice=desk][data-value=Off]').click()
    await host.locator('[data-do=desk-start]').click()
    await wait(() => ui.bedtime.armed)
    await host.keyboard.press('h')
    await wait(() => !ui.bedtime.armed && !ui.resting)
    assert(!(await view.locator('.desk-clock').isVisible()))
    await state(() => {
      tank.keeper.reward(200, 0)
      tank.keeper.purchase('scene1')
      tank.keeper.travel(0)
    })
    await host.keyboard.press('v')
    await host.locator('[data-act=every][data-id="120"]').click()
    await host.locator('[data-act=watch-route]').click()
    await wait(() => ui.resting && tank.keeper.displaying)
    await state(() => {
      tank.keeper.rotation.elapsed = 119.85
    })
    await wait(() => tank.keeper.place === 1)
    await wait(() => tank.keeper.time - tank.keeper.crossed > 2.5)
    await colored()
    await view.keyboard.press('r')
    await wait(() => tank.keeper.place === 0)
    await host.keyboard.press('h')
    await wait(() => !ui.resting)
    await view.keyboard.press('f')
    await wait(() => tank.lastFeed > 0)
    await host.locator('.topbar [data-open=settings]').click()
    await host.locator('[data-open=studio]').click()
    await host.locator('[data-choice=captions][data-value=Stories]').click()
    await host.locator('[data-do=tourSongs]').click()
    await host.locator('[data-do=tour]').click()
    await wait(() => !!display.view.tour)
    await view.keyboard.press('Space')
    await wait(() => display.view.tour?.held && ui.audio.music?.singer === display.view.tour.fish.id)
    await view.locator('.desk-chip').waitFor({ state: 'visible' })
    const first = await state(() => display.view.tour.fish.id)
    assert.equal(
      await view.locator('.desk-chip strong').textContent(),
      await state(() => display.view.tour.fish.profile.name)
    )
    assert.equal(
      await host.locator('.desk-chip strong').textContent(),
      await view.locator('.desk-chip strong').textContent()
    )
    await view.keyboard.press('ArrowRight')
    await host.waitForFunction((previous) => display.view.tour.fish.id !== previous, first, { timeout: 15000 })
    await wait(() => ui.audio.music.singer === display.view.tour.fish.id)
    await host.keyboard.press('Space')
    await wait(() => display.view.tour?.held)
    await host.keyboard.press('Space')
    await wait(() => !display.view.tour?.held)
    await view.keyboard.press('t')
    await wait(() => !display.view.tour)
    await view.locator('.desk-chip').waitFor({ state: 'hidden' })
    assert.equal(await state(() => tank.eco.prefs.music), 'Off')
    await host.keyboard.press('h')
    await wait(() => !ui.resting)
    await host.keyboard.press('m')
    await view.keyboard.press('t')
    await wait(() => !!display.view.tour)
    await view.keyboard.press('t')
    await wait(() => !display.view.tour)
    await view.keyboard.press('z')
    await view.waitForFunction(() => document.querySelector('canvas').style.objectFit === 'cover')
    await view.keyboard.press('Enter')
    await view.waitForFunction(() => !!document.fullscreenElement)
    await view.keyboard.press('Enter')
    await view.waitForFunction(() => !document.fullscreenElement)
    await host.locator('[data-open=shop]').first().click()
    await wait(() => ui.panel === 'shop')
    assert.equal(await view.locator('#panel').count(), 0)
    await colored()
    // Headless Chromium exposes all tabs as visible. Change visibility at
    // the page boundary and check clock ownership and aspect ratio.
    const hide = (page, value) =>
      page.evaluate((value) => {
        Object.defineProperty(document, 'hidden', { configurable: true, value })
        document.dispatchEvent(new Event('visibilitychange'))
      }, value)
    await view.setViewportSize({ width: 900, height: 720 })
    const before = await state(() => tank.time)
    await wait(() => !tank.keeper.displaying)
    const heldRoute = await state(() => tank.keeper.rotation.elapsed)
    await hide(host, true)
    await wait(() => Math.abs(tank.aspect - 1.25) < 1e-5)
    await host.waitForFunction((from) => tank.time > from + 0.5, before, { polling: 100, timeout: 9500 })
    await colored()
    assert.equal(await state(() => tank.keeper.rotation.elapsed), heldRoute)
    await host.keyboard.press('Escape')
    await host.waitForFunction(
      (held) => tank.keeper.displaying && tank.keeper.rotation.elapsed > held,
      heldRoute,
      { polling: 100 }
    )
    await hide(view, true)
    const held = await state(() => tank.time)
    await host.evaluate(
      () =>
        new Promise((done) =>
          requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(done)))
        )
    )
    assert.equal(await state(() => tank.time), held)
    await hide(view, false)
    await host.waitForFunction((held) => tank.time > held + 0.14, held, { polling: 100 })
    await hide(host, false)
    await wait(() => Math.abs(tank.aspect - 1080 / 630) < 0.0001)
    await view.close()
    await wait(() => !ui.screen.open)
    await host.locator('[data-open=settings]').first().click()
    const [again] = await Promise.all([
      host.waitForEvent('popup'),
      host.locator('[data-do=display-screen]').click()
    ])
    await again.waitForSelector('canvas')
    await host.locator('[data-do=close-screen]').click()
    await wait(() => !ui.screen.open)
    assert.equal(ctx.pages().length, 1)
    await state(() => {
      window.open = () => null
    })
    await host.locator('[data-do=display-screen]').click()
    assert.match(await host.locator('#toast').innerText(), /blocked/)
    assert.deepEqual(issues, [])
    console.log(
      'PASS',
      gl ? 'WebGL' : 'Software',
      'display, desktop clock, dimming, timed sleep, scene rotation, full screen, tour, feed, visibility, reopen, blocked popup'
    )
  } catch (e) {
    console.error(issues)
    throw e
  } finally {
    await browser.close()
  }
}
