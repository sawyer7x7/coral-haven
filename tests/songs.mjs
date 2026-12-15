import { chromium } from 'playwright-core'
import { copyFile, readFile } from 'node:fs/promises'
import { strict as assert } from 'node:assert'

const html = await readFile(new URL('../index.html', import.meta.url), 'utf8')
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || '/usr/bin/chromium',
  args: ['--disable-dev-shm-usage', '--disable-webgl']
})
try {
  const ctx = await browser.newContext({
    viewport: { width: 1280, height: 720 },
    reducedMotion: 'reduce',
    acceptDownloads: true,
    hasTouch: true
  })
  const p = await ctx.newPage(),
    issues = []
  await ctx.setOffline(true)
  p.on('pageerror', (e) => {
    issues.push(e.message.slice(0, 180))
    console.error(e.stack?.slice(0, 490))
  })
  p.setDefaultTimeout(14000)
  await p.evaluate(() => {
    window.__testReef = true
  })
  await p.evaluate(() => {
    location.hash = 'pair'
  })
  await p.setContent(html)
  await p.waitForFunction(() => window.tank && tank.time > 0.15)
  const click = (s) => p.locator(s).first().click()
  const key = (k) => p.keyboard.press(k)
  const read = (fn) => p.evaluate(fn)
  const tone = (id, k = 0) => click(`[data-tone="${id}"][data-num="${k}"]`)
  const song = () => read(() => ui.book.song.song)
  const output = async () => {
    const [file] = await Promise.all([p.waitForEvent('download'), tone('save')])
    assert.match(file.suggestedFilename(), /^Coral-Haven-Song-\d+-[\w-]+\.wav$/)
    const path = await file.path(),
      bytes = await readFile(path)
    if (process.env.ART_DIR) await copyFile(path, process.env.ART_DIR + '/' + file.suggestedFilename())
    assert.equal(bytes.toString('ascii', 0, 4), 'RIFF')
    assert.equal(bytes.toString('ascii', 8, 12), 'WAVE')
    assert.equal(bytes.readUInt32LE(4), bytes.length - 8)
    assert.equal(bytes.readUInt16LE(20), 1)
    assert.equal(bytes.readUInt16LE(22), 2)
    assert.equal(bytes.readUInt32LE(24), 32000)
    assert.equal(bytes.readUInt16LE(34), 16)
    assert.equal(bytes.readUInt32LE(40), bytes.length - 44)
    assert(bytes.length > 3e6 && bytes.length < 5e6)
    let peak = 0,
      total = 0,
      difference = 0
    for (let i = 44; i < bytes.length; i += 4) {
      const l = bytes.readInt16LE(i),
        r = bytes.readInt16LE(i + 2)
      peak = Math.max(peak, Math.abs(l), Math.abs(r))
      difference += Math.abs(l - r)
      total += l * l + r * r
    }
    assert(peak >= 24246 && peak <= 24250)
    assert(difference > 1e5)
    assert(Math.sqrt((2 * total) / (bytes.length - 44)) > 500)
    return bytes
  }
  await key('b')
  await click('.resident')
  await click('[data-act=go][data-id=tunes]')
  const genes = await read(() => tank.roster[0].profile.genes)
  const original = await song()
  assert(!(await read(() => tank.eco.prefs.sound)))
  const a = await output()
  assert(!(await read(() => tank.eco.prefs.sound)))
  await click('[data-tone=step][data-num="0"] [data-row="8"]')
  assert.equal((await song()).line[0], '8')
  await click('[data-tone=step][data-num="0"] [data-row="8"]')
  assert.equal((await song()).line[0], '0')
  await key('ArrowUp')
  assert.equal((await song()).line[0], '1')
  await key('ArrowDown')
  await key('ArrowLeft')
  assert.equal(await read(() => document.activeElement.dataset.num), '15')
  await key('Enter')
  assert.equal((await song()).line[15], '1')
  await tone('part', 1)
  await tone('clear')
  assert.equal((await song()).line.slice(16), '0'.repeat(16))
  await tone('undo')
  assert.equal((await song()).line.slice(16), original.line.slice(16))
  await tone('speed', 2)
  await tone('voice', 2)
  const edited = await song()
  assert.equal(edited.voice, 2)
  assert.equal(edited.tempo, 84)
  await tone('reset')
  assert.deepEqual(await song(), original)
  await tone('undo')
  assert.deepEqual(await song(), edited)
  const b = await output()
  assert(!b.equals(a))
  assert.deepEqual(genes, await read(() => tank.roster[0].profile.genes))
  console.log('PASS  Editing, undo, genes and stereo WAV export while muted')
  await tone('part')
  await tone('listen')
  await p.waitForFunction(
    () => ui.audio.active && ui.audio.cursor >= 1 && document.querySelector('.note-strip.on-beat')
  )
  assert.equal(
    await read(() => {
      ui.refresh()
      return document.querySelectorAll('.note-strip i').length
    }),
    128
  )
  await tone('after')
  assert.equal(await read(() => tank.eco.prefs.singer), 1)
  await tone('before')
  assert.deepEqual(await song(), edited)
  await key('Escape')
  assert.equal(await read(() => ui.book.page), 'fish')
  await read(() => {
    ui.close()
    const saved = JSON.parse(JSON.stringify(tank.save()))
    tank.restore(saved)
    ui.popup('studio')
  })
  await click('[data-open=tunes]')
  assert.deepEqual(await song(), edited)
  await tone('listen')
  await p.waitForFunction(() => ui.audio.cursor < 0)
  assert.equal(await read(() => tank.eco.prefs.music), 'Off')
  await key('Escape')
  assert.equal(await read(() => ui.panel), 'studio')
  const baby = await read(() => {
    const k = tank.keeper
    ui.close()
    if (!k.start(tank.roster[0], tank.roster[1], true)) throw Error('no egg')
    k.egg.due = k.time
    k.tick()
    k.newborn = null
    ui.selected = tank.roster.at(-1)
    ui.popup('fish')
    return ui.selected.id
  })
  await click('[data-act=go][data-id=tunes]')
  const born = await song()
  await tone('listen')
  await tone('relative')
  assert.deepEqual(await song(), edited)
  assert.equal(await read(() => tank.eco.prefs.singer), 0)
  await tone('relative', baby)
  assert.deepEqual(await song(), born)
  assert.equal(await read(() => tank.eco.prefs.singer), baby)
  await p.waitForFunction(() => ui.audio.music.singer === ui.book.song.id && ui.audio.cursor >= 0)
  await tone('listen')
  console.log('PASS  Audio cursor, family comparison, saved arrangements and navigation')
  await p.setViewportSize({ width: 320, height: 620 })
  const slot = p.locator('[data-tone=step][data-num="15"]')
  const bounds = await slot.boundingBox()
  assert(bounds.width >= 27 && bounds.height >= 164)
  const note = slot.locator('[data-row="4"]')
  await note.tap()
  assert.equal((await song()).line[15], '4')
  await note.tap()
  assert.deepEqual(await song(), born)
  assert.deepEqual(issues, [])
  console.log('PASS  Touch in the second measure on a 320px-wide screen')
} finally {
  await browser.close()
}
