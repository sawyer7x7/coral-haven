import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { Tank } from '../src/tank.ts'
import { View } from '../src/camera.ts'
import { trio, familyGuide } from '../src/reunion.ts'
import { growingTime } from '../src/genetics.ts'
import { viewHeight, distanceSq } from '../src/math.ts'
import { isSave } from '../src/saves.ts'
import { beBuddies } from '../src/buddies.ts'

function hatch(t) {
  const k = t.keeper
  assert(k.start(t.roster[0], t.roster[1], true))
  k.egg.due = k.time
  k.tick()
  const f = t.roster.at(-1)
  assert.equal(f.id, 24)
  return f
}
test('children take turns in both wakes, can follow one parent, and become independent', () => {
  const t = Tank.classic(),
    [a, b] = t.roster,
    f = hatch(t)
  assert(!trio(t, a))
  assert(!trio(t, { ...f }))
  assert.deepEqual(trio(t, f), [a, b, f])
  assert(!t.watchFamily(a))
  t.advance(8)
  assert.equal(t.reunion?.child, f)
  assert(!t.reunion.manual)
  t.advance(26)
  assert(!t.reunion)
  const followed = new Set(),
    near = new Set()
  for (let n = 0; n < 138; n++) {
    const parent = familyGuide(t, f)?.parent
    if (parent) {
      followed.add(parent.id)
      if (distanceSq(f, parent) < 9) near.add(parent.id)
    }
    t.advance(1)
    assert(!t.reunion)
  }
  assert.deepEqual(followed, new Set([0, 1]))
  assert.deepEqual(near, followed)
  assert(t.move(b))
  assert.equal(familyGuide(t, f).parent, a)
  assert(!t.watchFamily(f))
  assert(t.move(a))
  assert(!familyGuide(t, f))
  assert(t.move(b))
  assert.equal(familyGuide(t, f).parent, b)
  assert(t.move(a))
  f.age = growingTime
  assert(!familyGuide(t, f))
  assert(t.watchFamily(f))
  assert(t.reunion.manual)
})
test('family swims respect play, feeding, other outings, schools and restores', () => {
  const t = Tank.classic(),
    [a, b] = t.roster,
    f = hatch(t),
    v = new View(t)
  assert(beBuddies(t, a, b))
  assert(t.watchBuddies(a))
  assert(t.watchFamily(f))
  assert(!t.swimDate)
  v.trackFamily()
  assert(t.feed())
  v.update(0.1)
  assert(!t.reunion && !v.follow)
  t.advance(9)
  assert(!t.reunion)
  assert(t.watchFamily(f))
  assert(t.watchBuddies(a))
  assert(!t.reunion)
  assert(t.watchFamily(f))
  assert(t.playWith(b))
  assert(!t.reunion)
  assert(!t.watchFamily(f))
  t.play = null
  assert(t.watchFamily(f))
  assert(t.move(b))
  assert(!t.reunion)
  const prev = t.fish.map((g) => g.id)
  assert(t.showSchool({ members: [0, 1, f.id], place: null }))
  assert(t.watchFamily(f))
  assert(t.showSchool(t.keeper.schools.previous))
  assert(!t.reunion)
  assert.deepEqual(
    t.fish.map((g) => g.id),
    prev
  )
  assert(t.move(b))
  assert(t.watchFamily(f))
  v.trackFamily()
  v.drag(0.11, -0.15)
  assert(!v.follow && !v.family && t.reunion)
  const s = t.save()
  assert(isSave(s))
  assert(t.restore(s))
  assert(!t.reunion)
  assert(!t.watchFamily(f))
  assert(t.watchFamily(t.roster[f.id]))
})
test('tiny and full-size families meet, exchange hearts, stay framed and return to the reef in storms', () => {
  for (const aspect of [0.38, 0.56, 1, 16 / 9, 21 / 9, 32 / 9]) {
    const t = Tank.classic(aspect),
      v = new View(t),
      baby = hatch(t)
    t.eco.setWeather('Storm')
    for (const f of [baby, t.roster[23], baby]) {
      assert(t.watchFamily(f))
      v.trackFamily()
      const r = t.reunion
      assert.equal(v.follow, f)
      const happy = new Set(),
        facing = new Set()
      let frames = 0
      while (t.reunion) {
        const initial = r.members.map((g) => ({ x: g.x, y: g.y, z: g.z }))
        t.advance(0.1)
        v.update(0.1)
        assert(r.members.every((g, i) => distanceSq(g, initial[i]) < 0.18))
        if (r.seconds < 1.25) continue
        frames++
        for (const g of r.members) {
          if (g.happy > 0) happy.add(g.id)
          const h = viewHeight(g.z),
            rad = (g.length / h) * v.zoom
          const x = Math.abs((0.5 + g.x / (h * aspect) - v.cx) * v.zoom)
          const y = Math.abs((0.5 - g.y / h - v.cy) * v.zoom)
          assert(x + (0.5 * rad) / aspect < 0.499 && y + rad * 0.43 < 0.45)
          assert(Number.isFinite(g.speed))
        }
        if (Math.abs(f.heading.x) > 0.78 && r.left.heading.x > 0.8 && r.right.heading.x < -0.8)
          facing.add(Math.sign(f.heading.x))
      }
      assert(frames > 110)
      assert.deepEqual(facing, new Set([-1, 1]))
      assert.equal(happy.size, 3)
      assert(!v.family && !v.follow)
      assert(isSave(t.save()))
      baby.age = growingTime
    }
  }
})
