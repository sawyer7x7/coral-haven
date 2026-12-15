import { chromium } from 'playwright-core'
import { strict as a } from 'node:assert'
import { readFile } from 'node:fs/promises'
import { fillLake } from './full-lake.mjs'
import { ShelfWriter, decodeReef } from '../src/storage.ts'
import { isSave } from '../src/saves.ts'
import { vessels } from '../src/journey.ts'
const full = fillLake()
const raw = full.serialize(new ShelfWriter())
const initial = full.keeper.life.addresses.slice()
const key = 'coral-haven-save-v2'
const body = await readFile(process.env.BUILD_HTML || new URL('../index.html', import.meta.url))
const target = 'http://127.0.0.1:8765/'
for (const gl of [false, true]) {
  const b = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH || '/usr/bin/chromium',
    args: ['--disable-dev-shm-usage', gl ? '--enable-unsafe-swiftshader' : '--disable-webgl']
  })
  try {
    const engine = gl ? 'WebGL' : 'Software'
    const p = await b.newPage({
      offline: true,
      reducedMotion: 'reduce',
      viewport: { width: 1366, height: 768 }
    })
    const errors = []
    p.on('pageerror', (error) => errors.push(error.message.slice(0, 186)))
    p.setDefaultTimeout(28000)
    await p.route(target, (r) => r.fulfill({ contentType: 'text/html; charset=utf-8', body }))
    await p.addInitScript(
      ([key, raw]) => {
        window.__testReef = true
        window.requestAnimationFrame = () => 0
        if (!localStorage.getItem(key)) localStorage.setItem(key, raw)
        window.tick = (dt = 0.11) => {
          tank.advance(dt)
          display.render(0.1)
          ui.update(performance.now())
          ui.refresh()
        }
      },
      [key, raw]
    )
    const tick = () => p.evaluate(() => tick())
    const act = (act, id) =>
      p
        .locator('#panel [data-act="' + act + '"]' + (id === undefined ? '' : '[data-id="' + id + '"]'))
        .first()
        .click()
    const screen = async (name) => {
      if (process.env.CAPTURE_SWAP && !gl)
        await p.screenshot({ path: process.env.CAPTURE_SWAP + name + '.png' })
    }
    const saved = async () => decodeReef(await p.evaluate((key) => localStorage.getItem(key), key))
    const addresses = async () => p.evaluate(() => tank.keeper.life.addresses.slice())
    await p.goto(target)
    await tick()
    a.equal(await p.evaluate(() => !!display.gl), gl)
    a.deepEqual(await addresses(), initial)
    await p.keyboard.press('e')
    await act('hab-tab', 'Tank room')
    await act('hab-house', 0)
    const first = initial.indexOf(0)
    const last = initial.lastIndexOf(5)
    await act('hab-select', first)
    await act('hab-swap', first + '-0-5')
    a.ok(await p.locator('[data-act=hab-swap-confirm]').isDisabled())
    await act('hab-next', 1)
    await act('hab-select', last)
    await screen('review')
    await p.locator('.resident-heading [data-act=back]').click()
    a.deepEqual(await addresses(), initial)
    await act('hab-swap', first + '-0-5')
    await act('hab-next', 1)
    await act('hab-select', last)
    await act('hab-swap-confirm', last)
    await tick()
    const expected = initial.slice()
    expected[first] = 5
    expected[last] = 0
    a.deepEqual(await addresses(), expected)
    a.deepEqual((await saved()).keeper.life.addresses, expected)
    // A profile link goes directly to the right page even in the reserve.
    await p.setViewportSize({ width: 360, height: 740 })
    await p.evaluate(() => {
      ui.close()
      display.resize()
      ui.selected = tank.roster[999]
      ui.popup('fish')
      tick()
    })
    await act('hab-location', 999)
    const reserve = p.locator('[data-act=hab-select][data-id="999"]')
    a.equal(await reserve.getAttribute('aria-pressed'), 'true')
    a.ok(
      await p.locator('.move-list').evaluate((el) => {
        const list = el.getBoundingClientRect(),
          book = el.closest('.book-content').getBoundingClientRect()
        return list.top < book.bottom && list.bottom <= book.bottom + 1 && list.bottom > book.top
      }),
      'Profile jump shows where the fish can move'
    )
    await screen('reserve')
    await act('hab-swap', '999-6-0')
    const choice = expected.indexOf(0)
    await act('hab-select', choice)
    for (const [width, height] of [
      [320, 568],
      [576, 316],
      [1366, 768],
      [360, 740]
    ]) {
      await p.setViewportSize({ width, height })
      await p.evaluate(() => {
        display.resize()
        tick()
      })
      await p.locator('[data-act=hab-swap-confirm]').scrollIntoViewIfNeeded()
      const outside = await p.evaluate(() => {
        const container = document.querySelector('.home-swap')
        const rect = container.getBoundingClientRect()
        return [...container.querySelectorAll('b,small,button')].some((el) => {
          const { x, right } = el.getBoundingClientRect()
          return x < rect.x - 1 || right > rect.right + 1 || x < 0 || right > innerWidth
        })
      })
      a.equal(outside, false, 'Review panel at ' + width + '×' + height)
    }
    await screen('portrait')
    await act('hab-swap-confirm', choice)
    expected[999] = 0
    expected[choice] = 6
    await tick()
    a.deepEqual(await addresses(), expected)
    await p.reload()
    await tick()
    a.deepEqual(await addresses(), expected)
    const data = await saved()
    a.ok(isSave(data))
    a.equal(data.residents.length, 1000)
    a.ok(data.active.includes(999))
    await p.setViewportSize({ width: 1280, height: 720 })
    await p.evaluate(() => {
      display.resize()
      tick()
    })
    await p.keyboard.press('e')
    await act('hab-tab', 'Tank room')
    await act('hab-wall')
    await tick()
    a.equal(await p.locator('.watch-tank canvas').count(), 6)
    await screen('wall')
    await act('hab-visit', 1)
    let ceiling, texture, programs
    for (let pass = 0; pass < 3; pass++) {
      for (let id = 0; id < 6; id++) {
        const r = await p.evaluate((id) => {
          if (tank.keeper.journey.current !== id) tank.keeper.openTank(id)
          tick(4.2)
          const gpu = display.gl?.info
          return {
            members: tank.fish.map((f) => f.id),
            count: display.school.meshes.length,
            geo: gpu?.memory.geometries ?? 0,
            tex: gpu?.memory.textures ?? 0,
            programs: gpu?.programs.length ?? 0
          }
        }, id)
        a.equal(r.members.length, vessels[id].capacity)
        a.deepEqual(
          r.members,
          expected.flatMap((place, i) => (place === id ? [i] : []))
        )
        a.ok(r.count <= 30)
        if (id === 5) {
          if (!pass) {
            ceiling = r.geo
            texture = r.tex
            programs = r.programs
          } else {
            a.equal(r.geo, ceiling)
            a.equal(r.tex, texture)
            a.equal(r.programs, programs)
          }
        }
      }
    }
    a.deepEqual(errors, [])
    console.log(
      'PASS',
      engine,
      '90 active residents, 910 in reserve. Cancel, confirm, profile shortcut, reload, 18 tank changes, stable renderer',
      ceiling,
      texture,
      programs
    )
  } finally {
    await b.close()
  }
}
