import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { Tank } from '../src/tank.ts'
import { genes, options, maxResidents, profile } from '../src/genetics.ts'
import { orders, orderBy, indexCards, inCard, searchFish } from '../src/album.ts'
import { lessonFor } from '../src/handbook.ts'
import { stats } from '../src/catalog.ts'

test('every goal type has a handbook entry', () => {
  for (const key of stats) assert(lessonFor(key) >= 0, key)
})

test('search combines words in any order, with literal symbols and accented names', () => {
  const t = Tank.classic()
  const { adopted: f } = t.keeper.purchase('fish1')
  assert(t.keeper.rename(f, 'Latté & Mint'))
  const match = (q) => t.roster.filter(searchFish(q))
  assert.deepEqual(match('Latte &'), [f])
  assert.deepEqual(match('Mint clownfish'), [f])
  assert.deepEqual(match('freckles   CLOWNFISH'), [f])
  assert.deepEqual(match('MINT curious'), [f])
  assert.deepEqual(match('Lagoon'), [])
  assert.deepEqual(match('No'), [t.roster[5], t.roster[10], t.roster[23]])
  assert(t.keeper.purchase('hat0'))
  assert(t.keeper.wear(f, 0))
  assert.deepEqual(match('adopted sprout'), [f])
  assert.deepEqual(match('  '), t.roster)
})

test('a full album counts each card once per slot and sorts without changing the family tree', () => {
  const t = Tank.classic()
  while (t.roster.length < maxResidents) {
    const id = t.roster.length
    const p = profile(id, id % 8, Math.floor(id / 24) + 1, 'Adopted')
    for (const key of genes) p.genes[key] = [id % options[key].length, ((id + 5) * 3) % options[key].length]
    p.bond = id % 21
    t.arrive(id % 8, p, true)
  }
  const old = structuredClone(t.save())
  const table = indexCards(t.roster)
  for (const key of genes) {
    const cols = table[key]
    assert.equal(cols.length, options[key].length)
    for (const slot of [0, 1]) {
      const field = slot ? 'carried' : 'seen'
      assert.equal(
        cols.reduce((sum, p) => sum + p[field], 0),
        maxResidents
      )
      for (const [choice, row] of cols.entries()) {
        const matches = t.roster.filter((f) => inCard(f, { key, choice, slot }))
        assert.equal(matches.length, row[field])
        assert(matches.every((f) => f.profile.genes[key][slot] === choice))
      }
    }
  }
  for (const mode of orders) {
    const sorted = [...t.roster].sort((a, b) => orderBy(mode, a, b))
    for (let i = 1; i < sorted.length; i++) {
      assert(orderBy(mode, sorted[i - 1], sorted[i]) < 0)
      assert(orderBy(mode, sorted[i], sorted[i - 1]) > 0)
    }
    if (mode === 'Newest') assert.equal(sorted[0].id, 999)
    if (mode === 'Friendship') assert.equal(sorted[0].profile.bond, 20)
  }
  assert.deepEqual(t.save(), old)
})
