import { test } from 'node:test'
import assert from 'node:assert/strict'
import { catalog } from '../src/catalog.ts'
import { Tank } from '../src/tank.ts'
import { isSave } from '../src/saves.ts'
import { viewHeight } from '../src/math.ts'
import { species } from '../src/species.ts'
import { fieldTitles, Habitat } from '../src/fishwatch.ts'
import { fieldArt, firstField } from '../src/fieldart.ts'
import { atlasRows } from '../src/rosettes.ts'
import { trinkets } from '../src/trinkets.ts'
import { View } from '../src/camera.ts'

function choose(t, kind) {
  const f =
    t.fish.find((f) => f.kind === kind) ??
    t.keeper.purchase(catalog.find((p) => p.fish?.kind === kind).id).adopted
  if (!f.swimming) assert(t.move(f, t.fish[0]))
  return f
}
test('each species leads a visit on wide, landscape and portrait glass', () => {
  assert.equal(fieldTitles.length, species.length)
  assert.equal(new Set(fieldTitles).size, species.length)
  for (const ratio of [3.55, 16 / 9, 0.48]) {
    const t = Tank.classic(ratio)
    t.keeper.reward(9999, 7100)
    const v = new View(t)
    for (const [i, s] of species.entries()) {
      assert.ok(s.habit)
      const f = choose(t, i)
      if (i === 3) t.eco.prefs.pump = 'Gentle'
      if (i === 8) t.eco.setHour(22)
      const prev = t.keeper.fieldNotes.length
      assert(t.watchHabit(f))
      const trip = t.outing
      v.trackSpot(f)
      for (let j = 0; j < 140 && trip.elapsed < 3; j++) {
        t.advance(0.15)
        v.update(0.15)
        assert.equal(t.outing === trip, true, s.name + ' lost subject')
      }
      assert.ok(trip.elapsed >= 3, s.name + ' could not reach the target at ' + ratio)
      assert.equal(f.behaviour, trip.act.action)
      const { goal } = trip
      const h = viewHeight(f.z)
      const sx = f.x / (ratio * h) + 0.5
      const sy = 0.5 - f.y / h
      assert.ok(Math.abs(sx - v.cx) * v.zoom < 0.47, s.name + ' X ' + sx + ' view ' + v.cx + ' at ' + ratio)
      assert.ok(Math.abs(sy - v.cy) * v.zoom < 0.47, s.name + ' Y at ' + ratio)
      assert.ok(
        Math.abs(goal.u - v.cx) * v.zoom < 0.5 && Math.abs(goal.v - v.cy) * v.zoom < 0.5,
        s.name + ' target at ' + ratio
      )
      const k = t.keeper
      assert.equal(k.fieldNotes.length, prev + 1)
      assert.equal(k.fieldNotes.at(-1).fish, f.id)
      assert.equal(k.fieldNotes.at(-1).watched, true)
      assert.equal(k.moments.length, 0)
    }
    assert.equal(t.keeper.fieldNotes.length, species.length)
    assert(isSave(t.save()))
    t.advance(7)
    v.update(4)
    assert.equal(v.follow, null)
  }
})
test('field notes persist once per species. The first close-up earns shells', () => {
  const t = Tank.classic()
  const f = choose(t, 2),
    k = t.keeper
  const before = k.shells
  assert(t.watchHabit(f, false))
  t.advance(9)
  assert.equal(k.shells, before)
  assert.equal(k.fieldNotes.length, 1)
  assert.equal(k.fieldNotes[0].watched, false)
  const note = k.fieldNotes[0]
  assert(t.watchHabit(t.roster[7]))
  t.advance(11)
  assert.equal(note.fish, f.id)
  assert.equal(note.watched, true)
  assert.equal(k.shells, before + 5)
  assert(t.watchHabit(f))
  t.advance(11)
  assert.equal(k.fieldNotes.length, 1)
  assert.equal(k.shells, before + 5)
  const save = t.save(),
    c = Tank.classic()
  assert(c.restore(save))
  assert.deepEqual(c.keeper.fieldNotes, k.fieldNotes)
  const edits = [
    (n) => n.push({ ...n[0] }),
    (n) => (n[0].kind = 1),
    (n) => (n[0].fish = -1),
    (n) => (n[0].place = 10),
    (n) => (n[0].day = 0),
    (n) => (n[0].sky = 5),
    (n) => (n[0].minute = 1440),
    (n) => (n[0].watched = 1)
  ]
  for (const edit of edits) {
    const bad = structuredClone(save)
    edit(bad.keeper.fieldNotes)
    assert(!isSave(bad))
  }
  delete save.keeper.fieldNotes
  assert(c.restore(save))
  assert.deepEqual(c.keeper.fieldNotes, [])
})
test('bites consume natural food. Plankton responds to water movement', () => {
  for (const kind of [2, 6, 7]) {
    const t = Tank.classic(),
      f = choose(t, kind),
      p = new Habitat(t, f, true)
    f.energy = 0.6
    const name = kind === 2 ? 'algae' : 'plankton',
      before = t.eco[name]
    const home = { ...p.center }
    t.swirl({ x: home.x - 0.6, y: home.y, z: home.z }, { x: home.x + 1, y: home.y, z: home.z })
    for (let i = 1; i <= 240; i++) {
      t.time += 1 / 30
      p.update(t, f, i / 30)
    }
    assert.equal(p.nibbles, 3)
    assert(f.energy > 0.61)
    assert(t.eco[name] < before)
    if (kind !== 2) assert(Math.abs(home.x - p.center.x) > 0.02)
    assert.equal(t.eaten, 0)
    assert.equal(t.keeper.counts.feeds, 0)
  }
})
test('a guided visit can be interrupted by a meal, game, family or moving to the lagoon', () => {
  const t = Tank.classic(),
    a = t.fish[0]
  assert(t.watchHabit(a))
  t.feed()
  assert(!t.outing)
  assert(t.watchHabit(a))
  t.playWith(a)
  assert(!t.outing)
  assert(!t.watchHabit(a))
  t.play = null
  assert(t.watchHabit(a))
  assert(t.watchFamily(t.roster[23]))
  assert(!t.outing)
  assert(t.watchHabit(a))
  t.move(a)
  assert(!t.outing)
  assert(!t.watchHabit(a))
  assert(!t.keeper.fieldNotes.length)
})
test('every new field sprite fits into the underwater atlas', () => {
  const atlas = trinkets()
  assert.ok(firstField + fieldArt.length - 5 <= atlasRows * 4)
  for (let j = 0; j < fieldArt.length; j++) {
    const n = j + firstField - 5
    let pixels = 0
    for (let x = 0; x < 32; x++)
      for (let y = 0; y < 32; y++) {
        if (atlas.get((n % 4) * 32 + x, Math.floor(n / 4) * 32 + y)) pixels++
      }
    assert(pixels > 15)
  }
})
