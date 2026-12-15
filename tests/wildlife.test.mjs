import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { Tank } from '../src/tank.ts'
import { isSave } from '../src/saves.ts'
import { newPassage, passage, shoals, sight, visibility, visitSpan } from '../src/passage.ts'
import { openWater } from '../src/openwater.ts'
import { wildTiles, firstWild } from '../src/wildtiles.ts'
import { trinkets } from '../src/trinkets.ts'
import { Scene, Texture } from 'three'
import { Particles } from '../src/particles.ts'
import { optics } from '../src/optics.ts'

test('daylight and weather favor local wildlife while all four kinds get a turn', () => {
  const { eco: e } = new Tank()
  for (const [hour, sky, choice] of [
    [11, 'Clear', 1],
    [23, 'Clear', 0],
    [14, 'Rain', 2],
    [9, 'Storm', 3]
  ]) {
    const s = newPassage()
    e.setHour(hour)
    e.setWeather(sky)
    e.updateLight(20)
    for (let j = 0; j < 12; j++) {
      e.elapsed = s.next - 0.05
      assert(!passage(s, e))
      assert.equal(sight(s, e.elapsed), null)
      e.elapsed = s.next
      assert(passage(s, e))
      assert.equal(s.order.length, (j % 4) + 1)
      if (!(j % 4)) assert.equal(sight(s, e.elapsed), shoals[choice])
      assert.equal(visibility(s, e.elapsed), 0)
      assert.equal(visibility(s, e.elapsed + 6), 1)
      assert.equal(visibility(s, e.elapsed + visitSpan), 0)
      assert.equal(sight(s, e.elapsed + visitSpan), null)
      assert(!passage(s, e))
      assert.equal(new Set(s.order).size, s.order.length)
      assert.equal(s.seen.length, Math.min(4, j + 1))
    }
  }
})

test('automatic and pinned wildlife restore without duplicate sightings or extra rewards', () => {
  const t = new Tank()
  const initial = structuredClone(t.save().keeper)
  const k = t.keeper
  t.eco.elapsed = k.ocean.next + 1
  k.tick()
  const first = k.ocean.seen[0]
  assert(first)
  const money = k.shells
  const snapshot = t.save()
  assert(isSave(snapshot))
  assert(t.restore(snapshot))
  const l = t.keeper
  assert.equal(sight(l.ocean, l.time), first)
  assert(!l.wildlife('locked'))
  for (const q of ['Off', ...shoals]) {
    assert(l.wildlife(q))
    assert(!l.wildlife(q))
    t.eco.elapsed += 620
    assert.equal(sight(l.ocean, l.time), q === 'Off' ? null : q)
    assert(isSave(t.save()))
    assert.deepEqual(l.ocean.seen, [first])
  }
  assert.equal(l.shells, money)
  assert(l.wildlife('Auto'))
  assert.equal(sight(l.ocean, l.time), null)
  assert(isSave(t.save()))
  for (const patch of [
    { mode: 'Never' },
    { next: Infinity },
    { start: -1 },
    { next: -1 },
    { order: ['Crabs'] },
    { order: [first, first] },
    { seen: [] },
    { order: null },
    { seen: null }
  ]) {
    const bad = structuredClone(snapshot)
    Object.assign(bad.keeper.ocean, patch)
    assert(!isSave(bad))
    assert(!t.restore(bad))
  }
  delete snapshot.keeper.ocean
  assert(t.restore(snapshot))
  assert.equal(t.keeper.ocean.mode, initial.ocean.mode)
  assert.equal(sight(t.keeper.ocean, t.eco.elapsed), null)
  assert(t.keeper.ocean.next > t.eco.elapsed)
})

test('wildlife animations fit transparent atlas cells and follow depth and wave motion', () => {
  const atlas = trinkets()
  assert.equal(wildTiles.length, 36)
  for (const [i, tile] of wildTiles.entries()) {
    const colors = new Set(tile.color)
    assert(colors.size > 3)
    assert(tile.color.includes(0))
    const id = firstWild - 5 + i
    const scale = Math.floor(30 / Math.max(tile.w, tile.h))
    assert(scale > 0)
    const left = (id % 4) * 32 + Math.floor((32 - scale * tile.w) / 2)
    const top = (id >> 2) * 32 + Math.floor((32 - scale * tile.h) / 2)
    for (let x = 0; x < tile.w; x++)
      for (let y = 0; y < tile.h; y++)
        assert.equal(tile.get(x, y), atlas.get(left + x * scale, top + y * scale))
  }
  for (const ratio of [0.44, 1, 1.777, 2.35, 3.6]) {
    const t = new Tank(ratio)
    for (const q of shoals) {
      t.keeper.wildlife(q)
      let shown = 0
      for (let i = 0; i < 140; i++) {
        t.eco.elapsed += 0.63
        openWater(t, (u, v, z, w, id, a) => {
          assert([u, v, z, w, id, a].every(Number.isFinite))
          assert(a >= 0 && a <= 1 && z < 0 && w > 0 && w < 0.15)
          assert(id >= firstWild && id < firstWild + wildTiles.length)
          if (u > 0 && u < 1 && v > 0 && v < 1 && a > 0.32) shown++
        })
      }
      assert(shown > 80, q + ' appeared ' + shown + ' times at ' + ratio)
    }
  }
})

test('sea sparkle blooms where tapped, remains in capacity and switches off immediately', () => {
  const t = new Tank(3.55)
  const particles = new Particles(new Scene(), optics(t).shared, new Texture())
  const k = t.keeper
  k.wildlife('Sea sparkle')
  t.advance(3)
  const points = () => {
    const p = []
    openWater(t, (...entry) => p.push(entry))
    return p
  }
  const a = points().length
  t.tap({ x: 0, y: 0, z: 0 })
  t.advance(0.14)
  assert(points().length > a + 10)
  for (let i = 0; i < 28; i++) t.tap({ x: 0, y: 0, z: 0 })
  t.feed()
  t.eco.setWeather('Storm')
  t.advance(0.14)
  particles.update(t)
  assert(particles.geometry.drawRange.count < particles.positions.count)
  k.wildlife('Off')
  assert(!points().length)
})
