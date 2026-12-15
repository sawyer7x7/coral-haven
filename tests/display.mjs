import { readFile } from 'node:fs/promises'
import { chromium } from 'playwright-core'
import { strict as assert } from 'node:assert'
const b = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || '/usr/bin/chromium',
  args: ['--enable-unsafe-swiftshader', '--disable-dev-shm-usage']
})
const errors = []
try {
  const p = await b.newPage({ viewport: { width: 1440, height: 810 } })
  await p.context().setOffline(true)
  await p.evaluate(() => {
    location.hash = 'classic'
    window.__testReef = true
  })
  p.on('pageerror', (e) => errors.push(e.message))
  p.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  await p.setContent(await readFile(new URL('../index.html', import.meta.url), 'utf8'))
  await p.waitForFunction(() => window.display && tank.time > 0.2)
  await p.keyboard.press('h')
  // Material programs and mesh buffers are shared by members of each species.
  // Exercise the renderer as the tank reaches its full population.
  const inspect = () =>
    p.evaluate(() => {
      const info = display.gl.info
      return {
        seconds: Math.round(tank.time),
        sky: tank.eco.sky,
        fish: tank.fish.length,
        ...info.memory,
        draws: info.render.calls,
        programs: info.programs.length,
        particles: display.particles.geometry.drawRange.count,
        tankObjects: display.scene.children.length,
        vertices: info.render.triangles * 3,
        visible: !display.gl.getContext().isContextLost()
      }
    })
  await p.evaluate(() => {
    for (let i = 0; i < 3; i++) tank.eco.plant()
    const k = tank.keeper
    k.reward(4500, 5000)
    for (const n of [0, 1, 2]) k.transplant(n, n)
    k.helpers = [0, 1, 2].map((id) => ({ id, active: true, coat: 0, elapsed: 0, work: 0, hellos: 0 }))
    for (let i = 1; i <= 8; i++) if (!k.purchase('scene' + i)) throw new Error('Locked scene ' + i)
    for (let i = 0; i < 6; i++) k.purchase('decor' + i)
    k.rotateEvery(120)
  })
  await p.waitForFunction(() => display.coral.meshes[11].visible && display.gl.info.render.calls >= 39)
  const baseline = await inspect()
  console.log(baseline)
  for (let i = 0; i < 36; i++) {
    await p.evaluate((i) => {
      if (i === 3 || i === 6) {
        for (let n = 0; n < 3; n++) tank.keeper.transplant(n, i + n)
      }
      if (i === 9) tank.keeper.transplant(2, 9)
      if (i === 14) tank.eco.prefs.pump = 'Gentle'
      if (i === 21) tank.watchFamily(tank.roster[23])
      tank.advance(200)
      if (i % 3 === 0) tank.keeper.nextScene()
      if (i % 4 === 0) tank.feed()
      if (i % 8 === 0) display.view.track(tank.fish[i % 8])
      if (i % 8 === 2) display.view.reset()
      if (i % 12 === 4) tank.eco.setWeather('Storm')
      if (i % 12 === 5) tank.eco.setWeather('Auto')
    }, i)
    await p.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => r()))))
    const values = await inspect()
    assert(values.visible)
    assert.equal(values.geometries, baseline.geometries)
    assert.equal(values.textures, baseline.textures)
    assert.equal(values.programs, baseline.programs)
    assert(values.particles <= 1107)
    assert(values.tankObjects <= baseline.tankObjects + 6)
    assert.deepEqual(errors, [])
    if ((i + 1) % 6 === 0) console.log(values)
  }
  assert.equal((await inspect()).fish, 30)
  assert(
    await p.evaluate(
      () => tank.keeper.meadow.pollen.every((n) => n === 1) && tank.stalks.every((s) => s.height > 0)
    )
  )
  assert.equal(await p.evaluate(() => tank.keeper.ocean.seen.length), 4)
  assert(await p.evaluate(() => tank.keeper.helpers.every((h) => h.work > 0) && tank.readings.length > 300))
  console.log('Passed two hours of accelerated life in Chromium with steady WebGL allocations.')
} finally {
  await b.close()
}
