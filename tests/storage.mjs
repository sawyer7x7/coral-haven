import { unzipSync } from 'fflate'
import { chromium } from 'playwright-core'
import { strict as assert } from 'node:assert'
import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { giantReef } from './full-shelf.mjs'
import { isSave } from '../src/saves.ts'

const html = await readFile(process.env.BUILD_HTML || new URL('../index.html', import.meta.url))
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
try {
  const ctx = await browser.newContext({ viewport: { width: 1180, height: 704 }, reducedMotion: 'reduce' })
  const errors = []
  const open = async () => {
    const p = await ctx.newPage()
    p.on('pageerror', (e) => errors.push(e.message.slice(0, 190)))
    p.setDefaultTimeout(30000)
    await p.addInitScript(() => {
      window.__testReef = true
      window.requestAnimationFrame = () => 0
    })
    await p.goto(url + '#pair')
    await p.evaluate(() => document.fonts.ready)
    return p
  }
  const p = await open()
  const read = (fn) => p.evaluate(fn)
  const files = () =>
    read(() => {
      ui.close()
      ui.popup('files')
    })
  const run = (name) =>
    p
      .locator('[data-do="' + name + '"]')
      .first()
      .click()
  const input = Buffer.from(giantReef().serialize())
  assert(input.length > 2 * 1024 * 1024)
  await files()
  await p.setInputFiles('#save-file', { name: 'old-growth.json', mimeType: 'application/json', buffer: input })
  await run('confirm-load')
  assert.deepEqual(
    await read(() => [tank.roster.length, tank.keeper.counts.parties, document.body.dataset.storage]),
    [1000, 20000, 'saved']
  )
  const sizes = await read(() => {
    const files = ui.files
    const backup = tank.save()
    for (let n = 0; n < 6; n++) {
      if (n && !files.switchTo(n, [3, 4].includes(n) ? 'sample' : 'copy')) throw Error('Switch ' + n)
      for (const revision of ['A', 'B']) {
        files.pending = structuredClone(backup)
        files.pending.aquarium = 'Garden ' + n + ' ' + revision
        if (!files.apply() || document.body.dataset.storage !== 'saved')
          throw Error('Apply ' + n + ' ' + revision)
      }
    }
    const size = Object.entries(localStorage)
      .filter(([key]) => /^coral-haven-(save|safety|undo)-v2/.test(key))
      .map(([key, v]) => (v.startsWith('CHZ1:') ? v.length : 0))
    return size
  })
  assert.equal(sizes.length, 18)
  assert(sizes.every((n) => n > 1))
  console.log('PASS  Six full reefs with independent undo and recovery saves', {
    input: input.length,
    characters: sizes.reduce((a, b) => a + b),
    copies: sizes.length
  })
  await p.reload()
  assert.deepEqual(
    await read(() => [ui.files.slot, tank.aquarium, tank.roster.length, tank.keeper.counts.parties]),
    [5, 'Garden 5 B', 1000, 20000]
  )
  await files()
  await run('undo-load')
  await run('confirm-load')
  await p.reload()
  assert.equal(await read(() => tank.aquarium), 'Garden 5 A')
  const stats = await read(() => {
    const start = performance.now()
    for (let i = 0; i < 8; i++) {
      tank.eco.hour += 0.01
      ui.files.save()
    }
    const avg = (performance.now() - start) / 8
    const s = performance.now()
    tank.keeper.rename(tank.roster[901], 'Skye 的家')
    ui.files.save()
    return { averageSaveMs: Math.round(avg), singleEditMs: Math.round(performance.now() - s) }
  })
  await p.reload()
  assert.equal(await read(() => tank.roster[901].profile.name), 'Skye 的家')
  console.log('PASS  Reload, undo, edit and automatic saves with 1,000 albums', stats)
  await files()
  const [event] = await Promise.all([p.waitForEvent('download'), run('save-all')])
  const zip = unzipSync(await readFile(await event.path()))
  assert.equal(Object.keys(zip).length, 6)
  for (const [entry, body] of Object.entries(zip)) {
    const n = Number(entry[0]) - 1
    const data = JSON.parse(Buffer.from(body))
    assert.equal(data.aquarium, 'Garden ' + n + (n === 5 ? ' A' : ' B'))
    assert.equal(data.keeper.counts.parties, 20000)
    assert.equal(data.residents.at(-1).profile.note, '🌸'.repeat(92) + ' 🌊 999')
    assert(isSave(data))
  }
  console.log('PASS  ZIP holds six complete portable JSON backups')
  const collision = await open()
  await collision.evaluate(() => ui.files.rename('New home'))
  await p.waitForFunction(() => ui.files.conflict, null, { polling: 50 })
  assert.equal(await read(() => ui.files.switchTo(1, 'open')), false)
  await collision.close()
  await p.reload()
  assert.equal(await read(() => tank.aquarium), 'New home')
  const backupName = await read(() => {
    const key = 'coral-haven-save-v2-6'
    const good = localStorage.getItem(key)
    localStorage.setItem('coral-haven-safety-v2-6', good)
    localStorage.setItem(key, good.slice(0, -8) + 'xxxxxxxx')
    return tank.aquarium
  })
  await p.reload()
  assert.equal(await read(() => tank.aquarium), backupName)
  assert.equal(await read(() => tank.keeper.counts.parties), 20000)
  assert.match(await read(() => ui.files.note), /Recovered/)
  console.log('PASS  Other-window protection and recovery from corrupted compressed primary')
  await read(() => {
    localStorage.setItem('coral-haven-aquarium-v2', '0')
    localStorage.setItem('coral-haven-save-v2', 'not a complete reef')
    localStorage.setItem('coral-haven-safety-v2', '')
  })
  await p.reload()
  assert.equal(await read(() => ui.files.slot), 1)
  assert.equal(await read(() => localStorage.getItem('coral-haven-save-v2')), 'not a complete reef')
  assert.equal(await read(() => ui.files.entries()[0].broken), true)
  assert.deepEqual(errors, [])
  console.log('PASS  A damaged home slot is preserved when both files are unreadable')
} finally {
  await browser.close()
  server.close()
}
