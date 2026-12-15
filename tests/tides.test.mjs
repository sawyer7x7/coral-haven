import assert from 'node:assert/strict'
import { test } from 'node:test'
import { Tank } from '../src/tank.ts'
import { Water } from '../src/water.ts'
import { phases, moonAt, nextTides, moonlight } from '../src/lunar.ts'
import { bloomLimit } from '../src/bloom.ts'
import { polyps } from '../src/coralshape.ts'
import { beds } from '../src/beds.ts'
import { Ecology } from '../src/ecology.ts'
import { life } from '../src/sunroom.ts'
import { Tile } from '../src/pixels.ts'
import { lunarIcon } from '../src/moonart.ts'
import { tidepool, poolWidth, poolHeight } from '../src/tidepool.ts'
import { isSave } from '../src/saves.ts'

test('eight moon phases repeat continuously across midnight and the end of a reef month', () => {
  const set = new Set()
  for (let d = 1; d <= 24; d++) {
    const m = moonAt(d, 21)
    set.add(m.index)
    assert.equal(m.index, (d + 3) % phases.length)
    const before = moonAt(d, 24 - 1e-6),
      after = moonAt(d + 1, 0)
    for (const k of ['lit', 'height', 'velocity', 'range']) assert(Math.abs(before[k] - after[k]) < 1e-5)
  }
  assert.equal(set.size, 8)
  assert.equal(new Set([...set].map(lunarIcon)).size, 8)
  assert.equal(moonAt(1, 21).lit, 1)
  assert.equal(moonAt(5, 21).lit, 0)
  assert.equal(moonlight(moonAt(1, 21), 1, 0), 1)
  assert.equal(moonlight(moonAt(1, 21), 0, 0), 0)
})
test('forecast high and low times are actual turning points of the sea level, including across midnight', () => {
  for (let d = 1; d <= 8; d++)
    for (const phase of [-1, 0, 1, 2, 3, 4, 5, 6, 7]) {
      for (const h of [0, 1.77, 3, 9, 15, 21, 21.06, 23.95]) {
        const turns = nextTides(d, h, phase)
        assert.equal(turns.length, 2)
        assert.notEqual(turns[0].high, turns[1].high)
        assert(turns[0].at > h && turns[1].at < 24 + h)
        for (const { at, high, height } of turns) {
          const left = moonAt(d, at - 0.07, phase),
            right = moonAt(d, at + 0.07, phase)
          assert.equal(left.velocity > 0, high)
          assert.equal(right.velocity < 0, high)
          assert.equal(left.height < height, high)
          assert.equal(right.height < height, high)
        }
      }
    }
})
test('spring tides have a larger range and reverse at depth, and a full moon feeds plankton', () => {
  const spring = moonAt(1, 21, 4),
    quarter = moonAt(1, 21, 2)
  assert(spring.range > quarter.range)
  const a = new Water(),
    b = new Water()
  a.tide = moonAt(1, 18, 4).velocity
  b.tide = moonAt(1, 0, 4).velocity
  assert(a.flow(2, 1, 1).x > b.flow(2, 1, 1).x)
  assert(a.flow(2, -3, -2).x < b.flow(2, -3, -2).x)
  const bright = new Ecology(),
    dark = new Ecology()
  for (const e of [bright, dark]) {
    e.setHour(22)
    e.prefs.phase = e === bright ? 4 : 0
    e.setWeather('Clear')
    for (let i = 0; i < 900; i++) e.step(1 / 3, 1, 0.44)
  }
  assert(bright.plankton > dark.plankton + 0.02)
  assert(bright.avgGrowth > dark.avgGrowth)
  assert(bright.oxygen >= 4 && bright.oxygen <= 9)
})
test('all coral skeletons yield polyp tips and an active bloom stays bounded in three screen shapes', () => {
  for (let i = 0; i < beds.length; i++) {
    const list = polyps(i)
    assert(list.length >= 12)
    assert(list.every((b) => b.growth > 0 && b.pos.y > -0.3))
  }
  for (const aspect of [16 / 9, 0.48, 3.56]) {
    const t = Tank.classic(aspect)
    t.eco.setHour(22)
    for (let j = 0; j < 16; j++) {
      t.advance(5)
      assert(t.bloom.motes.length <= bloomLimit && t.bloom.motes.length > 4)
      assert(t.bloom.motes.every((m) => Number.isFinite(m.x + m.y + m.z) && m.age >= 0))
    }
    assert(t.bloom.fed > 0)
    assert.equal(t.eaten, 0)
    assert.equal(t.keeper.counts.feeds, 0)
    t.eco.prefs.phase = 0
    t.advance(8)
    assert.equal(t.bloom.motes.length, 0)
  }
})
test('held moon and calendar preferences restore, older saves follow Auto and invalid phases cannot replace them', () => {
  const t = Tank.classic()
  const old = t.save()
  delete old.ecology.prefs.phase
  assert(t.restore(old))
  assert.equal(t.eco.prefs.phase, -1)
  for (let i = 0; i < 8; i++) {
    t.eco.prefs.phase = i
    t.eco.setHour(22)
    const s = t.save()
    assert(t.restore(s))
    assert.equal(t.eco.moon.index, i)
    assert.equal(t.bloom.motes.length, 0)
    const out = new Tile(poolWidth, poolHeight)
    tidepool(out, life(t, -500))
    assert(out.color.every((n) => n !== 0))
  }
  for (const bad of [-2, -0.5, 8, 9, null, {}, 'auto']) {
    old.ecology.prefs.phase = bad
    assert(!isSave(old))
  }
})
