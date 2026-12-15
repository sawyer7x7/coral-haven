import { unzipSync, strToU8, zipSync } from 'fflate'
import { chromium } from 'playwright-core'
import { strict as assert } from 'node:assert'
import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { levels } from '../src/catalog.ts'
import lantern from '../assets/lantern.json' with { type: 'json' }
import willow from '../assets/pond.json' with { type: 'json' }
const expected = (index, data) => [
  index,
  data.aquarium,
  data.residents.length,
  data.keeper.shells,
  levels.filter(([n]) => n <= data.keeper.xp).length,
  'saved'
]
const html = await readFile(new URL('../index.html', import.meta.url))
const server = createServer((req, res) => {
  res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' })
  res.end(html)
})
await new Promise((done) => server.listen(0, '127.0.0.1', done))
const url = 'http://127.0.0.1:' + server.address().port + '/'
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || '/usr/bin/chromium',
  args: ['--disable-webgl', '--disable-dev-shm-usage']
})
const issues = []
try {
  const ctx = await browser.newContext({ viewport: { width: 1190, height: 670 }, reducedMotion: 'reduce' })
  const go = async (fragment = '#pair') => {
    const p = await ctx.newPage()
    p.setDefaultTimeout(7000)
    p.on('pageerror', (e) => issues.push(e.message.slice(0, 130)))
    p.on('request', (r) => {
      if (!r.url().startsWith(url)) issues.push(r.url().slice(0, 90))
    })
    await p.addInitScript(() => {
      window.__testReef = true
      window.requestAnimationFrame = () => 0
      window.frame = (dt = 0.1) => {
        tank.advance(dt)
        display.render(dt)
        ui.update(performance.now())
        ui.refresh()
      }
    })
    await p.goto(url + fragment)
    await p.evaluate(async () => {
      await document.fonts.ready
      frame()
    })
    return p
  }
  const main = await go()
  const click = (s) => main.locator(s).first().click()
  const shelf = async () => {
    await click('.topbar [data-open=settings]')
    await click('#panel [data-open=shelf]')
  }
  const act = (s, id) => click('[data-act=' + s + ']' + (id === undefined ? '' : '[data-id="' + id + '"]'))
  const status = async (p = main) =>
    p.evaluate(() => [
      ui.files.slot,
      tank.aquarium,
      tank.roster.length,
      tank.keeper.shells,
      tank.keeper.level,
      document.body.dataset.storage
    ])
  const saved = async (key) =>
    main.evaluate(
      (k) => JSON.parse(localStorage.getItem('coral-haven-save-v2' + (k ? '-' + (k + 1) : ''))),
      key
    )
  const rename = async (s) => {
    await act('edit')
    await main.locator('#new-name').fill(s)
    await main.locator('#new-name').press('Enter')
    assert.equal(await main.locator('#new-name').count(), 0)
  }
  const end = () => click('#panel [data-do=close]')
  const openFiles = async () => {
    await click('.topbar [data-open=settings]')
    await click('#panel [data-open=files]')
  }
  let packed
  const archive = async () => {
    const [download] = await Promise.all([main.waitForEvent('download'), click('[data-do=save-all]')])
    assert.match(download.suggestedFilename(), /Aquariums.zip$/)
    packed = await readFile(await download.path())
    const folder = unzipSync(packed)
    return Object.entries(folder).map(([path, bytes]) => {
      assert(!/[<>/]/.test(path))
      return JSON.parse(new TextDecoder().decode(bytes))
    })
  }
  const pick = async (name) => {
    const backup = JSON.stringify({ ...(await main.evaluate(() => tank.save())), aquarium: name })
    await main.setInputFiles('#save-file', {
      name: 'sample.json',
      mimeType: 'application/json',
      buffer: Buffer.from(backup)
    })
    await click('[data-do=confirm-load]')
  }
  assert.deepEqual(await status(), [0, 'Sunny Reef', 2, 55, 1, 'saved'])
  await shelf()
  assert.equal(await main.locator('.shelf-space').count(), 6)
  await rename('<em>Peach & tea')
  assert.equal(await main.locator('.playing-now h3 em').count(), 0)
  assert.equal(await main.locator('.playing-now h3').textContent(), '<em>Peach & tea')
  await end()
  await openFiles()
  const first = await archive()
  assert.deepEqual(
    first.map((f) => f.aquarium),
    ['<em>Peach & tea']
  )
  await end()
  // Copy an actual in-flight egg. Progress in one reef must not modify
  // the other reef, including the egg roll and its hidden cards.
  await main.evaluate(() => {
    const k = tank.keeper
    k.start(tank.roster[0], tank.roster[1])
    frame(3)
    ui.files.save()
  })
  const egg = (await saved(0)).keeper.egg
  assert(egg)
  await shelf()
  await act('slot-copy', 1)
  assert.equal((await status())[1], 'Pebble Bay')
  await main.evaluate(() => {
    frame(32)
    tank.keeper.rename(tank.roster[0], 'Breeze')
    ui.files.save()
  })
  assert.equal((await saved(1)).residents.length, 3)
  assert.deepEqual((await saved(1)).residents[2].profile.genes, egg.genes)
  assert.deepEqual((await saved(0)).keeper.egg, egg)
  assert.equal((await saved(0)).residents[0].profile.name, 'Mochi')
  await shelf()
  await act('slot-open', 0)
  assert.deepEqual(await main.evaluate(() => tank.keeper.egg), egg)
  await main.reload()
  assert.equal((await status())[1], '<em>Peach & tea')
  console.log('PASS  Renaming, literal text, copied egg and independent clocks, fish and genetics')
  await shelf()
  await act('slot-sample', 3)
  assert.deepEqual(await status(), expected(3, lantern))
  assert.deepEqual(
    await main.evaluate(() => [
      tank.fish.length,
      tank.keeper.place,
      tank.keeper.schools.groups.length,
      tank.keeper.counts.hatches
    ]),
    [22, 5, 4, 5]
  )
  await main.evaluate(() => frame(1))
  await main.reload()
  assert.equal((await status())[0], 3)
  await openFiles()
  const add = { ...first[0], aquarium: 'Petal Pool' }
  await main.setInputFiles('#save-file', {
    name: 'second.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify(add))
  })
  await click('[data-do=open-another]')
  assert.deepEqual(await status(), [2, 'Petal Pool', 2, 55, 1, 'saved'])
  await openFiles()
  await pick('Quiet waters')
  assert.equal((await status())[1], 'Quiet waters')
  await shelf()
  await act('slot-open', 1)
  await openFiles()
  assert.equal(await main.locator('[data-do=undo-load]').count(), 0)
  await pick('Mango Cove')
  await shelf()
  await act('slot-open', 2)
  await openFiles()
  await click('[data-do=undo-load]')
  await click('[data-do=confirm-load]')
  assert.equal((await status())[1], 'Petal Pool')
  assert.equal((await saved(1)).aquarium, 'Mango Cove')
  await shelf()
  await act('slot-open', 0)
  assert.deepEqual((await saved(0)).keeper.egg, egg)
  await openFiles()
  const all = await archive()
  assert.deepEqual(
    all.map((s) => s.aquarium),
    ['<em>Peach & tea', 'Mango Cove', 'Petal Pool', 'Lantern Cove']
  )
  assert.deepEqual(all[0].keeper.egg, egg)
  assert.deepEqual(all[1].residents[2].profile.genes, egg.genes)
  assert.equal(all[3].keeper.counts.hatches, 5)
  const zipped = async (buffer) =>
    main.setInputFiles('#save-file', { name: 'Coral-Haven-Aquariums.zip', mimeType: 'application/zip', buffer })
  await zipped(packed)
  await main.locator('[data-reef="3"]').waitFor()
  assert.equal(await main.locator('.file-choice').count(), 4)
  assert.equal(await main.locator('.file-choice em').count(), 0)
  await click('[data-reef="3"]')
  assert.match(await main.locator('#panel').innerText(), /Lantern Cove/)
  await main.keyboard.press('Escape')
  assert.equal(await main.locator('.file-choice').count(), 4)
  await click('[data-reef="1"]')
  await click('[data-do=load-back]')
  await click('[data-reef="1"]')
  await click('[data-do=open-another]')
  assert.equal((await status())[0], 5)
  assert.equal((await status())[1], 'Mango Cove')
  assert.deepEqual((await saved(5)).residents[2].profile.genes, egg.genes)
  assert.deepEqual((await saved(0)).keeper.egg, egg)
  await shelf()
  await act('slot-open', 0)
  await openFiles()
  await zipped(
    Buffer.from(
      zipSync({ 'fish.json': strToU8(JSON.stringify(all[0])), 'missing.json': strToU8('incomplete') })
    )
  )
  await main.locator('#panel .description').waitFor()
  assert.match(await main.locator('#panel').innerText(), /incomplete/)
  assert.equal(await main.locator('.file-choice').count(), 0)
  assert.deepEqual((await saved(0)).keeper.egg, egg)
  await end()
  console.log(
    'PASS  Direct ZIP picker, keyboard and mouse back, import in another slot, invalid archive refused'
  )
  console.log(
    'PASS  ZIP contains every visited reef and its own family history, separate import keeps existing tanks'
  )
  console.log('PASS  Six named slots, original save, sample family, independent backup imports, per-tank undo')
  const pond = await go('#pond')
  assert.deepEqual(await status(pond), expected(4, willow))
  assert.deepEqual(
    await pond.evaluate(() => tank.fish.map((f) => f.kind)),
    willow.active.map((i) => willow.residents[i].kind)
  )
  await pond.evaluate(() => {
    ui.files.rename('Willow & moss')
    frame()
  })
  await pond.reload()
  assert.equal((await status(pond))[1], 'Willow & moss')
  await pond.close()
  await shelf()
  await act('slot-open', 4)
  assert.equal((await status())[1], 'Willow & moss')
  await shelf()
  await act('slot-open', 0)
  await openFiles()
  const pondKit = await archive()
  assert.equal(pondKit.length, 6)
  assert.equal(pondKit[4].keeper.counts.dreamers, 3)
  await end()
  console.log('PASS  Willow Pond has its own save, residents, reload, archive and named slot')
  const guest = await go('#lantern')
  assert.equal((await status(guest))[0], 3)
  await guest.evaluate(() => {
    ui.files.rename('Velvet Sky')
    frame(1)
    ui.files.save()
  })
  assert.equal((await status())[5], 'saved')
  assert.equal((await saved(3)).aquarium, 'Velvet Sky')
  await guest.close()
  await main.reload()
  assert.equal((await status())[0], 0)
  const collision = await go()
  await collision.evaluate(() => ui.files.rename('Newer'))
  await main.waitForFunction(() => ui.files.conflict, null, { polling: 50 })
  assert.equal(await main.evaluate(() => ui.files.switchTo(3, 'open')), false)
  assert.equal((await saved(0)).aquarium, 'Newer')
  await collision.close()
  await main.reload()
  assert.equal((await status())[1], 'Newer')
  console.log('PASS  Direct sample link keeps home slot, cross-tab writes protected per reef')
  await main.evaluate(() => {
    localStorage.setItem('coral-haven-safety-v2-4', localStorage.getItem('coral-haven-save-v2-4'))
    localStorage.setItem('coral-haven-save-v2-4', 'damaged')
  })
  await shelf()
  await act('slot-open', 3)
  assert.equal((await status())[1], 'Velvet Sky')
  await main.reload()
  assert.equal((await status())[1], 'Velvet Sky')
  await main.setViewportSize({ width: 320, height: 568 })
  await shelf()
  await act('slot-open', 0)
  assert.equal((await status())[1], 'Newer')
  await shelf()
  await act('slot-open', 1)
  assert.equal((await status())[1], 'Mango Cove')
  console.log('PASS  Slot-specific damaged save recovery and switching in a phone-sized window')
  const blocked = await ctx.newPage()
  blocked.on('pageerror', (e) => issues.push(e.message.slice(0, 120)))
  await blocked.evaluate(() => {
    window.__testReef = true
    window.requestAnimationFrame = () => 0
  })
  await blocked.evaluate(() => {
    location.hash = 'pair'
  })
  await blocked.setContent(html.toString())
  assert.equal(
    await blocked.evaluate(() => {
      const f = ui.files
      f.rename('Blue')
      if (!f.switchTo(1, 'copy')) return false
      if (!f.switchTo(2, 'fresh') || tank.aquarium !== 'Petal Pool' || !f.switchTo(1, 'open')) return false
      f.rename('Pink')
      if (!f.switchTo(3, 'sample') || tank.aquarium !== 'Lantern Cove') return false
      if (!f.switchTo(4, 'sample') || tank.aquarium !== 'Willow Pond') return false
      if (!f.switchTo(5, 'copy') || tank.aquarium !== 'Starry Brook') return false
      if (f.freeSlot !== -1) return false
      if (!f.switchTo(0, 'open') || tank.aquarium !== 'Blue') return false
      return (
        !f.switchTo(1, 'copy') &&
        f.switchTo(1, 'open') &&
        tank.aquarium === 'Pink' &&
        document.body.dataset.storage === 'session'
      )
    }),
    true
  )
  console.log('PASS  Without storage, temporary tanks can still be named, copied and revisited')
  assert.deepEqual(issues, [])
} finally {
  await browser.close()
  server.close()
}
