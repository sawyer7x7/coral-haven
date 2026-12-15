import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Tank } from '../src/tank.ts'
import { catalog, listing, quote, orderFee, variety } from '../src/catalog.ts'
import { genes, options, hatchGenes, profile, related, outcomes } from '../src/genetics.ts'
import {
  copySketch,
  firstSketch,
  traitCount,
  signature,
  exemplar,
  pinLimit,
  newIdea,
  fulfilled,
  nearest,
  validDream,
  resultOf
} from '../src/dreams.ts'
import { dreamPlan, carryChance } from '../src/dreamplan.ts'
import { isSave } from '../src/saves.ts'
import { random } from '../src/math.ts'

test('every standard and special adoption delivers the quoted hidden cards at the quoted price', () => {
  const t = Tank.classic(),
    k = t.keeper
  k.reward(80000, 7000)
  for (const p of catalog.filter((p) => p.fish)) {
    for (const key of genes.slice(0, -1))
      for (const choice of [0, options[key].length - 1]) {
        const id = t.roster.length,
          before = k.shells
        const g = variety(p.fish, id)
        const order = { key, choice }
        const price = quote(p, id, order)
        assert.equal(price, p.price + (g[key][1] === choice ? 0 : orderFee))
        const f = k.purchase(p.id, order).adopted
        assert.equal(before - k.shells, price)
        g[key][1] = choice
        assert.deepEqual(f.profile.genes, g)
        assert.equal(f.kind, p.fish.kind)
        assert.equal(f.profile.origin, 'Adopted')
      }
  }
  assert(isSave(t.save()))
})
test('bad orders, wrong products, locks and short balances cannot charge a player', () => {
  const t = Tank.classic(),
    k = t.keeper
  const p = listing('fish1'),
    extra = { key: 'color', choice: 0 }
  k.shells = p.price
  const initial = t.save()
  for (const order of [
    null,
    {},
    extra,
    { key: 'glow', choice: 1 },
    { key: '__proto__', choice: 0 },
    { key: 'color', choice: 1.3 },
    { key: 'nature', choice: '2' },
    { key: 'tail', choice: 4 },
    { key: 'tail', choice: -1 }
  ]) {
    assert.equal(k.purchase(p.id, order), null)
  }
  for (const id of ['decor1', 'hat1', 'bites', 'scene1', 'fish14']) assert.equal(k.purchase(id, extra), null)
  assert.equal(k.unavailable(p, extra), 'Need 25 more shells')
  assert.deepEqual(t.save(), initial)
  const own = variety(p.fish, t.roster.length)
  assert.ok(k.purchase(p.id, { key: 'color', choice: own.color[1] }))
  assert.equal(k.shells, 0)
})
test('natural, charm and wish predictions match the inheritance model with no game changes', () => {
  const t = Tank.classic()
  const before = t.save()
  for (const picks of [
    [3, 2, -1, -1, -1],
    [0, 0, 0, 0, 0],
    [3, 2, 2, 2, 6],
    [-1, -1, -1, -1, 4]
  ]) {
    const d = { kind: 0, picks }
    const { pairs } = dreamPlan(t, d)
    assert.equal(pairs.length, picks[4] > 0 ? 3 : 1)
    for (const { a, b, method, chance, ready } of pairs) {
      assert(ready)
      let ideal = 1
      for (const [i, key] of genes.entries())
        if (picks[i] >= 0) {
          ideal *= outcomes(
            key,
            a.profile.genes,
            b.profile.genes,
            method !== 'natural',
            method === 'wish' ? picks[4] : 0
          ).find(([id]) => id === picks[i])[1]
        }
      assert.equal(chance, ideal)
    }
  }
  assert.equal(dreamPlan(t, firstSketch).pairs[0].chance, 1 / 16)
  for (let s = 1; s <= 88; s++) {
    const d = newIdea(t, s, s % 19)
    assert(validDream(d, 2))
    assert.ok(dreamPlan(t, d).pairs.some((p) => p.ready))
  }
  assert.deepEqual(t.save(), before)
  t.roster[0].profile.genes.glow = [4, 4]
  const d = { kind: 0, picks: [3, 2, 2, 2, 4] }
  const plans = dreamPlan(t, d).pairs
  assert.deepEqual(
    plans.map((p) => p.method),
    ['natural']
  )
  t.roster[1].profile.restUntil = 65
  assert.equal(dreamPlan(t, d).pairs[0].ready, false)
})
test('a special adoption can supply the only missing dream trait, with a recalculated plan', () => {
  const t = Tank.classic()
  const d = { kind: 0, picks: [4, 2, -1, -1, -1] }
  const { missing, orders, pairs } = dreamPlan(t, d)
  assert.equal(pairs.length, 0)
  assert.deepEqual(missing, [{ key: 'color', choice: 4 }])
  const idea = orders[0]
  assert.equal(idea.price, 70)
  assert(idea.completes)
  const f = t.keeper.purchase(idea.p.id, idea.order).adopted
  assert.equal(f.profile.genes.color[1], 4)
  const next = dreamPlan(t, d)
  assert.equal(next.missing.length, 0)
  assert.deepEqual([next.pairs[0].a, next.pairs[0].b], [t.roster[0], f])
  assert.equal(next.pairs[0].chance, 1 / 16)
  assert(isSave(t.save()))
})
test('a real pinned hatch is a permanent dream memory, even after unpinning and reloading', () => {
  const t = Tank.classic(),
    k = t.keeper
  const early = t.save()
  delete early.keeper.dreams
  delete early.keeper.counts.dreamers
  assert(isSave(early))
  const d = { kind: 0, picks: [3, 3, -1, -1, -1] }
  assert(k.pin(d))
  d.picks[0] = 0
  assert.equal(k.dreams[0].picks[0], 3)
  assert(k.start(t.roster[0], t.roster[1]))
  assert.equal(t.roster.length, 24)
  t.advance(33)
  const baby = t.roster[k.newborn]
  assert.deepEqual(baby.profile.dream, [3, 3, -1, -1, -1])
  assert.equal(k.counts.dreamers, 1)
  assert(k.claim('dream'))
  assert(!k.claim('dream'))
  assert.equal(nearest(t, k.dreams[0]).best, baby)
  assert(k.unpin(k.dreams[0]))
  const saved = t.save()
  assert.ok(t.restore(saved))
  assert.deepEqual(t.roster[baby.id].profile.dream, baby.profile.dream)
  assert.equal(t.keeper.dreams.length, 0)
  saved.residents[baby.id].profile.dream[2] = 3
  assert.equal(t.restore(saved), false)
  assert.ok(t.restore(early))
  assert.equal(t.keeper.counts.dreamers, 0)
  assert.deepEqual(t.keeper.dreams, [])
})
test('a sketchbook has eight distinct pins and rejects invalid or incomplete cards', () => {
  const t = Tank.classic(),
    k = t.keeper
  const before = t.save()
  for (const d of [
    null,
    [],
    { kind: 19, picks: firstSketch.picks },
    { kind: 0, picks: [-1, -1, -1, -1, -1] },
    { kind: 1, picks: [0] },
    { kind: 1, picks: [0, -1, -1, 6, 0] },
    { kind: 0, picks: [0, 0, -2, 0, 0] }
  ]) {
    assert(!k.pin(d))
    const broken = structuredClone(before)
    broken.keeper.dreams = [d]
    assert(!isSave(broken))
  }
  for (let i = 0; i < pinLimit; i++) {
    const d = { ...firstSketch, kind: i }
    assert(k.pin(d))
    assert(!k.pin(copySketch(d)))
    assert.equal(traitCount(d), 2)
    assert(fulfilled(d, i, exemplar(d)))
  }
  const full = t.save()
  assert(isSave(full))
  assert(!k.pin({ ...firstSketch, kind: 10 }))
  full.keeper.dreams[2] = firstSketch
  assert(!isSave(full))
  assert.equal(new Set(k.dreams.map(signature)).size, pinLimit)
})

test('3–5 unrelated fish are combined in order, with the exact visible-or-carried conditions', () => {
  for (const n of [3, 4, 5]) {
    const t = Tank.classic()
    // A disjoint set of card carriers. A glow of zero is also a real trait.
    const d = { kind: 8, picks: [3, 2, 1, 3, 0].map((v, i) => (i < n ? v : -1)) }
    for (let i = 0; i < n; i++) {
      const g = exemplar({ kind: 8, picks: [0, 0, 0, 0, 1] })
      g.glow = [1, 1]
      g[genes[i]][1] = d.picks[i]
      t.arrive(8, profile(t.roster.length, 8, 1, 'Adopted', g), true)
    }
    const { route, pairs, missing } = dreamPlan(t, d)
    assert.equal(missing.length, 0)
    assert.equal(pairs.length, 0)
    assert.equal(route.order.length, n)
    assert.equal(route.carry.length, n - 2)
    assert.equal(route.chance, 0.25)
    const [a, b, c] = route.order
    for (let i = 0; i < n; i++) {
      for (let j = i + 1; j < n; j++) assert(!related(route.order[i], route.order[j], t.roster))
      if (i < n - 2) {
        assert.equal(route.carry[i].length, i + 2)
        for (const { key, choice } of route.carry[i]) {
          assert(route.order.slice(0, i + 2).some((f) => f.profile.genes[key].includes(choice)))
          assert(!route.order.slice(i + 2).some((f) => f.profile.genes[key].includes(choice)))
        }
      }
    }
    // A shared ancestor prevents the whole route, even if the first two can pair.
    c.profile.parents = [a.id, b.id]
    if (c.id < a.id || c.id < b.id) {
      const [x, y, last] = [a, b, c].sort((a, b) => a.id - b.id)
      c.profile.parents = null
      last.profile.parents = [x.id, y.id]
    }
    assert.equal(dreamPlan(t, d).route, undefined)
  }
})
test('stepping stone glow odds include replacing the showing card, retaining the hidden one and natural mutation', () => {
  const a = exemplar(firstSketch),
    b = exemplar(firstSketch)
  const rng = random(190013)
  for (const [x, y, z] of [
    [[0, 1], [4, 5], 0],
    [[0, 0], [2, 0], 0],
    [[3, 2], [1, 5], 4],
    [[6, 0], [6, 0], 6]
  ]) {
    a.glow = x
    b.glow = y
    const cards = [{ key: 'glow', choice: z }]
    let successes = 0
    const n = 35000
    for (let i = 0; i < n; i++) if (hatchGenes(a, b, rng, false).genes.glow.includes(z)) successes++
    assert(Math.abs(successes / n - carryChance(cards, a, b)) < 0.01)
  }
})
test('a full album can find a path without ever pairing close relatives', () => {
  const t = Tank.classic()
  const d = { kind: 8, picks: [4, 2, 2, -1, -1] }
  while (t.roster.length < 1000) {
    const id = t.roster.length,
      g = exemplar({ kind: 8, picks: [0, 0, 0, 0, 0] })
    g[genes[id % 3]][1] = d.picks[id % 3]
    const p = profile(id, 8, 1, 'Adopted', g)
    if (id > 26 && id < 999) p.parents = [24, 25]
    t.arrive(8, p, true)
  }
  const { route } = dreamPlan(t, d)
  assert.equal(route.order.length, 3)
  for (const f of route.order)
    for (const other of route.order) if (f !== other) assert(!related(f, other, t.roster))
})

test('the intended cross survives an egg reload and keeps its own outcome, including missed cards', () => {
  const t = Tank.classic(),
    k = t.keeper
  const goal = { kind: 0, picks: [3, 2, 1, 2, 0] }
  const carry = [
    { key: 'color', choice: 3 },
    { key: 'pattern', choice: 2 }
  ]
  const before = t.save()
  for (const plan of [
    { goal, carry: [] },
    { goal: { ...goal, kind: 2 } },
    { goal, carry: [{ key: 'glow', choice: 2 }] }
  ]) {
    assert(!k.start(t.roster[0], t.roster[1], true, 0, plan))
    assert.deepEqual(t.save(), before)
  }
  assert(k.start(t.roster[0], t.roster[1], false, 0, { goal, carry }))
  const egg = t.save()
  goal.picks[0] = 4
  assert.equal(k.egg.plan.goal.picks[0], 3)
  assert(t.restore(egg))
  t.advance(32)
  const f = t.roster[t.keeper.newborn],
    p = f.profile
  assert.deepEqual(
    resultOf(p.plan, p.genes).map((c) => c.status),
    ['Showing', 'Missing']
  )
  assert.equal(resultOf({ goal: { kind: 0, picks: [6, -1, -1, -1, -1] } }, p.genes)[0].status, 'Hidden')
  const child = t.save()
  assert(t.restore(child))
  assert.deepEqual(t.roster[f.id].profile.plan, egg.keeper.egg.plan)
  egg.keeper.egg.plan.goal.kind = 4
  assert.equal(t.restore(egg), false)
  child.residents[f.id].profile.plan.carry.push({ key: 'color', choice: 3 })
  assert.equal(t.restore(child), false)
})
