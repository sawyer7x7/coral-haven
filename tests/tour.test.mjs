import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { Tank } from '../src/tank.ts'
import { View } from '../src/camera.ts'
import { subtitle } from '../src/tour.ts'
import { isSave } from '../src/saves.ts'

test('only qualified swimmers visit the winners tour, even with a ribbon unpinned', () => {
  const t = Tank.classic(),
    k = t.keeper,
    v = new View(t)
  k.start(t.roster[0], t.roster[1], true)
  k.egg.due = k.time
  k.tick()
  const f = t.roster.at(-1)
  assert(k.enterShow(3, f))
  k.wearRibbon(3)
  v.beginTour('Winners')
  assert.equal(v.tour.fish, f)
  for (let i = 0; i < 300; i++) {
    t.time += 0.5
    v.update(0.5)
    assert.equal(v.tour.fish, f)
  }
  assert.equal(subtitle(t, v.tour), null)
  t.eco.prefs.captions = 'Stories'
  v.tour.start = t.time - 6
  const first = subtitle(t, v.tour)
  assert.equal(first.pin, 3)
  assert.match(first.detail, /Fireworks/)
  v.tour.start = t.time - 18
  assert.match(subtitle(t, v.tour).detail, /Mochi and Pip/)
  t.eco.prefs.captions = 'Names'
  assert.equal(subtitle(t, v.tour).detail, '')
  assert.equal(subtitle(t, v.tour).name, f.profile.name)
  v.holdTour()
  assert(t.move(f))
  v.update(1 / 30)
  assert.notEqual(v.tour.fish, f)
  assert(!v.tour.held)
})

test('holding or skipping a subject preserves aquarium time and the tour order', () => {
  const t = Tank.classic(),
    v = new View(t)
  t.eco.prefs.captions = 'Stories'
  for (let i = 0; i < 3; i++) t.fish[i].profile.favorite = true
  v.beginTour('Favorites')
  const now = v.tour.fish
  v.holdTour()
  assert(subtitle(t, v.tour)?.held)
  const old = t.eco.elapsed
  for (let i = 0; i < 52; i++) {
    t.advance(1)
    v.update(1)
    assert.equal(v.tour.fish, now)
  }
  assert(t.eco.elapsed > old + 50)
  assert(!v.holdTour())
  const seen = new Set([now.id])
  for (let i = 0; i < 2; i++) {
    v.skipTour()
    assert(!subtitle(t, v.tour))
    t.time += 1.42
    v.update(0.2)
    assert(seen.has(v.tour.fish.id))
    t.time += 0.21
    v.update(0.2)
    seen.add(v.tour.fish.id)
  }
  assert.equal(seen.size, 3)
  v.reset()
  assert.equal(subtitle(t, v.tour), null)
})

test('tour captions and per-swimmer soundtracks are opt-in on prior saves', () => {
  const t = Tank.classic()
  assert.equal(t.eco.prefs.captions, 'Off')
  assert.equal(t.eco.prefs.tourSongs, false)
  t.eco.prefs.captions = 'Stories'
  t.eco.prefs.tourSongs = true
  t.eco.prefs.tour = 'Winners'
  const saved = t.save(),
    p = saved.ecology.prefs,
    copy = Tank.classic()
  assert(copy.restore(saved))
  assert.equal(copy.eco.prefs.captions, 'Stories')
  assert.equal(copy.eco.prefs.tourSongs, true)
  assert.equal(copy.eco.prefs.tour, 'Winners')
  for (const [key, value] of [
    ['captions', 'Titles'],
    ['tourSongs', 1]
  ]) {
    p[key] = value
    assert(!isSave(saved))
    delete p[key]
  }
  assert(copy.restore(saved))
  assert.equal(copy.eco.prefs.captions, 'Off')
  assert.equal(copy.eco.prefs.tourSongs, false)
})
