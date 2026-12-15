import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { Tank } from '../src/tank.ts'
import { parcel, seal } from '../src/parcels.ts'
import { visitors } from '../src/guests.ts'
import { isSave } from '../src/saves.ts'
const next = (t) => {
  t.eco.elapsed = t.keeper.nextVisit
  t.keeper.tick()
}

test('guest notes wait, spending is atomic and repeat clicks cannot deliver twice', () => {
  const t = new Tank(),
    k = t.keeper
  assert(!k.pack(0))
  next(t)
  const first = k.memories[0]
  const note = parcel(first)
  assert.equal(note.name, 'Matcha')
  for (let i = 0; i < 13; i++) next(t)
  assert.deepEqual(parcel(first), note)
  let before = t.save()
  assert(!k.pack(0))
  assert.deepEqual(t.save(), before)
  k.garden.pearls = 1
  k.stock.bites = 0
  before = t.save()
  assert(!k.pack(0))
  assert.deepEqual(t.save(), before)
  assert(k.gift(0))
  assert.equal(k.stock.bites, 3)
  const xp = k.xp
  const receipt = k.pack(0)
  assert(receipt.discovery)
  assert.equal(first.sent, 1)
  assert.equal(k.counts.stamps, 1)
  assert.equal(k.counts.parcels, 1)
  assert.deepEqual(k.stamps, [first])
  assert.equal(k.xp, xp + 17)
  assert.deepEqual(k.recipes, [note.dish])
  assert.equal(k.stock.bites, 6)
  assert.equal(k.garden.pearls, 0)
  const delivered = t.save()
  assert(!k.pack(0) && !k.gift(0))
  assert.deepEqual(t.save(), delivered)
  assert.equal(parcel(first).thanks, note.thanks)
  assert(isSave(delivered))
  assert(t.restore(delivered))
  assert(!t.keeper.pack(0))
  assert(t.keeper.memories[0].posted)
  t.eco.elapsed += 66
  t.keeper.tick()
  assert(t.keeper.invite(0))
  assert(!t.keeper.memories[0].posted)
  assert.notEqual(parcel(t.keeper.memories[0]).note, note.note)
  assert(isSave(t.save()))
})
test('all six stories have different notes and copper, silver and gold stamps', () => {
  const t = new Tank(),
    k = t.keeper
  const stories = new Set(),
    art = new Set()
  k.garden.pearls = 1000
  k.stock.bites = 100
  for (let round = 0; round < 4; round++) {
    for (let i = 0; i < visitors.length; i++) {
      next(t)
      const { id } = k.visit,
        m = k.memories.find((x) => x.id === id)
      assert(!m.posted)
      const order = parcel(m)
      const old = k.garden.pearls,
        xp = k.xp,
        stock = { ...k.stock }
      const { discovery } = k.pack(id)
      assert(m.posted)
      assert.equal(k.garden.pearls, old - order.pearls)
      assert.equal(k.xp - xp, discovery ? 17 : 10)
      stock.bites--
      stock[order.stock] += order.goods
      assert.deepEqual(k.stock, stock)
      assert.equal(m.sent, round + 1)
      assert.equal(order.upgrade, round < 3)
      assert.equal(order.metal, ['Copper', 'Silver', 'Gold', 'Gold'][round])
      stories.add(order.note)
      art.add(seal(m).color.join('.'))
      assert(isSave(t.save()))
    }
  }
  assert.equal(art.size, 18)
  assert.equal(stories.size, 18)
  assert.equal(k.recipes.length, 6)
  assert.equal(k.counts.parcels, 24)
  assert.equal(k.stamps.length, 6)
  assert(k.claim('post') && k.claim('stamps'))
})
test('old guestbooks gain empty stamp collections and invalid parcel counters are rejected', () => {
  const t = new Tank()
  next(t)
  const old = t.save()
  delete old.keeper.counts.parcels
  delete old.keeper.counts.stamps
  assert(isSave(old) && t.restore(old))
  assert.equal(t.keeper.stamps.length, 0)
  assert.equal(t.keeper.counts.parcels, 0)
  t.keeper.garden.pearls = 3
  assert(t.keeper.pack(0))
  const snapshot = t.save()
  for (const bad of [{ sent: -2 }, { sent: 7 }, { sent: null }, { posted: 1 }, { posted: 'yes' }]) {
    const s = structuredClone(snapshot)
    Object.assign(s.keeper.memories[0], bad)
    assert(!isSave(s))
    assert(!t.restore(s))
    assert.deepEqual(t.save(), snapshot)
  }
})
