import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { Tank } from '../src/tank.ts'
import { catalog, listing, levels } from '../src/catalog.ts'
import { species, pondKind, extraKind, aisleOf } from '../src/species.ts'
import { hire } from '../src/helpers.ts'
import { isSave } from '../src/saves.ts'
import { viewHeight } from '../src/math.ts'
import { bornSong, validSong } from '../src/lullaby.ts'
import willow from '../assets/pond.json' with { type: 'json' }
import lantern from '../assets/lantern.json' with { type: 'json' }

test('all five pond friends have a route through early care as well as a keeper level', () => {
  const t = Tank.classic(),
    k = t.keeper
  const deals = catalog.filter((p) => p.fish && pondKind(p.fish.kind))
  assert.equal(deals.length, 5)
  for (const [i, d] of deals.entries()) {
    const start = k.shells
    assert.equal(d.level, i + 11)
    assert.equal(aisleOf(d.fish.kind), 'pond')
    assert.equal(k.purchase(d.id), null)
    assert.equal(start, k.shells)
    assert.equal(k.early(d).n, 0)
    const v = Tank.classic().keeper
    v.reward(0, levels[d.level - 1][0])
    assert(v.purchase(d.id))
  }
  assert(k.plant())
  assert(k.tend(0))
  for (let i = 1; i < 3; i++) {
    assert(k.plant())
    assert(k.tend(i))
  }
  k.gather()
  assert(!k.locked(deals[0]))
  assert(hire(t, 0))
  assert(!k.locked(deals[1]))
  assert(k.serve(t.fish[0], 0) && k.serve(t.fish[1], 0))
  assert(k.locked(deals[2]))
  assert(k.serve(t.fish[2], 1))
  assert(!k.locked(deals[2]))
  for (const [a, b] of [
    [0, 1],
    [2, 8]
  ]) {
    assert(k.start(t.fish[a], t.fish[b]))
    k.egg.due = k.time
    k.tick()
  }
  assert(!k.locked(deals[3]))
  for (const i of [0, 1, 2, 3]) k.observeHabit(t.fish[i], false)
  assert(k.locked(deals[4]))
  for (const i of [0, 1, 2]) k.observeHabit(t.fish[i], true)
  assert(k.locked(deals[4]))
  k.observeHabit(t.fish[3], true)
  assert(!k.locked(deals[4]))
  assert(k.level < 5)
  const copy = Tank.classic()
  assert(copy.restore(t.save()))
  for (const d of deals) assert(!copy.keeper.locked(d))
})

test('pond purchases and parents have their own collection and cannot inflate Offshore', () => {
  const t = Tank.classic(),
    k = t.keeper
  k.reward(5000, 6600)
  const friends = []
  for (let j = 0; j < 5; j++) {
    const a = k.purchase('fish' + (j + 15)).adopted
    assert(pondKind(a.kind) && !extraKind(a.kind))
    assert(validSong(bornSong(a.kind, a.profile.genes)))
    const b = k.purchase('fish' + (j + 15), { key: 'color', choice: 3 }).adopted
    assert.equal(b.profile.genes.color[1], 3)
    assert(k.start(a, b))
    k.egg.due = k.time
    k.tick()
    assert.equal(k.counts.pond, j + 1)
    assert.equal(k.counts.offshore, 0)
    const child = t.roster.at(-1)
    assert.deepEqual(child.profile.parents, [a.id, b.id])
    assert.equal(child.kind, 14 + j)
    friends.push(child)
  }
  assert(k.claim('lilypads'))
  assert(k.claim('pondlife'))
  assert(!k.claim('voyage'))
  assert(k.purchase('fish9'))
  assert.equal(k.counts.offshore, 1)
  const copy = Tank.classic()
  assert(copy.restore(t.save()))
  assert(!copy.keeper.claim('pondlife'))
  assert.equal(copy.keeper.counts.pond, 5)
  const invalid = copy.save()
  invalid.keeper.counts.pond = 4
  assert(!isSave(invalid))
  delete invalid.keeper.counts.pond
  assert(!isSave(invalid))
  const legacy = structuredClone(lantern)
  delete legacy.keeper.counts.pond
  assert(copy.restore(legacy))
  assert.equal(copy.keeper.counts.pond, 0)
  assert.equal(copy.keeper.counts.offshore, 5)
  assert.equal(copy.keeper.early(listing('fish15')).target, 1)
})

test('Willow Pond starts with nine visible swimmers, three hatches and full family records', () => {
  assert(isSave(willow))
  assert.equal(willow.keeper.counts.pond, 5)
  assert.equal(willow.keeper.counts.dreamers, 3)
  for (const ratio of [16 / 9, 16 / 10, 0.47, 1, 3.55]) {
    const t = Tank.classic(ratio)
    assert(t.restore(willow))
    assert.equal(t.fish.length, 9)
    assert.equal(new Set(t.fish.map((f) => f.kind)).size, 5)
    const children = t.fish.filter((f) => f.profile.parents)
    assert.equal(children.length, 3)
    const bloom = t.fish.find((f) => f.profile.name === 'Blossom')
    assert.equal(bloom.profile.generation, 3)
    assert.equal(bloom.profile.genes.pattern[0], 2)
    assert(bloom.profile.parents.every((i) => t.roster[i]?.kind === bloom.kind))
    for (const f of t.fish) {
      const h = viewHeight(f.z),
        u = 0.5 + f.x / (h * ratio),
        v = 0.5 - f.y / h
      assert(pondKind(f.kind))
      assert(u > 0 && u < 1 && v > 0.17 && v < 0.73)
      assert(u > (0.3 * f.length) / (h * ratio) && u < 1 - (0.3 * f.length) / (h * ratio))
      for (const b of t.fish) {
        if (b.id <= f.id) continue
        const hb = viewHeight(b.z)
        const d = Math.hypot(f.x / h - b.x / hb, 1.38 * (f.y / h - b.y / hb))
        assert(d > 0.49 * (f.length / h + b.length / hb), [ratio, f.profile.name, b.profile.name, d].join(' '))
      }
    }
  }
})

test('each pond swimmer has a distinct pace and behavior and can be called for food', () => {
  const t = Tank.classic(),
    k = t.keeper
  k.reward(1000, 6600)
  const friends = Array.from({ length: 5 }, (_, i) => k.purchase('fish' + (15 + i)).adopted)
  assert(t.showSchool({ members: friends.map((f) => f.id), place: 0 }))
  const seen = friends.map(() => new Set())
  for (let frame = 0; frame < 42 * 30; frame++) {
    t.advance(1 / 30)
    for (const [i, f] of friends.entries()) {
      seen[i].add(f.behaviour)
      assert([f.x, f.y, f.z, f.yaw, f.pitch, f.phase].every(Number.isFinite))
    }
  }
  for (const [i, what] of ['Skimming', 'Sifting', 'Waltzing', 'Fanning fins', 'Paddling'].entries()) {
    assert(seen[i].has(what), species[14 + i].name + ': ' + [...seen[i]].join('/'))
  }
  t.feed()
  t.advance(18)
  assert(t.eaten >= 3)
  assert(isSave(t.save()))
})
