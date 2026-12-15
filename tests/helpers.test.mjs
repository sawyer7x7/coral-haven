import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { Tank } from '../src/tank.ts'
import { hire, helperAction, helperStat } from '../src/helpers.ts'
import { helperTiles, firstHelper, crumbTile } from '../src/helpart.ts'
import { onReef } from '../src/onreef.ts'
import { trinkets } from '../src/trinkets.ts'
import { isSave } from '../src/saves.ts'

function crew(aspect = 16 / 9) {
  const t = new Tank(aspect)
  t.keeper.garden.pearls = 12
  for (let n = 0; n < 3; n++) assert(hire(t, n))
  return t
}
test('the three helpers have distinct effects without taking a fish slot or stealing a pellet', () => {
  const t = crew(),
    off = crew(),
    base = new Tank()
  for (let i = 0; i < 3; i++) assert(helperAction(off, i, 'rest'))
  for (const tank of [t, off, base]) {
    const e = tank.eco
    e.algae = 0.51
    e.waste = 0.26
    assert(tank.feed())
    tank.advance(96)
  }
  const [snail, shrimp, sponge] = t.keeper.helpers
  assert(snail.work > 1 && shrimp.work >= 1 && sponge.work > 1)
  assert(t.eco.algae < off.eco.algae - 0.02)
  assert(t.eco.waste < off.eco.waste - 0.01)
  assert(t.eco.clarity > off.eco.clarity)
  assert(t.eco.plankton > off.eco.plankton)
  assert.deepEqual(off.eco.snapshot(), base.eco.snapshot())
  assert.equal(t.roster.length, base.roster.length)
  assert.equal(t.eaten, base.eaten)
  assert.equal(t.fish.length, base.fish.length)
  assert.equal(t.keeper.garden.pearls, 0)
  for (const h of off.keeper.helpers) assert.match(helperStat(off, h), /At rest/)
  assert(isSave(t.save()))
})

test('a shrimp reaches waste on the sand, and a resting shrimp leaves it to the filter', () => {
  const t = new Tank(),
    c = t.cleanup
  t.keeper.garden.pearls = 4
  assert(hire(t, 1))
  const h = t.keeper.helpers[0]
  t.eco.waste = 0.004
  t.fish.forEach((f) => (f.energy = 1))
  // Place a missed pellet one step from settling. It remains part of
  // the food simulation until the actual settling or bite decision.
  t.pellets.push({ x: -0.81, y: -4.29, z: 2, vx: 0, vz: 0, radius: 0.03, age: 18, speed: 0.55, taken: false })
  t.advance(0.05)
  assert.equal(t.pellets.length, 0)
  assert(t.eco.waste > 0.025)
  assert(c.crumbs.some((p) => p.weight >= 0.026))
  t.advance(4)
  assert(h.work >= 1)
  assert(t.eco.waste < 0.012)
  for (let i = 0; i < 45; i++) c.settle(t, i / 10 - 2, 3, 0.026)
  assert(c.crumbs.length <= 7)
  const before = t.eco.waste
  assert(helperAction(t, 1, 'rest'))
  assert.equal(c.crumbs.length, 0)
  assert.equal(t.eco.waste, before)
  assert(!helperAction(t, 1, 'hello'))
  c.settle(t, 0, 0, 0.026)
  assert(!c.crumbs.length)
})

test('welcoming, recoloring, greeting and resting survive reload. Older reefs need no helpers', () => {
  const t = new Tank()
  assert(!hire(t, 0))
  assert(!hire(t, 4))
  t.keeper.garden.pearls = 3
  const money = t.keeper.shells
  assert(hire(t, 0))
  assert(!hire(t, 0))
  assert.equal(t.keeper.garden.pearls, 1)
  assert.equal(t.keeper.shells, money)
  assert(helperAction(t, 0, 'coat'))
  assert(helperAction(t, 0, 'hello'))
  t.advance(7)
  const save = t.save()
  assert(t.restore(save))
  assert.deepEqual(t.keeper.helpers, save.keeper.helpers)
  assert.equal(t.keeper.helpers[0].coat, 1)
  for (const patch of [
    { id: 3 },
    { elapsed: 9 },
    { coat: -1 },
    { active: 0 },
    { work: NaN },
    { hellos: 3.5 }
  ]) {
    const bad = t.save()
    Object.assign(bad.keeper.helpers[0], patch)
    assert(!t.restore(bad))
  }
  const duplicate = t.save()
  duplicate.keeper.helpers.push(duplicate.keeper.helpers[0])
  assert(!t.restore(duplicate))
  assert.deepEqual(t.save(), save)
  delete save.keeper.helpers
  assert(t.restore(save))
  assert.equal(t.keeper.helpers.length, 0)
})

test('helper poses fit the atlas and clear the toolbar in portrait and landscape views', () => {
  const atlas = trinkets()
  for (const [i, part] of [...helperTiles, crumbTile].entries()) {
    const id = firstHelper + i - 5,
      x = (id % 4) * 32,
      y = (id >> 2) * 32
    assert(y + 32 <= atlas.h && part.w <= 30 && part.h <= 30)
    let ink = 0
    for (let v = 0; v < 32; v++)
      for (let u = 0; u < 32; u++) {
        const lit = atlas.get(x + u, y + v)
        if (!u || !v || u === 31 || v === 31) assert.equal(lit, 0)
        if (lit) ink++
      }
    assert(ink > 20)
  }
  for (const aspect of [320 / 778, 1, 16 / 9, 32 / 9]) {
    const t = crew(aspect)
    t.toolbarTop = 0.764
    t.toolbarMargin = 0.1
    t.keeper.start(t.fish[0], t.fish[1])
    const refs = [{ last: -9 }, { last: -9 }, { last: -9 }]
    for (let i = 0; i < 240; i++) {
      t.time = i * 2.5
      t.cleanup.shrimp = 0.5 + 0.28 * Math.cos(i * 0.03)
      t.keeper.helpers[0].elapsed = t.time
      onReef(t, refs, (x, y, z, w, id) => {
        assert([x, y, z, w, id].every(Number.isFinite))
        if (id >= firstHelper) {
          assert(x > 0 && x < 1 && y > 0)
          assert(y + 0.42 * w * Math.min(1, aspect / 0.95) < t.toolbarTop)
        }
      })
      for (const f of refs) assert(f.width > 0)
    }
  }
})
