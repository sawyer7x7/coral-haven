import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { Tank } from '../src/tank.ts'
import { isSave } from '../src/saves.ts'
import { crossing, intervals } from '../src/rotation.ts'

test('new reefs stay still and never rotate into a locked scene', () => {
  const t = Tank.classic(),
    k = t.keeper
  assert.deepEqual(k.route, [0])
  assert.equal(k.rotation.interval, 0)
  assert(!k.rotateEvery(120))
  assert(!k.nextScene())
  assert(!k.includeScene(1))
  assert(!k.travel(1))
  k.reward(5000, 5000)
  for (const i of [5, 3, 1]) assert(k.purchase('scene' + i))
  assert.deepEqual(k.route, [0, 1, 3, 5])
  assert(k.includeScene(3))
  const balance = k.shells
  for (const i of [5, 0, 1, 5, 0]) {
    assert(k.nextScene())
    assert.equal(k.place, i)
    assert.equal(k.shells, balance)
  }
  assert(k.rotateEvery(120))
  assert(k.includeScene(0))
  assert(k.includeScene(1))
  assert.equal(k.rotation.interval, 0)
  assert(!k.nextScene())
  assert(!k.rotateEvery(120))
  assert(k.includeScene(0))
  assert(k.nextScene())
  assert.equal(k.place, 5)
})

test('display time pauses in menus, preview, decorating, play and manual visits', () => {
  const t = Tank.classic(),
    k = t.keeper
  assert(k.purchase('decor0'))
  assert(k.purchase('scene1'))
  assert(k.travel(0))
  assert(!k.rotateEvery(5))
  for (const n of intervals) assert(k.rotateEvery(n))
  k.rotateEvery(120)
  k.rotation.elapsed = 119.82
  t.advance(0.5)
  assert.equal(k.rotation.elapsed, 119.82)
  k.displaying = true
  k.preview = 2
  t.advance(0.5)
  assert(!k.nextScene())
  assert.equal(k.rotation.elapsed, 119.82)
  k.preview = null
  assert(k.decorate())
  k.editing.edit('larger', t.aspect)
  t.advance(0.5)
  assert(!k.nextScene())
  assert.equal(k.rotation.elapsed, 119.82)
  assert(k.finishDecorating(true))
  assert(t.visitSpot(t.roster[0], 1))
  t.advance(0.5)
  assert.equal(k.rotation.elapsed, 119.82)
  t.outing = null
  t.play = {}
  k.tick()
  t.play = null
  t.swimDate = { manual: true }
  k.tick()
  t.swimDate = null
  assert.equal(k.rotation.elapsed, 119.82)
  t.advance(0.24)
  assert.equal(k.place, 1)
  assert(k.time - k.crossed < crossing)
  assert(k.rotation.elapsed < 0.1)
  assert(!k.cabinet[0].scale)
  const save = structuredClone(t.save())
  assert(isSave(save))
  assert(t.restore(save))
  const l = t.keeper
  assert(l.time - l.crossed >= crossing)
  assert.deepEqual(l.rotation, save.keeper.rotation)
  assert(!l.displaying)
  assert(l.nextScene())
  assert.equal(l.cabinet[0].scale, 1.2)
})

test('a meal can finish before changing the scene', () => {
  const t = Tank.classic(),
    k = t.keeper
  assert(k.purchase('scene1'))
  k.displaying = true
  assert(k.rotateEvery(120))
  k.rotation.elapsed = 119.9
  assert(t.feed())
  t.advance(1)
  assert(t.feeding)
  assert.equal(k.place, 1)
  assert.equal(k.rotation.elapsed, 120)
  assert(isSave(t.save()))
  t.advance(36)
  assert(!t.feeding)
  assert.equal(k.place, 0)
})

test('saves without a playlist load and invalid schedules are rejected', () => {
  const t = Tank.classic(),
    k = t.keeper
  k.purchase('scene1')
  const s = structuredClone(t.save())
  for (const bad of [
    null,
    {},
    { interval: 3 },
    { omit: [0, 0] },
    { omit: [8] },
    { omit: [1] },
    { omit: '1' },
    { elapsed: -1 },
    { elapsed: 121 }
  ]) {
    s.keeper.rotation =
      bad == null || !Object.keys(bad).length ? bad : { interval: 120, elapsed: 0, omit: [], ...bad }
    assert(!isSave(s))
  }
  delete s.keeper.rotation
  assert(t.restore(s))
  assert.equal(t.keeper.rotation.interval, 0)
  assert.deepEqual(t.keeper.route, [0, 1])
})
