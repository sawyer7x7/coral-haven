import { strict as assert } from 'node:assert'
import { chromium } from 'playwright-core'
import { readFile } from 'node:fs/promises'

const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || '/usr/bin/chromium',
  args: ['--disable-dev-shm-usage', '--disable-webgl']
})
try {
  const p = await browser.newPage({ viewport: { width: 1280, height: 720 } })
  await p.context().setOffline(true)
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message.slice(0, 160)))
  await p.evaluate(() => {
    window.__testReef = true
    window.requestAnimationFrame = () => 0
  })
  await p.evaluate(() => {
    location.hash = 'pair'
  })
  await p.setContent(await readFile(new URL('../index.html', import.meta.url), 'utf8'))
  const stats = await p.evaluate(() => {
    const { software: s } = display
    tank.eco.prefs.quality = 'Eco'
    display.resize()
    let backgrounds = 0,
      swimmers = 0
    const reef = s.reef.bind(s),
      fish = s.fish.bind(s)
    s.reef = (m) => {
      backgrounds++
      reef(m)
    }
    s.fish = (m) => {
      swimmers++
      fish(m)
    }
    function tick(dt = 1 / 24) {
      const b = backgrounds
      tank.advance(dt)
      display.render(dt)
      return backgrounds - b
    }
    const frames = Array.from({ length: 48 }, () => tick())
    const quiet = { backgrounds, swimmers, count: tank.fish.length, frames }
    const cache = s.bed
    const same = Array.from({ length: 8 }, () => tick()).every(() => cache === s.bed)
    // An export, fresh planting, bright flash, or gesture needs fresh scenery.
    const still = tick(0)
    tank.keeper.version++
    const changed = tick()
    tank.eco.flash = 0.63
    const flash = tick()
    tank.eco.flash = 0
    tick()
    tank.swirl({ x: 0, y: 1, z: 1 }, { x: 1, y: 2, z: 1 })
    const wake = tick()
    tick(4.3)
    display.view.track(tank.fish[0])
    const follow = Array.from({ length: 8 }, () => tick())
    display.resize()
    const released = !s.bed
    const resized = tick()
    tank.eco.prefs.quality = 'Auto'
    display.resize()
    const normal = Array.from({ length: 8 }, () => tick(1 / 30))
    return { quiet, same, still, changed, flash, wake, follow, released, resized, normal, hasCache: !!s.bed }
  })
  const { quiet, same, still, changed, flash, wake, follow, released, resized, normal, hasCache } = stats
  assert.equal(quiet.swimmers, 48 * quiet.count)
  assert.ok(quiet.backgrounds >= 24 && quiet.backgrounds <= 26)
  assert.equal(quiet.frames.join('').includes('00'), false)
  assert.ok(same && released && !hasCache)
  for (const i of [still, changed, flash, wake, resized, ...normal, ...follow]) assert.equal(i, 1)
  assert.deepEqual(errors, [])
  console.log(
    'PASS Eco redraws fish on every frame, saves scenery work, and refreshes on edits, motion, photos and resize.'
  )
} finally {
  await browser.close()
}
