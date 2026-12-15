import { test } from 'node:test'
import assert from 'node:assert/strict'
import { ancestry, mapView, highlight, cardW, cardH } from '../src/pedigree.ts'
import { Tank } from '../src/tank.ts'
import { random } from '../src/math.ts'
import { genes } from '../src/genetics.ts'
import { traceCard } from '../src/kin.ts'

const founder = () => ({ profile: { parents: null } })
const child = (a, b) => ({ profile: { parents: [a, b] } })
function check(plot) {
  const { w, h, nodes, order, count } = plot
  assert.equal(new Set(order).size, nodes.length)
  assert.equal(order[0], 0)
  assert.equal(count, new Set(nodes.map((n) => n.fish)).size)
  for (const { x, y, parents } of nodes) {
    assert(x - cardW * 0.5 > 0 && x + cardW * 0.5 < w && y - cardH * 0.5 > 0 && y + cardH * 0.5 < h)
    if (parents.length) {
      const [a, b] = parents.map((i) => nodes[i])
      assert(a.x < x && x < b.x && a.y === b.y && b.y < y)
      assert.equal((a.x + b.x) / 2, x)
    }
  }
  for (let i = 1; i < order.length; i++) {
    const a = nodes[order[i - 1]],
      b = nodes[order[i]]
    assert(a.depth <= b.depth)
    if (a.depth === b.depth) assert(b.x - a.x >= cardW + 19)
  }
}

test('each visible or hidden path on a three-generation map uses only its verified sources', () => {
  const t = Tank.classic(),
    id = 23
  const plot = ancestry(t.roster, id)
  check(plot)
  assert.equal(plot.count, 7)
  assert.equal(plot.layers, 3)
  assert.equal(highlight(t.roster, id, mapView()).route.size, 0)
  for (const gene of genes)
    for (const side of [0, 1]) {
      const { route } = highlight(t.roster, id, { ...mapView(), gene, side })
      const traced = traceCard(t.roster, id, gene, side)
      assert.deepEqual(
        Array.from(route),
        traced.path.map((e) => [e.fish, e.side])
      )
      for (const [f, s] of route)
        assert.equal(t.roster[f].profile.genes[gene][s], t.roster[id].profile.genes[gene][side])
    }
})

test('uneven branches are centred and separate at every depth', () => {
  const rng = random(9808)
  for (let pass = 0; pass < 15; pass++) {
    const all = Array.from({ length: 480 }, founder),
      ids = all.map((_, i) => i)
    while (ids.length > 1) {
      const a = ids.splice(Math.floor(rng() * ids.length), 1)[0]
      const b = ids.splice(Math.floor(rng() * ids.length), 1)[0]
      ids.push(all.push(child(a, b)) - 1)
    }
    const plan = ancestry(all, ids[0])
    assert.equal(plan.count, 959)
    assert.equal(plan.nodes.length, 959)
    check(plan)
  }
})

test('large pedigrees use compact spacing and legacy repeated branches expand only once', () => {
  const tall = [founder()]
  for (let i = 1; i < 999; i += 2) tall.push(founder(), child(i - 1, i))
  const a = ancestry(tall, 998)
  check(a)
  assert.equal(a.layers, 500)
  assert.equal(a.count, 999)
  const legacy = [founder(), founder()]
  for (let i = 2; i < 1000; i++) legacy.push(child(i - 1, i - 2))
  const b = ancestry(legacy, 999)
  check(b)
  assert.equal(b.count, 1000)
  assert(b.nodes.length < 2000)
  assert.equal(b.nodes.filter((n) => n.repeated).length, 997)
})
