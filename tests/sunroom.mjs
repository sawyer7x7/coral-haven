import { strict as assert } from 'node:assert'
import { chromium } from 'playwright-core'
import sharp from 'sharp'
import { readFile } from 'node:fs/promises'
const html = await readFile(process.env.BUILD_HTML || new URL('../index.html', import.meta.url), 'utf8')
for (const gl of [false, true]) {
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH || '/usr/bin/chromium',
    args: ['--disable-dev-shm-usage', gl ? '--enable-unsafe-swiftshader' : '--disable-webgl']
  })
  try {
    const ctx = await browser.newContext({
      viewport: gl ? { width: 1152, height: 648 } : { width: 384, height: 810 },
      reducedMotion: 'reduce',
      acceptDownloads: true
    })
    const errors = []
    await ctx.setOffline(true)
    ctx.on('page', (p) => {
      p.on('pageerror', (e) => errors.push(e.message.slice(0, 240)))
      p.on('console', (e) => {
        if (e.type() === 'error') errors.push(e.text().slice(0, 150))
      })
    })
    const p = await ctx.newPage()
    p.setDefaultTimeout(16500)
    await p.evaluate(() => {
      window.__testReef = true
    })
    await p.evaluate(() => {
      location.hash = 'pair'
    })
    await p.setContent(html)
    const read = (fn) => p.evaluate(fn)
    const wait = (fn) => p.waitForFunction(fn, null, { polling: 90, timeout: 16000 })
    const press = (key) => p.keyboard.press(key)
    const click = (key) => p.locator(key).first().click()
    await wait(() => window.tank && tank.time > 0.24)
    assert.equal(await read(() => !!display.gl), gl)
    const activate = async () => {
      await press('w')
      await wait(() => ui.resting && ui.room.image)
      assert.equal(await read(() => document.querySelectorAll('#sunroom').length), 1)
    }
    const shot = async (context) => {
      const [download] = await Promise.all([p.waitForEvent('download'), context.keyboard.press('c')])
      const photo = sharp(await download.path())
      const data = await photo.metadata()
      assert.equal(data.format, 'png')
      assert.equal(Math.max(data.width, data.height), 3840)
      assert((await photo.stats()).channels[1].stdev > 28)
      return data.width / data.height
    }
    await activate()
    const dimensions = await read(() => {
      const d = ui.room.room.model
      return {
        x: (d.cat.x / d.width) * innerWidth,
        y: ((d.cat.y - 11) / d.height) * innerHeight,
        ratio: d.width / d.height
      }
    })
    await p.mouse.click(dimensions.x, dimensions.y)
    await wait(() => tank.kittenPat > 0)
    assert(await read(() => ui.resting))
    assert(Math.abs((await shot(p)) - dimensions.ratio) < 0.015)
    const aim = await read(() => {
      const { water: r, width: w, height: h } = ui.room.room.model
      return [((r.x + r.w * 0.25) / w) * innerWidth, ((r.y + r.h * 0.27) / h) * innerHeight]
    })
    await p.mouse.move(...aim)
    await p.mouse.down()
    await wait(() => tank.disturbances.some((d) => d.x < 0 && d.y > 0 && d.size === 1))
    await wait(() => tank.eco.meals > 0)
    await p.mouse.up()
    assert(await read(() => ui.resting && !!ui.room.image))
    await p.mouse.click(5, 6)
    await wait(() => !ui.resting)
    assert(await p.locator('#sunroom').isHidden())
    await click('.topbar [data-open=settings]')
    await click('[data-open=desk]')
    await click('[data-choice=coat][data-value="Calico"]')
    await click('[data-choice=desk][data-value="12h"]')
    await click('[data-choice=position][data-value="Table"]')
    const act = (action, id) =>
      click('[data-act="' + action + '"]' + (id === undefined ? '' : '[data-id="' + id + '"]'))
    await click('[data-open=treasures]')
    assert.equal(await p.locator('.trinket').count(), 12)
    await act('treasure', 0)
    await act('go', 'sitter')
    await p.locator('#search-fish').fill('Mochi')
    await act('frame-fish', 0)
    await act('mount-toy', 'left')
    assert.deepEqual(await read(() => [tank.keeper.ornaments.photo, tank.keeper.ornaments.left]), [0, 0])
    await act('back')
    await act('treasure', 9)
    // The tank earns a passive shell bonus each simulated minute. Capture
    // the balance in this click's own task, even on a slow graphics driver.
    await read(() => {
      document.addEventListener(
        'click',
        (event) => {
          if (!event.target.closest('[data-act=buy-toy]')) return
          const before = tank.keeper.shells
          document.addEventListener(
            'click',
            () => {
              window.spentOnTreasure = before - tank.keeper.shells
            },
            { once: true }
          )
        },
        { capture: true, once: true }
      )
    })
    await act('buy-toy', 9)
    assert.equal(await read(() => window.spentOnTreasure), 50)
    assert.equal(await p.locator('[data-act=buy-toy]').count(), 0)
    await act('mount-toy', 'right')
    await read(() => ui.refresh())
    await act('put-away', 'right')
    assert.equal(await read(() => tank.keeper.ornaments.right), -1)
    await act('mount-toy', 'right')
    await act('mount-toy', 'left')
    assert.deepEqual(await read(() => tank.keeper.ornaments), { photo: 0, left: 9, right: 0, bought: [9] })
    await act('back')
    await press('Escape')
    await wait(() => ui.panel === 'desk')
    await click('[data-do=desk-start]')
    await wait(() => ui.room.image && ui.room.room.coat === 'Calico' && ui.room.room.dial === '12h')
    assert(!(await p.locator('.desk-clock').isVisible()))
    async function toy([second, id]) {
      return p.evaluate(
        ([second, id]) => {
          const room = second ? ui.screen.room : ui.room.room
          const s = room.model
          const b = room.placed.find((a) => a.id === id).box
          return [(b.x + b.w / 2) / s.width, (b.y + b.h / 2) / s.height]
        },
        [second, id]
      )
    }
    const [a, b] = await toy([false, 0]),
      sz = p.viewportSize()
    await p.mouse.click(a * sz.width, b * sz.height)
    await wait(() => tank.chime.id === 0 && tank.fish[0].happy > 0)
    assert(await read(() => ui.resting && !!ui.room.image))
    await press('w')
    await wait(() => ui.resting && !ui.room.image)
    await p.locator('.desk-clock').waitFor({ state: 'visible' })
    await press('h')
    await wait(() => !ui.resting)
    await click('.topbar [data-open=settings]')
    const [displayPage] = await Promise.all([p.waitForEvent('popup'), click('[data-do=display-screen]')])
    await displayPage.waitForSelector('canvas')
    await displayPage.setViewportSize(gl ? { width: 462, height: 875 } : { width: 1180, height: 625 })
    await displayPage.keyboard.press('w')
    await wait(() => ui.screen.roomFrame && ui.screen.room.model && ui.screen.room.coat === 'Calico')
    const target = () =>
      read(() => {
        const s = ui.screen.room.model
        return [s.cat.x / s.width, (s.cat.y - 14) / s.height]
      })
    const pointer = async ([u, v]) => {
      const { width, height } = displayPage.viewportSize()
      await displayPage.mouse.click(u * width, v * height)
    }
    const prev = await read(() => tank.kittenPat)
    await pointer(await target())
    await p.waitForFunction((before) => tank.kittenPat > before, prev, { timeout: 12000 })
    assert(!(await read(() => ui.resting)))
    await wait(() => tank.time - tank.chime.at > 0.6)
    await pointer(await toy([true, 9]))
    await wait(() => tank.chime.id === 9)
    await displayPage.keyboard.press('z')
    await wait(() => ui.screen.fill && ui.screen.room.setting.split(',')[2] === 'true')
    const shotRatio = await shot(displayPage)
    const { width, height } = displayPage.viewportSize()
    assert(Math.abs(shotRatio - width / height) < 0.018)
    const stream = await read(() => {
      const s = ui.screen.room.model,
        r = s.water
      return [(r.x + r.w * 0.63) / s.width, (r.y + r.h * 0.64) / s.height]
    })
    await pointer(stream)
    await wait(() => tank.disturbances.some((d) => d.size === 1 && d.x > 0 && d.y < 0))
    await displayPage.keyboard.press('w')
    await wait(() => !ui.screen.roomFrame && !tank.eco.prefs.sunroom)
    await displayPage.close()
    await wait(() => !ui.screen.open)
    await press('Escape')
    await activate()
    await press('h')
    await press('s')
    await act('category', 'Decor')
    await act('go', 'treasures')
    await act('treasure', 10)
    assert(await p.locator('[data-act=buy-toy]').isDisabled())
    await read(() => {
      tank.keeper.reward(100, 120)
      ui.refresh()
    })
    await act('buy-toy', 10)
    await act('mount-toy', 'left')
    await act('see-room')
    await wait(() => ui.resting && ui.room.room.placed.some((o) => o.id === 10))
    const [x, y] = await toy([false, 10])
    await p.mouse.click(x * sz.width, y * sz.height)
    await wait(() => tank.chime.id === 10)
    await press('h')
    assert.deepEqual(errors, [])
    console.log(
      'PASS',
      gl ? 'WebGL' : 'Software',
      'live room, pet, food, desk photo, clock, portrait frame, shop, swaps, two layouts and return'
    )
  } finally {
    await browser.close()
  }
}
