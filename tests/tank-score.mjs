// Check the shipped panel at its smallest width, then use its actual
// MusicBox in Chromium to measure all 30 arrangements at both extremes.
import { strict as assert } from 'node:assert'
import { readFile } from 'node:fs/promises'
import { chromium } from 'playwright-core'
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || '/usr/bin/chromium',
  args: ['--disable-webgl', '--disable-dev-shm-usage']
})
try {
  const p = await browser.newPage({ viewport: { width: 320, height: 568 }, offline: true })
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message.slice(0, 150)))
  await p.evaluate(() => {
    window.__testReef = true
    window.requestAnimationFrame = () => 0
    location.hash = 'pair'
  })
  await p.setContent(await readFile(new URL('../index.html', import.meta.url), 'utf8'))
  const sample = JSON.parse(await readFile(new URL('../assets/visit.json', import.meta.url), 'utf8'))
  const cards = await p.evaluate(async (sample) => {
    if (!tank.restore(sample)) throw Error('The six-tank sample did not load')
    await document.fonts.ready
    tank.eco.prefs.sound = false
    tank.eco.prefs.music = 'Day'
    ui.popup('studio')
    const homes = []
    for (let id = 0; id < 6; id++) {
      if (id !== tank.keeper.journey.current && !tank.keeper.openTank(id)) throw Error('Could not visit ' + id)
      ui.refresh()
      const card = document.querySelector('.score-card')
      const name = (key) => card.querySelector('[data-live=' + key + ']').textContent
      homes.push({
        home: name('musicHome'),
        theme: name('musicTheme'),
        title: name('musicTitle'),
        art: card.querySelector('.score-cover').innerHTML,
        levels: Array.from(card.querySelectorAll('[data-part]'), (e) =>
          parseFloat(e.style.getPropertyValue('--level'))
        ),
        fits: card.scrollWidth <= card.clientWidth + 1 && !card.querySelector('.score-home').hidden
      })
    }
    tank.eco.prefs.music = 'Fish'
    ui.refresh()
    if (!document.querySelector('.score-home').hidden) throw Error('Fish songs should have their own player')
    return homes
  }, sample)
  for (const key of ['home', 'theme', 'art']) assert.equal(new Set(cards.map((c) => c[key])).size, 6)
  for (const c of cards) {
    assert(c.fits && c.title === 'Tide Pool Waltz')
    assert(c.levels.length === 3 && c.levels.every((level) => level > 0 && level <= 100))
  }
  console.log('PASS  Six homes and sleeves under a pinned sky, with three live parts on a 320px screen')

  await p.evaluate(async () => {
    await ui.audio.enable(0.5, 0)
    window.Player = ui.audio.music.constructor
    ui.audio.dispose()
  })
  for (const [tune, seconds] of Object.entries({
    Day: 360 / 148,
    Cloudy: 480 / 136,
    Rain: 360 / 139,
    Storm: 600 / 156,
    Night: 360 / 127
  })) {
    const takes = await p.evaluate(
      async ({ tune, seconds }) => {
        const rate = 24000,
          length = seconds * 8
        const takes = []
        for (let home = 0; home < 6; home++) {
          const room = ui.audio.listener.read(tank, home)
          const take = []
          for (const n of [0, 1]) {
            const ctx = new OfflineAudioContext(2, Math.ceil((length + 3.5) * rate), rate)
            const box = new Player(ctx, ctx.destination)
            const ensemble = { home, fish: n, plants: n, upgrades: n }
            box.update(
              tune,
              Number(tune === 'Night'),
              tune === 'Storm' ? 1 : tune === 'Rain' ? 0.58 : 0,
              length,
              1,
              undefined,
              0,
              { seed: room.seed, ensemble, cloud: Number(tune === 'Cloudy') }
            )
            const b = await ctx.startRendering()
            let peak = 0,
              energy = 0,
              slew = 0,
              tail = 0,
              side = 0
            const left = b.getChannelData(0),
              right = b.getChannelData(1)
            for (let i = 1; i < b.length; i++) {
              const a = left[i],
                b = right[i]
              peak = Math.max(peak, Math.abs(a), Math.abs(b))
              energy += a * a + b * b
              side += Math.abs(a - b)
              slew = Math.max(slew, Math.abs(a - left[i - 1]), Math.abs(b - right[i - 1]))
              if (i > left.length - rate * 0.2) tail = Math.max(tail, Math.abs(a), Math.abs(b))
            }
            take.push({ peak, slew, tail, side: side / b.length, rms: Math.sqrt(energy / (2 * b.length)) })
          }
          takes.push(take)
        }
        return takes
      },
      { tune, seconds }
    )
    const levels = takes.flat().map((x) => x.rms)
    const peak = Math.max(...takes.flat().map((x) => x.peak))
    const changes = takes.map(([start, full]) => 20 * Math.log10(full.rms / start.rms))
    console.log(
      tune,
      'peak',
      peak.toFixed(3),
      'RMS',
      Math.min(...levels).toFixed(3),
      'to',
      Math.max(...levels).toFixed(3),
      'change (dB)',
      changes.map((x) => x.toFixed(1)).join(' ')
    )
    for (const item of takes.flat()) {
      assert(item.peak > 0.04 && item.peak < 0.95 && item.slew < 0.25)
      assert(item.rms > 0.005 && item.side > 0.0005 && item.tail < 0.0001)
    }
    assert(changes.every((db) => Math.abs(db) < 4))
  }
  assert.deepEqual(errors, [])
  console.log('PASS  All tank and sky mixes stay in stereo with headroom and gentle changes in level')
} finally {
  await browser.close()
}
