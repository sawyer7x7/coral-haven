import { test } from 'node:test'
import { strict as a } from 'node:assert'
import { Tank } from '../src/tank.ts'
import { catalog } from '../src/catalog.ts'
import { isSave } from '../src/saves.ts'
import { growWhileAway, resumeLife } from '../src/whileaway.ts'
import { vessels, albumLimit } from '../src/journey.ts'
import { viewHeight } from '../src/math.ts'
import { starters, allFinds, growLife, rate, newLife, record } from '../src/shallows.ts'
import {
  pioneer,
  restoreHome,
  occupancy,
  residents,
  rehouse,
  buildProject,
  projectNeeds,
  completeSanctuary
} from '../src/estates.ts'

function first(i = 0, aspect = 16 / 9) {
  const t = new Tank(aspect)
  a.equal(t.establish(starters[i], i + 1, ' Minnow '), true)
  a.equal(t.establish(1, 2, 'Again'), false)
  t.advance(0.1)
  return t
}
function roundTrip(t) {
  const result = new Tank()
  const data = JSON.parse(t.serialize())
  a.ok(isSave(data), 'save file accepted')
  a.ok(result.restore(data), 'save file restored')
  a.deepEqual(result.keeper.life, t.keeper.life)
  a.deepEqual(
    result.roster.map((f) => [f.profile.name, f.kind, f.profile.parents]),
    t.roster.map((f) => [f.profile.name, f.kind, f.profile.parents])
  )
  a.deepEqual(
    result.fish.map((f) => f.id),
    t.fish.map((f) => f.id)
  )
  return result
}
function partner(t) {
  const k = t.keeper
  const p = catalog.find((p) => p.fish?.kind === t.roster[0].kind)
  a.ok(p)
  a.equal(k.locked(p), false)
  a.ok(k.purchase(p.id)?.adopted)
  return k
}
test('start with one chosen fish and no money or supplies, then earn and choose a mate', () => {
  for (const i of [0, 1, 2]) {
    let t = roundTrip(first(i))
    a.equal(t.roster.length, 1)
    a.equal(t.keeper.current, i + 1)
    a.deepEqual(t.keeper.life.addresses, [0])
    a.equal(t.roster[0].kind, starters[i])
    a.equal(t.roster[0].profile.name, 'Minnow')
    a.equal(t.keeper.shells, 0)
    a.equal(t.keeper.xp, 0)
    a.deepEqual(t.keeper.stock, { bites: 0, charm: 0, cocoa: 0 })
    a.equal(t.keeper.start(t.roster[0], t.roster[0]), false)
    t.feed()
    t.keeper.greet()
    t.keeper.pat(t.roster[0])
    t.advance(0.2)
    a.equal(t.keeper.shells, 10)
    a.equal(t.keeper.purchase(catalog.find((p) => p.fish?.kind === t.roster[0].kind).id), null)
    growWhileAway(t, 3600)
    a.equal(t.keeper.ready.length, 0)
    a.equal(t.keeper.openTank(1, true), false)
    const k = partner(t)
    a.ok(k.tendNest(0, 1))
    a.equal(k.tendNest(0, 1), false)
    a.equal(k.occupied, 3)
    t = roundTrip(t)
    const gene = { ...t.keeper.egg.genes }
    const reserve = t.keeper.shells
    a.equal(t.keeper.openTank(1, true), false)
    a.equal(t.keeper.shells, reserve)
    a.ok(growWhileAway(t, 1200))
    t = roundTrip(t)
    a.equal(t.roster.length, 3)
    a.deepEqual(t.roster[2].profile.genes, gene)
    a.equal(t.roster[2].profile.generation, 2)
    a.deepEqual(t.keeper.life.log.hatched, [2])
    a.equal(t.keeper.journey.homes.length, 1)
    a.equal(t.keeper.life.project.length, 0)
    a.equal(t.keeper.openTank(1, true, 2), false)
    a.ok(buildProject(t, 0))
    growWhileAway(t, 4 * 3600)
    a.equal(t.keeper.openTank(1, true, 2), true)
    a.deepEqual(t.keeper.life.addresses, [0, 0, 1])
    a.deepEqual(
      t.fish.map((f) => f.id),
      [2]
    )
    roundTrip(t)
  }
})
test('each exploratory swim reaches its patch in real space, and records one lasting bonus', () => {
  for (const aspect of [0.55, 1.77, 3.56]) {
    const t = first(0, aspect),
      k = t.keeper
    a.ok(!t.investigate(t.fish[0], 3))
    for (const n of [0, 2, 1, 1]) {
      const before = k.shells,
        finds = allFinds(k.life).length,
        level = k.level
      const done = k.localLife.friend[n] === 0
      a.ok(t.investigate(t.fish[0], n))
      for (let j = 0; t.guide && j < 1380; j++) {
        t.advance(1 / 30)
        const f = t.fish[0]
        a.ok(f.y / viewHeight(f.z) <= 0.254)
      }
      a.equal(t.guide, null)
      a.equal(k.localLife.friend[n], 0)
      a.equal(rate(k.localLife, n), n === 0 ? 3 : 1.5)
      if (done && k.time < 60)
        a.equal(k.shells, before + 4 * (allFinds(k.life).length - finds) + 5 * (k.level - level))
    }
    a.equal(rate(k.localLife, 3), 1.5)
    a.deepEqual(roundTrip(t).keeper.localLife.friend, [0, 0, 0])
  }
})
test('habitat clocks are independent of how often the tab is updated', () => {
  const l = newLife(3, 4, true)
  l.places[0].focus = 2
  l.places[2].friend[0] = 0
  const s = structuredClone(l)
  const a1 = [],
    a2 = []
  growLife(l, 0, 20111.7, (id) => a1.push(id))
  for (let j = 0; j < 201117; j++) growLife(s, 0, 0.1, (id) => a2.push(id))
  a.deepEqual(a1.sort(), a2.sort())
  a.deepEqual(allFinds(l), allFinds(s))
  for (let i = 0; i < 3; i++)
    for (let n = 0; n < 4; n++) {
      a.ok(Math.abs(l.places[i].age[n] - s.places[i].age[n]) < 0.0001)
      a.deepEqual(record(l.places[i], i, n, 3301), record(s.places[i], i, n, 3301))
    }
})
test('time away never buys anything, charges twice for the same gap or punishes a break', () => {
  const t = first(),
    k = t.keeper,
    l = k.life
  const ms = 1700000000000
  a.equal(resumeLife(t, ms), false)
  a.ok(resumeLife(t, ms + 8 * 3600000))
  const earnings = k.shells
  a.ok(earnings >= 8 * 15 * k.perMinute)
  a.equal(k.counts.purchases, 0)
  a.equal(k.tier, 0)
  a.equal(t.roster.length, 1)
  a.equal(k.life.log.duration, 8 * 3600)
  a.equal(allFinds(l).length, 4)
  a.ok(t.fish[0].energy > 0.26)
  a.equal(resumeLife(t, ms + 8 * 3600000), false)
  a.equal(resumeLife(t, ms - 20), false)
  a.equal(k.shells, earnings)
  l.away = false
  a.equal(resumeLife(t, ms + 9 * 3600000), false)
  a.equal(k.shells, earnings)
  l.away = true
  a.equal(resumeLife(t, ms + 9 * 3600000), false)
  a.ok(resumeLife(t, ms + 9 * 3600000 + 240000))
  a.equal(k.shells, earnings + k.perMinute)
  roundTrip(t)
})
test('stopping a recurring nest preserves the current egg and never spends supplies', () => {
  const t = first()
  growWhileAway(t, 3600)
  const k = partner(t)
  const supplies = { ...k.stock }
  a.ok(k.tendNest(0, 1))
  a.ok(k.stopNest())
  a.ok(k.egg)
  a.equal(k.life.nest, null)
  growWhileAway(t, 2400)
  a.equal(t.roster.length, 3)
  a.ok(buildProject(t, 0))
  growWhileAway(t, 4 * 3600)
  a.equal(pioneer(t), 2, 'the proposed founder preserves the pair in their first home')
  a.ok(k.openTank(1, true, 0)) // Move an adult to separate the pair.
  growWhileAway(t, 80_000)
  a.equal(t.roster.length, 3)
  for (const key of Object.keys(supplies)) a.ok(k.stock[key] >= supplies[key])
  roundTrip(t)
})
test('move residents among working tanks without ever leaving a room empty', () => {
  let t = first()
  growWhileAway(t, 3600)
  partner(t)
  a.ok(t.keeper.tendNest(0, 1))
  growWhileAway(t, 1100)
  a.ok(buildProject(t, 0))
  growWhileAway(t, 4 * 3600)
  a.ok(t.keeper.openTank(1, true, 2))
  t = roundTrip(t)
  const l = t.keeper.life
  a.equal(occupancy(l, 1), 1)
  a.equal(pioneer(t, 2), -1)
  a.equal(rehouse(t, 2, 1, 0), false)
  a.equal(rehouse(t, 1, 0, 1), true)
  a.deepEqual(residents(l, 1), [1, 2])
  a.equal(rehouse(t, 1, 0, 1), false)
  a.equal(rehouse(t, 0, 0, 1), false)
  a.equal(rehouse(t, 1, 1, 3), false)
  a.equal(rehouse(t, 2, 1, 0), true)
  a.ok(restoreHome(t, 1))
  a.deepEqual(
    t.fish.map((f) => f.id),
    [1]
  )
  a.ok(t.keeper.openTank(0))
  a.deepEqual(
    t.fish.map((f) => f.id),
    [0, 2]
  )
  a.equal(albumLimit(t.keeper.journey, true), 11)
  roundTrip(t)
})

test('six productive tanks and a full sanctuary can be built from the first adult and a mate', () => {
  let t = first()
  for (let i = 0; i < 3; i++) a.ok(t.keeper.plant())
  t.advance(0.5)
  growWhileAway(t, 3600)
  partner(t)
  a.ok(t.keeper.tendNest(0, 1))
  for (let id = 0; id < vessels.length; id++) {
    const k = t.keeper
    a.equal(k.journey.current, id)
    a.equal(k.tier, id)
    if (id > 0)
      a.deepEqual(
        t.fish.map((f) => f.id),
        [0, 1]
      )
    a.equal(k.life.places.length, id + 1)
    growWhileAway(t, (id < 2 ? 24 : 120) * 3600)
    a.equal(k.egg, null)
    a.equal(t.roster.length, k.familyLimit)
    a.equal(k.life.places.length, id + 1)
    a.equal(allFinds(k.life).length, 4 * (id + 1))
    const req = projectNeeds(t, id)
    a.ok(req.ready)
    const amount = k.garden.pearls
    a.ok(buildProject(t, id))
    a.equal(k.garden.pearls, amount - req.pearls)
    a.ok(!buildProject(t, id))
    a.equal(k.life.project.length, id + 1)
    if (id + 1 < vessels.length) {
      a.ok(k.canUpgrade)
      // Move the designated parents together as their school grows.
      a.equal(k.openTank(id + 1, true, 0), true)
      a.equal(k.openTank(id + 1, true, -1), false)
      a.ok(rehouse(t, 1, id, id + 1))
    }
    t = roundTrip(t)
  }
  const k = t.keeper,
    l = k.life
  a.equal(k.albumSize, 1000)
  a.ok(k.aurora)
  a.equal(t.roster.length, 30)
  a.ok(!completeSanctuary(l))
  a.ok(k.stopNest())
  for (let id = 0; id < 6; id++) {
    while (occupancy(l, id) < id + 2) {
      const source = l.places.findIndex((_, j) => occupancy(l, j) > j + 2)
      a.ok(source >= 0)
      a.ok(rehouse(t, residents(l, source)[0], source, id))
    }
  }
  a.ok(completeSanctuary(l))
  for (let id = 0; id < 6; id++) {
    a.ok(k.openTank(id))
    a.deepEqual(
      t.fish.map((f) => f.id),
      residents(l, id)
    )
    roundTrip(t)
  }
})
test('an old two-founder save migrates and an invalid new save never replaces it', () => {
  const t = new Tank()
  const previous = t.save()
  delete previous.keeper.life
  a.ok(t.restore(previous))
  a.equal(t.keeper.life.single, false)
  a.equal(t.roster.length, 2)
  a.equal(t.keeper.life.natural, true)
  for (const mutate of [
    (l) => (l.single = true),
    (l) => l.addresses.push(0),
    (l) => (l.addresses[1] = 6),
    (l) => (l.nest = { a: 0, b: 0, next: 0 }),
    (l) => (l.nest = { a: 0, b: 1, next: 5010000000 }),
    (l) => (l.project = [0, 0]),
    (l) => (l.project = [7]),
    (l) => (l.places[0].friend[0] = 7),
    (l) => (l.places[0].age[3] = 0.08),
    (l) => (l.places[0].age[0] = -1),
    (l) => (l.places[0].pin = 3),
    (l) => (l.places[0].focus = 5),
    (l) => (l.log = {}),
    (l) => (l.last = 1e99),
    (l) => (l.paid = 60)
  ]) {
    const d = t.save()
    mutate(d.keeper.life)
    a.equal(isSave(d), false, String(mutate))
    a.equal(t.restore(d), false)
    a.equal(t.roster.length, 2)
    a.deepEqual(t.keeper.life.addresses, [0, 0])
  }
})
test('a fresh clock, year-long absence, feeding after a break and live play share valid time', () => {
  const t = first()
  a.equal(growWhileAway(t, NaN), false)
  a.ok(t.keeper.plant())
  a.ok(growWhileAway(t, 365.25 * 86400))
  a.ok(t.keeper.garden.pearls > 0)
  a.equal(t.roster.length, 1)
  t.feed()
  t.advance(15)
  a.ok(t.eaten > 0)
  roundTrip(t)
})

test('a chosen pair nests in its own tank and waits for room, even while the keeper is visiting elsewhere', () => {
  let t = first()
  growWhileAway(t, 3600)
  const k = partner(t)
  a.ok(k.tendNest(0, 1))
  growWhileAway(t, 3600)
  a.ok(buildProject(t, 0))
  growWhileAway(t, 4 * 3600)
  a.ok(k.openTank(1, true, 2))
  growWhileAway(t, 3 * 3600)
  // Both parents stayed in Pebble Pool. Two more hatched there.
  a.deepEqual(k.life.addresses, [0, 0, 1, 0, 0])
  a.deepEqual(
    t.fish.map((f) => f.id),
    [2]
  )
  a.deepEqual(k.journey.homes[0].members, [0, 1, 3, 4])
  a.ok(k.stopNest())
  a.equal(k.start(t.roster[0], t.roster[1]), false)
  a.ok(rehouse(t, 4, 0, 1))
  a.ok(k.start(t.roster[0], t.roster[1]))
  t = roundTrip(t)
  a.equal(rehouse(t, 4, 1, 0), false, 'the last spot belongs to the egg')
  a.ok(rehouse(t, 0, 0, 1))
  growWhileAway(t, 600)
  a.deepEqual(t.keeper.life.addresses, [1, 0, 1, 0, 1, 0])
  a.deepEqual(
    t.fish.map((f) => f.id),
    [0, 2, 4]
  )
  a.deepEqual(t.roster[5].profile.parents, [0, 1])
  roundTrip(t)
})
test('full tanks keep their residents, excess fish join the reserve and can return home', async () => {
  const { sanctuary } = await import('./sanctuary.mjs')
  const t = new Tank()
  a.ok(t.restore(sanctuary().at(-1)))
  const k = t.keeper,
    l = k.life
  const spaces = vessels.reduce((sum, v) => sum + v.capacity, 0)
  while (t.roster.length < spaces) a.ok(k.purchase('fish1'))
  vessels.forEach((v, i) => a.equal(occupancy(l, i), v.capacity))
  const f = k.purchase('fish1').adopted
  a.equal(l.addresses[f.id], 6)
  a.equal(f.swimming, false)
  a.equal(rehouse(t, f.id, 6, 1), false)
  a.ok(rehouse(t, 0, 0, 6))
  a.ok(rehouse(t, f.id, 6, 0))
  a.deepEqual(residents(l, 6), [0])
  a.ok(k.openTank(0))
  a.ok(f.swimming)
  const data = roundTrip(t).save()
  data.keeper.life.addresses[0] = 0
  a.equal(isSave(data), false, 'cannot overfill any tank in a save')
})

test('dedicate all six exhibits by curating families, visible traits, a wished glow and a direct lineage', async () => {
  const { showcase } = await import('./showcase.mjs')
  const chapters = showcase()
  const t = new Tank()
  a.ok(t.restore(chapters.at(-1)))
  const k = t.keeper,
    l = k.life
  a.ok(k.openTank(0))
  a.equal(k.perMinute, 12)
  a.equal(k.keeperXp, 5)
  a.equal(k.pearlSpeed, 0.21 * 1.75 * 1.75)
  a.equal(l.places[0].exhibit.founders[1], 0)
  a.equal(l.addresses[0], 5)
  for (const bad of [
    { shown: true, founders: [0, 0] },
    { shown: true, founders: [0, 5] },
    { shown: 2, founders: [0, 2] },
    null
  ]) {
    const save = t.save()
    save.keeper.life.places[0].exhibit = bad
    a.equal(isSave(save), false)
  }
  roundTrip(t)
})

test('an exchange works between full tanks, rejects stale choices and keeps 1,000 fish and family links', async () => {
  const { fillLake } = await import('./full-lake.mjs')
  const t = fillLake()
  const k = t.keeper,
    l = k.life
  a.equal(k.full, true)
  a.equal(k.purchase('fish1'), null)
  const count = k.shells
  const a0 = l.addresses.indexOf(0)
  const a1 = l.addresses.indexOf(1)
  const genes = JSON.stringify(t.roster.map((f) => [f.profile.genes, f.profile.parents, f.profile.name]))
  const status = l.addresses.slice()
  a.equal(rehouse(t, a0, 0, 1), false)
  a.equal(rehouse(t, a0, 0, 0, a0), false)
  a.equal(rehouse(t, a0, 0, 1, l.addresses.lastIndexOf(0)), false)
  a.equal(rehouse(t, a0, 0, 1, t.roster.length), false)
  a.deepEqual(l.addresses, status)
  a.ok(rehouse(t, a0, 0, 1, a1))
  a.equal(rehouse(t, a0, 0, 1, a1), false)
  a.equal(l.addresses[a0], 1)
  a.equal(l.addresses[a1], 0)
  a.ok(t.roster[a1].swimming && !t.roster[a0].swimming)
  a.ok(rehouse(t, 999, 6, 0, a1))
  a.ok(t.roster[999].swimming)
  a.equal(l.addresses[a1], 6)
  a.equal(k.shells, count)
  a.equal(JSON.stringify(t.roster.map((f) => [f.profile.genes, f.profile.parents, f.profile.name])), genes)
  a.deepEqual(
    t.fish.map((f) => f.id),
    residents(l, 0)
  )
  const other = roundTrip(t)
  a.deepEqual(other.keeper.life.addresses, l.addresses)
  for (let id = 1; id < 6; id++) {
    a.ok(other.keeper.openTank(id))
    a.deepEqual(
      other.fish.map((f) => f.id),
      residents(l, id)
    )
  }
})
test('a lone founder may trade homes while keeping both pools occupied', async () => {
  const { sanctuary } = await import('./sanctuary.mjs')
  const t = new Tank()
  a.ok(t.restore(sanctuary()[0]))
  const k = t.keeper,
    l = k.life
  a.ok(k.openTank(1, true, 2))
  a.equal(occupancy(l, 1), 1)
  a.equal(rehouse(t, 2, 1, 0), false)
  a.ok(rehouse(t, 2, 1, 0, 1))
  a.equal(occupancy(l, 1), 1)
  a.equal(l.addresses[1], 1)
  a.equal(l.addresses[2], 0)
  roundTrip(t)
})
