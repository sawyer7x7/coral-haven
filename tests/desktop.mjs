// Exercise a desktop pack from an empty folder. Reopen the same browser
// profile without a server, then update it without changing the save.
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { copyFile, appendFile, mkdtempDisposable, mkdir } from 'node:fs/promises'
import { strict as assert } from 'node:assert'
import { chromium } from 'playwright-core'

const tmp = await mkdtempDisposable(join(tmpdir(), 'haven-offline-'))
const folder = tmp.path
let server,
  context,
  port = '0',
  active
async function listen() {
  server = spawn(process.execPath, ['scripts/server.mjs', '--app'], {
    cwd: folder,
    env: { ...process.env, PORT: port }
  })
  const link = await new Promise((resolve, reject) => {
    server.once('exit', (code) => reject(Error('Local app server exited ' + code)))
    server.on('error', reject)
    server.stderr.once('data', (data) => reject(Error(String(data))))
    server.stdout.once('data', (data) => resolve(String(data).trim().split(' ').at(-1)))
  })
  port = new URL(link).port
  assert.match(link, /^http:\/\/127\.0\.0\.1:\d+\/coral-haven\/\?setup$/)
  return link
}
async function shutdown() {
  if (!server || server.exitCode !== null || server.signalCode !== null) return
  const closed = once(server, 'exit')
  server.kill()
  await closed
  server = undefined
}
const errors = []
async function open(address, offline = false, firstRun = false) {
  context = await chromium.launchPersistentContext(join(folder, 'profile'), {
    executablePath: process.env.CHROMIUM_PATH || '/usr/bin/chromium',
    args: ['--disable-webgl', '--disable-dev-shm-usage'],
    viewport: { width: 1280, height: 720 },
    reducedMotion: 'reduce',
    offline
  })
  // Only the initial hatch uses a controlled clock. After installing, run the
  // actual app with its normal clock and inspect the persisted family.
  if (firstRun)
    await context.addInitScript(() => {
      window.__testReef = true
      window.requestAnimationFrame = () => 0
    })
  const p = (active = await context.newPage())
  p.on('pageerror', (e) => errors.push(e.message.slice(0, 230)))
  p.on('request', (r) => {
    if (![new URL(address).origin, 'null'].includes(new URL(r.url()).origin)) errors.push(r.url().slice(0, 150))
  })
  p.setDefaultTimeout(19000)
  await p.goto(firstRun ? address + '#pair' : address)
  await p.evaluate(() => document.fonts.ready)
  if (firstRun)
    await p.evaluate(() => {
      display.render(0.12)
      ui.refresh()
    })
  else assert.match(await p.title(), /^High tide · Coral Haven$/)
  if (address.endsWith('#watch')) {
    assert(await p.locator('body.resting').count())
    await p.keyboard.press('h')
  }
  await p.locator('.topbar [data-open=settings]').click()
  const status = p.locator('#desktop-status')
  try {
    await status.filter({ hasText: /Ready offline/ }).waitFor()
  } catch (error) {
    console.error(
      'Offline setup',
      await p.evaluate(async () => {
        const regs = await navigator.serviceWorker.getRegistrations()
        return {
          title: document.title,
          edition: document.documentElement.dataset.desktop,
          panel: document.querySelector('#panel')?.getAttribute('data-panel'),
          status: document.getElementById('desktop-status')?.innerText,
          control: navigator.serviceWorker.controller?.state,
          buckets: await caches.keys(),
          regs: regs.map((r) => [r.active?.state, r.installing?.state, r.waiting?.state])
        }
      }),
      errors
    )
    throw error
  }
  assert(!p.url().includes('?setup'))
  assert(
    await p.evaluate(() =>
      navigator.serviceWorker.controller?.scriptURL.endsWith(
        '/coral-haven/worker.js?edition=' + document.documentElement.dataset.desktop
      )
    )
  )
  return p
}
async function close() {
  if (!context) return
  await context.close()
  context = undefined
}
const state = () =>
  active.evaluate(() => {
    const reef = JSON.parse(localStorage.getItem('coral-haven-save-v2'))
    const baby = reef.residents.at(-1).profile
    return [
      document.documentElement.dataset.desktop,
      reef.aquarium,
      baby.name,
      baby.parents,
      reef.keeper.counts.hatches,
      reef.keeper.shells
    ]
  })
try {
  await mkdir(join(folder, 'scripts'))
  await mkdir(join(folder, 'assets'))
  await copyFile(new URL('../index.html', import.meta.url), join(folder, 'Coral-Haven.html'))
  for (const file of [
    'scripts/server.mjs',
    'scripts/desktop.mjs',
    'scripts/offline.js',
    'assets/icon192.png',
    'assets/icon512.png',
    'assets/mask512.png'
  ]) {
    await copyFile(new URL('../' + file, import.meta.url), join(folder, file))
  }
  const link = await listen(),
    scope = new URL('./', link).href
  const manifest = await (await fetch(scope + 'manifest.webmanifest')).json()
  assert.equal(scope, new URL(manifest.start_url, scope).href)
  assert.equal(manifest.display, 'standalone')
  assert.deepEqual(
    manifest.shortcuts.map((entry) => new URL(entry.url, scope).hash),
    ['#watch', '#room', '#lantern', '#pond']
  )
  assert.equal(manifest.icons.length, 3)
  for (const { src, sizes } of manifest.icons) {
    const response = await fetch(scope + src)
    assert.equal(response.headers.get('content-type'), 'image/png')
    const png = Buffer.from(await response.arrayBuffer())
    const n = png.readUInt32BE(16)
    assert.equal(n + 'x' + png.readUInt32BE(20), sizes)
  }
  for (const path of ['../assets/lantern.json', 'scripts/desktop.mjs', 'profile', '../index.html', 'other']) {
    assert.equal((await fetch(new URL(path, scope))).status, 404)
  }
  assert.equal((await fetch(scope, { method: 'POST' })).status, 403)
  const page = await open(link, false, true)
  const saved = await page.evaluate(() => {
    const k = tank.keeper
    k.start(tank.roster[0], tank.roster[1], true)
    tank.advance(33)
    k.rename(tank.roster.at(-1), 'Chip')
    ui.files.rename('High tide')
    return document.body.dataset.storage
  })
  assert.equal(saved, 'saved')
  const first = await state()
  assert.deepEqual(first.slice(1, -1), ['High tide', 'Chip', [0, 1], 1])
  // An install request always requires a user gesture. Check the handler
  // with a dismissible fake prompt so no desktop shortcut is created by QA.
  await page.evaluate(() => {
    window.clicked = 0
    const event = new Event('beforeinstallprompt', { cancelable: true })
    event.prompt = () => {
      window.clicked++
      return Promise.resolve({ outcome: 'dismissed' })
    }
    window.dispatchEvent(event)
  })
  assert.equal(await page.evaluate(() => window.clicked), 0)
  await page.locator('[data-do=install-app]').click()
  assert.equal(await page.evaluate(() => window.clicked), 1)
  await page.evaluate(async () => {
    await caches.open('unrelated-local-project')
  })
  await close()
  await shutdown()
  console.log('PASS  Loopback installer, icons, shortcuts and user-controlled prompt')
  const off = await open(scope + '#watch', true)
  assert.deepEqual(await state(), first)
  await off.keyboard.press('Escape')
  await off.keyboard.press('b')
  await off.locator('#search-fish').fill('Chip')
  await off.locator('[data-act=profile]').click()
  await off.locator('[data-act=edit]').click()
  await off.locator('#new-name').fill('Calypso')
  await off.keyboard.press('Enter')
  await off.keyboard.press('Escape')
  await off.waitForFunction(
    () => JSON.parse(localStorage.getItem('coral-haven-save-v2')).residents.at(-1).profile.name === 'Calypso'
  )
  const next = await state()
  assert.equal(next[2], 'Calypso')
  await close()
  console.log('PASS  Full browser restart with no server, quiet launch and offline progress')
  await appendFile(join(folder, 'Coral-Haven.html'), '\n<!-- second edition -->\n')
  assert.equal(await listen(), link)
  const update = await open(link)
  const latest = await state()
  assert.notEqual(latest[0], first[0])
  assert.deepEqual(latest.slice(1), next.slice(1))
  const names = await update.evaluate(() => caches.keys())
  assert(names.includes('unrelated-local-project'))
  assert.deepEqual(
    names.filter((name) => name.startsWith('coral-haven-offline:')),
    ['coral-haven-offline:' + latest[0]]
  )
  await close()
  await shutdown()
  await open(scope, true)
  assert.deepEqual(await state(), latest)
  assert.deepEqual(errors, [])
  console.log('PASS  Updated desktop copy keeps fish, names, ancestry, earnings and unrelated caches')
} finally {
  await close()
  await shutdown()
  await tmp.remove()
}
