import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { View } from '../src/camera.ts'
import { Tank } from '../src/tank.ts'
import { notes, scores, beat, meter, glassKey, selectTune } from '../src/music.ts'
import { listing } from '../src/catalog.ts'
import { hats } from '../src/keepsakes.ts'
import { trinkets, shopHats } from '../src/genetics.ts'
import { isSave } from '../src/saves.ts'

test('every shop outfit is usable, and six have optional shortcuts before the level unlock', () => {
  const t = Tank.classic(),
    k = t.keeper
  assert.equal(hats.length, trinkets.length)
  const p = listing('hat6')
  assert(k.locked(p))
  assert.match(k.unavailable(p), /recipes/)
  k.recipes = [0, 1, 2, 3, 4, 5]
  assert(!k.locked(p))
  assert(k.purchase(p.id))
  assert(k.wear(t.fish[0], 6))
  assert(k.locked(listing('hat7')))
  k.counts.plays = 3
  assert(!k.locked(listing('hat7')))
  k.reward(3200, 3000)
  assert.equal(shopHats.length, 12)
  for (let i = 0; i < shopHats.length; i++) {
    const it = listing('hat' + i)
    assert(Number.isFinite(it.price) && Number.isInteger(it.level))
    assert(k.has(it) || k.purchase(it.id))
    assert(k.wear(t.fish[i], i))
    assert.equal(t.fish[i].profile.hat, i)
  }
  assert(isSave(t.save()))
})
test('a tour visits the favorites in turn and respects manual camera input', () => {
  const t = Tank.classic(),
    v = new View(t)
  const first = t.fish[0],
    last = t.fish.at(-1)
  first.profile.favorite = last.profile.favorite = true
  v.beginTour('Favorites')
  const seen = new Set()
  for (let i = 0; i < 180; i++) {
    t.time += 0.5
    v.update(0.5)
    seen.add(v.tour.fish.id)
    const min = 0.5 / v.zoom
    assert(v.cx >= min && v.cx <= 1 - min)
    assert(v.cy >= min && v.cy <= 1 - min)
    assert(!v.follow)
  }
  assert.deepEqual(seen, new Set([first.id, last.id]))
  v.track(first)
  assert(!v.tour)
  assert.equal(v.follow, first)
  v.beginTour('School')
  assert(!v.follow)
  v.drag(0, 0)
  assert(!v.tour)
  v.beginTour()
  v.magnify(1.1)
  assert(!v.tour)
  v.reset()
  for (const f of t.fish) f.profile.favorite = false
  v.beginTour('Favorites')
  const all = new Set()
  for (let i = 0; i < t.fish.length; i++) {
    all.add(v.tour.fish.id)
    t.time += 45
    v.update(0.3)
  }
  assert.equal(all.size, 24)
})
test('five original tunes are bounded, have space between notes and change voicing', () => {
  assert.equal(Object.keys(scores).length, 5)
  for (const tune of Object.keys(scores)) {
    const bars = scores[tune].length
    assert(bars >= 32)
    const time = bars * meter[tune] * beat[tune]
    assert(time > 60 && time < 150)
    const melody = []
    for (let i = 0; i < 2 * meter[tune] * bars; i++) {
      const events = notes(tune, i)
      assert(events.length <= 4)
      for (const note of events) {
        assert(Number.isInteger(note.pitch) && note.pitch > 32 && note.pitch < 90)
        assert(note.volume > 0 && note.volume <= 0.08 && note.duration > 0 && note.duration < 3)
        assert(Math.abs(note.pan) < 0.6)
        if (note.part === 'lead') melody.push(note.pitch)
      }
    }
    assert(new Set(melody).size > 9 && melody.length < 9 * bars)
    assert.notDeepEqual(notes(tune, 17), undefined)
  }
})
test('glass harp intervals and pan follow the music box and weather', () => {
  assert.equal(selectTune('Off', 0.9, 0.9), null)
  assert.equal(selectTune('Adaptive', 0.9, 0.73), 'Rain')
  assert.equal(selectTune('Adaptive', 0.9, 0.02), 'Night')
  assert.equal(selectTune('Adaptive', 0.14, 0), 'Day')
  for (const tune of Object.keys(scores)) {
    assert.equal(selectTune(tune, 0.51, 1), tune)
    let last = 0,
      pan = -1
    for (let i = 0; i < 8; i++) {
      const note = glassKey((i + 0.5) / 8, tune)
      assert(note.pitch > last && note.pitch < 80 && note.pan > pan)
      last = note.pitch
      pan = note.pan
    }
    assert.deepEqual(glassKey(1.02, tune), glassKey(0.98, tune))
    assert.deepEqual(glassKey(-0.1, tune), glassKey(0.01, tune))
  }
  const t = Tank.classic()
  t.tap({ x: 1, y: 1, z: 1 }, true)
  assert(t.disturbances.at(-1).musical)
  t.advance(2)
  assert(!t.disturbances.some((d) => d.musical))
})
test('tour and sound preferences round trip. Missing settings get quiet defaults', () => {
  const t = Tank.classic(),
    s = t.save(),
    p = s.ecology.prefs
  p.ambience = 0.12
  p.melody = 0.43
  p.effects = false
  p.harp = true
  p.music = 'Adaptive'
  p.tour = 'Favorites'
  assert(t.restore(s))
  assert.equal(t.eco.prefs.ambience, 0.12)
  assert.equal(t.eco.prefs.melody, 0.43)
  assert(!t.eco.prefs.effects && t.eco.prefs.harp)
  assert.equal(t.eco.prefs.tour, 'Favorites')
  assert.equal(t.eco.prefs.music, 'Adaptive')
  p.tour = 'Zoom'
  assert(!t.restore(s))
  delete p.ambience
  delete p.tour
  delete p.music
  p.melody = 3
  assert(!t.restore(s))
  delete p.melody
  p.effects = 0
  assert(!t.restore(s))
  delete p.effects
  delete p.harp
  assert(t.restore(s))
  assert.equal(t.eco.prefs.music, 'Off')
  assert(!t.eco.prefs.harp && t.eco.prefs.effects)
  assert.equal(t.eco.prefs.sound, false)
  assert.equal(t.eco.prefs.tour, 'Still')
})
