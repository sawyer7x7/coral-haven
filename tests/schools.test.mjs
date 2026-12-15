import { strict as assert } from 'node:assert'
import { test } from 'node:test'
import { Tank } from '../src/tank.ts'
import { isSave } from '../src/saves.ts'
import { beBuddies } from '../src/buddies.ts'
import {
  maxSchools,
  selection,
  openDraft,
  toggleMember,
  matchesSchool,
  fileSchool,
  unfileSchool,
  validGroup,
  currentGroup
} from '../src/schools.ts'

test('drafts stay private and the chosen school and scene can be toggled after reload', () => {
  const t = Tank.classic(),
    k = t.keeper
  k.reward(3500, 4500)
  assert(k.purchase('decor1'))
  assert(k.purchase('scene4'))
  k.position(1, 0.75, 0.75)
  assert(k.travel(0))
  const previous = currentGroup(t, true)
  const start = t.save()
  const g = openDraft(t, 0)
  g.place = 4
  g.name = '  Dream  team  '
  g.members = [4, 5, 10]
  assert(!toggleMember(g, 128, t.roster.length))
  assert(toggleMember(g, 14, t.roster.length))
  assert.deepEqual(t.save(), start)
  assert(fileSchool(t, 0, g))
  assert.equal(k.schools.groups[0].name, 'Dream team')
  g.members = []
  assert.deepEqual(k.schools.groups[0].members, [4, 5, 10, 14])
  const edited = openDraft(t, 0)
  assert(toggleMember(edited, 10, t.roster.length))
  assert.equal(k.schools.groups[0].members.length, 4)
  assert(fileSchool(t, 0, edited))
  assert(t.showSchool(k.schools.groups[0]))
  assert.deepEqual(
    t.fish.map((f) => f.id),
    [4, 5, 14]
  )
  assert(matchesSchool(t, edited))
  assert(!t.showSchool(edited))
  assert.equal(k.place, 4)
  assert.equal(k.cabinet[0].u, 0.75)
  assert.deepEqual(k.schools.previous, previous)
  const copy = Tank.classic()
  assert(copy.restore(t.save()))
  const l = copy.keeper
  assert(copy.showSchool(l.schools.previous))
  assert(matchesSchool(copy, previous))
  assert.equal(l.place, 0)
  assert.notEqual(l.cabinet[0].u, 0.75)
  assert.equal(l.shells, k.shells)
  assert(copy.showSchool(l.schools.previous))
  assert(matchesSchool(copy, edited))
  const before = copy.save().residents
  assert(unfileSchool(copy, 0))
  assert(!unfileSchool(copy, 0))
  assert.deepEqual(copy.save().residents, before)
  assert.deepEqual(l.schools.groups, [])
})

test('a small curated display can keep new arrivals in the lagoon while they grow', () => {
  const t = Tank.classic(),
    k = t.keeper
  const ids = [0]
  assert(t.showSchool({ members: ids, place: null }))
  k.schools.join = false
  assert(!k.welcoming)
  assert(k.purchase('fish0'))
  assert(!t.roster.at(-1).swimming)
  assert(k.start(t.roster[0], t.roster[1], true))
  t.advance(33)
  assert(k.newborn !== null)
  const child = t.roster[k.newborn]
  assert(!child.swimming)
  assert.deepEqual(child.profile.parents, [0, 1])
  t.nextBirth = t.eco.elapsed
  t.advance(0.1)
  assert.equal(t.roster.at(-1).profile.origin, 'Drifted in')
  assert(!t.roster.at(-1).swimming)
  assert.equal(t.fish.length, 1)
  assert.deepEqual(selection(t, 'Babies'), [26, 25])
  assert.deepEqual(selection(t, 'Glows'), [25])
  assert(beBuddies(t, t.roster[0], t.roster[1]))
  assert.deepEqual(selection(t, 'Buddies'), [0, 1])
  child.profile.favorite = true
  assert.deepEqual(selection(t, 'Favorites'), [25])
  assert(t.showSchool({ members: [25, 26], place: null }))
  t.advance(190)
  assert.deepEqual(selection(t, 'Babies'), [])
  assert(!t.roster[0].swimming)
  assert(t.restore(t.save()))
  assert(!t.keeper.schools.join)
  assert(t.keeper.schools.previous.members.includes(0))
  t.keeper.schools.join = true
  assert(t.keeper.welcoming)
})

test('load thirty fish from the lagoon during a meal and keep water and behavior finite', () => {
  const t = Tank.classic(0.51),
    k = t.keeper
  k.reward(40000, 4000)
  for (let i = 0; i < 48; i++) assert(k.purchase('fish' + (i % 6)))
  const active = t.fish.slice(),
    back = t.roster.slice(-30)
  assert(t.visitSpot(active[0], 1))
  assert(t.showSchool({ members: back.map((f) => f.id), place: null }))
  assert(!t.outing)
  assert(t.feed())
  t.advance(1.5)
  for (let i = 0; i < 20; i++) {
    t.resize([0.5, 1.777, 2.34][i % 3])
    assert(t.showSchool(k.schools.previous))
    t.advance(0.2)
    assert(t.fish.every((f) => f.swimming))
    assert.equal(t.fish.length, t.roster.filter((f) => f.swimming).length)
    for (const f of t.fish) assert([f.x, f.y, f.z, f.length, f.pitch, f.bank].every(Number.isFinite))
    assert(isSave(t.save()))
  }
  assert(t.roster.filter((f) => !f.swimming).every((f) => !f.meal))
  assert(t.restore(t.save()))
  assert.equal(t.fish.length, 30)
})

test('older files default to automatic arrivals, invalid groups cannot change a reef', () => {
  const t = Tank.classic(),
    k = t.keeper
  const valid = Array.from({ length: 5 }, (_, i) => i)
  for (let i = 0; i < maxSchools; i++) assert(fileSchool(t, i, openDraft(t, i)))
  assert(!fileSchool(t, maxSchools, openDraft(t, maxSchools)))
  const snapshot = t.save()
  const before = structuredClone(snapshot)
  for (const group of [
    null,
    {},
    { members: valid, place: 3 },
    { members: valid, place: '0' },
    ...[[3, 3], [0, 24], [1, -1], [2.5, 1], [], Array(31).fill(2), null].map((members) => ({
      members,
      place: null
    }))
  ]) {
    assert(!validGroup(group, t.roster.length, k.places))
    assert(!t.showSchool(group))
    snapshot.keeper.schools.previous = group
    if (group !== null) assert(!t.restore(snapshot))
    snapshot.keeper.schools.previous = null
  }
  assert.deepEqual(t.save(), before)
  for (const bad of [
    (s) => (s.groups[0].name = '   '),
    (s) => s.groups.push(s.groups[0]),
    (s) => (s.groups[0] = null),
    (s) => (s.join = 'false')
  ]) {
    const save = t.save()
    bad(save.keeper.schools)
    assert(!isSave(save))
  }
  delete snapshot.keeper.schools
  assert(t.restore(snapshot))
  assert(t.keeper.welcoming)
  assert(!t.keeper.schools.groups.length)
})
