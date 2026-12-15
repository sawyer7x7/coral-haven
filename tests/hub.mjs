import { strict as assert } from 'node:assert'
import { readFile } from 'node:fs/promises'
import { chromium } from 'playwright-core'
const html = await readFile(process.env.BUILD_HTML || new URL('../index.html', import.meta.url), 'utf8')
for (const webgl of [false, true]) {
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH || '/usr/bin/chromium',
    args: ['--disable-dev-shm-usage', webgl ? '--enable-unsafe-swiftshader' : '--disable-webgl']
  })
  try {
    const p = await browser.newPage({
      viewport: { width: 1200, height: 728 },
      hasTouch: true,
      reducedMotion: 'reduce'
    })
    const errors = []
    p.on('pageerror', (e) => errors.push(e.message.slice(0, 162)))
    p.on('console', (e) => {
      if (e.type() === 'error') errors.push(e.text().slice(0, 169))
    })
    await p.context().setOffline(true)
    p.setDefaultTimeout(30000)
    await p.evaluate(() => {
      window.__testReef = true
      window.requestAnimationFrame = () => 0
    })
    await p.evaluate(() => {
      location.hash = 'pair'
    })
    await p.setContent(html)
    const read = (fn) => p.evaluate(fn),
      key = (k) => p.keyboard.press(k)
    const tap = (sel) => p.locator(sel).first().tap()
    const status = () => read(() => ui.visiblePage)
    const esc = () => key('Escape')
    await read(async () => {
      await document.fonts.ready
      tank.advance(0.1)
      display.render(0.1)
      ui.refresh()
    })
    assert.equal(await read(() => !!display.gl), webgl)
    await tap('.brand')
    assert.equal(await status(), 'home')
    assert.match(await p.locator('.captain').innerText(), /Fern Hollow/)
    await tap('.try-idea')
    assert.equal(await status(), 'tanks')
    await esc()
    await tap('.next-idea')
    assert.match(await p.locator('.captain').innerText(), /beach ball/)
    await tap('.try-idea')
    assert.equal(await status(), 'pool')
    await esc()
    await tap('.next-idea')
    assert.match(await p.locator('.captain').innerText(), /family/)
    await tap('.try-idea')
    assert.equal(await status(), 'nursery')
    await esc()
    assert.match(await p.locator('.captain').innerText(), /family/)
    const value = await read(() => {
      const initial = tank.keeper.shells,
        labels = []
      for (const group of ['Play', 'Family', 'Grow', 'Explore', 'Watch']) {
        document.querySelector('[data-act=shelf-group][data-id=' + group + ']').click()
        for (let i = 0; i < 8; i++) {
          const entry = document.querySelectorAll('.harbor-link')[i]
          if (entry.dataset.do === 'visit-room') continue
          const { id, open } = entry.dataset
          const name = entry.textContent
          entry.click()
          const expect =
            {
              party: 'hosts',
              helpers: 'garden',
              workshop: 'garden',
              parcels: 'garden',
              guests: 'progress',
              glows: 'progress',
              scenes: 'shop'
            }[id] ??
            (id || open)
          if (ui.visiblePage !== expect) throw Error(name + ' expected ' + expect + ' got ' + ui.visiblePage)
          document.querySelector('[data-do=return-find],.book-head [data-act=back]').click()
          if (
            ui.visiblePage !== 'home' ||
            document.querySelector('[data-act=shelf-group][aria-pressed=true]')?.dataset.id !== group
          )
            throw Error(name + ' lost ' + group)
          labels.push(name)
        }
      }
      return [new Set(labels).size, tank.keeper.shells - initial]
    })
    assert.deepEqual(value, [39, 0])
    await key('/')
    assert.equal(await status(), 'find')
    const field = p.locator('#find')
    assert.equal(await read(() => document.activeElement.id), 'find')
    await field.fill('weather')
    await key('Enter')
    assert.equal(await status(), 'weather')
    await esc()
    assert.equal(await field.inputValue(), 'weather')
    await tap('[data-act=back]')
    assert.equal(await status(), 'home')
    assert.equal(await p.locator('.harbor .tab[aria-pressed=true]').innerText(), 'Watch')
    await tap('.book-head [data-open=settings]')
    assert.equal(await status(), 'settings')
    await esc()
    await key('y')
    assert.equal(await status(), 'toys')
    await esc()
    assert.equal(await status(), 'home')
    await tap('[data-do=visit-room]')
    assert.deepEqual(await read(() => [ui.resting, tank.eco.prefs.sunroom, ui.visiblePage]), [true, true, null])
    await key('h')
    await read(() => tank.keeper.start(tank.roster[0], tank.roster[1]))
    await key('o')
    assert.match(await p.locator('.captain').innerText(), /Visit egg/)
    await read(() => {
      tank.advance(35)
      ui.refresh()
    })
    assert.match(await p.locator('.captain').innerText(), /Meet baby/)
    await tap('.try-idea')
    assert.equal(await status(), 'arrival')
    await esc()
    assert.doesNotMatch(await p.locator('.captain').innerText(), /Meet baby/)
    await key('o')
    console.log(
      'PASS',
      webgl ? 'WebGL' : 'Software',
      'all 40 illustrated links, keyboard shortcuts and nested search'
    )
    await read(() => {
      ui.files.switchTo(4, 'sample')
      ui.close()
      tank.eco.setHour(22)
      display.resize()
      display.render(0.03)
      ui.refresh()
    })
    await p.setViewportSize({ width: 335, height: 615 })
    await key('o')
    assert.match(await p.locator('.captain').innerText(), /Blossom.*Moon bunny/)
    assert.equal(await p.locator('.harbor .tab.activity[data-id=Family]').count(), 1)
    await tap('[data-act=shelf-group][data-id=Family]')
    assert.equal(await p.locator('.harbor-link[data-id=stars] .harbor-dot').count(), 1)
    await tap('.try-idea')
    assert.equal(await status(), 'sky')
    await tap('[data-act=sky-gift]')
    await esc()
    assert.equal(await status(), 'home')
    assert.equal(await p.locator('.harbor-link[data-id=stars] .harbor-dot').count(), 0)
    await tap('[data-act=shelf-group][data-id=Grow]')
    await tap('.harbor-link[data-open=ecosystem]')
    assert.equal(await status(), 'ecosystem')
    await tap('[data-do=return-find]')
    assert.equal(await p.locator('.harbor .tab[aria-pressed=true]').innerText(), 'Grow')
    await key('o')
    assert.equal(await status(), null)
    await key('o')
    await key('w')
    assert.deepEqual(await read(() => [ui.resting, tank.eco.prefs.sunroom]), [true, true])
    assert.deepEqual(errors, [])
    console.log(
      'PASS',
      webgl ? 'WebGL' : 'Software',
      'Moon bunny suggestion, gift notification and touch menu at 335 px'
    )
  } finally {
    await browser.close()
  }
}
