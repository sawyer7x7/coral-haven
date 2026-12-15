import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { Tank } from '../src/tank.ts'
import { Water, DT } from '../src/water.ts'
import { AirStone, pumpModes } from '../src/air.ts'
import { isSave } from '../src/saves.ts'
import { trinkets } from '../src/trinkets.ts'
import { stoneArt, firstStone } from '../src/stoneart.ts'
import { viewHeight } from '../src/math.ts'

const air = (pump = 'Lively', nozzle = 37, stone = 0) => ({ pump, nozzle, stone })
function flow(s, x, y, z) {
  const q = { x: 0, y: 0, z: 0 }
  s.lift(q, x, y, z)
  return q
}
test('the upward column recirculates without adding water at its sides, base, or surface', () => {
  const s = new AirStone()
  s.position(air(), 1.77, 0.86)
  s.speed = 0.71
  const { x, y, z } = s
  assert.equal(flow(s, x, 1, z).y, 0.71)
  assert(flow(s, x + 1.8, 1, z).y < 0)
  assert(flow(s, x + 1, y + 0.45, z).x < 0)
  assert(flow(s, x + 1, 4.75, z).x > 0)
  assert.deepEqual(flow(s, x, 5.2, z), { x: 0, y: 0, z: 0 })
  assert.deepEqual(flow(s, x, y, z), { x: 0, y: 0, z: 0 })
  const h = 0.00005
  for (let a = -1.7; a <= 1.7; a += 0.346)
    for (let b = y + 0.02; b < 5.2; b += 0.378)
      for (let c = -0.95; c <= 0.95; c += 0.42) {
        const X = x + a,
          Z = z + c
        const dx = flow(s, X + h, b, Z).x - flow(s, X - h, b, Z).x
        const dy = flow(s, X, b + h, Z).y - flow(s, X, b - h, Z).y
        const dz = flow(s, X, b, Z + h).z - flow(s, X, b, Z - h).z
        assert(Math.abs(dx + dy + dz) / (2 * h) < 2e-7, 'flow divergence')
      }
})
test('more air lifts pellets in the plume, oxygenates depleted water and makes a visible surface impulse', () => {
  const tanks = pumpModes.map((pump) => {
    const t = new Tank()
    Object.assign(t.eco.prefs, air(pump))
    t.eco.waste = 0.51
    t.eco.oxygen = 5.3
    t.advance(19)
    return t
  })
  const [off, gentle, full] = tanks
  assert(gentle.eco.oxygen > off.eco.oxygen + 0.07)
  assert(full.eco.oxygen > gentle.eco.oxygen + 0.11)
  assert(full.water.stone.bubbles.length > gentle.water.stone.bubbles.length)
  assert(!off.water.stone.bubbles.length)
  for (const t of tanks) {
    const { x, z } = t.water.stone
    t.feed(x, z, true)
    const p = t.pellets[0]
    Object.assign(p, { x, y: 0, z, speed: 0.5 })
    t.advance(DT)
  }
  assert(off.pellets[0].y < gentle.pellets[0].y)
  assert(full.pellets[0].y > 0)
  assert.notDeepEqual(full.water.height, off.water.height)
  const w = new Water()
  let impacts = 0
  const impulse = w.impulse.bind(w)
  w.impulse = (x, z, q) => {
    if (q > 0) impacts++
    impulse(x, z, q)
  }
  w.stone.position(air(), 1.77, 0.86)
  for (let i = 0; i < 500; i++) w.step(0.23, 0)
  assert(impacts > 45)
})
test('bursts stay bounded in storms, drift up after switch-off and follow the nozzle on resize', () => {
  const t = new Tank()
  Object.assign(t.eco.prefs, air('Lively', 8, 2))
  t.eco.setWeather('Storm')
  t.toolbarTop = 0.77
  const s = t.water.stone
  t.advance(2)
  assert(s.burst())
  assert(!s.burst())
  let count = 0
  for (const aspect of [1.5, 0.39, 0.77, 2.1, 3.56]) {
    t.resize(aspect)
    const h = viewHeight(s.z)
    assert(Math.abs(0.5 + s.x / (aspect * h) - 0.08) < 1e-8)
    assert(0.5 - s.y / h + (s.width * 0.5) / h < t.toolbarTop)
    for (let i = 0; i < 280; i++) {
      if (s.burst()) count++
      t.advance(DT)
      assert(s.bubbles.length <= 64)
      assert(s.bubbles.every((b) => Number.isFinite(b.x + b.y + b.z + b.rise)))
    }
  }
  assert(count > 40)
  assert(s.bubbles.length > 10)
  t.eco.prefs.pump = 'Off'
  t.advance(DT)
  assert(!s.active)
  assert(s.bubbles.length > 0)
  assert(!s.burst())
  t.advance(11)
  assert.equal(s.speed, 0)
  assert.equal(s.bubbles.length, 0)
  assert(t.water.height.every((h) => Math.abs(h) < 0.49))
})
test('the three ceramic stones have matching atlas art, safe saves and defaults for older reefs', () => {
  const atlas = trinkets()
  for (const [i, pic] of stoneArt.entries()) {
    const n = i + firstStone - 5,
      x0 = 32 * (n % 4) + 1,
      y0 = 32 * (n >> 2) + 1
    assert(new Set(pic.color).size > 8)
    for (let x = 0; x < 30; x++)
      for (let y = 0; y < 30; y++) assert.equal(pic.get(x, y), atlas.get(x + x0, y + y0))
  }
  const t = new Tank(),
    r = new Tank()
  Object.assign(t.eco.prefs, air('Lively', 92, 1))
  t.advance(0.7)
  const save = structuredClone(t.save())
  assert(r.restore(save))
  assert.deepEqual(r.eco.prefs, t.eco.prefs)
  for (const patch of [
    { nozzle: 150 },
    { nozzle: 7 },
    { nozzle: 60.1 },
    { pump: 'Power' },
    { stone: 3 },
    { stone: -1 }
  ]) {
    const bad = structuredClone(save)
    Object.assign(bad.ecology.prefs, patch)
    assert(!isSave(bad))
    assert(!r.restore(bad))
  }
  for (const key in air()) delete save.ecology.prefs[key]
  assert(r.restore(save))
  assert(!r.water.stone.active)
  assert.equal(r.eco.prefs.pump, 'Off')
})
