import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { Tank } from '../src/tank.ts'
import { linkIndex, kinName, lineBetween, sharedParents, traceCard, passedOn } from '../src/kin.ts'
import { maxResidents, profile, hatchGenes, recordParents, genes, related } from '../src/genetics.ts'
import { random } from '../src/math.ts'
import { isSave } from '../src/saves.ts'

function album() {
  const t = Tank.classic(),
    all = t.roster
  const add = () => t.arrive(0, profile(all.length, 0, 1, 'Adopted'), true)
  const child = (x, y, rng = () => 0.12, charm = false) => {
    assert(!related(x, y, all))
    const { genes, sources, mutation } = hatchGenes(x.profile.genes, y.profile.genes, rng, charm)
    const p = profile(all.length, x.kind, 1, 'Hatched', genes)
    p.sources = sources
    recordParents(p, x, y, mutation)
    return t.arrive(x.kind, p, true)
  }
  return { t, all, add, child }
}
const tag = (all, a, b) => kinName(a, b, linkIndex(all, a.id)[b.id])
test('links distinguish full and half siblings, cousins, removed cousins and both directions of direct descent', () => {
  const { all, add, child } = album()
  const [a, b] = all
  const c = child(a, b),
    d = child(a, b),
    half = child(a, add())
  const e = child(c, add()),
    f = child(d, add())
  const g = child(e, add()),
    h = child(f, add())
  assert.equal(tag(all, a, b), 'Unrelated')
  assert.equal(tag(all, c, d), 'Sibling')
  assert.equal(tag(all, c, half), 'Half sibling')
  assert.deepEqual(sharedParents(c, half), [a.id])
  assert.equal(tag(all, c, f), 'Sibling’s child')
  assert.equal(tag(all, f, c), 'Parent’s sibling')
  assert.equal(tag(all, a, h), 'Great-grandchild')
  assert.equal(tag(all, h, a), 'Great-grandparent')
  assert.equal(tag(all, f, a), 'Grandparent')
  assert.equal(tag(all, d, f), 'Child')
  assert.equal(tag(all, f, e), 'First cousin')
  assert.equal(tag(all, f, g), 'First cousin · 1 removed')
  assert.equal(tag(all, g, h), 'Second cousin')
  const branches = linkIndex(all, g.id)
  assert.deepEqual(
    lineBetween(branches, h.id),
    [g, e, c, a, d, f, h].map((x) => x.id)
  )
  assert.deepEqual(
    lineBetween(branches, d.id),
    [g, e, c, a, d].map((x) => x.id)
  )
  assert.deepEqual(lineBetween(branches, e.id), [g.id, e.id])
  assert.deepEqual(
    lineBetween(branches, half.id),
    [g, e, c, a, half].map((x) => x.id)
  )
})

test('every recorded connection agrees with the nursery and follows real parent links', () => {
  const { all, t, add, child } = album(),
    rng = random(97133)
  const pool = [all[0], all[1], ...Array.from({ length: 18 }, add)]
  for (let i = 0; i < 175; i++) {
    const a = pool[Math.floor(rng() * pool.length)]
    const free = pool.filter((f) => !related(f, a, all))
    const b = free.length ? free[Math.floor(rng() * free.length)] : add()
    pool.push(child(a, b, rng))
  }
  assert(isSave(t.save()))
  for (const a of all) {
    const links = linkIndex(all, a.id)
    for (const b of all) {
      const r = links[b.id]
      assert.equal(!!r, related(a, b, all))
      const line = lineBetween(links, b.id)
      if (r) {
        assert.equal(line.length, r.up + r.down + 1)
        assert.equal(line[0], a.id)
        assert.equal(line[r.up], r.join)
        assert.equal(line.at(-1), b.id)
        for (let i = 1; i < line.length; i++) {
          const ids = i <= r.up ? [line[i - 1], line[i]] : [line[i], line[i - 1]]
          assert(all[ids[0]].profile.parents.includes(ids[1]))
        }
      } else assert(!line.length)
    }
  }
})

test('a mutation starts its own path and the exact inherited copies stay distinct', () => {
  const { all, t, add, child } = album()
  const [a, b] = all
  const first = child(a, b, () => 0.14, true)
  const seed = () => 0.37
  const same = child(first, add(), seed)
  const hidden = child(add(), same, seed)
  const last = child(hidden, add(), () => 0.7)
  assert.equal(traceCard(all, first.id, 'glow', 0).origin, 'mutation')
  assert.equal(passedOn(all, a.id, 'glow', 0).length, 0)
  assert.equal(same.profile.genes.glow[0], first.profile.genes.glow[0])
  assert.equal(hidden.profile.genes.glow[1], same.profile.genes.glow[0])
  assert.equal(last.profile.genes.glow[1], hidden.profile.genes.glow[1])
  const path = traceCard(all, last.id, 'glow', 1)
  assert.equal(path.origin, 'mutation')
  assert.deepEqual(path.path, [
    { fish: last.id, side: 1 },
    { fish: hidden.id, side: 1 },
    { fish: same.id, side: 0 },
    { fish: first.id, side: 0 }
  ])
  assert.deepEqual(passedOn(all, first.id, 'glow', 0), path.path.slice(0, -1).reverse())
  assert.deepEqual(passedOn(all, first.id, 'glow', 1), [])
  assert(isSave(t.save()))
  const copy = Tank.classic()
  assert(copy.restore(t.save()))
  assert.deepEqual(traceCard(copy.roster, last.id, 'glow', 1), path)
  const focus = 20
  assert.deepEqual(all[focus].profile.genes.color, [0, 0])
  assert.equal(passedOn(all, focus, 'color', 0).length, 2)
  assert.equal(passedOn(all, focus, 'color', 1).length, 0)
})

test('ambiguous cards in earlier albums never become invented family history', () => {
  const { all, t } = album()
  delete all[23].profile.sources
  const a = traceCard(all, 23, 'glow', 0)
  assert.equal(a.path.length, 1)
  assert.equal(a.origin, 'either')
  assert(!passedOn(all, 20, 'glow', 0).some((r) => r.fish === 23))
  const b = traceCard(all, 23, 'color', 0)
  assert.equal(b.origin, 'unclear')
  assert.equal(b.unclear, 20)
  assert(isSave(t.save()))
})
test('a deep family works at full album size with neither recursion nor truncation', () => {
  const { t, all, add, child } = album()
  const start = all[0]
  let prev = start
  const next = () => 0.23
  while (all.length + 1 < maxResidents) prev = child(prev, add(), next)
  assert.equal(all.length, maxResidents)
  const index = linkIndex(all, start.id)
  assert.equal(lineBetween(index, prev.id).length, prev.profile.generation)
  for (const key of genes) {
    const trace = traceCard(all, prev.id, key, 0)
    assert.equal(trace.path.length, prev.profile.generation)
    assert.equal(trace.path.at(-1).fish, start.id)
    assert.equal(passedOn(all, start.id, key, 0).length, prev.profile.generation - 1)
  }
  const snapshot = t.save()
  assert(isSave(snapshot))
  assert(t.restore(snapshot))
})
