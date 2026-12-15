// Run against the artifact a user downloads. No source server or remote
// resources are required. Set CHROMIUM_PATH if Chromium isn't in /usr/bin.
import { chromium } from 'playwright-core'
import { strict as assert } from 'node:assert'
import { readFile } from 'node:fs/promises'
import http from 'node:http'
import sharp from 'sharp'
const html = await readFile(new URL('../index.html', import.meta.url), 'utf8')
const server = http.createServer((req, res) => {
  if (req.url !== '/') {
    res.writeHead(404)
    res.end()
    return
  }
  res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' })
  res.end(html)
})
await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
const origin = 'http://127.0.0.1:' + server.address().port + '/'
const errors = []
const network = []
const launch = async (software = false) =>
  chromium.launch({
    executablePath: process.env.CHROMIUM_PATH || '/usr/bin/chromium',
    args: ['--disable-dev-shm-usage', software ? '--disable-webgl' : '--enable-unsafe-swiftshader']
  })
async function pageFor(browser, w, h, opts = {}) {
  const p = await browser.newPage({ viewport: { width: w, height: h }, ...opts })
  await p.addInitScript(() => {
    window.__testReef = true
  })
  // Keep Playwright's normal 30 s click budget. Offline WebGL may share
  // CPU cores with the software shader compiler after a quality change.
  p.setDefaultTimeout(30000)
  p.on('pageerror', (e) => errors.push(e.message))
  p.on('console', (e) => {
    if (e.type() === 'error') errors.push(e.text().slice(0, 1000))
  })
  p.on('request', (r) => {
    if (/^https?:/.test(r.url()) && r.url() !== origin) network.push(r.url().slice(0, 120))
  })
  return p
}
async function ready(page) {
  await page.waitForFunction(() => window.tank && tank.time > 0.12)
  await page.evaluate(() => document.fonts.ready)
  assert.equal(await page.locator('canvas').count(), 1)
  assert.equal(await page.title(), 'Coral Haven · Living Aquarium')
}
async function visible(page) {
  const buf = await page.screenshot()
  const img = await sharp(buf).stats()
  assert(img.channels[2].mean > 40)
  assert(img.channels[0].stdev > 14)
  return buf
}
async function layout(p) {
  const problems = await p.evaluate(() => {
    const boxes = [
      ...document.querySelectorAll('.topbar button,.dock button,#panel:not([hidden]),.tracking:not([hidden])')
    ]
    const errors = []
    for (const b of boxes) {
      const r = b.getBoundingClientRect()
      if (r.x < -0.5 || r.right > innerWidth + 0.5 || r.y < -0.5 || r.bottom > innerHeight + 0.5)
        errors.push([b.className, 'offscreen', r.toJSON()])
      if (b.matches('button')) {
        for (const label of b.querySelectorAll(':scope > span')) {
          if (getComputedStyle(label).display === 'none') continue
          const bounds = label.getBoundingClientRect()
          // Include the skew of the letterforms, exclude off-button tooltips.
          if (bounds.left < r.left - 8 || bounds.right > r.right + 8)
            errors.push([label.innerText, bounds.toJSON(), r.toJSON()])
        }
      }
    }
    const brand = document.querySelector('.brand').getBoundingClientRect()
    if (brand.right > document.querySelector('.instruments').getBoundingClientRect().left)
      errors.push(['header overlap'])
    if (document.body.scrollWidth > innerWidth) errors.push(['horizontal overflow'])
    return errors
  })
  assert.deepEqual(problems, [])
}
async function desktop() {
  const browser = await launch()
  try {
    const p = await pageFor(browser, 1240, 730)
    const read = (fn) => p.evaluate(fn),
      wait = (fn) => p.waitForFunction(fn)
    const click = (sel) => p.locator(sel).first().click()
    const action = (act) => click('[data-do="' + act + '"]')
    const panel = (key) => click('.dock [data-open="' + key + '"]')
    const choose = (value) => click('#panel [data-value="' + value + '"]')
    const close = () => click('#panel [data-do=close]')
    await p.goto(origin + '#pair')
    await ready(p)
    assert.equal(await read(() => !!display.gl), true)
    assert.equal(await read(() => tank.fish.length), 2)
    assert(await read(() => display.gl.info.render.triangles > 28000))
    await layout(p)
    const first = await visible(p)
    const x = await read(() => tank.fish[0].x)
    await p.waitForTimeout(375)
    assert.notEqual(await read(() => tank.fish[0].x), x)
    console.log('PASS  3D scene, initial UI, fish in motion')
    const pt = await read(() => display.view.projected(tank.fish[0]))
    await p.mouse.click(pt.x, pt.y)
    await wait(() => ui.panel === 'fish')
    assert.match(await p.locator('#panel').innerText(), /Clownfish/i)
    await action('follow')
    await wait(() => display.view.zoom > 1.51)
    assert(await p.locator('.tracking').isVisible())
    await click('.tracking')
    await wait(() => display.view.zoom < 1.03)
    await p.mouse.move(675, 350)
    await p.mouse.wheel(0, -360)
    await wait(() => display.view.zoom > 1.21)
    await p.mouse.down()
    await p.mouse.move(425, 360, { steps: 4 })
    await p.mouse.up()
    assert(await read(() => display.view.cx > 0.52))
    await p.keyboard.press('0')
    await wait(() => display.view.zoom < 1.03)
    console.log('PASS  Pick, follow, zoom, drag and camera reset')
    // Hit-test the little residents at the front of the reef, including
    // the moving crab. They share screen space with the passing fish.
    for (let i = 0; i < 3; i++) {
      const pt = await p.evaluate((i) => display.view.projected(display.particles.friends[i]), i)
      await p.mouse.click(pt.x, pt.y)
      assert(await p.evaluate((i) => display.particles.friends[i].last >= 0, i))
      assert.equal(await read(() => ui.panel), null)
    }
    assert.equal(await read(() => tank.eco.meals), 0)
    console.log('PASS  All three reef residents react independently to a tap')
    // Fish move while the test runs. Choose open water well clear of the
    // current projected bodies and the controls before sending a real click.
    const openWater = await read(() => {
      let best = -1,
        target
      const swimmers = tank.fish.map((f) => display.view.projected(f))
      for (let y = 120; y < 600; y += 60)
        for (let x = 96; x < 1140; x += 90) {
          const distance = Math.min(...swimmers.map((q) => Math.hypot(x - q.x, y - q.y)))
          if (
            distance > best &&
            !display.view.pick(x, y) &&
            !display.particles.friendAt(display.view, x, y) &&
            document.elementFromPoint(x, y)?.tagName === 'CANVAS'
          ) {
            best = distance
            target = { x, y }
          }
        }
      return target
    })
    assert(openWater)
    await p.mouse.click(openWater.x, openWater.y)
    await wait(() => tank.disturbances.length > 0)
    await action('feed')
    await wait(() => tank.feeding)
    await wait(() => tank.eaten >= 1)
    await read(() => tank.advance(22))
    assert.equal(await read(() => tank.feeding), false)
    await p.mouse.move(880, 190)
    await p.mouse.down()
    await p.waitForTimeout(710)
    await p.mouse.up()
    await wait(() => tank.eco.meals === 2)
    assert(await read(() => tank.pellets.some((p) => p.x > 2)))
    console.log('PASS  Water click, normal feeding, targeted feeding and bites')
    await panel('light')
    await choose('22')
    await wait(() => tank.eco.night > 0.87)
    assert.equal(await read(() => tank.eco.prefs.clock), 'Fixed')
    await close()
    const night = await visible(p)
    const dayStats = await sharp(first).stats(),
      nightStats = await sharp(night).stats()
    assert(dayStats.channels[1].mean > nightStats.channels[1].mean + 20)
    await panel('light')
    await choose('6.25')
    assert.equal(await read(() => tank.eco.hour), 6.25)
    await choose('12')
    await p.locator('#time').focus()
    await p.keyboard.press('ArrowRight')
    assert.equal(Math.round(await read(() => tank.eco.hour * 60)), 721)
    await choose('Local')
    await wait(() => Math.abs(new Date().getHours() - Math.floor(tank.eco.hour)) < 1)
    await choose('Cycle')
    await choose('2')
    assert.equal(await read(() => tank.eco.prefs.minutesPerDay), 2)
    await choose('12')
    await panel('weather')
    await choose('Storm')
    await wait(() => tank.eco.rain > 0.86)
    await action('reduce')
    assert(await read(() => tank.eco.prefs.reducedFlash))
    await choose('Rain')
    await choose('Cloudy')
    await choose('Clear')
    await action('auto-weather')
    assert.equal(await read(() => tank.eco.prefs.weather), 'Auto')
    console.log('PASS  Day vs night render, local, fixed and cycle clocks, weather and lightning')
    await panel('ecosystem')
    await click('[data-open=guide]')
    assert.equal(await p.locator('.species').count(), 19)
    await click('[data-fish="0"]')
    assert.match(await p.locator('.spec-heading').innerText(), /Clownfish/i)
    await click('#panel [data-open=guide]')
    await click('#panel [data-open=ecosystem]')
    await action('plant')
    await wait(() => display.coral.meshes[9].visible)
    const growth = await read(() => tank.eco.colonies[9].growth)
    await read(() => tank.advance(10))
    assert((await read(() => tank.eco.colonies[9].growth)) > growth)
    await action('sound')
    await wait(() => ui.audio.active && tank.eco.prefs.sound)
    await action('sound')
    await wait(() => !tank.eco.prefs.sound)
    await click('[data-open=settings]')
    await choose('Eco')
    assert.equal(await read(() => document.querySelector('canvas').height), 288)
    await choose('High')
    assert.equal(await read(() => document.querySelector('canvas').height), 730)
    await choose('Auto')
    assert.equal(await read(() => document.querySelector('canvas').height), 540)
    assert.equal(await read(() => document.body.classList.contains('scan')), false)
    await action('scanlines')
    assert.equal(await read(() => document.body.classList.contains('scan')), true)
    await click('#panel [data-open=help]')
    assert.match(await p.locator('#panel').innerText(), /Zoom in or out/i)
    await close()
    console.log('PASS  Guide, coral growth, sound, graphics, scanlines and help')
    await p.keyboard.press('h')
    await wait(() => document.body.classList.contains('resting'))
    await p.keyboard.press('h')
    await wait(() => !document.body.classList.contains('resting'))
    await click('[data-open=settings]')
    const supportsLock = await p.locator('[data-do=awake]').count()
    if (supportsLock) await action('awake')
    await close()
    await action('fullscreen')
    await wait(() => !!document.fullscreenElement)
    if (supportsLock) {
      await wait(() => !!ui.screenLock || !ui.keepAwake)
      console.log('Screen wake lock:', await read(() => (ui.screenLock ? 'acquired' : 'declined by browser')))
    }
    await wait(() => document.body.classList.contains('resting'))
    const clear = await visible(p)
    assert(clear.length > 10000)
    await p.mouse.move(120, 120)
    await wait(() => !document.body.classList.contains('resting'))
    await action('fullscreen')
    await wait(() => !document.fullscreenElement && !ui.screenLock)
    console.log('PASS  Full screen, idle hiding, pointer wake and lock release')
    await p.reload()
    await ready(p)
    assert.equal(await read(() => tank.eco.colonies.length), 10)
    assert.equal(await read(() => tank.eco.meals), 2)
    assert.equal(await read(() => tank.eco.prefs.scanlines), true)
    assert.equal(await read(() => ui.keepAwake), false)
    console.log('PASS  Save and restore')
    const contextLoss = await read(() => {
      const canvas = display.gl.domElement
      const gl = display.gl.getContext()
      const ext = gl.getExtension('WEBGL_lose_context')
      if (!ext) return false
      window.restored = false
      canvas.addEventListener(
        'webglcontextlost',
        () => {
          setTimeout(() => ext.restoreContext(), 150)
        },
        { once: true }
      )
      canvas.addEventListener(
        'webglcontextrestored',
        () => {
          window.restored = true
        },
        { once: true }
      )
      ext.loseContext()
      return true
    })
    if (contextLoss) {
      await wait(() => window.restored && !display.gl.getContext().isContextLost())
      await wait(() => display.gl.info.render.triangles > 28000)
      await visible(p)
      console.log('PASS  WebGL context loss and recovery')
    }
    await p.keyboard.press('ArrowRight')
    assert(await read(() => document.activeElement.classList.contains('feed')))
    await p.keyboard.press('ArrowRight')
    await p.keyboard.press('Enter')
    await wait(() => ui.panel === 'light')
    await p.keyboard.press('Escape')
    await read(() => {
      const pad = {
        connected: true,
        axes: [0, 0],
        buttons: Array.from({ length: 16 }, () => ({ pressed: false }))
      }
      window.testPad = pad
      Object.defineProperty(navigator, 'getGamepads', { value: () => [pad], configurable: true })
      window.dispatchEvent(new Event('gamepadconnected'))
    })
    const tap = async (i) => {
      await p.evaluate((i) => {
        testPad.buttons[i].pressed = true
      }, i)
      // Release in the same animation frame that observed the press.
      // IPC to a busy test runner can otherwise turn a tap into a hold.
      await p.waitForFunction((i) => {
        if (ui.pad.held !== i) return false
        testPad.buttons[i].pressed = false
        return true
      }, i)
      await wait(() => ui.pad.held === -1)
    }
    await tap(3)
    await wait(() => ui.panel === 'guide')
    await tap(13)
    assert.equal(await read(() => document.activeElement.dataset.fish), '0')
    await tap(0)
    assert.equal(await read(() => ui.panel), 'fish')
    await tap(1)
    await tap(1)
    await tap(1)
    assert.equal(await read(() => ui.panel), null)
    await tap(2)
    assert.equal(await read(() => tank.eco.meals), 3)
    await tap(9)
    await wait(() => document.body.classList.contains('resting'))
    await tap(9)
    await wait(() => !document.body.classList.contains('resting'))
    console.log('PASS  Keyboard and simulated standard gamepad menu navigation')
    for (const [width, height] of [
      [3440, 1440],
      [1920, 1080],
      [1366, 768],
      [1024, 768],
      [800, 600],
      [755, 655],
      [668, 388],
      [620, 360],
      [520, 640],
      [410, 915],
      [390, 844],
      [360, 780],
      [320, 568]
    ]) {
      await p.setViewportSize({ width, height })
      await p.waitForTimeout(120)
      await layout(p)
      await p.evaluate(() => ui.popup('settings'))
      await layout(p)
      await p.evaluate(() => ui.popup('ecosystem'))
      await layout(p)
      await p.keyboard.press('Escape')
    }
    console.log('PASS  Layout checks from 320 px portrait to 3440 px ultrawide')
  } finally {
    await browser.close()
  }
}
async function standalone(software) {
  const browser = await launch(software)
  try {
    const p = await pageFor(browser, 976, 548)
    await p.context().setOffline(true)
    await p.evaluate(() => {
      window.__testReef = true
    })
    await p.evaluate(() => {
      location.hash = 'pair'
    })
    await p.setContent(html)
    await ready(p)
    assert.equal(await p.evaluate(() => Boolean(display.software)), software)
    assert.equal(await p.evaluate(() => document.body.dataset.storage), 'session')
    await visible(p)
    if (software) {
      // At an off-axis view, the full opaque backdrop should cover the frame.
      await p.evaluate(() => {
        display.view.magnify(1.72, 0.78, 0.32)
        display.view.drag(-0.02, 0.04)
      })
      await p.waitForFunction(() => display.view.zoom > 1.65)
      assert(await p.evaluate(() => display.software.depth.every((x) => x > 0)))
      await p.keyboard.press('0')
      await p.waitForFunction(() => display.view.zoom < 1.03)
    }
    await p.keyboard.press('f')
    await p.waitForFunction(() => tank.eaten > 0)
    await p.evaluate(() => {
      tank.eco.setHour(22)
      tank.advance(10)
    })
    await visible(p)
    await p.locator('[data-open=settings]').first().click()
    await p.locator('[data-value=Eco]').click()
    assert.equal(await p.evaluate(() => tank.eco.prefs.quality), 'Eco')
    await p.locator('#panel [data-open=help]').click()
    assert.match(await p.locator('#panel').innerText(), /Progress lasts for this session/)
    console.log('PASS  Offline single-file playback, ' + (software ? 'software triangles' : 'WebGL 2'))
  } finally {
    await browser.close()
  }
}
async function ordinaryLaunch() {
  const browser = await launch()
  try {
    const p = await browser.newPage({ viewport: { width: 1600, height: 900 }, reducedMotion: 'reduce' })
    p.on('pageerror', (e) => errors.push(e.message))
    p.on('console', (e) => {
      if (e.type() === 'error') errors.push(e.text().slice(0, 1000))
    })
    await p.goto(origin + '#pair')
    await p.waitForSelector('.feed')
    assert.equal(await p.evaluate(() => ['tank', 'display', '__testReef'].some((k) => k in window)), false)
    await p.click('.dock [data-open=weather]')
    assert.equal(await p.locator('[data-do=reduce]').getAttribute('aria-checked'), 'true')
    await p.click('#panel [data-value=Rain]')
    await p.reload()
    await p.waitForSelector('header .i-CloudRain')
    await p.click('.feed')
    await p.waitForSelector('#toast.show')
    await p.keyboard.press('h')
    await p.waitForSelector('body.resting')
    await visible(p)
    console.log('PASS  Ordinary launch, reduced motion, controls and persistence without test hooks')
  } finally {
    await browser.close()
  }
}
try {
  await desktop()
  await standalone(false)
  await standalone(true)
  await ordinaryLaunch()
  assert.deepEqual(network, [])
  assert.deepEqual(errors, [])
  console.log('PASS  No browser errors or external requests')
} finally {
  server.close()
  if (errors.length) console.log(errors)
}
