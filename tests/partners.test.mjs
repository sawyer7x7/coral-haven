import { strict as assert } from 'node:assert'
import { test } from 'node:test'
import { Tank } from '../src/tank.ts'
import { isSave } from '../src/saves.ts'
import { catalog } from '../src/catalog.ts'
import { hire, helperAction, specialAt } from '../src/helpers.ts'
import { nextPartners } from '../src/companions.ts'
import { onReef } from '../src/onreef.ts'
import { View } from '../src/camera.ts'
import { species } from '../src/species.ts'
import { viewHeight } from '../src/math.ts'

function crew(ratio = 1.8) {
  const t = Tank.classic(ratio)
  t.keeper.garden.pearls = 12
  for (let i = 0; i < 3; i++) assert(hire(t, i))
  return t
}
function meet(t, id, f) {
  assert(t.watchPartners(f, id))
  const trip = t.outing,
    v = new View(t)
  v.trackSpot(f)
  for (let j = 0; j < 190 && trip.elapsed < 3.4; j++) {
    t.advance(0.15)
    v.update(0.15)
    assert(t.outing === trip, 'Could not reach helper ' + id + ' at ' + t.aspect + ' with ' + f.profile.name)
  }
  assert(trip.elapsed >= 3.4)
  assert.equal(f.behaviour, trip.act.action)
  return v
}

test('each species can reach the snail, shrimp and sponge. Both partners stay in the shot at three aspect ratios', () => {
  for (const a of [3.55, 16 / 9, 0.413]) {
    const t = crew(a),
      k = t.keeper
    k.reward(24000, 8000)
    if (a < 1) t.toolbarTop = 0.74
    const show = (p, v, m) => {
      const h = viewHeight(p.z)
      const x = (p.x / (a * h) + 0.5 - v.cx) * v.zoom
      const y = (0.5 - p.y / h - v.cy) * v.zoom
      assert(Math.abs(x) < 0.496 && Math.abs(y) < 0.496, m + ' out of view at ' + a + ' (' + x + ', ' + y + ')')
    }
    for (let i = 0; i < species.length; i++) {
      const f =
        t.fish.find((f) => f.kind === i) ?? k.purchase(catalog.find((p) => p.fish?.kind === i).id).adopted
      if (!f.swimming) assert(t.move(f, t.fish[0]))
      for (const id of [0, 1, 2]) {
        const v = meet(t, id, f)
        const marks = Array.from({ length: 3 }, () => ({ last: -20 }))
        onReef(t, marks, () => {})
        show(f, v, f.profile.name + ' near ' + id)
        show(marks[id], v, f.profile.name + ' helper ' + id)
        const row = k.helpers[id].friends
        assert.equal(row.length, i + 1)
        assert.deepEqual(row.at(-1), { fish: f.id, kind: i, day: t.eco.day, count: 1 })
      }
    }
    assert.equal(k.moments.length, 0)
    assert(isSave(t.save()))
  }
})
test('visits earn credit once per species, new colors unlock and visitor logs persist', () => {
  const t = crew(),
    k = t.keeper
  const h = k.helpers[1]
  const f = t.fish[0]
  const start = k.xp
  meet(t, 1, f)
  const first = h.friends[0]
  meet(t, 1, t.fish[1])
  assert.equal(h.friends.length, 1)
  assert.equal(first.count, 2)
  assert.equal(k.xp, start + 3)
  for (let i = 0; i < 2; i++) assert(helperAction(t, 1, 'coat'))
  assert.equal(h.coat, 0)
  for (let j = 1; j < specialAt; j++)
    meet(
      t,
      1,
      t.fish.find((f) => f.kind === j)
    )
  assert.equal(h.friends.length, 5)
  for (let i = 0; i < 2; i++) assert(helperAction(t, 1, 'coat'))
  assert.equal(h.coat, 2)
  assert.equal(k.helpers[2].coat, 0)
  const copy = t.save()
  assert(t.restore(copy))
  assert.deepEqual(t.keeper.helpers[1], h)
  assert(!t.outing)
  assert(helperAction(t, 1, 'coat'))
  assert.equal(t.keeper.helpers[1].coat, 0)
  const record = () => structuredClone(copy)
  for (const edit of [{ fish: 159 }, { day: 0 }, { kind: 5 }, { count: -1 }, { day: 5000 }]) {
    const s = record()
    Object.assign(s.keeper.helpers[1].friends[0], edit)
    assert(!t.restore(s))
  }
  const repeat = record()
  repeat.keeper.helpers[1].friends.push(first)
  assert(!t.restore(repeat))
  const wrong = record()
  wrong.keeper.helpers[1].friends.pop()
  assert(!t.restore(wrong))
})

test('natural encounters run between meals. Rest, feeding and a manual outing release the partners', () => {
  const t = crew()
  t.eco.algae = 0.57
  assert(t.watchPartners(t.fish[0], 1))
  assert(helperAction(t, 1, 'rest'))
  assert(!t.outing)
  assert(!t.watchPartners(t.fish[0], 1))
  assert(!t.watchPartners(t.fish[0], 12))
  for (let i = 0; i < 10; i++) {
    assert.notEqual(nextPartners(t, -1)?.helper.id, 1)
    t.advance(0.12)
  }
  assert(t.watchPartners(t.fish[2], 0))
  assert(t.feed())
  assert(!t.outing)
  assert(!t.watchPartners(t.fish[0], 2))
  t.advance(42)
  assert(!t.keeper.helpers[0].friends)
  const only = t.keeper.helpers[2]
  assert(helperAction(t, 0, 'rest'))
  t.advance(128)
  assert(only.friends?.length)
  assert(!t.keeper.helpers[0].friends)
  assert(t.watchPartners(t.fish[3], 2))
  assert(t.watchHabit(t.fish[0]))
  assert(!t.outing.team)
  assert(t.outing.habitat)
  assert(isSave(t.save()))
})
