import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { random } from '../src/math.ts'
import { Tank } from '../src/tank.ts'
import { catalog, levels, goals, listing } from '../src/catalog.ts'
import {
  genes,
  hatchGenes,
  founder,
  related,
  ancestors,
  options,
  outcomes,
  validGenes,
  cleanName,
  profile,
  growingTime,
  maxResidents
} from '../src/genetics.ts'
import { isSave } from '../src/saves.ts'
import { personalSprite } from '../src/anatomy.ts'
import { adult } from '../src/keeper.ts'

test('a new keeper has options on day one, and every transaction is atomic', () => {
  const t = Tank.classic(),
    k = t.keeper
  assert.equal(k.shells, 200)
  const before = t.save()
  assert(!k.purchase('pretend'))
  assert(!k.purchase('fish4'))
  assert(!k.claim('friend'))
  assert.deepEqual(t.save(), before)
  const { adopted: f } = k.purchase('fish0')
  assert.equal(f.kind, 1)
  assert.equal(f.profile.origin, 'Adopted')
  assert(adult(f))
  assert.equal(t.fish.at(-1), f)
  assert.equal(f.profile.genes.color[0], 6)
  assert.equal(k.shells, 145)
  assert.equal(k.xp, 5)
  const old = k.shells
  assert(k.claim('adopt'))
  assert.equal(k.shells, old + 20)
  assert(!k.claim('adopt'))
  assert.equal(k.shells, old + 20)
  assert(k.purchase('hat0'))
  assert(!k.purchase('hat0'))
  assert(!k.wear(f, 1))
  assert(k.wear(f, 0))
  assert(k.wear(t.roster[3], 0))
  assert(k.wear(f, -1))
  assert.equal(k.counts.hats, 1)
  assert.equal(t.roster[3].profile.hat, 0)
  assert(k.purchase('decor2'))
  assert(!k.purchase('decor2'))
  assert(k.position(2, -1, 2))
  const stored = k.cabinet[0]
  assert(stored.u > 0 && stored.v < 1)
  assert(!k.position(2, NaN, 0))
  assert(k.purchase('charm'))
  assert.equal(k.stock.charm, 2)
  assert.equal(k.shells, 45) // includes the first 25-shell level bonus
  assert(k.purchase('decor0'))
  assert.equal(k.shells, 0)
  const exhausted = t.save()
  assert(!k.purchase('charm'))
  assert(!k.purchase('decor1'))
  assert.deepEqual(t.save(), exhausted)
  assert(isSave(t.save()))
})
test('locked listings, levels and gifts all become attainable without payments', () => {
  const t = Tank.classic(),
    k = t.keeper
  assert.equal(new Set(catalog.map((p) => p.id)).size, catalog.length)
  assert.equal(new Set(goals.map((p) => p.id)).size, goals.length)
  for (const [i, [xp, title]] of levels.entries()) {
    const prev = k.shells
    k.reward(0, xp - k.xp)
    assert.equal(k.level, i + 1)
    assert.equal(k.title, title)
    assert.equal(k.shells, prev + (i ? 25 : 0))
    assert.equal(k.progress, i === levels.length - 1 ? 1 : 0)
  }
  k.reward(5000, 0)
  for (const p of catalog) {
    if (p.id === 'scene0') {
      assert(k.has(p))
      continue
    }
    const old = k.shells
    assert.equal(listing(p.id), p)
    assert.equal(k.unavailable(p), '')
    assert(k.purchase(p.id))
    assert.equal(k.shells, old - p.price)
    assert.equal(k.has(p), p.category === 'Decor' || p.category === 'Hats' || p.category === 'Scenes')
  }
  assert.equal(t.fish.length, 30)
  assert(t.roster.length > 30)
  assert(k.cabinet.length >= 6 && k.hats.length >= 6 && k.stock.bites >= 6)
  assert(isSave(t.save()))
})
test('shells come from gentle play and active minutes. Feeding or petting rapidly cannot drain a fish', () => {
  const t = Tank.classic(),
    k = t.keeper,
    f = t.roster[0]
  assert(k.greet())
  assert(!k.greet())
  assert(t.feed())
  assert(!t.feed())
  assert(k.pat(f))
  assert(!k.pat(f))
  assert.equal(f.profile.bond, 2)
  assert(!k.treat(f, 'cocoa'))
  assert.equal(k.stock.cocoa, 1)
  assert(k.treat(f, 'bites'))
  assert.equal(k.stock.bites, 2)
  assert.equal(f.profile.bond, 6)
  assert.equal(k.shells, 210)
  t.advance(3)
  assert(t.feed())
  assert.equal(k.counts.feeds, 1)
  t.advance(57)
  assert.equal(k.minutes, 1)
  assert.equal(k.counts.minutes, 1)
  assert.equal(k.shells, 215)
  for (let i = 0; i < 11; i++) {
    t.eco.elapsed += 16
    assert(k.pat(f))
  }
  assert.equal(f.profile.bond, 20)
  assert.equal(k.counts.besties, 1)
  assert(!k.treat(f, 'bites'))
  assert(k.ready.find((g) => g.id === 'bond'))
  assert(isSave(t.save()))
})
test('the family book contains real linked grandparents, siblings and unrelated pairs', () => {
  const t = Tank.classic(),
    r = t.roster,
    k = t.keeper
  assert.equal(r[23].profile.generation, 3)
  assert.equal(ancestors(r[23], r).size, 7)
  for (const f of r) {
    const p = f.profile
    if (!p.parents) continue
    const [a, b] = p.parents.map((id) => r[id])
    assert(!related(a, b, r))
    assert(related(a, f, r))
    assert(related(f, b, r))
    assert.equal(a.kind, f.kind)
    assert.equal(b.kind, f.kind)
    for (const g of genes) {
      assert(a.profile.genes[g].includes(p.genes[g][0]))
      assert(b.profile.genes[g].includes(p.genes[g][1]))
    }
  }
  assert.equal(k.restriction(r[0], r[1]), '')
  assert.match(k.restriction(r[0], r[2]), /species/)
  assert.match(k.restriction(r[22], r[23]), /family/)
  assert.equal(k.partner(r[0]), r[1])
  for (const [a, b] of [
    [0, 0],
    [1, 2],
    [10, 12],
    [13, 9],
    [23, 20],
    [23, 18],
    [16, 22],
    [12, 13]
  ]) {
    assert(!k.start(r[a], r[b], true))
    assert.equal(k.stock.charm, 1)
  }
})
test('visible trait probabilities match the full inheritance and mutation roll', () => {
  const a = founder(0, 0),
    b = founder(1, 0)
  a.glow = [1, 2]
  b.glow = [3, 4]
  const rng = random(617841)
  assert.deepEqual(outcomes('color', a, b, false), [
    [0, 0.5],
    [3, 0.25],
    [6, 0.25]
  ])
  for (const charm of [false, true]) {
    const n = 24000
    const rolls = Object.fromEntries(genes.map((key) => [key, Array(options[key].length).fill(0)]))
    let mutations = 0,
      hidden = false
    for (let i = 0; i < n; i++) {
      const result = hatchGenes(a, b, rng, charm)
      const g = result.genes
      assert(validGenes(g))
      if (result.mutation) mutations++
      for (const key of genes) {
        const [x, y] = g[key]
        rolls[key][x]++
        if (key === 'glow' && result.mutation) {
          assert(x > 0 && !a.glow.includes(x) && !b.glow.includes(x))
          assert(a.glow.includes(y) || b.glow.includes(y))
        } else assert((a[key].includes(x) && b[key].includes(y)) || (a[key].includes(y) && b[key].includes(x)))
      }
      if (g.color[0] !== 0) hidden = true
    }
    assert(hidden)
    assert(Math.abs(mutations / n - (charm ? 1 : 0.125)) < 0.012)
    for (const key of genes) {
      const odds = outcomes(key, a, b, charm)
      assert(Math.abs(odds.reduce((total, [, p]) => total + p, 0) - 1) < 1e-9)
      for (const [id, chance] of odds) assert(Math.abs(chance - rolls[key][id] / n) < 0.018)
    }
  }
})
test('one egg survives reload with the same outcome, hatches once, grows, and can start another generation', () => {
  const t = Tank.classic(),
    k = t.keeper
  const [a, b] = t.roster
  assert(k.start(a, b, true))
  assert.equal(k.stock.charm, 0)
  assert(k.egg.mutation)
  assert(!k.start(t.fish[2], t.fish[8]))
  assert(k.cuddle())
  assert(!k.cuddle())
  t.advance(8)
  const save = t.save()
  const copy = Tank.classic()
  assert(copy.restore(JSON.parse(JSON.stringify(save))))
  assert.deepEqual(save, copy.save())
  const parentRolls = k.rolls
  t.advance(18.75)
  assert(k.egg)
  t.advance(0.5)
  copy.advance(19.25)
  assert.equal(t.roster.length, 25)
  assert.equal(k.rolls, parentRolls)
  const f = t.roster[k.newborn]
  assert.deepEqual(f.profile, copy.roster[24].profile)
  assert.deepEqual(f.profile.genes, save.keeper.egg.genes)
  assert(f.profile.genes.glow[0])
  assert.equal(f.profile.generation, 2)
  assert.equal(k.counts.mutations, 1)
  assert.equal(k.counts.found, 1)
  assert.equal(k.egg, null)
  assert.equal(k.counts.hatches, 1)
  assert.deepEqual(f.profile.parents, [0, 1])
  assert(!k.cuddle())
  assert(!adult(f))
  assert(!k.start(a, b))
  const g = k.purchase('fish1').adopted
  assert(!k.start(g, f))
  assert(k.treat(f, 'cocoa'))
  assert.equal(k.stock.cocoa, 0)
  assert.equal(k.counts.grown, 1)
  assert(!k.start(f, a))
  assert(k.start(g, f))
  assert.equal(k.rolls, 2)
  t.advance(32)
  const child = t.roster.at(-1)
  assert.equal(child.profile.generation, 3)
  assert(k.counts.generations === 3 && k.counts.hatches === 2)
  assert(related(child, b, t.roster))
  t.advance(growingTime)
  assert(adult(child))
  assert.equal(k.counts.grown, 2)
  assert(!k.start(child, a))
  assert(isSave(t.save()))
})
test('a crowded reef reserves a full album slot for the egg, with reversible lagoon swaps', () => {
  const t = Tank.classic(),
    k = t.keeper
  const [a, b] = t.roster
  k.reward(10000, 2222)
  for (let i = 0; i < 6; i++) assert(k.purchase('fish1'))
  assert.equal(k.space, 0)
  assert(k.start(a, b))
  assert.equal(k.space, 0)
  t.advance(32.2)
  const f = t.roster[30]
  assert(f && !f.swimming)
  assert(!t.move(f))
  assert(t.move(f, b))
  assert(f.swimming && !b.swimming)
  assert.deepEqual(f.profile.parents, [a.id, b.id])
  assert(t.move(a))
  assert(t.move(b))
  assert(!t.move({ ...a }))
  const copy = Tank.classic()
  assert(copy.restore(t.save()))
  assert.deepEqual(t.save(), copy.save())
  while (t.fish.length > 1) assert(t.move(t.fish[0]))
  assert(!t.move(t.fish[0]))
  assert(t.move(f) || f.swimming)
  while (t.roster.length < maxResidents - 1) t.arrive(1, profile(t.roster.length, 1, 1, 'Adopted'), true)
  t.eco.elapsed += 85
  assert(k.start(a, b))
  assert(!k.purchase('fish1'))
  k.egg.due = k.time
  k.tick()
  assert.equal(t.roster.length, maxResidents)
  assert.equal(t.fish.length, 30)
  assert(!t.roster.at(-1).swimming)
  assert(!k.start(t.roster[2], t.roster[8]))
  const snapshot = t.save()
  assert(isSave(snapshot))
  assert(JSON.stringify(snapshot).length < 1_500_000)
})
test('version 1 reefs migrate in place. Invalid data cannot replace the running reef', () => {
  const t = Tank.classic(),
    old = t.save()
  const legacy = {
    version: 1,
    nextBirth: 720,
    ecology: old.ecology,
    residents: old.residents.map((f) => [f.kind, f.energy, f.age])
  }
  legacy.residents.push([7, 0.78, 3])
  legacy.ecology.day = 31
  legacy.ecology.elapsed = 721
  legacy.ecology.prefs.minutesPerDay = 2
  legacy.ecology.colonies.push({ age: 52, growth: 0.38 })
  t.keeper.purchase('fish1')
  t.keeper.purchase('fish2')
  assert(t.restore(legacy))
  assert.equal(t.eco.day, 31)
  assert.equal(t.keeper.minutes, 12)
  assert.equal(t.keeper.counts.plants, 1)
  assert.equal(t.keeper.shells, 200)
  assert.equal(t.roster.length, 25)
  assert.equal(t.roster[24].profile.origin, 'Drifted in')
  assert.equal(t.roster[24].age, 3)
  assert(!adult(t.roster[24]))
  const k = t.keeper
  k.start(t.roster[0], t.roster[1], true)
  const ok = t.save()
  assert(isSave(ok))
  const corrupt = [
    (s) => (s.version = 4),
    (s) => (s.keeper.seed = -1),
    (s) => (s.keeper.xp = '5'),
    (s) => (s.residents[3] = null),
    (s) => (s.active = [2, 2]),
    (s) => (s.active = []),
    (s) => (s.residents[20].profile.parents = [20, 21]),
    (s) => (s.keeper.egg.parents[0] = 100),
    (s) => (s.keeper.egg.due = 1e10),
    (s) => (s.keeper.stock.bites = -1),
    (s) => (s.residents[4].profile.genes.color = [999, 0]),
    (s) => (s.residents[0].profile.name = ''),
    (s) => (s.keeper.egg.kind = 7),
    (s) => (s.keeper.cabinet = [null]),
    (s) => (s.residents[2].profile.hat = 1),
    (s) => (s.keeper.claimed = ['snack', 'snack']),
    (s) => (s.ecology.prefs.volume = Infinity),
    (s) => (s.ecology.colonies = [{}])
  ]
  for (const mutate of corrupt) {
    const broken = structuredClone(ok)
    mutate(broken)
    assert(!isSave(broken))
    assert(!t.restore(broken))
    assert.deepEqual(t.save(), ok)
  }
  for (const bad of [{}, [], false, null, 0, 'n/a', NaN, { version: 2, ecology: {} }, '{"version":1}'])
    assert(!isSave(bad))
  assert.equal(cleanName('  So    cute\n  '), 'So cute')
  assert.equal(cleanName('abcdefghijklmnopqr'), 'abcdefghijklmnop')
  assert(!k.rename(t.roster[0], '   '))
  assert(k.rename(t.roster[0], 'Hazel'))
  assert.equal(ok.residents[0].profile.name, 'Mochi')
  assert(t.restore(ok))
  assert.equal(t.roster[0].profile.name, 'Mochi')
  assert(t.keeper.cuddle())
  assert.equal(ok.keeper.egg.due, 753)
})
test('every appearance combination has a coherent pixel volume and matching blink', () => {
  for (let kind = 0; kind < 8; kind++)
    for (let c = 0; c < 8; c++)
      for (let p = 0; p < 5; p++)
        for (let tail = 0; tail < 4; tail++) {
          const g = founder(4, kind)
          g.color[0] = c
          g.pattern[0] = p
          g.tail[0] = tail
          g.glow[0] = (kind + c + p + tail) % 7
          const shape = personalSprite(kind, g)
          assert.equal(shape.depth.length, shape.normal.w * shape.normal.h)
          let volume = 0
          for (let i = 0; i < shape.depth.length; i++) {
            assert.equal(!!shape.normal.color[i], !!shape.depth[i])
            assert.equal(!!shape.closed.color[i], !!shape.depth[i])
            volume += shape.depth[i]
          }
          assert(volume > 30)
        }
})

test('scenery purchases are permanent. A preview cannot spend shells or get saved.', () => {
  const t = Tank.classic(),
    k = t.keeper
  assert(k.has(listing('scene0')))
  assert.equal(k.place, 0)
  assert(!k.travel(3))
  assert(k.purchase('scene1'))
  assert.equal(k.place, 1)
  const s = t.save()
  assert(!k.purchase('scene1'))
  k.preview = 5
  assert.equal(k.backdrop, 5)
  assert.deepEqual(t.save(), s)
  assert(isSave(s))
  assert(t.restore(s))
  assert.equal(t.keeper.backdrop, 1)
  assert(t.keeper.travel(0))
  assert(t.keeper.travel(1))
  const old = t.save()
  delete old.keeper.places
  delete old.keeper.place
  assert(t.restore(old))
  assert.equal(t.keeper.backdrop, 0)
  const bad = t.save()
  bad.keeper.place = 1
  assert(!t.restore(bad))
})

test('six guests take turns and leave one saved gift each. An invitation costs nothing.', () => {
  const t = Tank.classic(),
    k = t.keeper
  assert.equal(k.gifts.length, 0)
  assert(!k.invite(0) && !k.gift(0))
  const visit = () => {
    t.eco.elapsed = k.nextVisit
    k.tick()
    assert(k.visit)
    assert(isSave(t.save()))
  }
  visit()
  assert.equal(k.visit.id, 0)
  assert(!k.invite(0))
  const before = k.shells
  assert(k.gift(0))
  assert.equal(k.shells - before, 20)
  assert.equal(k.stock.bites, 6)
  assert(!k.gift(0))
  t.eco.setWeather('Storm')
  visit()
  assert.equal(k.visit.id, 4)
  for (let i = 2; i < 6; i++) visit()
  assert.equal(k.gifts.length, 5)
  assert.equal(k.memories.length, 6)
  for (let i = 0; i < 6; i++) visit()
  for (const m of k.memories) assert.equal(m.count, 2)
  t.eco.elapsed += 70
  k.tick()
  assert(!k.visit)
  assert(k.invite(2))
  assert(isSave(t.save()))
  const copy = Tank.classic()
  assert(copy.restore(t.save()))
  assert.equal(copy.keeper.visit.id, 2)
  assert.equal(copy.keeper.gifts.length, 5)
  for (const item of copy.keeper.gifts) assert(copy.keeper.gift(item.id))
  assert.equal(copy.keeper.gifts.length, 0)
  const broken = t.save()
  broken.keeper.memories[0].place = -2
  assert(!copy.restore(broken))
  const older = t.save()
  delete older.keeper.memories
  delete older.keeper.nextVisit
  delete older.keeper.visit
  assert(copy.restore(older))
  assert.equal(copy.keeper.memories.length, 0)
  assert(isSave(copy.save()))
})

import { favoriteDish, flavors, recipeFor, recipes } from '../src/tea.ts'
test('all six café pairings, inherited taste, recipe rewards, and old menus', () => {
  const pairs = new Set()
  for (let i = 0; i < flavors.length; i++) {
    for (let j = 0; j < flavors.length; j++) {
      const index = recipeFor([i, j])
      if (i === j) assert.equal(index, -1)
      else {
        assert(index >= 0 && recipes[index].mix.includes(i) && recipes[index].mix.includes(j))
        pairs.add(index)
        assert.equal(index, recipeFor([j, i]))
      }
    }
  }
  assert.equal(pairs.size, recipes.length)
  const tank = Tank.classic(),
    k = tank.keeper,
    f = tank.roster[0]
  const taste = favoriteDish(f.profile.genes)
  const second = (taste + 1) % recipes.length
  const old = tank.save()
  delete old.keeper.recipes
  assert(!k.serve(f, -1) && !k.serve(f, recipes.length) && !k.serve(f, NaN))
  assert.equal(k.stock.bites, 3)
  assert(k.serve(f, taste))
  assert.equal(f.profile.bond, 8)
  assert.equal(k.shells, 205)
  assert(k.serve(f, taste))
  assert.equal(k.shells, 205)
  assert(k.serve(f, second))
  assert.equal(k.shells, 220) // +5 for a new dish, +10 for best friends
  assert.equal(k.stock.bites, 0)
  assert(k.ready.some((g) => g.id === 'tea'))
  assert(!k.serve(tank.roster[1], 0))
  assert(k.purchase('bites'))
  assert(!k.serve(f, taste))
  assert.equal(k.stock.bites, 3)
  const third = (taste + 2) % recipes.length
  assert(k.serve(f, third))
  assert.equal(f.profile.bond, 20)
  const save = tank.save(),
    copy = Tank.classic()
  assert(copy.restore(save))
  assert.deepEqual(copy.keeper.recipes, [taste, second, third])
  for (const value of [[0, 0], [-1], [recipes.length], [null], 'breakfast']) {
    const updated = structuredClone(save)
    updated.keeper.recipes = value
    assert(!copy.restore(updated))
    assert.equal(copy.keeper.stock.bites, 2)
  }
  assert(copy.restore(old))
  assert.deepEqual(copy.keeper.recipes, [])
  const a = f.profile.genes,
    b = tank.roster[1].profile.genes
  const rng = random(203)
  for (let x = 0; x < 600; x++) {
    const { genes: g } = hatchGenes(a, b, rng, false)
    assert([...a.nature, ...b.nature].includes(favoriteDish(g)))
  }
})

test('star toss works for baby, adult, full-reef and portrait swimmers and settles on its own', () => {
  for (const ratio of [0.45, 1.78, 32 / 9]) {
    const t = Tank.classic(ratio),
      k = t.keeper
    k.start(t.fish[0], t.fish[1])
    t.advance(33)
    const f = t.roster[24]
    const old = t.save()
    delete old.keeper.counts.plays
    assert(Tank.classic().restore(old))
    assert(t.playWith(f))
    assert(!t.playWith(t.fish[0]))
    assert(!t.play.toss(NaN, 0))
    assert(t.play.toss(0.001, 0.1))
    assert(!t.play.toss(0.8, 0.6))
    t.advance(15)
    assert.equal(t.play.caught, 1)
    assert(t.play.toss(0.9, 0.96))
    t.advance(18)
    assert.equal(t.play.caught, 2)
    const shells = k.shells
    const xp = k.xp
    assert(t.play.toss())
    t.advance(14)
    assert.equal(t.play, null)
    assert.equal(f.profile.bond, 4)
    assert.equal(k.counts.plays, 1)
    assert(k.shells >= shells + 8)
    assert(k.xp >= xp + 6)
    assert(k.canClaim(goals.find((g) => g.id === 'stars')))
    const s = t.save()
    assert(isSave(s))
    assert(t.playWith(f))
    assert(t.move(f))
    assert(!t.playWith(f))
    assert(!t.play)
    assert(t.playWith(t.fish[0]))
    t.advance(46)
    assert(!t.play)
    assert.equal(k.counts.plays, 1)
    assert(t.restore(old))
    assert.equal(t.keeper.counts.plays, 0)
  }
})

import { inheritance, validLineage } from '../src/genetics.ts'
test('trait sources remain exact for repeated cards, and ambiguous old cards stay unknown', () => {
  const t = Tank.classic(),
    k = t.keeper
  const [a, b] = t.fish.map((f) => f.profile.genes)
  assert(k.start(t.fish[0], t.fish[1], true))
  const s = t.save(),
    e = s.keeper.egg
  assert(validLineage(e, a, b))
  const copy = Tank.classic()
  assert(copy.restore(s))
  copy.advance(34)
  const p = copy.roster[24].profile
  assert.deepEqual(p.sources, e.sources)
  for (const key of genes) {
    const ids = new Set()
    for (const side of [0, 1]) {
      const source = inheritance(p, key, side, [a, b])
      if (key === 'glow' && side === 0) assert.equal(source, 'new')
      else {
        ids.add(source.parent)
        assert.equal(p.genes[key][side], [a, b][source.parent][key][source.slot])
      }
    }
    if (key !== 'glow') assert.equal(ids.size, 2)
  }
  const older = t.save()
  delete older.keeper.egg.sources
  assert(isSave(older))
  const identical = { genes: a, mutation: false }
  assert.equal(inheritance(identical, 'color', 0, [a, a]), 'either')
  for (const sources of [[0, 1], [], [NaN, 0, 0, 0, 0], [0, 1, 2, 3, 8]]) {
    const bad = copy.save()
    bad.residents[24].profile.sources = sources
    assert(!isSave(bad))
  }
  const bad = t.save()
  bad.keeper.egg.genes.color = [7, 7]
  assert(!isSave(bad))
})
