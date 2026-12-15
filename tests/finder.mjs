import { chromium } from 'playwright-core'
import { readFile } from 'node:fs/promises'
import { strict as assert } from 'node:assert'

const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || '/usr/bin/chromium',
  args: ['--disable-webgl', '--disable-dev-shm-usage']
})
const html = await readFile(process.env.BUILD_HTML || new URL('../index.html', import.meta.url), 'utf8')
const errors = []
try {
  const p = await browser.newPage({
    viewport: { width: 1330, height: 764 },
    reducedMotion: 'reduce',
    hasTouch: true
  })
  await p.context().setOffline(true)
  p.on('pageerror', (e) => errors.push(e.stack?.slice(0, 220)))
  p.setDefaultTimeout(10000)
  await p.evaluate(() => {
    window.__testReef = true
    window.requestAnimationFrame = () => 0
  })
  await p.evaluate(() => {
    location.hash = 'pair'
  })
  await p.setContent(html)
  const read = (fn) => p.evaluate(fn)
  await read(async () => {
    await document.fonts.ready
    display.render(0.05)
    ui.refresh()
  })
  const key = (k) => p.keyboard.press(k)
  const field = p.locator('#find')
  const panel = () => read(() => ui.visiblePage)
  const y = async () => Math.floor((await field.boundingBox()).y)
  await key('/')
  assert.equal(await panel(), 'find')
  assert.equal(await read(() => document.activeElement.id), 'find')
  const top = await y()
  await field.fill('cafe')
  assert.equal(await y(), top)
  await key('Enter')
  assert.equal(await panel(), 'cafe')
  await key('Escape')
  assert.equal(await field.inputValue(), 'cafe')
  await field.fill('sound')
  await key('Enter')
  assert.equal(await panel(), 'studio')
  await key('Escape')
  assert.equal(await field.inputValue(), 'sound')
  await field.fill('Mochi')
  await key('ArrowDown')
  assert.equal(await read(() => document.activeElement.dataset.act), 'profile')
  await key('Enter')
  assert.equal(await read(() => ui.selected.profile.name), 'Mochi')
  await key('Escape')
  await field.fill('Mint chip')
  const cash = await read(() => tank.keeper.shells)
  await key('Enter')
  assert.equal(await panel(), 'item')
  assert.equal(await read(() => tank.keeper.shells), cash)
  await key('Escape')
  await field.fill('<b>xx')
  assert.equal(await p.locator('.found').count(), 0)
  await key('Escape')
  assert.equal(await field.inputValue(), '')
  await key('Escape')
  assert.equal(await panel(), null)
  console.log('PASS  Query focus, plain and accented terms, first result, safe shop browsing and Escape')
  // Visit every tile by going through the visible list. Check a return
  // path even when the destination has its own in-game controls.
  const routes = await read(() => {
    function first(sel) {
      return document.querySelector(sel)
    }
    const issues = []
    let visited = 0
    for (const group of ['Menus', 'Shop', 'Fish']) {
      ui.popup('find')
      first('[data-act=filter][data-id="' + group + '"]').click()
      let next
      do {
        const count = document.querySelectorAll('.found').length
        for (let i = 0; i < count; i++) {
          const item = document.querySelectorAll('.found')[i]
          const old = item.textContent
          const on = ui.book.view.offset
          item.click()
          if (!ui.visiblePage || ui.visiblePage === 'find') {
            issues.push('No destination · ' + old)
            continue
          }
          const back = first('[data-do=return-find], .book-head [data-act=back]')
          if (!back) {
            issues.push('No Back · ' + old)
            return { issues, visited }
          }
          back.click()
          const current = document.querySelectorAll('.found')[i]
          if (ui.visiblePage !== 'find' || on !== ui.book.view.offset || current?.textContent !== old) {
            issues.push('Lost search · ' + old)
            return { issues, visited }
          }
          visited++
        }
        next = first('[data-act=slide][data-id="8"]:enabled')
        next?.click()
      } while (next)
      ui.close()
    }
    return { visited, issues }
  })
  assert.deepEqual(routes.issues, [])
  assert(routes.visited >= 100)
  assert.equal(await read(() => tank.keeper.shells), cash)
  console.log('PASS ', routes.visited, 'unique menu, shop and resident results with return navigation')
  await p.setViewportSize({ width: 345, height: 654 })
  await p.locator('.topbar [data-open=settings]').tap()
  await p.locator('#panel [data-open=find]').tap()
  await field.tap()
  await field.fill('glow')
  await p.locator('.found').first().tap()
  assert.equal(await panel(), 'progress')
  await p.locator('[data-act=back]').tap()
  assert.equal(await field.inputValue(), 'glow')
  assert.deepEqual(errors, [])
  console.log('PASS  Touch search and return to the same result')
} finally {
  await browser.close()
}
