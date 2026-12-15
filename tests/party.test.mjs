import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Tank } from '../src/tank.ts'
import { isSave } from '../src/saves.ts'
import { anniversary, canHost, inviteGuest, invitation, occasion } from '../src/party.ts'

test('hatch parties suggest both parents, welcome lagoon guests and never collect a fee or pay twice', () => {
  const t = Tank.classic(),
    k = t.keeper
  assert(k.start(t.roster[0], t.roster[1], true))
  t.advance(33)
  const f = t.roster[k.newborn]
  assert.equal(occasion(f, t.eco.day), 'Hatch party')
  assert.equal(anniversary(f, t.eco.day), 9)
  const d = invitation(t, f)
  assert.deepEqual(d.photo.guests, [0, 1])
  assert(!inviteGuest(t, f, d, 0, 1))
  assert(!inviteGuest(t, f, d, 0, f.id))
  assert(!inviteGuest(t, f, d, 1, t.roster.length))
  assert(!inviteGuest(t, f, d, 1, 0.8))
  assert(t.move(t.roster[5]))
  assert(!t.roster[5].swimming)
  assert(inviteGuest(t, f, d, 1, 5))
  const second = invitation(t, f)
  const before = k.shells,
    bonds = t.roster.map((g) => g.profile.bond)
  const xp = k.xp
  assert(k.celebrate(f, d))
  assert.equal(k.shells, before)
  assert.equal(k.xp, xp + 3)
  assert.equal(k.counts.parties, 1)
  assert.deepEqual(
    t.roster.map((g) => g.profile.bond),
    bonds.map((x, i) => x + (i === f.id ? 3 : i === 0 || i === 5 ? 1 : 0))
  )
  assert.deepEqual(f.profile.parties[0], d.photo)
  assert(!canHost(f, t.eco.day))
  assert(!k.celebrate(f, d))
  assert(!k.celebrate(f, second))
  assert(!inviteGuest(t, f, d, 1, 3))
  d.photo.guests[1] = 4
  assert.equal(f.profile.parties[0].guests[1], 5)
  assert.equal(k.counts.parties, 1)
  assert(isSave(t.save()))
})

test('each reef birthday opens on the day of birth, skips missed years and keeps photos in order', () => {
  const t = Tank.classic(),
    k = t.keeper
  t.eco.day = 5
  assert(k.start(t.roster[0], t.roster[1], true))
  t.advance(33)
  const id = k.newborn,
    f = t.roster[id]
  assert.equal(f.profile.born, 5)
  const d = invitation(t, f)
  assert.equal(occasion(f, t.eco.day), 'Hatch party')
  assert.equal(anniversary(f, t.eco.day), 13)
  k.reward(1000, 3000)
  assert(k.purchase('scene9'))
  t.eco.prefs.season = 'Autumn'
  t.eco.day = 12
  assert(k.celebrate(f, d))
  assert.deepEqual(f.profile.parties[0], { ...d.photo, day: 12, place: 9, season: 2 })
  assert(!canHost(f, t.eco.day))
  t.eco.day = 13
  assert.equal(occasion(f, t.eco.day), 'First reef birthday')
  assert(canHost(f, t.eco.day))
  const first = invitation(t, f)
  first.photo.icing = 3
  assert(k.celebrate(f, first))
  t.eco.day = 125
  const later = invitation(t, f)
  later.photo.icing = 0
  assert(k.celebrate(f, later))
  assert.equal(k.counts.parties, 3)
  assert.equal(anniversary(f, t.eco.day), 133)
  assert.equal(occasion(f, t.eco.day), 'Reef birthday · 15')
  const copy = Tank.classic()
  assert(copy.restore(JSON.parse(JSON.stringify(t.save()))))
  assert.equal(copy.keeper.counts.parties, 3)
  const saved = copy.roster[id]
  assert(!invitation(copy, saved).open)
  assert.deepEqual(invitation(copy, saved).photo, later.photo)
  assert.deepEqual(invitation(copy, saved, 0).photo, d.photo)
  assert.deepEqual(invitation(copy, saved, 1).photo, first.photo)
  assert(!canHost(saved, 132))
  assert(canHost(saved, 133))
})

test('a malformed photo, duplicate year or impossible guest cannot replace a good reef', () => {
  const t = Tank.classic(),
    k = t.keeper,
    f = t.roster[0]
  assert.equal(occasion(f, 1), 'Welcome party')
  assert(k.celebrate(f, invitation(t, f)))
  t.eco.day = 24
  assert(k.celebrate(f, invitation(t, f)))
  const valid = t.save()
  assert(isSave(valid))
  for (const alter of [
    (a) => (a[0].guests = [0, 1]),
    (a) => (a[0].guests = [1, 1]),
    (a) => (a[0].guests = [1, -1]),
    (a) => (a[0].guests = [1, 99]),
    (a) => (a[0].guests = [1]),
    (a) => (a[0].guests = null),
    (a) => (a[0].season = 'Winter'),
    (a) => (a[0].place = 1),
    (a) => (a[0].icing = 4),
    (a) => (a[0].icing = 2.5),
    (a) => (a[0].day = 0),
    (a) => (a[1].day = 25),
    (a) => (a[1].day = 4),
    (a) => a.reverse(),
    (a) => (a[0] = null),
    (a) => a.pop()
  ]) {
    const data = structuredClone(valid)
    alter(data.residents[0].profile.parties)
    assert(!isSave(data), String(alter))
    assert(!t.restore(data))
    assert.deepEqual(invitation(t, t.roster[0]).photo, valid.residents[0].profile.parties[1])
  }
  const old = structuredClone(valid)
  delete old.keeper.counts.parties
  delete old.residents[0].profile.parties
  assert(t.restore(old))
  assert.equal(t.keeper.counts.parties, 0)
  assert(canHost(t.roster[0], t.eco.day))
})
