import { chromium } from 'playwright-core'
import { strict as a } from 'node:assert'
import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { isSave } from '../src/saves.ts'
import { sanctuary } from './sanctuary.mjs'
import { vessels } from '../src/journey.ts'

const path = process.env.BUILD_HTML
  ? pathToFileURL(resolve(process.env.BUILD_HTML))
  : new URL('../index.html', import.meta.url)
const html = await readFile(path)
const address = 'http://127.0.0.1:8765/'
const errors = []
const chapters = sanctuary()
const saveKey = 'coral-haven-save-v2'
for (const webgl of [false, true]) {
  const engine = webgl ? 'WebGL' : 'Software'
  const b = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH || '/usr/bin/chromium',
    args: ['--disable-dev-shm-usage', webgl ? '--enable-unsafe-swiftshader' : '--disable-webgl']
  })
  try {
    const ctx = await b.newContext({
      viewport: { width: 1366, height: 768 },
      offline: true,
      reducedMotion: 'reduce',
      acceptDownloads: true
    })
    const p = await ctx.newPage()
    const monitor = (p) => {
      p.on('pageerror', (e) => errors.push(e.message.slice(0, 220)))
      p.on('request', (r) => {
        if (![address, path.href].includes(r.url()) && !/^(data|blob):/.test(r.url()))
          errors.push('Unexpected ' + r.url().slice(0, 120))
      })
      p.setDefaultTimeout(20000)
    }
    monitor(p)
    await p.route(address, (r) =>
      r.fulfill({ status: 200, body: html, contentType: 'text/html; charset=utf-8' })
    )
    // Control the real-time clock so reloads, switching tabs and years
    // offline are tested without sleeping or changing a saved ledger.
    await p.addInitScript(() => {
      window.__testReef = true
      window.requestAnimationFrame = () => 0
      Date.now = () => 1777100000000 + Number(localStorage.getItem('passed') || 0)
      window.tick = (d = 0.1) => {
        ui.files.frame(Date.now())
        tank.advance(d)
        display.render(0.1)
        ui.update(performance.now())
        ui.refresh()
      }
    })
    const stored = () => p.evaluate((k) => JSON.parse(localStorage.getItem(k)), saveKey)
    const tick = (dt = 0.11) => p.evaluate((d) => tick(d), dt)
    const click = (s) => p.locator(s).first().click()
    const act = (name, id) =>
      click('#panel [data-act="' + name + '"]' + (id === undefined ? '' : '[data-id="' + id + '"]'))
    const key = (s) => p.keyboard.press(s)
    const step = () => p.locator('#first-steps').innerText()
    const state = () => p.evaluate(() => tank.save())
    const close = () => click('#panel [data-do=close]')
    const later = async (dt) => {
      await p.evaluate(() => ui.files.save())
      await p.evaluate(
        (ms) => localStorage.setItem('passed', String(Number(localStorage.getItem('passed') || 0) + ms)),
        dt * 1000
      )
      await p.reload()
      await tick()
      a.ok(isSave(await stored()))
    }
    await p.goto(address)
    a.equal(await stored(), null)
    await click('[data-starter="0"]')
    await key('Escape')
    a.equal(await stored(), null)
    await click('[data-starter="14"]')
    await p.fill('#founder-name', 'Silk')
    await click('#land [type=submit]')
    await tick()
    a.equal(await p.evaluate(() => !!display.gl), webgl)
    const original = await stored()
    a.ok(isSave(original))
    a.equal(original.residents.length, 1)
    a.equal(original.residents[0].profile.name, 'Silk')
    a.equal(original.keeper.shells, 0)
    a.match(await step(), /Feed/)
    await click('#first-steps')
    await tick()
    a.match(await step(), /Plant/)
    await click('#first-steps')
    await tick()
    a.equal((await state()).keeper.counts.plants, 1)
    a.ok(await p.locator('.dock [data-open=shop]').isHidden())
    a.ok(await p.locator('.dock [data-open=nursery]').isHidden())
    a.match(await step(), /Explore/)
    await click('#first-steps')
    await act('hab-guide', '0-0')
    await tick(28)
    a.equal((await state()).keeper.life.places[0].friend[0], 0)
    a.match(await step(), /companion/)
    await click('#first-steps')
    a.ok(await p.locator('[data-act=lake-buy]').isDisabled())
    await close()
    await later(3600)
    a.match(await step(), /Bring home/)
    await click('#first-steps')
    await act('lake-buy', 'fish15')
    await close()
    await tick()
    await click('.dock [data-open=weather]')
    await tick()
    a.equal(await p.locator('.lake-forecast>div').count(), 3)
    a.equal(await p.locator('[data-do=auto-weather]').count(), 0)
    await close()
    await key('n')
    a.match(await p.locator('.court-track').innerText(), /Rain/)
    const together = await state()
    await act('lake-auto')
    a.equal((await state()).keeper.life.places[0].court.on, false)
    await act('lake-auto')
    await act('lake-more')
    await act('nest-start')
    await tick()
    a.ok((await state()).keeper.egg)
    a.ok((await state()).keeper.life.nest)
    a.equal(await p.locator('[data-act=nest-stop]').count(), 1)
    await later(8 * 3600)
    const hatched = await state(),
      log = hatched.keeper.life.log
    a.equal(hatched.residents.length, 3)
    a.deepEqual(hatched.residents[2].profile.parents, [0, 1])
    a.ok(hatched.keeper.life.nest)
    a.deepEqual(log.hatched, [2])
    a.equal(log.duration, 8 * 3600)
    a.ok(log.finds.includes(3))
    a.equal(hatched.residents[2].profile.nestStory.natural, false)
    a.match(await step(), /Meet/)
    await click('#first-steps')
    a.match(await p.locator('.birth-story').innerText(), /Silk.*with your help/)
    await close()
    await tick()
    await click('.brand')
    await act('hab-hub', 3)
    a.match(await p.locator('#panel').innerText(), /8h 0m/)
    await tick()
    a.doesNotMatch(await step(), /away/i)
    await act('hab-tab', 'Wildlife')
    await act('hab-wild', 3)
    await act('hab-pin', 3)
    await tick()
    a.equal((await state()).keeper.life.places[0].pin, 3)
    await key('e')
    await act('hab-build', 0)
    await tick()
    await close()
    a.deepEqual((await state()).keeper.life.project, [0])
    await key('k')
    a.equal(await p.locator('.tank-task.done').count(), 4, await p.locator('#panel').innerText())
    await act('tank-leader', 2)
    await act('tank-buy', 1)
    await tick()
    a.deepEqual((await state()).keeper.life.addresses, [0, 0, 1])
    await key('e')
    await act('hab-tab', 'Tank room')
    await act('hab-house', 0)
    await act('hab-select', 1)
    await act('hab-move', '1-0-1')
    await tick()
    a.deepEqual((await state()).keeper.life.addresses, [0, 1, 1])
    await act('hab-tab', 'Keeper log')
    await act('nest-stop')
    await act('hab-setting', 'away')
    await act('hab-setting', 'collect')
    await act('hab-setting', 'natural')
    await tick()
    a.equal(await p.evaluate(() => document.body.classList.contains('waterside')), false)
    await act('hab-setting', 'natural')
    await close()
    await tick()
    const before = await state()
    await later(12 * 3600)
    const returned = await state()
    a.equal(returned.keeper.shells, before.keeper.shells)
    a.equal(returned.residents.length, 3)
    a.deepEqual(returned.keeper.life.addresses, [0, 1, 1])
    a.equal(returned.keeper.life.nest, null)
    a.equal(returned.keeper.life.collect, false)
    a.equal(returned.keeper.life.away, false)
    a.ok(returned.keeper.life.natural)
    a.deepEqual(returned.keeper.life.log, log)
    console.log(
      'PASS',
      engine,
      'empty start, guidance, gardening, adoption, nesting offline, field guide, construction, expansion, relocation and pause'
    )
    a.deepEqual(errors, [])

    const install = async (data) => {
      await p.evaluate((s) => {
        ui.close()
        if (!tank.restore(s)) throw Error('Rejected sanctuary')
        display.resize()
        ui.restoreView('')
        ui.files.resetClock()
        tick()
      }, data)
    }
    // Replay the same two fish with no chosen parents and no supplies used.
    await install(together)
    await later(300)
    const bonding = await state(),
      meter = bonding.keeper.life.places[0].court.progress
    a.ok(meter > 0 && meter < 1)
    await key('n')
    await act('lake-auto')
    await close()
    await later(7200)
    const paused = await state()
    a.equal(paused.residents.length, 2)
    a.equal(paused.keeper.life.places[0].court.progress, meter)
    await key('n')
    await act('lake-auto')
    await close()
    await later(3600)
    const wild = await state()
    a.equal(wild.residents.length, 3)
    a.deepEqual(wild.residents[2].profile.nestStory, { natural: true, sky: 'Rain', home: 0 })
    await key('n')
    a.match(await p.locator('.birth-story').innerText(), /Silk.*on their own.*rain/)
    await close()
    await key('b')
    await act('profile', 2)
    a.match(await p.locator('.birth-story').innerText(), /Silk.*on their own.*rain/)
    await act('branch', 2)
    a.match(await p.locator('#panel').innerText(), /Silk/)
    await close()
    await install(together)
    await key('n')
    await act('lake-once')
    await tick()
    const hand = await state()
    a.equal(hand.keeper.life.nest, null)
    a.equal(hand.keeper.egg.nestStory.natural, false)
    a.equal(hand.keeper.egg.duration, 480)
    await close()
    await click('.topbar [data-open=settings]')
    await click('#panel [data-do=guided]')
    await tick()
    a.equal((await state()).keeper.life.guided, false)
    await close()
    await key('b')
    a.equal(await p.locator('.lake-roster').count(), 0)
    await close()
    console.log(
      'PASS',
      engine,
      'waiting, pausing, natural birth across reloads, profile, ancestry, single egg and full menus'
    )
    for (let i = 0; i < vessels.length; i++) {
      await install(chapters[i])
      await key('e')
      if (i === 0) await act('lake-more')
      await act('hab-tab', 'Tank room')
      if (i === 5) a.match(await p.locator('.room-head h3').innerText(), /Thriving sanctuary/)
      await act('hab-wall')
      await tick()
      a.equal(await p.locator('.watch-tank').count(), i + 1)
      a.ok(
        await p.evaluate(() =>
          [...document.querySelectorAll('.watch-tank')].every((button) => {
            const r = button.getBoundingClientRect()
            return (
              r.width > 128 &&
              r.height > 92 &&
              r.x >= -1 &&
              r.y >= -1 &&
              r.right <= innerWidth + 1 &&
              r.bottom <= innerHeight + 1
            )
          })
        )
      )
      await act('hab-visit', 0)
      await tick()
      const save = await state()
      a.equal(save.keeper.journey.current, 0)
      a.ok(isSave(save))
      a.ok(save.active.every((id) => save.keeper.life.addresses[id] === 0))
    }
    a.deepEqual(errors, [])
    console.log('PASS', engine, 'all six stages, animated multi-tank view, preserved home assignments')
    // Open the real file in a fresh offline context with no testing hooks.
    const clean = await b.newContext({
      offline: true,
      viewport: { width: 1160, height: 720 },
      acceptDownloads: true
    })
    const tab = await clean.newPage()
    monitor(tab)
    let offlineURL = path.href
    const localPage = (page) =>
      page.route(address, (r) =>
        r.fulfill({ status: 200, body: html, contentType: 'text/html; charset=utf-8' })
      )
    try {
      await tab.goto(offlineURL)
    } catch (e) {
      if (!String(e).includes('ERR_BLOCKED_BY_ADMINISTRATOR')) throw e
      console.log(
        'NOTE',
        engine,
        'file URLs blocked by browser policy. Testing identical bytes at an intercepted offline origin.'
      )
      offlineURL = address
      await localPage(tab)
      await tab.goto(offlineURL)
    }
    await tab.click('[data-starter="1"]')
    await tab.fill('#founder-name', 'Marlin')
    await tab.click('#land [type=submit]')
    await tab.click('#first-steps')
    await tab.click('.topbar [data-open=settings]')
    await tab.click('#panel [data-open=files]')
    const [download] = await Promise.all([tab.waitForEvent('download'), tab.click('[data-do=save-json]')])
    const bytes = await readFile(await download.path())
    const local = JSON.parse(bytes.toString())
    a.ok(isSave(local))
    a.equal(local.residents[0].profile.name, 'Marlin')
    a.equal(local.keeper.counts.feeds, 1)
    await tab.reload()
    await tab.waitForSelector('.dock')
    a.equal(await tab.locator('#founder').count(), 0)
    a.equal(await tab.evaluate(() => window.__testReef === undefined), true)
    await clean.close()
    const restore = await b.newContext({ offline: true, viewport: { width: 970, height: 700 } })
    const q = await restore.newPage()
    monitor(q)
    if (offlineURL === address) await localPage(q)
    await q.goto(offlineURL)
    const pathEntry = '#founder input[type=file]'
    await q.setInputFiles(pathEntry, {
      name: 'broken.json',
      mimeType: 'application/json',
      buffer: Buffer.from('{}')
    })
    await q.waitForSelector('#founder output:not(:empty)')
    a.equal(await q.evaluate((k) => localStorage.getItem(k), saveKey), null)
    await q.setInputFiles(pathEntry, { name: 'aquarium.json', mimeType: 'application/json', buffer: bytes })
    await q.click('#founder [data-backup="0"]')
    await q.waitForSelector('.dock')
    const reopened = await q.evaluate((k) => JSON.parse(localStorage.getItem(k)), saveKey)
    a.ok(isSave(reopened))
    a.equal(reopened.residents[0].profile.name, 'Marlin')
    a.equal(reopened.keeper.counts.feeds, 1)
    a.deepEqual(errors, [])
    console.log(
      'PASS',
      engine,
      offlineURL === address ? 'offline standalone HTML' : 'standalone file URL',
      'reload and JSON backup/import in a fresh offline browser'
    )
  } finally {
    await b.close()
  }
}
