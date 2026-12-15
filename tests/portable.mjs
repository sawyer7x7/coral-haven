// Only the built HTML and server are copied. The local game must work
// from this directory on a computer with no installed npm dependencies.
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { copyFile, readFile, rename, mkdtempDisposable, mkdir } from 'node:fs/promises'
import { strict as assert } from 'node:assert'
import { chromium } from 'playwright-core'
import { maxResidents, maxSwimmers } from '../src/genetics.ts'
import { isSave } from '../src/saves.ts'

const tmp = await mkdtempDisposable(join(tmpdir(), 'coral-play-'))
const folder = tmp.path
let server, browser
try {
  await mkdir(join(folder, 'scripts'))
  for (const path of ['index.html', 'scripts/server.mjs'])
    await copyFile(new URL('../' + path, import.meta.url), join(folder, path))
  server = spawn(process.execPath, ['scripts/server.mjs', '--local'], {
    cwd: folder,
    env: { ...process.env, PORT: '0' }
  })
  const address = await new Promise((resolve, reject) => {
    server.once('exit', (code) => reject(Error('Server exited ' + code)))
    server.on('error', reject)
    server.stderr.once('data', (data) => reject(Error(String(data))))
    server.stdout.once('data', (data) => resolve(String(data).trim().split(' ').at(-1)))
  })
  assert.match(address, /^http:\/\/127\.0\.0\.1:\d+\/$/)
  for (const route of ['scripts/server.mjs', 'other', 'package.json']) {
    assert.equal((await fetch(address + route)).status, 404)
  }
  const original = await readFile(new URL('../index.html', import.meta.url))
  assert.deepEqual(Buffer.from(await (await fetch(address)).arrayBuffer()), original)
  await rename(join(folder, 'index.html'), join(folder, 'Coral-Haven.html'))
  assert.deepEqual(Buffer.from(await (await fetch(address)).arrayBuffer()), original)
  console.log('PASS  Portable server starts with built-in Node modules and serves only the game')
  browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH || '/usr/bin/chromium',
    args: ['--disable-webgl', '--disable-dev-shm-usage']
  })
  const ctx = await browser.newContext({
    viewport: { width: 1280, height: 720 },
    acceptDownloads: true,
    reducedMotion: 'reduce'
  })
  const requests = [],
    errors = []
  await ctx.route('**/*', async (route) => {
    const u = route.request().url()
    if (u === address) return route.continue()
    if (u.startsWith('data:') || u.startsWith('blob:')) return route.continue()
    requests.push(u.substring(0, 150))
    return route.abort()
  })
  const p = await ctx.newPage()
  p.on('pageerror', (e) => errors.push(e.message.slice(0, 200)))
  p.setDefaultTimeout(12000)
  await p.addInitScript(() => {
    window.__testReef = true
    window.requestAnimationFrame = () => 0
  })
  const saved = () => p.evaluate(() => document.body.dataset.storage)
  const click = (sel) => p.locator(sel).first().click()
  const command = (key) => click('[data-do="' + key + '"]')
  const act = (key) => click('[data-act="' + key + '"]')
  async function files() {
    await click('.topbar [data-open=settings]')
    await click('#panel [data-open=files]')
  }
  await p.goto(address + '#classic')
  await p.evaluate(() => document.fonts.ready)
  const data = await p.evaluate((max) => {
    const k = tank.keeper
    k.reward(300000, 8000)
    for (let i = 0; i < 12; i++) k.purchase('hat' + i)
    for (let i = tank.roster.length; i < max; i++) {
      const f = k.purchase('fish' + (i % 9))?.adopted
      if (!f) throw Error('Adoption failed at ' + i)
      k.rename(f, 'Mochi #' + i + ' ˚✧')
      k.wear(f, i % 12)
    }
    k.rename(tank.roster.at(-1), 'Little Lotus')
    tank.advance(0.3)
    display.render(0.03)
    const start = performance.now()
    ui.files.save()
    const saveMs = performance.now() - start
    return { saveMs, active: tank.fish.length, size: tank.roster.length }
  }, maxResidents)
  assert.equal(data.active, maxSwimmers)
  assert.equal(data.size, maxResidents)
  assert.equal(await saved(), 'saved')
  await files()
  const [download] = await Promise.all([p.waitForEvent('download'), command('save-json')])
  const buffer = await readFile(await download.path())
  assert(buffer.length < 2 * 1024 * 1024)
  const backup = JSON.parse(buffer.toString('utf8'))
  assert(isSave(backup))
  assert.equal(backup.residents.length, maxResidents)
  await p.reload()
  await p.keyboard.press('b')
  await p.locator('#search-fish').fill('Little Lotus')
  assert.equal(await p.locator('.resident').count(), 1)
  await act('profile')
  assert.match(await p.locator('#panel').innerText(), /Little Lotus/)
  await act('edit')
  await p.locator('#new-name').fill('Sakura')
  await p.keyboard.press('Enter')
  await command('close')
  await files()
  await p.setInputFiles('#save-file', { name: 'large-reef.json', mimeType: 'application/json', buffer })
  await command('confirm-load')
  await p.reload()
  assert.equal(await p.evaluate(() => tank.roster.at(-1).profile.name), 'Little Lotus')
  await files()
  await command('undo-load')
  await command('confirm-load')
  await p.reload()
  assert.equal(await p.evaluate(() => tank.roster.at(-1).profile.name), 'Sakura')
  assert.equal(await saved(), 'saved')
  for (const fragment of ['watch', 'lantern-watch', 'pond-watch']) {
    await p.goto('about:blank')
    await p.goto(address + '#' + fragment)
    assert(await p.evaluate(() => ui.resting && document.body.classList.contains('resting')))
    await p.mouse.move(290, 310)
    assert(await p.evaluate(() => ui.resting))
    await p.keyboard.press('h')
    assert(!(await p.evaluate(() => ui.resting)))
    assert.equal(
      await p.evaluate(() => ui.files.slot),
      fragment === 'watch' ? 0 : fragment === 'pond-watch' ? 4 : 3
    )
    await p.reload()
    assert(await p.evaluate(() => ui.resting))
  }
  assert.equal(await p.evaluate(() => ui.files.switchTo(0, 'open')), true)
  assert.match(p.url(), /#watch$/)
  assert.equal(await p.evaluate(() => tank.roster.at(-1).profile.name), 'Sakura')
  console.log('PASS  Quiet start shortcuts work for a saved reef, Lantern Cove and Willow Pond')
  assert.deepEqual(requests, [])
  assert.deepEqual(errors, [])
  console.log('PASS  Full album, search, download, reload, import and undo', { ...data, bytes: buffer.length })
} finally {
  if (browser) await browser.close()
  if (server && server.exitCode === null) {
    const stopped = once(server, 'exit')
    server.kill()
    await stopped
  }
  await tmp.remove()
}
