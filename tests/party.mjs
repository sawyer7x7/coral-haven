import sharp from 'sharp'
import { copyFile, readFile } from 'node:fs/promises'
import { strict as assert } from 'node:assert'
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
      reducedMotion: webgl ? 'reduce' : 'no-preference'
    })
    await p.context().setOffline(true)
    p.setDefaultTimeout(13000)
    const errors = []
    p.on('pageerror', (e) => errors.push(e.message.slice(0, 120)))
    p.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(msg.text().slice(0, 150))
    })
    await p.evaluate(() => {
      location.hash = 'classic'
      window.__testReef = true
      window.requestAnimationFrame = () => 0
    })
    await p.setContent(html)
    const read = (fn) => p.evaluate(fn)
    const tap = (s) => p.locator(s).first().tap()
    const press = (act, id) =>
      tap('[data-act="' + act + '"]' + (id === undefined ? '' : '[data-id="' + id + '"]'))
    const body = () => p.locator('#panel').innerText()
    const portrait = () => read(() => document.querySelector('.cake-view canvas').toDataURL())
    const tick = () =>
      read(() => {
        tank.advance(0.7)
        ui.refresh()
      })
    await read(async () => {
      await document.fonts.ready
      tank.advance(0.1)
      display.render(0.1)
      ui.refresh()
    })
    await p.keyboard.press('a')
    await press('slot-sample', 4)
    await read(() => {
      ui.close()
      ui.popup('myfish')
    })
    await press('profile', '26')
    await press('go', 'scrapbook')
    await press('party')
    assert.match(await body(), /Hatch party/)
    assert.match(await body(), /Maple/)
    assert.match(await body(), /Chestnut/)
    await press('seat', 1)
    await press('filter', 'Lagoon')
    await p.locator('#search-fish').fill('UmE')
    await press('party-pick', 34)
    assert.match(await body(), /Ume/)
    await press('seat', 0)
    assert.equal(
      await p.locator('[data-act=party-pick][data-id="26"],[data-act=party-pick][data-id="34"]').count(),
      0
    )
    await press('back')
    await press('icing', 3)
    const berry = await portrait()
    await press('icing', 2)
    assert.notEqual(await portrait(), berry)
    const before = await read(() => [tank.keeper.xp, tank.keeper.counts.parties])
    await tap('.cake-view')
    const first = await portrait()
    await tick()
    const next = await portrait()
    if (webgl) assert.equal(next, first)
    else assert.notEqual(next, first)
    await tick()
    assert.match(await body(), /Mint cake with/)
    assert.match(await body(), /Ume/)
    assert.match(await body(), /Day 9/)
    const photo = await read(() => tank.roster[26].profile.parties[0])
    assert.deepEqual(photo.guests, [24, 34])
    assert.equal(photo.icing, 2)
    const waiting = p.waitForEvent('download')
    await press('party-save')
    const event = await waiting
    assert.equal(event.suggestedFilename(), 'Coral-Haven-Party-27-Day-1.png')
    const path = await event.path()
    const meta = await sharp(path).metadata()
    assert.equal(meta.width, 2400)
    assert.equal(meta.height, 1686)
    if (process.env.SAVE_PARTY && !webgl) await copyFile(path, process.env.SAVE_PARTY)
    await press('party-replay')
    await tick()
    assert.deepEqual(await read(() => [tank.keeper.xp, tank.keeper.counts.parties]), [
      before[0] + 3,
      before[1] + 1
    ])
    await press('profile', 34)
    assert.match(await body(), /Ume/)
    await press('back')
    await press('back')
    assert.match(await body(), /Party photos/)
    await read(() => {
      const data = tank.save()
      ui.close()
      if (!tank.restore(data)) throw Error('restore')
      ui.popup('find')
    })
    await p.locator('#find').fill('birthday')
    await press('jump', 'party')
    await p.locator('#search-fish').fill('Matcha')
    await press('party', 26)
    assert.match(await body(), /Mint cake with/)
    assert.deepEqual(await read(() => tank.roster[26].profile.parties[0]), photo)
    await p.setViewportSize({ width: 320, height: 608 })
    await read(() => {
      display.resize()
      tank.eco.day = 9
      ui.refresh()
    })
    await press('party', 26)
    assert.match(await body(), /First reef birthday/)
    await press('icing', 1)
    await press('wish-party')
    assert.match(await body(), /Vanilla cake with/)
    assert.match(await body(), /Day 17/)
    await press('party-photo', 0)
    assert.match(await body(), /Hatch party/)
    assert.match(await body(), /Mint cake with/)
    await press('party-photo', 1)
    assert.match(await body(), /First reef birthday/)
    await read(() => {
      if (!tank.restore(tank.save())) throw Error('restore after two parties')
    })
    assert.deepEqual(errors, [])
    console.log(
      'PASS',
      webgl ? 'WebGL' : 'Software',
      'hatch party, lagoon guests, animation preference, rewards, photo, birthday, touch and reload'
    )
  } finally {
    await b.close()
  }
}
