import { test } from 'node:test'
import assert from 'node:assert/strict'
import sample from '../assets/visit.json' with { type: 'json' }
import { Tank } from '../src/tank.ts'
import { tracks } from '../src/ecology.ts'
import { vessels } from '../src/journey.ts'
import { buildProject, rehouse, reserve, residents } from '../src/estates.ts'
import { themes } from '../src/home-themes.ts'
import { ScoreListener, ensembleFor } from '../src/score-events.ts'
import { MusicBox, beat, meter, notes } from '../src/music.ts'
import { growWhileAway } from '../src/whileaway.ts'

const band = (home, n = 0) => ({ home, fish: n, plants: n, upgrades: n })
const music = (tune, ensemble, pass = 0, seed = 77) => {
  const length = 32 * meter[tune]
  return Array.from({ length }, (_, i) => notes(tune, pass * length + i, { ensemble, seed }))
}
const melody = (bars) => bars.map((step) => step.find((n) => n.part === 'lead')?.pitch ?? 0)
const parts = ['fish', 'plants', 'upgrades']

test('six distinct titles, lead voices, harmonies and hooks under the same five skies', () => {
  assert.equal(themes.length, vessels.length)
  for (const key of ['title', 'voice']) assert.equal(new Set(themes.map((t) => t[key])).size, 6)
  const contours = []
  for (const tune of tracks) {
    const openings = new Set(),
      bass = new Set()
    for (const [home, theme] of themes.entries()) {
      const count = 4 * meter[tune]
      const original = music(tune, band(home))
      const hook = melody(original.slice(0, count)).filter(Boolean)
      const directions = hook.slice(1).map((p, i) => Math.sign(p - hook[i]))
      if (contours[home]) assert.deepEqual(directions, contours[home], theme.title + ' in ' + tune)
      else contours[home] = directions
      openings.add(hook.join(','))
      bass.add(
        original
          .filter((_, i) => i < count && i % meter[tune] === 0)
          .map((step) => step[0].pitch)
          .join(',')
      )
      assert(hook.length >= 7)
      assert(
        original
          .slice(0, count)
          .flat()
          .filter((n) => n.part === 'lead')
          .every((n) => n.voice === theme.voice)
      )
      const variants = new Set()
      for (let pass = 0; pass < 5; pass++) {
        const take = music(tune, band(home, 1), pass)
        const line = melody(take)
        assert.deepEqual(line.slice(0, count).filter(Boolean), hook)
        variants.add(line.join(','))
        let last
        for (const step of take) {
          assert(step.length <= 4)
          for (const note of step) {
            assert(Number.isInteger(note.pitch) && note.pitch >= 33 && note.pitch <= 89)
            assert(note.volume > 0 && note.volume < 0.08)
            assert(note.delay >= 0 && note.delay < 0.1 && note.duration > 0 && note.duration < 3)
            if (note.part === 'lead') {
              if (last) assert(Math.abs(last - note.pitch) <= 12, theme.title + ' jumped more than an octave')
              last = note.pitch
            }
          }
        }
      }
      assert.equal(variants.size, 5)
      assert.deepEqual(
        melody(music(tune, band(home), 0, 8463)).slice(0, count),
        melody(original).slice(0, count)
      )
    }
    assert.equal(openings.size, 6)
    assert.equal(bass.size, 6)
  }
})

test('each part grows independently and leaves the tune and its weather response intact', () => {
  for (const tune of tracks) {
    for (const home of themes.keys()) {
      const empty = music(tune, band(home))
      assert(!empty.flat().some((n) => parts.includes(n.part)))
      for (const part of parts) {
        let last = 0
        for (const progress of [0.1, 0.33, 0.67, 1]) {
          const take = music(tune, { ...band(home), [part]: progress })
          const added = take.flat().filter((n) => parts.includes(n.part))
          assert(added.length > last, tune + ' ' + themes[home].title + ' ' + part)
          assert(added.every((n) => n.part === part))
          assert.deepEqual(melody(take), melody(empty))
          last = added.length
        }
      }
      const rich = music(tune, band(home, 1))
      assert(rich.flat().length > empty.flat().length * 1.35)
      assert.deepEqual(melody(rich), melody(empty))
      assert.deepEqual(music(tune, band(home)), empty)
    }
  }
})

test('a founder gets plucks, chords and chimes from real actions and idle growth, with no new save data', () => {
  const t = new Tank()
  assert(t.establish(0, 0, 'Marble'))
  const k = t.keeper,
    listener = new ScoreListener()
  const hear = () => listener.read(t).ensemble
  assert.deepEqual(hear(), band(0))
  assert(k.plant())
  const coral = hear()
  assert(coral.plants > 0 && coral.fish === 0 && coral.upgrades === 0)
  assert(k.transplant(0, 0))
  const sprout = hear()
  assert(sprout.plants > coral.plants)
  t.advance(20)
  const taller = hear()
  assert(taller.plants > sprout.plants)
  assert(k.transplant(0, -1))
  assert(hear().plants < taller.plants)
  assert(k.transplant(0, 0))
  assert.deepEqual(hear(), taller)
  growWhileAway(t, 3600)
  assert(hear().plants > taller.plants)
  assert(k.purchase('fish1'))
  const friends = hear()
  assert(friends.fish > 0 && friends.fish < 1 && friends.upgrades === 0)
  assert(k.buyGear(0, 0))
  const gear = hear()
  assert(gear.upgrades > 0 && gear.plants === friends.plants && gear.fish === friends.fish)
  growWhileAway(t, 3600)
  assert(buildProject(t, 0))
  assert(hear().upgrades > gear.upgrades)
  const before = t.serialize()
  for (let i = 0; i < 100; i++) listener.read(t)
  assert.equal(t.serialize(), before)
  const restored = new Tank()
  assert(restored.restore(JSON.parse(before)))
  assert.deepEqual(ensembleFor(restored), hear())
})

test('the wall follows residents and local beds, even while the keeper visits another tank', () => {
  const t = new Tank()
  assert(t.restore(structuredClone(sample)))
  const k = t.keeper,
    life = k.life,
    listener = new ScoreListener()
  const hear = (home) => listener.read(t, home).ensemble
  const all = () => themes.map((_, i) => hear(i))
  const initial = all()
  assert.equal(initial[0].fish, 1)
  assert.equal(initial[0].upgrades, 1)
  assert.equal(hear(reserve), undefined)
  assert(k.openTank(4))
  assert.deepEqual(hear(), initial[4])
  assert.deepEqual(all(), initial)
  const f = residents(life, 0)[0]
  assert(rehouse(t, f, 0, reserve))
  const fewer = all()
  assert(fewer[0].fish < initial[0].fish)
  assert.deepEqual(fewer.slice(1), initial.slice(1))
  assert(rehouse(t, f, reserve, 1))
  assert(hear(1).fish > initial[1].fish)
  assert.deepEqual(hear(0), fewer[0])
  const other = hear(3)
  life.places[1].age.fill(0)
  assert(hear(1).plants < initial[1].plants)
  life.places[1].exhibit = undefined
  assert(hear(1).upgrades < initial[1].upgrades)
  assert.deepEqual(hear(3), other)
  assert.equal(k.journey.current, 4)
  assert.equal(ensembleFor(Tank.classic()), undefined)
})

function performance() {
  const param = { setTargetAtTime() {}, cancelScheduledValues() {} }
  const node = () => ({
    gain: param,
    pan: {},
    Q: {},
    frequency: param,
    delayTime: {},
    connect: (other) => other
  })
  const clock = {
    currentTime: 0,
    createGain: node,
    createBiquadFilter: node,
    createDelay: node,
    createStereoPanner: node,
    createPeriodicWave() {}
  }
  const box = new MusicBox(clock, node())
  const lead = []
  box.voice = (start, n) => {
    if (n.part === 'lead') lead.push([start, n.voice, n.pitch])
  }
  const tick = (seconds, ensemble, sky = 'Clear', mode = 'Adaptive') => {
    clock.currentTime = seconds
    box.update(mode, 0, 0, 0.57, 0.7, undefined, 0, { ensemble, sky })
  }
  return { box, clock, tick, lead }
}

test('switching tanks waits for the bar and follows the audible home, even if the sky changes too', () => {
  const { box, clock, tick, lead } = performance()
  const start = 0.04,
    day = beat.Day * meter.Day,
    rain = beat.Rain * meter.Rain
  tick(0, band(0))
  tick(0.48, band(1, 1))
  tick(0.96, band(0))
  tick(1.42, band(5, 1), 'Rain')
  tick(1.89, band(5, 1), 'Rain')
  tick(2.18, band(5, 1), 'Rain')
  // A short visit to Fern Hollow never reached the next downbeat.
  assert(!lead.some(([, voice]) => voice === 'flute'))
  assert.equal(lead.at(-1)[1], 'strings')
  assert(Math.abs(lead.at(-1)[0] - start - day) < 1e-6)
  clock.currentTime = start + day - 0.001
  assert.equal(box.playing, 'Day')
  assert.deepEqual(box.ensemble, band(0))
  tick(start + day + 0.001, band(5, 1), 'Rain')
  assert.equal(box.playing, 'Rain')
  assert.deepEqual(box.ensemble, band(5, 1))
  assert(box.phase < 0.01)
  for (let i = 1; i < 6; i++) tick(start + day + i * 0.44, band(3, 0.5), 'Rain')
  assert.equal(lead.at(-1)[1], 'lute')
  assert(Math.abs(lead.at(-1)[0] - start - day - rain) < 1e-6)
  clock.currentTime = start + day + rain + 0.01
  assert.deepEqual(box.ensemble, band(3, 0.5))
  box.stop()
  assert.equal(box.ensemble, undefined)
  assert.equal(box.playing, null)
})

test('additions and removals ease over bars at any refresh rate without restarting the tune', () => {
  const run = (dt) => {
    const { box, tick, lead } = performance()
    const day = beat.Day * meter.Day
    tick(0, band(0))
    const checkpoints = []
    for (let m = 0; m < 10; m++) {
      const level = m < 5 ? 1 : 0
      for (let i = 1; i <= dt; i++) tick((m + i / dt) * day, band(0, level))
      checkpoints.push(box.ensemble)
    }
    assert.equal(box.positions.size, 0)
    for (const part of parts) {
      for (let j = 1; j < 5; j++) assert(checkpoints[j][part] > checkpoints[j - 1][part])
      for (let j = 5; j < 10; j++) assert(checkpoints[j][part] < checkpoints[j - 1][part])
      assert(checkpoints[0][part] > 0 && checkpoints[0][part] < 0.65)
      assert(checkpoints[4][part] > 0.97 && checkpoints.at(-1)[part] < 0.03)
    }
    return { checkpoints, lead }
  }
  assert.deepEqual(run(15), run(47))
})

test('a long rotating display keeps at most one position per tank and weather, with no stale notes on a fish song', () => {
  const { box, tick, clock } = performance()
  for (let n = 0; n < 120; n++) {
    const home = n % 6
    const sky = ['Clear', 'Cloudy', 'Rain', 'Storm'][Math.floor(n / 6) % 4]
    for (let j = 0; j < 40; j++) tick(n * 6.4 + j * 0.16, band(home, (n % 10) / 10), sky)
    assert.equal(box.ensemble.home, home)
    assert.equal(box.playing, sky === 'Clear' ? 'Day' : sky)
  }
  assert(box.positions.size <= themes.length * tracks.length)
  const song = { line: '12340000'.repeat(4), tempo: 70, voice: 2 }
  box.update('Fish', 0, 0, 0.57, 0.7, song, 18, { ensemble: band(4, 1) })
  assert.equal(box.playing, null)
  assert.equal(box.ensemble, undefined)
  clock.currentTime += 0.08
  assert.equal(box.cursor, 0)
  tick(clock.currentTime + 0.32, band(3, 0.5))
  assert.equal(box.playing, 'Day')
  assert.deepEqual(box.ensemble, band(3, 0.5))
  assert.equal(box.cursor, -1)
})

test('welcome bells leave the new home’s first phrase audible under every sky', () => {
  for (const home of themes.keys())
    for (const tune of tracks) {
      const room = { ensemble: band(home, 1) }
      const opening = Array.from({ length: 9 }, (_, step) => notes(tune, step, room))
      const welcome = opening.map((_, step) => notes(tune, step, room, { cue: { kind: 'home' }, step }))
      assert.deepEqual(melody(welcome), melody(opening))
      assert(welcome.flat().some((n) => n.part === 'cue'))
      assert(welcome.every((event) => event.length <= 4))
    }
})
