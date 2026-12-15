import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { Tank } from '../src/tank.ts'
import { isSave } from '../src/saves.ts'
import { currentGroup, matchesSchool, fileSchool, unfileSchool } from '../src/schools.ts'
import { paradeTurns, nextTurn, finishParade, changeSchool, groupSizes } from '../src/parade.ts'
import { profile } from '../src/genetics.ts'

test('even the largest lagoon gets balanced turns, with each resident in exactly one group', () => {
  const t = Tank.classic(),
    k = t.keeper,
    r = k.parade
  const home = currentGroup(t, true)
  assert.equal(r.home, null)
  for (let i = t.roster.length; i < 1000; i++) {
    const f = t.arrive(0, profile(i, 0, t.eco.day, 'Adopted'), true)
    if (f.swimming) assert(t.move(f))
  }
  for (const limit of groupSizes) {
    r.limit = limit
    const turns = paradeTurns(t)
    const sizes = turns.map((row) => row.members.length)
    assert.equal(turns.length, Math.ceil(1000 / limit))
    assert.equal(Math.max(...sizes), limit)
    assert(Math.max(...sizes) - Math.min(...sizes) <= 1)
    assert.deepEqual(
      turns.flatMap((g) => g.members),
      t.roster.map((f) => f.id)
    )
  }
  let seen = new Set()
  for (let i = 0; i < 34; i++) {
    assert(changeSchool(t, i === 0))
    assert.equal(r.cursor, i)
    assert(t.fish.length <= 30)
    assert(t.fish.every((f) => f.swimming))
    for (const f of t.fish) seen.add(f.id)
    assert.deepEqual(r.home, home)
  }
  assert.equal(seen.size, 1000)
  assert(finishParade(t, true))
  assert(matchesSchool(t, home))
  assert(!k.parade.home)
  assert(!k.schools.previous)
})

test('each young fish swims with its own parents. Siblings share turns including reversed pairs', () => {
  const t = Tank.classic(),
    k = t.keeper,
    r = k.parade
  r.mode = 'Families'
  assert.equal(paradeTurns(t).length, 4)
  const kids = t.roster.filter((f) => f.profile.parents)
  assert(changeSchool(t, true))
  assert.deepEqual(currentGroup(t).members, [20, 21, 23, 22])
  for (let j = 0; j < 40; j++) {
    const id = t.roster.length
    const f = t.arrive(6, profile(id, 6, t.eco.day, 'Adopted'), true)
    f.profile.parents = j % 2 ? [10, 9] : [9, 10]
    kids.push(f)
  }
  const all = paradeTurns(t)
  assert.equal(all.length, 5)
  const shown = new Set()
  for (const group of all) {
    assert(group.members.length <= 30)
    const [a, b, ...babies] = group.members
    for (const id of babies) {
      assert.deepEqual(new Set(t.roster[id].profile.parents), new Set([a, b]))
      assert(!shown.has(id))
      shown.add(id)
    }
  }
  assert.equal(kids.length, shown.size)
})

test('one saved school alternates with home, scenery waits, the original is still available after reloading', () => {
  const t = Tank.classic(),
    k = t.keeper,
    r = k.parade
  assert(k.purchase('scene1'))
  assert(k.travel(0))
  const home = currentGroup(t, true)
  const old = { members: [3, 4], place: null }
  k.schools.previous = structuredClone(old)
  r.mode = 'Schools'
  assert(!changeSchool(t, true))
  const chosen = { members: [0, 2, 4], place: 1, name: 'Moons' }
  assert(fileSchool(t, 0, chosen))
  assert(k.rotateEvery(120))
  k.displaying = true
  assert(changeSchool(t, true))
  assert(matchesSchool(t, chosen))
  assert(!changeSchool(t, true))
  assert.deepEqual(k.schools.previous, old)
  assert.equal(nextTurn(t), 1)
  t.advance(1)
  assert.equal(k.rotation.elapsed, 0)
  assert(r.elapsed > 0.95)
  const save = t.save()
  assert(isSave(save))
  const u = Tank.classic()
  assert(u.restore(save))
  const h = u.keeper
  assert(!u.change)
  assert.deepEqual(h.parade, r)
  assert.deepEqual(h.parade.home, home)
  assert(changeSchool(u))
  assert(matchesSchool(u, home))
  assert(changeSchool(u))
  assert(matchesSchool(u, chosen))
  assert(finishParade(u, true))
  assert(matchesSchool(u, home))
  assert.deepEqual(h.schools.previous, old)
  assert(isSave(u.save()))
  assert(!changeSchool(u))
  assert(changeSchool(u, true))
  assert(finishParade(u, false))
  assert(matchesSchool(u, chosen))
  assert.deepEqual(h.schools.previous, home)
  assert(u.showSchool(h.schools.previous))
  assert(matchesSchool(u, home))
})

test('only displayed time counts and activities finish before a switch at the wide shot', () => {
  const t = Tank.classic(),
    k = t.keeper,
    r = k.parade
  assert(changeSchool(t, true))
  assert(!changeSchool(t, true))
  const a = currentGroup(t)
  r.elapsed = 119.902
  t.advance(0.5)
  k.displaying = true
  k.preview = 1
  t.advance(0.5)
  k.preview = null
  k.paradeHeld = true
  t.advance(0.5)
  k.paradeHeld = false
  for (const prop of ['play', 'outing', 'swimDate', 'reunion']) {
    t[prop] = { manual: true }
    k.tick()
    t[prop] = null
  }
  assert.equal(r.elapsed, 119.902)
  k.wideShot = false
  t.advance(0.75)
  assert.equal(r.elapsed, 120)
  assert(matchesSchool(t, a))
  assert(t.feed())
  k.wideShot = true
  t.advance(0.75)
  assert(!changeSchool(t))
  assert(matchesSchool(t, a))
  t.advance(31)
  assert(!matchesSchool(t, a))
  assert.equal(r.cursor, 1)
  assert(r.elapsed >= 5 && r.elapsed < 35)
  assert(isSave(t.save()))
})

test('the motion arc uses finite positions, removes silhouettes and respects reduced motion', () => {
  const t = Tank.classic(0.48),
    k = t.keeper
  assert(changeSchool(t, true))
  t.advance(5)
  assert(!t.change)
  const before = t.fish.slice()
  assert(changeSchool(t))
  assert(t.change)
  assert.deepEqual(
    t.drawnFish.filter((f) => !f.swimming).map((f) => f.id),
    before.map((f) => f.id)
  )
  for (let i = 0; i < 134; i++) {
    if (i === 26) t.resize(2)
    t.advance(0.033)
    if (t.change) t.change.pose(t)
    assert(t.drawnFish.length <= 60)
    const ids = new Set()
    for (const f of t.drawnFish) {
      assert([f.x, f.y, f.z, f.yaw, f.pitch, f.phase].every(Number.isFinite))
      assert(!ids.has(f.id))
      ids.add(f.id)
    }
  }
  assert(!t.change)
  assert.equal(t.drawnFish, t.fish)
  t.eco.prefs.reducedFlash = true
  assert(changeSchool(t))
  assert(!t.change)
  assert.equal(t.drawnFish, t.fish)
  assert(finishParade(t, true))
  assert(!t.change)
  assert(!k.parade.home)
})

test('manual schools end the parade and deleting a saved group never loses the original', () => {
  const t = Tank.classic(),
    k = t.keeper,
    r = k.parade
  const home = currentGroup(t, true)
  r.mode = 'Schools'
  for (const i of [0, 1, 2]) assert(fileSchool(t, i, { name: 'Group ' + i, members: [i, 4], place: null }))
  r.omit = [1]
  assert(changeSchool(t, true))
  assert.deepEqual(
    t.fish.map((f) => f.id),
    [0, 4]
  )
  assert(changeSchool(t))
  assert.deepEqual(
    t.fish.map((f) => f.id),
    [2, 4]
  )
  assert(unfileSchool(t, 0))
  assert.deepEqual(r.omit, [0])
  assert(unfileSchool(t, 1))
  assert(isSave(t.save()))
  assert(!changeSchool(t))
  assert(!r.home)
  assert(matchesSchool(t, home))
  r.omit = []
  assert(changeSchool(t, true))
  assert(t.showSchool({ members: [1, 3], place: null }))
  assert(!r.home)
  assert.deepEqual(k.schools.previous, home)
  assert(t.showSchool(k.schools.previous))
  assert(matchesSchool(t, home))
})

test('reject damaged path and home data. Old saves open with no parade', () => {
  const t = Tank.classic()
  assert(changeSchool(t, true))
  const save = t.save(),
    r = save.keeper.parade
  for (const edits of [
    { mode: 'All' },
    { interval: 99 },
    { elapsed: -10 },
    { elapsed: 121 },
    { limit: 31 },
    { cursor: -2 },
    { cursor: 1.2 },
    { cursor: 1000 },
    { home: null },
    { home: { members: [4], place: null } },
    { home: { members: [4, 4], place: 0 } },
    { home: { members: [4], place: 1 } },
    { omit: null },
    { omit: [0] }
  ]) {
    save.keeper.parade = { ...r, ...edits }
    assert(!isSave(save), JSON.stringify(edits))
  }
  delete save.keeper.parade
  assert(t.restore(save))
  assert(!t.keeper.parade.home)
})
