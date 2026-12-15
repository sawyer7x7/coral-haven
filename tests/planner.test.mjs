import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { random } from '../src/math.ts'
import { Tank } from '../src/tank.ts'
import {
  genes,
  hatchGenes,
  recordParents,
  profile,
  maxResidents,
  options,
  outcomes,
  validGenes
} from '../src/genetics.ts'
import { suggest, firstWish, addWish, startOf, previews } from '../src/planner.ts'

test('pinning a parent combines independent chances for hidden cards and mutations', () => {
  const t = new Tank(),
    [a, b] = t.roster
  const pinned = { ...firstWish, pinned: true }
  const combo = { ...pinned, extra: addWish(pinned.target) }
  assert.equal(suggest(t, pinned, a, false)[0].chance, 0.25)
  assert.equal(suggest(t, combo, a, false)[0].chance, 0.0625)
  combo.extra = startOf('glow')
  assert.equal(suggest(t, combo, a, false)[0].chance, 0.25 / 8 / 6)
  assert.equal(suggest(t, combo, a, true)[0].chance, 0.25 / 6)
  assert.equal(suggest(t, combo, b, true)[0].a, b)
  b.profile.restUntil = 10
  assert.deepEqual(suggest(t, combo, a, true), [])
  assert.deepEqual(suggest(t, combo, b, true), [])
  t.eco.elapsed = 11
  b.profile.genes.glow[1] = 1
  assert.deepEqual(suggest(t, combo, b, true), [])
  assert.equal(suggest(t, combo, b, false)[0].chance, (0.25 * 0.25 * 7) / 8)
})
test('previews can be shuffled without changing the real egg roll or the aquarium', () => {
  const t = new Tank(),
    control = new Tank(),
    [a, b] = t.roster
  const before = t.save()
  for (let i = 0; i < 100; i++) {
    const examples = previews(a, b, true, i)
    assert.equal(examples.length, 3)
    for (const g of examples) {
      assert(validGenes(g) && g.glow[0] > 0)
      for (const k of genes) {
        assert(outcomes(k, a.profile.genes, b.profile.genes, true).some(([id, p]) => id === g[k][0] && p > 0))
      }
    }
  }
  assert.deepEqual(t.save(), before)
  assert(t.keeper.start(a, b, true))
  assert(control.keeper.start(control.roster[0], control.roster[1], true))
  assert.deepEqual(t.keeper.egg, control.keeper.egg)
})
test('recommendations agree with exhaustive checks through several generations across 32-bit boundaries', () => {
  const t = new Tank(),
    rng = random(98045),
    k = t.keeper
  for (let i = 0; i < 75; i++) {
    const p = profile(t.roster.length, 0, 1, 'Adopted')
    if (i > 16 && i % 6 !== 0) {
      const list = t.roster.filter((f) => f.kind === 0)
      const a = list[Math.floor(rng() * list.length)]
      const b = k.partner(a)
      if (b) {
        const child = hatchGenes(a.profile.genes, b.profile.genes, rng, i % 5 === 1)
        p.genes = child.genes
        recordParents(p, a, b, child.mutation)
        p.origin = 'Hatched'
      }
    }
    t.arrive(0, p, true)
    p.favorite = i % 4 === 1
    p.bond = i % 20
    if (i % 9 === 6) p.restUntil = 6
  }
  const before = t.save()
  for (const key of genes)
    for (let choice = 0; choice < options[key].length; choice++)
      for (const charm of [false, true]) {
        const first = t.roster[31 + ((choice * 7) % 44)]
        const wish = {
          target: { key, choice },
          extra: choice % 2 ? addWish({ key, choice }) : undefined,
          pinned: choice % 3 === 1
        }
        const actual = suggest(t, wish, first, charm)
        const expected = []
        for (const a of wish.pinned ? [first] : t.roster)
          for (const b of t.roster) {
            if ((!wish.pinned && b.id <= a.id) || k.restriction(a, b)) continue
            const calc = (target) =>
              outcomes(target.key, a.profile.genes, b.profile.genes, charm).find(
                ([n]) => n === target.choice
              )?.[1] ?? 0
            const chance = calc(wish.target) * (wish.extra ? calc(wish.extra) : 1)
            const score = (f) => f.profile.bond + (f.profile.favorite ? 100 : 0)
            if (chance) expected.push({ a, b, chance, affection: score(a) + score(b) })
          }
        expected.sort((a, b) => b.chance - a.chance || b.affection - a.affection)
        const ids = (arr) => arr.map((x) => [x.a.id, x.b.id, x.chance])
        assert.deepEqual(ids(actual), ids(expected.slice(0, 4)))
      }
  assert.deepEqual(t.save(), before)
})
test('the last swimmer of a thousand can be selected in the lagoon', () => {
  const t = new Tank()
  while (t.roster.length < maxResidents) t.arrive(1, profile(t.roster.length, 1, 1, 'Adopted'), true)
  const f = t.roster.at(-1)
  f.profile.favorite = true
  f.profile.genes.color = [6, 6]
  const all = suggest(t, firstWish, t.roster[0], false)
  assert(all.length === 4 && all.every((match) => match.b === f))
})
