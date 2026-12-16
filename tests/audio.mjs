// Render the actual game voices with an offline stereo context. Exercise
// the most crowded mix and isolate the switchable sound layers.
import { chromium } from 'playwright-core'
import { strict as assert } from 'node:assert'
import { readFile } from 'node:fs/promises'
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || '/usr/bin/chromium',
  args: ['--disable-dev-shm-usage', '--disable-webgl']
})
try {
  const page = await browser.newPage()
  await page.context().setOffline(true)
  const html = await readFile(new URL('../index.html', import.meta.url), 'utf8')
  await page.evaluate(() => {
    window.__testReef = true
    window.requestAnimationFrame = () => 0
  })
  await page.evaluate(() => {
    location.hash = 'pair'
  })
  await page.setContent(html)
  // Isolate each shore voice from the music, surf and random bubbles.
  // Drive the real mixer with a silent water bed to measure the envelope.
  const lake = await page.evaluate(async () => {
    const rate = 24000
    const results = []
    const k = tank.keeper,
      e = tank.eco,
      p = e.prefs
    k.life.natural = true
    p.music = 'Off'
    p.volume = p.ambience = 1
    p.sound = true
    for (const [hour, rain] of [
      [6, 0],
      [12, 0],
      [19, 0],
      [23, 0],
      [9, 1]
    ]) {
      window.AudioContext = function () {
        const ctx = new OfflineAudioContext(2, rate * 3, rate)
        Object.defineProperty(ctx, 'resume', { value: async () => {} })
        return ctx
      }
      const sound = new ui.audio.constructor()
      Object.defineProperty(sound, 'active', { value: true })
      await sound.enable(1, 1)
      const ctx = sound.ctx
      sound.nextCall = -1
      sound.surf.disconnect()
      sound.rain.disconnect()
      sound.rumble.disconnect()
      sound.lastFeed = tank.lastFeed
      e.rain = rain
      e.hour = hour
      sound.update(tank)
      const audio = await ctx.startRendering()
      const volume = [0, 1].map((i) => audio.getChannelData(i).reduce((m, s) => Math.max(m, Math.abs(s)), 0))
      results.push({ hour, rain, next: sound.nextCall, volume })
    }
    k.life.natural = false
    return results
  })
  for (const { rain, next, volume } of lake) {
    assert(next >= 14 && next <= 51)
    assert(volume.every((v) => (rain ? v === 0 : v > 0.0002 && v < 0.017)))
  }
  console.log('PASS  Quiet shore calls at dawn, noon, dusk and night, silent in heavy rain')
  const trial = async (track, water = 0, melody = 1, harp = null) => {
    const report = await page.evaluate(
      async ([track, water, melody, harp]) => {
        const time = harp !== null ? 2 : track === 'Off' ? 4 : 30
        const rate = 44100
        window.AudioContext = function () {
          const ctx = new OfflineAudioContext(2, time * rate, rate)
          Object.defineProperty(ctx, 'resume', { value: async () => {} })
          return ctx
        }
        const sound = new ui.audio.constructor()
        Object.defineProperty(sound, 'active', { value: true })
        await sound.enable(1, water)
        const e = tank.eco,
          p = e.prefs
        p.sound = true
        p.music = track
        p.volume = 1
        p.ambience = water
        p.melody = melody
        e.night = track === 'Night' ? 1 : 0
        e.rain = track === 'Rain' || track === 'Storm' ? 1 : 0
        e.lightning = e.rain
        const score = { line: '8'.repeat(32), tempo: 84, voice: 2 }
        if (track === 'Fish') tank.roster[0].profile.song = score
        sound.update(tank)
        if (track !== 'Off' && track !== 'Fish' && sound.soundtrack?.ensemble?.home !== 0)
          throw new Error('The music slider lost the current home')
        sound.music.update(track, e.night, e.rain, time, melody, score, 0, sound.performance)
        if (harp !== null) sound.pluck(harp, 0)
        if ((track === 'Rain' || track === 'Storm') && water) {
          sound.menu()
          sound.pluck(0.85, 0)
          sound.chirp()
          for (let j = 0; j < time; j += 1.7) sound.bubble(j + 0.22, 367, 0.027)
        }
        const output = await sound.ctx.startRendering()
        const values = []
        for (let i = 0; i < 2; i++) {
          const channel = output.getChannelData(i)
          let sum = 0,
            peak = 0,
            clip = 0
          for (const value of channel) {
            sum += value * value
            peak = Math.max(peak, Math.abs(value))
            if (Math.abs(value) >= 1) clip++
          }
          values.push({ peak, rms: Math.sqrt(sum / channel.length), clip })
        }
        return values
      },
      [track, water, melody, harp]
    )
    for (const channel of report) {
      assert.equal(channel.clip, 0)
      assert(Number.isFinite(channel.rms))
    }
    return report
  }
  for (const song of ['Day', 'Cloudy', 'Rain', 'Storm', 'Night', 'Fish']) {
    const stats = await trial(song, 1)
    const peak = Math.max(...stats.map((c) => c.peak))
    assert(peak > 0.05 && peak < 0.95)
    assert(stats.every((c) => c.rms > 0.005))
    console.log('PASS', song, 'peak', peak.toFixed(3), 'RMS', stats[0].rms.toFixed(3))
  }
  for (const song of ['Day', 'Off']) {
    const silent = await trial(song, 0, 0)
    assert(silent.every((c) => c.peak === 0))
  }
  const damp = await trial('Day', 0, 0.34),
    full = await trial('Day', 0, 0.68)
  assert(Math.abs(2 * damp[0].rms - full[0].rms) < 0.0001)
  const stream = await trial('Off', 0.45)
  assert(stream[0].rms > 0.001)
  for (const side of [0, 1]) {
    const glass = await trial('Off', 0, 0, side)
    assert(glass[side].rms > glass[1 - side].rms * 1.5)
    assert(glass[side].peak > 0.001)
  }
  console.log('PASS  Full-volume mix, independent water and melody levels, silence and glass harp panning')
} finally {
  await browser.close()
}
