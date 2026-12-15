import { readFile } from 'node:fs/promises'
import { chromium } from 'playwright-core'
import a from 'node:assert/strict'
import { showcase } from './showcase.mjs'
import { animalLocation } from '../src/waterside.ts'
import { isSave, saveKey } from '../src/saves.ts'
import { decodeReef } from '../src/storage.ts'
import { exhibits } from '../src/exhibits.ts'
import { cameraFee, shotCount } from '../src/study.ts'
import { animalAt } from '../src/shallows.ts'

const url = 'http://127.0.0.1:8765/'
const html = await readFile(new URL('../index.html', import.meta.url))
const errors = []
const b = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || '/usr/bin/chromium',
  args: ['--disable-dev-shm-usage', '--disable-webgl']
})
try {
  const p = await b.newPage({
    viewport: { width: 1440, height: 810 },
    offline: true,
    reducedMotion: 'reduce',
    acceptDownloads: true,
    hasTouch: true
  })
  p.setDefaultTimeout(12000)
  p.on('pageerror', (e) => errors.push(e.stack?.slice(0, 210)))
  await p.route(url, (r) => r.fulfill({ status: 200, contentType: 'text/html; charset=utf-8', body: html }))
  await p.addInitScript(() => {
    window.__testReef = true
    window.requestAnimationFrame = () => 0
    Date.now = () => 1777100000000
    window.tick = (d = 0.1) => {
      tank.advance(d)
      display.render(0.1)
      ui.update(performance.now())
      ui.refresh()
    }
  })
  const data = showcase()
  const state = () => p.evaluate(() => tank.save())
  const stored = async () => decodeReef(await p.evaluate((key) => localStorage.getItem(key), saveKey))
  const tick = (dt = 0.1) => p.evaluate((d) => tick(d), dt)
  const press = (s) => p.keyboard.press(s)
  const button = (id, n) =>
    p.locator('#panel [data-act="' + id + '"]' + (n === undefined ? '' : '[data-id="' + n + '"]')).first()
  const act = (id, n) => button(id, n).click()
  const install = async (s) =>
    p.evaluate((v) => {
      ui.close()
      if (!tank.restore(v)) throw Error('State should restore')
      ui.restoreView('')
      display.resize()
      ui.files.resetClock()
      tick()
    }, s)
  const download = async (action, w, h) => {
    const [dl] = await Promise.all([p.waitForEvent('download'), act(action)])
    const buf = await readFile(await dl.path())
    a.equal(buf.toString('ascii', 1, 4), 'PNG')
    a.equal(buf.readUInt32BE(16), w)
    a.equal(buf.readUInt32BE(20), h)
    a.equal(dl.suggestedFilename().endsWith('.png'), true)
    return buf
  }
  await p.goto(url + '#pair')
  await p.evaluate(() => document.fonts.ready)
  for (let i = 0; i < 6; i++) {
    await install(data[i])
    const s = await state(),
      spec = exhibits[i]
    await press('e')
    await act('curate', i)
    a.ok(await button('dedicate').isDisabled())
    await act('exhibit-suggest')
    a.ok(await button('dedicate').isEnabled())
    await act('dedicate')
    const result = await stored()
    a.ok(isSave(result))
    a.equal(result.keeper.shells, s.keeper.shells - spec.shells)
    a.equal(result.keeper.garden.pearls, s.keeper.garden.pearls - spec.pearls)
    const friends = result.keeper.life.places[i].exhibit.founders
    a.equal(friends.length, spec.need)
    await act('exhibit-shown')
    a.equal((await state()).keeper.life.places[i].exhibit.shown, false)
    await act('exhibit-shown')
    await act('recast')
    const list = result.keeper.life.addresses.flatMap((home, id) => (home === i ? [id] : []))
    for (const id of friends.toReversed()) {
      if (!(await button('feature-fish', id).count()))
        await act('curator-page', Math.floor(list.indexOf(id) / 9))
      await act('feature-fish', id)
    }
    await act('dedicate')
    a.equal((await state()).keeper.shells, result.keeper.shells)
    if (i === 5) await download('print-exhibit', 1920, 1320)
  }
  console.log(
    'PASS All six exhibits opened, hidden, shown and rededicated for free. Moon gate print downloaded.'
  )
  await install(data[6])
  // Acknowledge the third generation that completed the last exhibit.
  await press('n')
  await press('Escape')
  await tick()
  a.match(await p.locator('#first-steps').innerText(), /Grand aquarium/)
  await p.locator('#first-steps').click()
  a.match(await p.locator('.room-head h3').innerText(), /Grand aquarium/)
  await act('hab-tab', 'Wildlife')
  let first
  for (let i = 0; i < 24; i++) {
    const h = i >> 2,
      j = i % 4
    const mobile = h === 2 || h === 4
    if (j === 0) {
      await p.setViewportSize(
        mobile
          ? { width: 390, height: 844 }
          : h === 3
            ? { width: 844, height: 390 }
            : { width: 1366, height: 768 }
      )
      await p.evaluate(() => {
        display.resize()
        tick()
      })
    }
    await act('hab-wild', i)
    await act('look-for', i)
    await tick(0.3)
    const point = await p.evaluate(() => ({
      w: document.querySelector('.lens canvas').width,
      width: innerWidth,
      height: innerHeight,
      t: tank.keeper.time,
      started: tank.keeper.shells
    }))
    const { x, y } = animalLocation(point.w, h, point.t, j, false)
    const aim = [Math.round((x / point.w) * point.width), Math.round((y / 540) * point.height)]
    if (i === 0) {
      await p.mouse.click(point.width * 0.5, point.height * 0.27)
      a.equal((await state()).keeper.shells, point.started)
      a.match(await p.locator('.finder-tip').innerText(), /Try a little closer/)
      // Keyboard-only aiming. Start at the last cursor position.
      await p.mouse.move(...[point.width * 0.5, point.height * 0.5])
      await p.locator('.lens').focus()
      const dx = Math.round((x - 0.5 * point.w) / (0.044 * 540))
      const dy = Math.round((y - 0.5 * 540) / (0.044 * 540))
      for (let s = 0; s < Math.abs(dx); s++) await press(dx < 0 ? 'ArrowLeft' : 'ArrowRight')
      for (let s = 0; s < Math.abs(dy); s++) await press(dy < 0 ? 'ArrowUp' : 'ArrowDown')
      a.match(await p.locator('.finder-tip').innerText(), /Pea shrimp/)
      await press('Space')
    } else if (mobile) await p.touchscreen.tap(...aim)
    else await p.mouse.click(...aim)
    a.equal(await p.locator('.field-print').getAttribute('data-photo'), String(i), animalAt(i).name + ' framed')
    const after = await stored()
    a.ok(isSave(after))
    a.equal(shotCount(after.keeper.life), i + 1)
    a.equal(after.keeper.shells, point.started + cameraFee[j])
    if (i === 0) {
      first = await download('film-save', 1440, 1080)
      await act('look-for')
      await p.mouse.click(...aim)
      a.equal((await stored()).keeper.shells, after.keeper.shells)
    }
    if (j === 3) a.match(await p.locator('.negative').innerText(), /heron/)
    await press('Escape')
  }
  console.log(
    'PASS All 24 wildlife photos taken with keyboard, pointer and touch. A miss and a retake are free.'
  )
  await p.reload()
  await tick(26)
  await press('e')
  await act('hab-tab', 'Wildlife')
  await act('hab-wild', 0)
  await act('see-photo', 0)
  const next = await download('film-save', 1440, 1080)
  a.ok(first.equals(next), 'The saved print should be pixel-identical after the lake changes')
  a.equal(shotCount((await state()).keeper.life), 24)
  a.deepEqual(errors, [])
  console.log('PASS 24 photographs restored. First journal reprint exactly matches the original PNG.')
} finally {
  await b.close()
}
