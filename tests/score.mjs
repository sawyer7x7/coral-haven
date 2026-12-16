// Play the built, offline game. Check both the controls and a performance
// with real Web Audio scheduling across all four kinds of weather.
import { chromium } from 'playwright-core'
import { readFile } from 'node:fs/promises'
import assert from 'node:assert/strict'

const b = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || '/usr/bin/chromium',
  args: ['--disable-dev-shm-usage', '--disable-webgl']
})
try {
  const p = await b.newPage({ viewport: { width: 320, height: 620 }, offline: true })
  const url = 'http://127.0.0.1:8765/'
  const issues = []
  const html = await readFile(new URL('../index.html', import.meta.url))
  await p.route(url, (r) => r.fulfill({ contentType: 'text/html', body: html }))
  p.on('pageerror', (e) => issues.push(e.stack?.slice(0, 300)))
  await p.addInitScript(() => {
    window.__testReef = true
    window.requestAnimationFrame = () => 0
  })
  const wait = (fn) => p.waitForFunction(fn, undefined, { polling: 45, timeout: 6000 })
  await p.goto(url)
  await p.locator('[data-starter="14"]').click()
  await p.locator('#land [type=submit]').click()
  await wait(() => !!window.ui)
  assert(
    await p.evaluate(() => !tank.eco.prefs.sound && tank.eco.prefs.music === 'Adaptive' && !ui.audio.active)
  )
  await p.keyboard.press('m')
  await wait(() => ui.audio.active)
  await p.evaluate(() => {
    display.resize()
    tank.advance(0.1)
    display.render(0.01)
    ui.audio.update(tank)
    ui.popup('studio')
    ui.refresh()
  })
  assert.equal(await p.locator('[data-choice=music][aria-pressed=true]').getAttribute('data-value'), 'Adaptive')
  assert.equal(await p.locator('.score-cover').count(), 1)
  assert.equal(await p.locator('[data-live=musicTheme]').innerText(), 'Skipping Stones')
  assert.equal(await p.locator('[data-live=musicHome]').innerText(), 'Pebble Pool')
  assert.equal(await p.locator('[data-part=fish]').getAttribute('aria-valuenow'), '0')
  const choose = async (value) => {
    await p.locator('[data-choice=music][data-value="' + value + '"]').click()
    return p.evaluate(() => {
      ui.audio.update(tank)
      ui.refresh()
      const q = document.querySelector('.score-card')
      const report = {
        tune: ui.audio.soundtrack?.tune ?? null,
        mode: tank.eco.prefs.music,
        cover: document.querySelector('.score-cover')?.innerHTML,
        title: q.querySelector('strong').textContent,
        fits:
          q.scrollWidth <= q.clientWidth + 1 &&
          Array.from(document.querySelectorAll('.score-tiles button')).every(
            (n) => n.scrollWidth <= n.clientWidth + 1
          )
      }
      return report
    })
  }
  const art = new Set(),
    titles = new Set()
  for (const tune of ['Day', 'Cloudy', 'Rain', 'Night', 'Storm']) {
    const r = await choose(tune)
    assert.equal(r.tune, tune)
    assert.equal(r.mode, tune)
    assert(r.fits && r.cover && r.title)
    art.add(r.cover)
    titles.add(r.title)
  }
  assert.equal(art.size, 5)
  assert.equal(titles.size, 5)
  await p.evaluate(() => {
    tank.feed()
    ui.audio.update(tank)
  })
  await wait(() => ui.audio.soundtrack.event?.kind === 'feed')
  await p.evaluate(() => ui.refresh())
  assert.match(await p.locator('[data-live=musicNote]').textContent(), /Feeding/)
  console.log(
    'PASS  Muted start, M, Auto, five unique sleeves, track locks and a feeding response on a 320px panel'
  )

  await p.keyboard.press('m')
  await wait(() => !tank.eco.prefs.sound)
  const [file] = await Promise.all([p.waitForEvent('download'), p.locator('[data-do=save-score]').click()])
  assert.equal(file.suggestedFilename(), 'Coral-Haven-Pebble-Pool-Skipping-Stones-Storm.wav')
  const wav = await readFile(await file.path())
  assert.equal(wav.toString('ascii', 0, 4), 'RIFF')
  assert.equal(wav.readUInt32LE(4), wav.length - 8)
  assert.equal(wav.readUInt16LE(22), 2)
  assert.equal(wav.readUInt32LE(24), 44100)
  assert.equal((wav.length - 44) / 4, Math.ceil(((32 * 10 * 60) / 156 + 2.85) * 44100))
  let wavPeak = 0,
    side = 0
  for (let i = 44; i < wav.length; i += 4) {
    const l = wav.readInt16LE(i),
      r = wav.readInt16LE(i + 2)
    wavPeak = Math.max(wavPeak, Math.abs(l), Math.abs(r))
    side += Math.abs(l - r)
  }
  assert(wavPeak > 20000 && wavPeak < 30000 && side > wav.length)
  assert(!(await p.evaluate(() => tank.eco.prefs.sound)))
  await choose('Off')
  assert(await p.locator('[data-do=save-score]').isHidden())
  console.log('PASS  A complete 32-bar stereo WAV saves offline without enabling sound')

  const result = await p.evaluate(async () => {
    const t = new tank.constructor(16 / 9, 'classic')
    const e = t.eco,
      k = t.keeper,
      pref = e.prefs
    Object.assign(pref, { music: 'Adaptive', volume: 1, melody: 1, sound: true, ambience: 0, tourSongs: false })
    const rate = 24000,
      seconds = 31
    const ctx = new OfflineAudioContext(2, rate * seconds, rate)
    const original = window.AudioContext
    window.AudioContext = function () {
      return ctx
    }
    const resume = ctx.resume.bind(ctx)
    ctx.resume = async () => {}
    const sound = new ui.audio.constructor()
    Object.defineProperty(sound, 'active', { value: true })
    try {
      await sound.enable(1, 0)
    } finally {
      window.AudioContext = original
      ctx.resume = resume
    }
    const box = sound.music,
      marks = [],
      cues = [],
      voices = []
    const change = box.change.bind(box),
      voice = box.voice.bind(box)
    box.change = (song, at, onBar) => {
      marks.push({ song, at, step: box.step })
      change(song, at, onBar)
    }
    box.voice = (start, n) => {
      if (n.part === 'cue') voices.push({ start, pitch: n.pitch, cue: box.accent.cue.kind })
      voice(start, n)
    }
    let started = false,
      hatched = false,
      fed = false
    const update = () => {
      const now = ctx.currentTime
      t.time = e.elapsed = now
      pref.weather =
        now < 1.3 ? 'Clear' : now < 4.6 ? 'Cloudy' : now < 7.4 ? 'Rain' : now < 14 ? 'Storm' : 'Clear'
      e.night = Number(now >= 14)
      e.rain = pref.weather === 'Rain' ? 0.58 : pref.weather === 'Storm' ? 1 : 0
      e.cloud = pref.weather === 'Cloudy' ? 0.62 : e.rain
      if (now > 0.3 && !fed) fed = t.feed()
      if (now > 6.3 && !started) started = k.start(t.roster[0], t.roster[1], true)
      if (now > 10.75 && started && !hatched) {
        k.egg.due = now
        k.tick()
        hatched = true
      }
      if (now > 28) pref.music = 'Off'
      sound.update(t)
      const expected = marks.filter((m) => m.at <= now).at(-1)?.song ?? 'Day'
      if (pref.music !== 'Off' && box.playing !== expected)
        throw Error('The glass harp changed key ahead of the beat')
      const cue = box.event?.kind
      if (cue && cues.at(-1) !== cue) cues.push(cue)
    }
    update()
    const callbacks = []
    for (let s = 0.16; s < seconds - 0.15; s += 0.16)
      callbacks.push(
        ctx.suspend(s).then(() => {
          update()
          return ctx.resume()
        })
      )
    const data = await ctx.startRendering()
    await Promise.all(callbacks)
    const volume = []
    let peak = 0,
      step = 0
    for (let sec = 0; sec < seconds; sec++) {
      let sum = 0
      for (let side = 0; side < 2; side++) {
        const samples = data.getChannelData(side)
        for (let i = rate * sec; i < rate * (sec + 1); i++) {
          sum += samples[i] * samples[i]
          peak = Math.max(peak, Math.abs(samples[i]))
          if (i > 0) step = Math.max(step, Math.abs(samples[i] - samples[i - 1]))
        }
      }
      volume.push(Math.sqrt(sum / (2 * rate)))
    }
    return { marks, cues, voices, volume, step, peak }
  })
  const { marks, cues, voices, volume, peak, step } = result
  console.log(
    'Scheduled bars',
    marks.map((m) => m.song + ' ' + m.at.toFixed(2)).join(', '),
    '• Events',
    cues.join(', ')
  )
  assert.deepEqual(
    marks.map((m) => m.song),
    ['Day', 'Cloudy', 'Rain', 'Storm', 'Night']
  )
  for (let j = 1; j < marks.length; j++) {
    const bar = [6, 8, 6, 10][j - 1]
    assert.equal(marks[j].step % bar, 0)
    assert(marks[j].step > 0)
    const expected = (marks[j].step * 60) / [148, 136, 139, 156][j - 1]
    assert(Math.abs(marks[j].at - marks[j - 1].at - expected) < 0.001)
  }
  assert.deepEqual(cues, ['feed', 'nest', 'hatch'])
  for (const cue of cues) assert(voices.filter((v) => v.cue === cue).length >= 3)
  const baby = voices.filter((v) => v.cue === 'hatch')
  assert(baby[0].start < marks[4].at && baby.at(-1).start > marks[4].at)
  assert(peak < 0.95 && peak > 0.05 && step < 0.25)
  assert(volume.slice(0, 28).every((level) => level > 0.001))
  assert(volume.at(-1) < 0.000001)
  assert.deepEqual(issues, [])
  console.log(
    'PASS  All weather transitions on bar lines, hatch melody across a key change, continuous audio, no clipping and full fade to silence'
  )
} finally {
  await b.close()
}
