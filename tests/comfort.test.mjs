import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { Tank } from '../src/tank.ts'
import { View } from '../src/camera.ts'
import { spotNames, activities, pickSpot, neighbors } from '../src/comfort.ts'
import { decorations } from '../src/catalog.ts'
import { isSave } from '../src/saves.ts'

test('a fish may choose any displayed spot, and only the first visitor leaves a story', () => {
  const t = Tank.classic(0.6),
    k = t.keeper,
    [a, b] = t.roster
  const cam = new View(t)
  assert.equal(spotNames.length, activities.length)
  assert(!t.visitSpot(a, 3))
  assert(!t.visitSpot(a, -1))
  assert(!t.visitSpot(a, 99))
  k.cabinet = decorations.map(({ u, v }, index) => ({ index, u, v, shown: true }))
  t.eco.setWeather('Storm')
  for (let i = 0; i < spotNames.length; i++) {
    assert(t.visitSpot(a, i))
    cam.trackSpot(a)
    const outing = t.outing
    while (t.outing === outing && outing.elapsed < 2) {
      t.advance(0.25)
      cam.update(0.25)
    }
    assert(outing.arrived !== null)
    assert.equal(a.behaviour, activities[i].action)
    assert.equal(k.moments.length, i + 1)
    assert.equal(k.counts.moments, i + 1)
    assert.equal(k.moments.at(-1).fish, a.id)
  }
  a.profile.spot = 14
  assert(k.claim('moments'))
  assert(k.claim('mementos'))
  assert(t.visitSpot(b, 4))
  t.advance(7)
  assert.equal(k.moments[4].fish, a.id)
  const s = t.save(),
    copy = Tank.classic()
  assert(copy.restore(s))
  assert.deepEqual(copy.keeper.moments, k.moments)
  assert.equal(copy.roster[0].profile.spot, 14)
  assert(!copy.outing)
  const bad = structuredClone(s)
  bad.keeper.moments[0].spot = 1
  assert(!isSave(bad))
})

test('visits yield to food, a game, a swap, storing the decoration or moving to another scene', () => {
  const t = Tank.classic(),
    k = t.keeper,
    [a, b, c] = t.roster
  t.visitSpot(a, 0)
  t.feed()
  assert(!t.outing)
  t.visitSpot(b, 1)
  assert(t.playWith(a))
  assert(!t.outing)
  t.play = null
  t.visitSpot(c, 2)
  t.move(c)
  assert(!t.outing)
  assert(!t.visitSpot(c, 2))
  k.purchase('decor0')
  assert(t.visitSpot(a, neighbors))
  k.cabinet[0].shown = false
  t.advance(0.1)
  assert(!t.outing)
  k.cabinet[0].shown = true
  assert(t.visitSpot(a, neighbors))
  k.purchase('scene1')
  t.advance(0.1)
  assert(!t.outing)
  assert(!k.moments.length)
})

test('unattended fish explore the free spots and a pinned place attracts repeat visitors', () => {
  const t = Tank.classic(),
    k = t.keeper
  t.advance(54)
  assert(k.moments.length)
  assert(isSave(t.save()))
  const [a] = t.roster
  const chosen = () => {
    let visits = 0
    for (let i = 0; i < 800; i++) {
      t.eco.elapsed = 56 + i
      const r = pickSpot(t, -1)
      if (r.fish === a && r.spot === 2) visits++
    }
    return visits
  }
  const basic = chosen()
  a.profile.spot = 2
  assert(chosen() > basic)
})

test('older reefs load without stories. Corrupted entries and favorites are rejected.', () => {
  const t = Tank.classic(),
    s = t.save()
  delete s.keeper.moments
  delete s.keeper.counts.moments
  assert(t.restore(s))
  assert.deepEqual(t.keeper.moments, [])
  const fresh = t.save()
  for (const patch of [
    (s) => (s.residents[0].profile.spot = 7),
    (s) => (s.residents[0].profile.spot = NaN),
    (s) => (s.keeper.moments = [null]),
    (s) => (s.keeper.counts.moments = 5),
    (s) => {
      s.keeper.moments.push({ spot: 1, fish: 45, place: 0, day: 1 })
      s.keeper.counts.moments = 1
    }
  ]) {
    const trial = structuredClone(fresh)
    patch(trial)
    assert(!isSave(trial))
  }
  assert.deepEqual(t.save(), fresh)
})
