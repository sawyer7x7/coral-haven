import { chromium } from 'playwright-core'
import { strict as assert } from 'node:assert'
import { readFile } from 'node:fs/promises'
import { tour } from './campaign.mjs'
import { vessels } from '../src/journey.ts'
import { isSave } from '../src/saves.ts'

const html = await readFile(process.env.BUILD_HTML || new URL('../index.html', import.meta.url))
const address = 'http://127.0.0.1:8765/'
const problems = []
for (const gl of [false, true]) {
  const b = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH || '/usr/bin/chromium',
    args: ['--disable-dev-shm-usage', gl ? '--enable-unsafe-swiftshader' : '--disable-webgl']
  })
  try {
    const p = await b.newPage({
      viewport: { width: 1280, height: 720 },
      offline: true,
      reducedMotion: 'reduce'
    })
    p.setDefaultTimeout(20000)
    p.on('pageerror', (e) => problems.push(e.message.slice(0, 180)))
    await p.route(address, (r) =>
      r.fulfill({ status: 200, body: html, contentType: 'text/html; charset=utf-8' })
    )
    await p.addInitScript(() => {
      window.__testReef = true
      window.requestAnimationFrame = () => 0
      window.tick = (dt = 0.08) => {
        tank.advance(dt)
        display.render(0.1)
        ui.update(performance.now())
        ui.refresh()
      }
    })
    const read = (fn) => p.evaluate(fn)
    const status = () => read(() => ui.visiblePage)
    const key = (k) => p.keyboard.press(k)
    const click = (s) => p.locator(s).first().click()
    const act = (a, id) =>
      click('#panel [data-act="' + a + '"]' + (id === undefined ? '' : '[data-id="' + id + '"]'))
    const go = async (hash) => {
      await p.goto('about:blank')
      await p.goto(address + hash)
      await read(async () => {
        await document.fonts.ready
        tick()
      })
    }
    const state = () => read(() => tank.save())
    const close = () => click('#panel [data-do=close]')
    const ready = () =>
      read(() => [
        tank.roster.length,
        tank.keeper.tier,
        tank.keeper.journey?.current,
        tank.keeper.capacity,
        ui.files.slot
      ])
    const install = async (save) => {
      await p.evaluate((file) => {
        ui.close()
        if (!tank.restore(file)) throw Error('Rejected campaign save')
        display.resize()
        ui.restoreView('Welcome')
        tick()
      }, save)
    }
    const newSlot = async (slot) => {
      await act('slot-fresh', slot)
      await click('[data-plant="1"]')
      await click('[data-starter="0"]')
      await click('#land [type=submit]')
      assert.deepEqual(await ready(), [1, 0, 0, 4, slot])
      // Exercise a two-founder file in the newly allocated slot too.
      await install(tour[0])
      await read(() => ui.files.save())
    }
    await go('#classic')
    assert.equal(await read(() => !!display.gl), gl)
    assert.equal((await state()).residents.length, 24)
    await key('k')
    assert.equal(await status(), 'tanks')
    assert.match(await p.locator('#panel').innerText(), /Start a new aquarium/)
    await newSlot(1)
    assert.deepEqual(await ready(), [2, 0, 0, 4, 1])
    await key('a')
    await act('slot-open', 0)
    assert.equal((await state()).residents.length, 24)
    await go('#start')
    assert.deepEqual(await ready(), [2, 0, 0, 4, 1])
    assert.equal(await read(() => JSON.parse(localStorage.getItem('coral-haven-save-v2')).residents.length), 24)
    await key('p')
    await click('.next-goal')
    assert.equal(await status(), 'tanks')
    assert.equal(await p.locator('.tank-mini').count(), 6)
    assert.equal(await p.locator('.tank-task').count(), 4)
    await act('tank-pick', 5)
    assert.match(await p.locator('.tank-hint').innerText(), /Sky Terrace/)
    await act('tank-pick', 1)
    assert(await p.locator('[data-act=tank-buy]').isDisabled())
    await act('jump', 'windows')
    await act('room-pick', 'City')
    await act('room-cat', 'Tuxedo')
    await act('room-size', 1)
    assert.equal((await state()).ecology.prefs.coat, 'Ginger')
    await act('room-lock')
    assert.equal(await p.locator('.tank-heading h3').innerText(), 'Sky Terrace')
    await key('Escape')
    assert.match(await p.locator('.room-options h3').innerText(), /City lights/)
    await close()
    await click('#first-steps')
    assert.equal(await status(), 'nursery')
    await act('breed')
    await close()
    assert.match(await p.locator('#first-steps').innerText(), /Check on your egg/)
    await click('#first-steps')
    await read(() => tick(33))
    await click('.hatch-next')
    await act('claim-all')
    assert.deepEqual(await read(() => [tank.keeper.tier, tank.keeper.canUpgrade]), [0, true])
    await act('tank-buy', 1)
    assert.deepEqual(await ready(), [3, 1, 1, 7, 1])
    assert(await p.locator('#first-steps').isHidden())
    await key('u')
    await act('room-pick', 'Garden')
    await act('room-cat', 'Calico')
    await act('room-size', 1)
    await act('room-start')
    assert(await read(() => ui.resting && tank.eco.prefs.wideRoom && tank.eco.prefs.sunroom))
    await read(() => {
      tick()
      ui.files.save()
    })
    await go('#start')
    const pref = (await state()).ecology.prefs
    assert.deepEqual([pref.windowView, pref.coat, pref.wideRoom], ['Garden', 'Calico', true])
    assert.deepEqual(await ready(), [3, 1, 1, 7, 1])
    if (await read(() => ui.resting)) await key('h')
    await key('k')
    await act('tank-pick', 0)
    await act('tank-open', 0)
    assert.deepEqual(await ready(), [3, 1, 0, 7, 1])
    assert(isSave(await state()))
    console.log(
      'PASS',
      gl ? 'WebGL' : 'Software',
      'existing game, #start, 2 fish, birth, first upgrade, room preview, unlock, reload and return'
    )

    await key('a')
    await newSlot(2)
    await key('s')
    await act('item', 'fish0')
    await act('buy', 'fish0')
    assert.equal((await state()).residents.length, 3)
    assert.equal((await state()).keeper.shells, 0)
    await close()
    await key('f')
    await key('b')
    await act('profile', 0)
    await act('pat')
    await close()
    await key('k')
    await act('claim-all')
    await act('tank-buy', 1)
    assert.deepEqual(await ready(), [3, 1, 1, 7, 2])
    console.log('PASS  First upgrade by adoption, feeding and petting')

    // Use the saved games from the simulation, never invented balances.
    for (const [id, file] of tour.entries()) {
      await install(file)
      const motion = await read(() => {
        const k = tank.keeper
        const first = display.tide.image(k, tank.aspect + 0.00007)
        const img = first.getContext('2d').getImageData(0, 0, first.width, first.height).data
        const again = display.tide.image(k, tank.aspect + 0.00007)
        tick(1.25)
        const next = display.tide.image(k, tank.aspect + 0.00007)
        const pic = next.getContext('2d').getImageData(0, 0, next.width, next.height).data
        const diff = img.reduce((sum, n, i) => sum + Number(n !== pic[i]), 0)
        tick(0.05)
        return [first === next, again === null, diff, first.height, k.journey.current]
      })
      assert.equal(motion[0], true)
      assert.equal(motion[1], true)
      assert(motion[2] > 12)
      assert.equal(motion[3], 432)
      assert.equal(motion[4], id)
      assert(isSave(await state()))
    }
    await key('k')
    assert.equal(await p.locator('.tank-mini .charm').count(), 1)
    await act('tank-page', 'tools')
    const before = (await state()).keeper.shells
    await act('buy-gear', '0-1')
    assert.equal((await state()).keeper.shells, before - 120)
    assert.equal(await read(() => tank.keeper.perMinute), 9)
    await act('jump', 'windows')
    await act('room-pick', 'Seasonal')
    await act('room-start')
    await read(() => {
      tick()
      ui.files.save()
    })
    await go('#start')
    assert.equal((await state()).ecology.prefs.windowView, 'Seasonal')
    assert.equal((await state()).keeper.journey.gear[0], 2)
    for (const id of [0, 2, 1, 3, 4, 5]) {
      await key('k')
      await act('tank-pick', id)
      assert.equal(await p.locator('.tank-heading h3').innerText(), vessels[id].name)
      await act('tank-open', id)
      await read(() => tick(1.7))
      assert.equal((await state()).keeper.journey.current, id)
      assert.equal((await state()).residents.length, tour.at(-1).residents.length)
    }
    assert.deepEqual(problems, [])
    console.log('PASS  Six animated landscapes, reusable canvas, purchases, seasonal room and school swaps')
  } finally {
    await b.close()
  }
}
