import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import * as T from 'three'
import { Tank } from '../src/tank.ts'
import { isSave } from '../src/saves.ts'
import { Ecology } from '../src/ecology.ts'
import {
  plants,
  canopy,
  cuttingRate,
  canTend,
  careWait,
  canCross,
  newMeadow,
  validMeadow
} from '../src/meadow.ts'
import { cuttings } from '../src/seaart.ts'
import { Understory } from '../src/understory.ts'
import { joints } from '../src/stalk.ts'

const plant = (t) => {
  for (let i = 0; i < 3; i++) assert(t.keeper.transplant(i, i))
}
test('ten cuttings grow from three free parents, at fixed midnight with no visits or tending', () => {
  const t = Tank.classic(),
    k = t.keeper,
    m = k.meadow
  t.eco.setHour(0)
  t.eco.setWeather('Clear')
  t.eco.updateLight(20)
  assert.equal(t.eco.night, 1)
  assert.equal(canopy(m), 0)
  assert(!canTend(m))
  assert(!k.prepareCross(9))
  assert(!k.transplant(0, 9))
  assert(!k.transplant(3, 0))
  plant(t)
  const wait = (sec) => {
    for (let i = 0; i < sec * 30; i++) {
      t.eco.step(1 / 30, 1, 0.54, canopy(m))
      k.growCuttings()
    }
    assert(validMeadow(m, k.time))
  }
  assert.equal(k.shells, 200)
  assert(canTend(m))
  wait(260)
  assert.deepEqual(m.pollen.slice(0, 6), [1, 1, 1, 1, 1, 1])
  assert.deepEqual(m.news, [3, 4, 5])
  assert(!canTend(m))
  assert(k.prepareCross(6))
  assert(k.transplant(2, 5))
  assert.deepEqual(m.slots, [3, 4, 5])
  wait(360)
  assert.equal(m.pollen.filter((n) => n === 1).length, 9)
  assert(k.prepareCross(9))
  assert.deepEqual(m.slots, [6, 7, 8])
  wait(390)
  assert.equal(m.pollen.filter((n) => n === 1).length, 10)
  assert.equal(k.xp, 70)
  assert.equal(k.shells, 200 + 15 * 7 + 25)
  assert(k.transplant(0, 9))
  assert(!m.news.length)
  wait(300)
  assert.equal(canopy(m), 1)
  assert.equal(k.xp, 70)
  assert(isSave(t.save()))
  const other = Tank.classic()
  assert(other.restore(t.save()))
  assert.deepEqual(other.keeper.meadow, m)
})
test('tending speedups follow reef time, swapping beds keeps growth and pauses mixing without loss', () => {
  const t = Tank.classic(),
    k = t.keeper,
    m = k.meadow
  assert(!k.growCuttings(true))
  assert(k.prepareCross(3))
  assert(!k.prepareCross(3))
  assert.deepEqual(m.slots, [0, 1, -1])
  assert(k.growCuttings(true))
  assert(!k.growCuttings(true))
  assert.equal(m.growth[0], 0.2)
  t.advance(careWait)
  assert(k.growCuttings(true))
  assert(!k.growCuttings(true))
  t.advance(48)
  assert(canCross(m, 3))
  assert(m.pollen[3] > 0.01 && m.pollen[3] < 1)
  const mixed = m.pollen[3]
  assert(k.transplant(0, 1))
  assert.deepEqual(m.slots, [1, 0, -1])
  assert(k.transplant(1, -1))
  assert(!canCross(m, 3))
  assert.equal(m.growth[0], 1)
  t.advance(12)
  assert.equal(m.pollen[3], mixed)
  assert(k.prepareCross(3))
  t.advance(115)
  assert.equal(m.pollen[3], 1)
  assert.equal(m.news[0], 3)
  assert(k.transplant(2, 3) && !m.news.length)
  assert(!k.transplant(2, 3))
  assert(isSave(t.save()))
})
test('plants consume dissolved waste and support plankton and daytime oxygen', () => {
  const full = new Ecology(),
    empty = new Ecology()
  for (const e of [full, empty]) {
    e.setHour(12)
    e.setWeather('Clear')
    e.waste = 0.3
    for (let i = 0; i < 480 * 30; i++) e.step(1 / 30, 1, 0.54, e === full ? 1 : 0)
  }
  assert(full.plankton > empty.plankton + 0.025)
  assert(full.waste < empty.waste)
  assert(full.oxygen > empty.oxygen + 0.2)
  assert(cuttingRate(full, 1) > cuttingRate(full, 2))
  full.setHour(0)
  full.setWeather('Storm')
  full.updateLight(100)
  assert(cuttingRate(full, 2) > cuttingRate(full, 1))
  assert(cuttingRate(full, 0) > cuttingRate(full, 1))
})
test('springs keep segment lengths, following moving water and fish, using three permanent mesh buffers', () => {
  const t = Tank.classic(),
    scene = new T.Scene()
  const sea = new Understory(scene)
  const mat = sea.patches[0].mesh.material
  sea.update(t)
  assert.equal(scene.children.length, 3)
  assert(!scene.children.some((m) => m.visible))
  plant(t)
  const m = t.keeper.meadow
  m.growth.fill(1)
  m.pollen.fill(1)
  const geometry = sea.patches.map((p) => p.geometry)
  const shapes = new Set()
  for (let i = 0; i < plants.length; i++) {
    const before = cuttings[i].color.slice()
    const stalk = t.stalks[0]
    t.resize([0.48, 1, 1.7, 3.5][i % 4])
    t.keeper.transplant(0, i)
    t.eco.setWeather('Storm')
    t.advance(1)
    sea.update(t)
    assert(stalk.height > 0)
    assert(Math.abs(stalk.x[joints]) + 0.01 * Math.abs(stalk.z[joints]) > 0.00001)
    for (let j = 1; j <= joints; j++) {
      const size = Math.hypot(...[stalk.x, stalk.y, stalk.z].map((a) => a[j] - a[j - 1]))
      assert(Math.abs(size - 1 / joints) < 1e-6)
    }
    const patch = scene.children[0]
    assert(patch.visible && patch.material === mat)
    const g = patch.geometry
    assert.equal(g, geometry[0])
    assert(g.drawRange.count > 300)
    shapes.add(JSON.stringify(cuttings[i].color))
    const vertices = (g.drawRange.count * 2) / 3
    for (const a of [g.attributes.position, g.attributes.pigment]) {
      assert(vertices <= a.count)
      assert(a.array.every(Number.isFinite))
    }
    assert.deepEqual(cuttings[i].color, before)
  }
  assert.equal(shapes.size, plants.length)
  const root = t.stalks[0],
    f = t.roster[0]
  root.wake = 0
  f.x = root.root.x
  f.y = root.root.y + root.height * 0.66
  f.z = root.root.z
  f.speed = 1
  f.heading.x = 1
  root.step(t)
  assert(root.wake > 0.01)
})
test('old snapshots have empty flowerbeds. Invalid and impossible crosses cannot damage the open reef', () => {
  const t = Tank.classic(),
    k = t.keeper
  plant(t)
  const old = t.save()
  delete old.keeper.meadow
  const previous = Tank.classic()
  assert(previous.restore(old))
  assert.deepEqual(previous.keeper.meadow, newMeadow())
  for (const corrupt of [
    (m) => m.slots.push(1),
    (m) => (m.slots[1] = 0),
    (m) => (m.growth[0] = 2),
    (m) => (m.growth[8] = 0.3),
    (m) => (m.pollen[9] = 1),
    (m) => (m.pollen[3] = 0.2),
    (m) => (m.tended = 100),
    (m) => (m.news = [9]),
    (m) => m.pollen.splice(2, 1),
    (m) => (m.slots[0] = null),
    (m) => (m.growth[2] = NaN),
    (m) => (m.news = [1, 1])
  ]) {
    const save = t.save()
    corrupt(save.keeper.meadow)
    assert(!t.restore(save))
    assert.deepEqual(t.keeper.meadow.slots, [0, 1, 2])
  }
})
