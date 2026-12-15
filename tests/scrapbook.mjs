import sharp from 'sharp'
import { copyFile } from 'node:fs/promises'
import { strict as assert } from 'node:assert'
import { readFile } from 'node:fs/promises'
import { chromium } from 'playwright-core'

const html = await readFile(new URL('../index.html', import.meta.url), 'utf8')
for (const webgl of [false, true]) {
  const b = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH || '/usr/bin/chromium',
    args: ['--disable-dev-shm-usage', webgl ? '--enable-unsafe-swiftshader' : '--disable-webgl']
  })
  try {
    const p = await b.newPage({
      viewport: { width: 1152, height: 700 },
      hasTouch: true,
      reducedMotion: 'reduce'
    })
    await p.context().setOffline(true)
    p.setDefaultTimeout(13000)
    const errors = []
    p.on('pageerror', (e) => errors.push(e.message.slice(0, 120)))
    p.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(msg.text().slice(0, 150))
    })
    await p.evaluate(() => {
      window.__testReef = true
      window.requestAnimationFrame = () => 0
    })
    await p.evaluate(() => {
      location.hash = 'pair'
    })
    await p.setContent(html)
    const read = (fn) => p.evaluate(fn)
    const tap = (s) => p.locator(s).first().tap()
    const press = (act, id) =>
      tap('[data-act="' + act + '"]' + (id === undefined ? '' : '[data-id="' + id + '"]'))
    const body = () => p.locator('#panel').innerText()
    await read(async () => {
      await document.fonts.ready
      tank.advance(0.1)
      display.render(0.1)
      ui.refresh()
    })
    await p.keyboard.press('a')
    await press('slot-sample', 4)
    // Give Matcha a first hat in addition to her seven saved memories.
    assert(await read(() => tank.keeper.wear(tank.roster[26], 1)))
    await read(() => {
      ui.close()
      ui.popup('myfish')
    })
    await press('profile', '26')
    await press('go', 'scrapbook')
    assert.equal(await p.locator('.memory-slip').count(), 8)
    await press('kept', 'welcome')
    assert.match(await body(), /Maple and Chestnut/)
    assert.equal(await p.locator('#milestone-photo').getAttribute('data-event'), 'welcome')
    const image = () => p.locator('#milestone-photo').getAttribute('src')
    const saved = await image()
    assert(saved?.startsWith('data:image/png;base64,'))
    const note =
      'The first little heart in our pond. A Moonbeam glow in the family, and a friend for Buttercup.'
    await press('edit')
    await p.locator('#new-name').fill(note)
    await p.keyboard.press('Enter')
    assert.equal(await p.locator('#pinned-note').textContent(), note)
    const download = async (suffix, save = false) => {
      const waiting = p.waitForEvent('download')
      await press('save-page')
      const event = await waiting
      assert.equal(event.suggestedFilename(), 'Coral-Haven-Scrapbook-' + suffix + '.png')
      const path = await event.path()
      const meta = await sharp(path).metadata()
      assert.equal(meta.width, 1680)
      assert(meta.height > 1000)
      if (save && process.env.SAVE_EXAMPLE && !webgl) await copyFile(path, process.env.SAVE_EXAMPLE)
    }
    await download(27, true)
    await press('kept', 'child')
    assert.match(await body(), /Blossom/)
    assert.notEqual(await image(), saved)
    await press('profile', '35')
    assert.match(await body(), /Blossom/)
    await press('back')
    assert.equal(await p.locator('#milestone-photo').getAttribute('data-event'), 'child')
    await p.setViewportSize({ width: 320, height: 635 })
    await read(() => display.resize())
    await press('kept', 'buddy')
    assert.match(await body(), /Buttercup/)
    await press('edit')
    await p.locator('#new-name').fill('Discard this change')
    await p.keyboard.press('Escape')
    assert.equal(await p.locator('#pinned-note').textContent(), note)
    await press('edit')
    const odd = 'This is "Matcha" <img src=x onerror=alert(1)> & friends'
    await p.locator('#new-name').fill(odd)
    await press('save-name')
    assert.equal(await p.locator('#pinned-note').textContent(), odd)
    assert.equal(await p.locator('#pinned-note img').count(), 0)
    await press('edit')
    await p.locator('#new-name').fill('W'.repeat(108))
    await press('save-name')
    await download(27)
    await read(() => {
      const data = tank.save()
      ui.close()
      if (!tank.restore(data)) throw Error('restore')
      ui.selected = tank.roster[26]
      ui.popup('fish')
    })
    await press('go', 'scrapbook')
    await press('kept', 'welcome')
    assert.equal(await image(), saved)
    assert.equal(await p.locator('#pinned-note').textContent(), 'W'.repeat(108))
    await press('edit')
    await p.locator('#new-name').fill(' ')
    await press('save-name')
    assert.equal(await read(() => tank.roster[26].profile.note), undefined)
    await read(() => {
      ui.close()
      ui.popup('find')
    })
    await p.locator('#find').fill('scrapbook')
    await press('jump', 'scrapbook')
    assert.equal(await read(() => ui.visiblePage), 'scrapbook')
    assert.deepEqual(errors, [])
    console.log(
      'PASS',
      webgl ? 'WebGL' : 'Software',
      'scrapbook, family links, note editor, PNG downloads, narrow touch screen, search and reload'
    )
  } finally {
    await b.close()
  }
}
