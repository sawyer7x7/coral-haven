// A player who already has the aquarium open can keep an exact offline
// game without another network request. Reopen the downloaded bytes with
// a fresh profile, then transfer a personal save separately.
import { chromium } from 'playwright-core'
import { readFile } from 'node:fs/promises'
import { strict as a } from 'node:assert'
import { createHash } from 'node:crypto'
const hash = (data) => createHash('sha256').update(data).digest('hex')
const page = await readFile(process.env.BUILD_HTML || new URL('../index.html', import.meta.url))
const address = 'http://127.0.0.1:8765/'
const b = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || '/usr/bin/chromium',
  args: ['--disable-dev-shm-usage', '--disable-webgl']
})
const errors = []
try {
  async function start(data, width = 1280, height = 720) {
    const ctx = await b.newContext({ viewport: { width, height }, offline: true, acceptDownloads: true })
    const p = await ctx.newPage()
    p.setDefaultTimeout(19000)
    p.on('pageerror', (e) => errors.push(e.message.slice(0, 190)))
    p.on('request', (r) => {
      if (!r.isNavigationRequest() && !r.url().startsWith('blob:') && !r.url().startsWith('data:'))
        errors.push('Unexpected request ' + r.url().slice(0, 70))
    })
    await p.route(address, (r) => r.fulfill({ contentType: 'text/html; charset=utf-8', body: data }), {
      times: 1
    })
    await p.goto(address)
    await p.locator('#founder[open]').waitFor()
    return p
  }
  async function get(p, selector, copy = true) {
    const [d] = await Promise.all([p.waitForEvent('download'), p.locator(selector).click()])
    const bytes = await readFile(await d.path())
    if (copy) {
      a.equal(d.suggestedFilename(), 'Coral-Haven.html')
      a.equal(hash(bytes), hash(page), 'Standalone bytes match the original build')
      a.ok(!bytes.includes('LittleConifer'))
    }
    return bytes
  }
  const p = await start(page)
  const one = await get(p, '[data-offline]')
  a.equal(await p.evaluate(() => localStorage.length), 0)
  await p.click('[data-plant="1"]')
  await p.click('[data-starter="1"]')
  await p.fill('#founder-name', 'LittleConifer')
  await p.click('#land [type=submit]')
  await p.locator('body[data-storage=saved]').waitFor()
  await p.click('.topbar [data-open=settings]')
  await p.click('#panel [data-open=files]')
  await p.evaluate(() => {
    const el = document.createElement('div')
    el.textContent = 'LittleConifer'
    document.body.appendChild(el)
    const theme = document.createElement('style')
    theme.textContent = '.LittleConifer { opacity: 0 }'
    document.head.appendChild(theme)
  })
  const two = await get(p, '[data-do=save-game]')
  const backup = await get(p, '[data-do=save-json]', false)
  a.equal(JSON.parse(backup).residents[0].profile.name, 'LittleConifer')
  a.ok(one.equals(two))
  await p.context().close()
  const second = await start(two, 320, 608)
  await get(second, '[data-offline]')
  await second.setInputFiles('#founder input[type=file]', {
    name: 'aquarium.json',
    mimeType: 'application/json',
    buffer: backup
  })
  await second.click('[data-backup="0"]')
  await second.locator('body[data-storage=saved]').waitFor()
  a.equal(
    await second.evaluate(
      () => JSON.parse(localStorage.getItem('coral-haven-save-v2')).residents[0].profile.name
    ),
    'LittleConifer'
  )
  a.deepEqual(errors, [])
  console.log(
    'PASS First launch and active game exported byte-identical HTML offline. Personal save transferred separately. No network requests.'
  )
} finally {
  await b.close()
}
