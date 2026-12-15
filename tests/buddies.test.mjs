import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { Tank } from '../src/tank.ts'
import { View } from '../src/camera.ts'
import { buddyOf, beBuddies, separate } from '../src/buddies.ts'
import { isSave } from '../src/saves.ts'
import { viewHeight } from '../src/math.ts'

test('buddy links are mutual, separate from breeding, reversible and kept between the reef and lagoon', () => {
  const t = Tank.classic(),
    [a, b, c, d] = t.roster
  const before = t.save()
  assert(!beBuddies(t, a, a))
  assert(!beBuddies(t, a, { ...b }))
  assert(!separate(t, a))
  assert(!t.watchBuddies(a))
  assert.deepEqual(t.save(), before)
  assert(beBuddies(t, a, d))
  assert.equal(t.keeper.restriction(a, d), 'Choose the same species')
  assert(beBuddies(t, b, c))
  assert(!beBuddies(t, a, c))
  assert.equal(buddyOf(t, a), d)
  assert.equal(buddyOf(t, b), c)
  assert(t.watchBuddies(d))
  assert(t.move(a))
  assert(!t.swimDate)
  assert.equal(buddyOf(t, d), a)
  assert(!t.watchBuddies(d))
  assert(t.move(a))
  assert(separate(t, c))
  assert(!buddyOf(t, b))
  assert(beBuddies(t, a, b))
  assert(!buddyOf(t, d))
  assert.equal(buddyOf(t, b), a)
  assert.equal(t.keeper.restriction(a, b), '')
  assert(t.keeper.start(a, b))
  const snapshot = t.save()
  assert(isSave(snapshot))
  const copy = Tank.classic()
  assert(copy.restore(snapshot))
  assert.equal(buddyOf(copy, copy.roster[1]), copy.roster[0])
  assert.deepEqual(copy.save(), snapshot)
  for (const bad of [
    { buddy: 99 },
    { buddy: 0 },
    { buddy: 2 },
    { buddy: null },
    { outings: -2 },
    { outings: NaN }
  ]) {
    const s = structuredClone(snapshot)
    Object.assign(s.residents[0].profile, bad)
    assert(!isSave(s))
    assert(!copy.restore(s))
  }
})
test('buddies meet on their own, feeding and star toss interrupt their swim', () => {
  const t = Tank.classic(),
    [a, b] = t.roster
  assert(beBuddies(t, a, b))
  t.advance(48)
  assert(t.swimDate && !t.swimDate.manual)
  t.advance(6)
  assert.equal(a.profile.outings, 1)
  assert.equal(b.profile.outings, 1)
  assert(t.feed())
  assert(!t.swimDate)
  assert(t.watchBuddies(b))
  assert(t.playWith(a))
  assert(!t.swimDate)
  assert(!t.watchBuddies(b))
  t.advance(75)
  assert.equal(a.profile.outings, 2)
  assert(!t.play)
  const saved = t.save()
  assert(t.restore(saved))
  assert.equal(t.roster[0].profile.outings, 2)
  assert(!t.swimDate)
})
test('the camera leaves space for both fish crossing in storms on narrow and wide screens', () => {
  for (const aspect of [0.45, 0.5625, 1, 16 / 9, 21 / 9, 32 / 9]) {
    const t = Tank.classic(aspect),
      v = new View(t)
    t.eco.setWeather('Storm')
    const [a, b, c] = t.roster
    assert(t.keeper.start(a, b, true))
    t.keeper.egg.due = 0
    t.keeper.tick()
    const baby = t.roster.at(-1)
    t.advance(2)
    for (const g of [baby, a]) {
      assert(beBuddies(t, c, g))
      assert(t.watchBuddies(c))
      v.trackPair(c, g)
      const d = t.swimDate
      let faced = false
      while (t.swimDate) {
        t.advance(0.1)
        v.update(0.1)
        if (!d.met) continue
        if (d.seconds > 1 && d.seconds < 2 && d.a.heading.x > 0.8 && d.b.heading.x < -0.8) faced = true
        for (const f of [c, g]) {
          const h = viewHeight(f.z),
            r = (f.length / h) * v.zoom * 0.46
          const rx = Math.abs((0.5 + f.x / (h * aspect) - v.cx) * v.zoom)
          const ry = Math.abs((0.5 - f.y / h - v.cy) * v.zoom)
          assert(rx + r / aspect < 0.5 && ry + r * 0.68 < 0.5)
        }
      }
      assert(d.met && faced)
      assert(!v.partner && !v.follow)
      assert.equal(g.profile.outings, 1)
      assert(separate(t, c))
    }
    assert.equal(c.profile.outings, 2)
    assert(isSave(t.save()))
  }
})
