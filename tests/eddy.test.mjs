import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Water, DT } from '../src/water.ts'
import { Tank } from '../src/tank.ts'
import { joints } from '../src/stalk.ts'
const p = (x, y = 0, z = 1.5) => ({ x, y, z })
const v = (w, x, y, z = 1.5) => {
  const out = p(0, 0, 0)
  w.eddy.flow(out, x, y, z)
  return out
}
test('current follows a straight stroke, recirculates without a source and attenuates with depth', () => {
  const w = new Water()
  const initial = w.height.slice()
  const marks = w.eddy.sweep(w, p(-2), p(2))
  assert(marks > 10)
  assert(v(w, 0, 0).x > 0.87)
  assert(v(w, 0, 1).x < -0.29)
  assert(v(w, 0, -1).x < -0.29)
  assert(v(w, 0, 0, -4).x < 0.1)
  assert.notDeepEqual(w.height, initial)
  const volume = w.height.reduce((sum, h, i) => sum + h - initial[i], 0)
  assert(Math.abs(volume) < 1e-6)
  const h = 0.0001
  for (let x = -2.54; x < 2.6; x += 0.157)
    for (let y = -1.5; y < 1.56; y += 0.19) {
      const gradient = (v(w, x + h, y).x - v(w, x - h, y).x + v(w, x, y + h).y - v(w, x, y - h).y) / (2 * h)
      assert(Math.abs(gradient) < 0.00001)
    }
  const speed = v(w, 0, 0).x
  for (let i = 0; i < 30; i++) w.step(0.31, 0)
  assert(v(w, 0, 0).x > 0.08 && v(w, 0, 0).x < speed * 0.41)
  for (let i = 0; i < 110; i++) w.step(0.31, 0)
  assert.equal(w.eddy.specks.length, 0)
  assert.equal(w.eddy.wakes.length, 0)
})
test('sparse and dense events give identical spacing and sample counts', () => {
  const a = new Water(),
    b = new Water()
  const at = (f) => p(-3 + 6 * f, -2 + 4 * f)
  a.eddy.sweep(a, at(0), at(1))
  for (let i = 0; i < 300; i++) b.eddy.sweep(b, at(i / 300), at((i + 1) / 300))
  assert.equal(a.eddy.specks.length, b.eddy.specks.length)
  assert.equal(a.eddy.wakes.length, b.eddy.wakes.length)
  for (const [i, t] of a.eddy.wakes.entries()) {
    const s = b.eddy.wakes[i]
    assert(Math.hypot(s.x - t.x, s.y - t.y) < 1e-9)
  }
  assert.equal(b.eddy.sweep(b, p(0), p(0)), 0)
  assert.equal(b.eddy.sweep(b, p(0), p(Infinity)), 0)
  assert.equal(b.eddy.sweep(b, p(0), p(NaN)), 0)
  assert.equal(b.eddy.sweep(b, p(0), p(1e30)), 0)
})
test('a circular gesture turns the water and rapid input stays bounded in a storm', () => {
  const w = new Water()
  const at = (t) => p(Math.cos(t), Math.sin(t), 0.85)
  for (let j = 0; j < 45; j++) w.eddy.sweep(w, at(j * 0.14), at((j + 1) * 0.14))
  for (let i = 0; i < 20; i++) {
    const t = i * 0.314,
      pt = at(t),
      u = v(w, pt.x, pt.y, pt.z)
    assert(pt.x * u.y - pt.y * u.x > 0.69)
  }
  for (let j = 0; j < 200; j++) {
    for (let i = 0; i < 22; i++) w.eddy.sweep(w, p(-4, 3.5), p(4, 3.5))
    const energy = w.eddy.wakes.reduce((n, f) => n + f.power, 0)
    assert(energy <= 6.91)
    assert(w.eddy.specks.length <= 162 && w.eddy.wakes.length <= 44)
    w.step(1, 1)
  }
  assert(Math.max(...w.height) < 0.35)
  assert(Math.min(...w.height) > -0.35)
})
test('curious and shy personalities notice the trail, and a sweep does not feed or award anything', () => {
  const t = Tank.classic()
  const a = t.roster[0],
    b = t.roster[4]
  Object.assign(b, p(a.x - 0.3, a.y, a.z))
  a.profile.genes.nature[0] = 0
  b.profile.genes.nature[0] = 3
  const before = t.save()
  assert(t.swirl(p(a.x - 0.5, a.y, a.z), p(a.x + 1.4, a.y, a.z)) > 0)
  assert(a.interest > 0.82 && b.interest > 0.76)
  assert.deepEqual(before, t.save())
  t.advance(DT)
  assert.equal(a.behaviour, 'Exploring')
  assert.equal(b.behaviour, 'Hiding')
  assert.equal(t.pellets.length, 0)
  assert(t.water.eddy.wakes.length > 0)
  const wake = t.water.eddy.wakes[0]
  const x = wake.x
  t.resize(t.aspect * 0.5)
  assert(Math.abs(wake.x - x * 0.5) < 1e-6)
  assert(t.restore(before))
  assert.equal(t.water.eddy.wakes.length, 0)
})
test('stirring shifts a sinking meal, bends a planted stem and leaves roots anchored', () => {
  const t = Tank.classic(),
    still = Tank.classic()
  for (const a of [t, still]) {
    a.keeper.transplant(1, 0)
    a.keeper.meadow.growth[0] = 1
    a.feed(0, 1.5, true)
    a.advance(0.6)
  }
  const center = t.pellets[0]
  const x = center.x,
    y = center.y
  t.swirl(p(x - 1, y), p(x + 1, y))
  const stalk = t.stalks[1],
    root = stalk.root
  const h = root.y + 0.74 * stalk.height
  t.swirl(p(root.x - 1.8, h, 3.4), p(root.x + 1.8, h, 3.4))
  t.advance(0.49)
  still.advance(0.49)
  assert(t.pellets[0].x > still.pellets[0].x + 0.1)
  assert(stalk.x[joints] - still.stalks[1].x[joints] > 0.017)
  assert.deepEqual(root, stalk.root)
  assert.equal(stalk.x[0], 0)
})
