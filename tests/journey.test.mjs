import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { Tank } from '../src/tank.ts'
import { isSave } from '../src/saves.ts'
import { equipment, vessels, unlocked, lastTank, albumLimit } from '../src/journey.ts'
import { maxResidents, maxSwimmers } from '../src/genetics.ts'
import { arrivals } from '../src/species.ts'
import { goals, levels } from '../src/catalog.ts'
import { ShelfWriter, decodeReef } from '../src/storage.ts'
import willow from '../assets/pond.json' with { type: 'json' }
import lantern from '../assets/lantern.json' with { type: 'json' }

function reload(t) {
  const state = t.save(),
    copy = new Tank()
  assert(isSave(state))
  assert(copy.restore(decodeReef(t.serialize(new ShelfWriter()))))
  assert.deepEqual(copy.save(), state)
  return copy
}

function claim(k) {
  for (const q of k.ready) assert(k.claim(q.id))
}

test('Opening pair, no automatic arrivals, growth requires a purchase or an egg', () => {
  const t = new Tank(),
    k = t.keeper
  assert.equal(t.roster.length, 2)
  const [a, b] = t.fish
  assert.deepEqual([a.profile.name, b.profile.name], ['Mochi', 'Pip'])
  assert.notEqual(a.profile.genes.color[0], b.profile.genes.color[0])
  assert.equal(k.partner(a), b)
  assert.equal(k.shells, 55)
  assert.equal(k.albumSize, 4)
  assert.equal(k.perMinute, 5)
  assert(!k.canUpgrade)
  assert(!k.openTank(1, true))
  assert(!k.openTank(1))
  assert(!k.openTank(0, true))
  const snapshot = t.save()
  snapshot.nextBirth = 0
  const r = new Tank()
  assert(r.restore(snapshot))
  r.advance(1)
  assert.equal(r.roster.length, 2)
  assert(reload(r).keeper.journey)
})

test('A no-cost egg and its one goal, without a charm, buy the next tank', () => {
  const t = new Tank(),
    k = t.keeper
  assert(k.start(...t.fish))
  assert.equal(k.shells, 55)
  assert.equal(k.occupied, 3)
  assert(!k.canUpgrade)
  const copy = reload(t)
  copy.advance(32.1)
  assert.equal(copy.roster.length, 3)
  assert.deepEqual(copy.roster[2].profile.parents, [0, 1])
  assert(copy.keeper.claim('hatch'))
  assert(copy.keeper.canUpgrade)
  const cost = copy.keeper.shells
  assert(copy.keeper.openTank(1, true))
  assert.equal(copy.keeper.shells, cost - vessels[1].price)
  assert(!copy.keeper.openTank(1, true))
  assert.equal(copy.keeper.capacity, 7)
  assert.equal(copy.keeper.albumSize, 7)
  assert.equal(copy.keeper.stock.charm, 1)
  assert(unlocked('Garden', copy.keeper.journey))
  assert(!unlocked('City', copy.keeper.journey))
  assert(reload(copy).keeper.openTank(0))
})

test('Buying a fish and looking after the pair also pays for Fern Hollow', () => {
  const t = new Tank(),
    k = t.keeper
  assert(k.purchase('fish0')?.adopted)
  assert.equal(k.shells, 0)
  assert.equal(k.counts.adopted, 1)
  assert.equal(t.roster[2].kind, 1)
  assert(!k.purchase('fish1'))
  assert(t.feed(0, 1.4))
  assert(k.pat(t.roster[0]))
  claim(k)
  assert(k.canUpgrade)
  assert(k.openTank(1, true))
  reload(t)
})

test('A waiting egg reserves capacity even while residents rest or parade', () => {
  const t = new Tank(),
    k = t.keeper
  k.reward(10000, 1000)
  assert(k.purchase('fish1'))
  assert(k.start(...t.fish.slice(0, 2), true))
  const amount = k.shells
  assert.equal(k.occupied, 4)
  assert(k.full)
  assert.match(k.roomWarning, /egg/)
  assert(!k.purchase('fish1'))
  assert(t.move(t.roster[1]))
  assert(!k.purchase('fish0'))
  assert.equal(k.shells, amount)
  const b = reload(t)
  b.advance(33)
  assert.equal(b.roster.length, 4)
  assert.equal(b.keeper.occupied, 4)
  assert(!b.keeper.purchase('fish0'))
  b.advance(46)
  assert(!b.keeper.start(b.roster[0], b.roster[1]))
  claim(b.keeper)
  assert(b.keeper.openTank(1, true))
  assert(b.keeper.purchase('fish2'))
  reload(b)
})

test('Each tank remembers its swimming group and decor when visiting islands or switching', () => {
  const t = new Tank(),
    k = t.keeper
  k.reward(1000, 200)
  assert(k.purchase('fish0'))
  assert(k.purchase('decor0'))
  claim(k)
  assert(k.position(0, 0.28, 0.57))
  const pos = structuredClone(k.cabinet[0])
  assert(t.move(t.roster[0]))
  assert(k.openTank(1, true))
  assert(t.move(t.roster[0]))
  assert(k.position(0, 0.72, 0.42))
  assert(k.purchase('decor1'))
  const second = structuredClone(k.cabinet)
  assert(k.purchase('scene1'))
  assert(k.position(0, 0.38, 0.32))
  assert(k.openTank(0))
  assert.equal(k.place, 0)
  assert.deepEqual(
    t.fish.map((f) => f.id),
    [1, 2]
  )
  assert.deepEqual(k.cabinet[0], pos)
  assert(!k.cabinet[1].shown)
  assert.equal(k.capacity, 7)
  const copy = reload(t)
  assert(copy.keeper.openTank(1))
  assert.deepEqual(
    copy.fish.map((f) => f.id),
    [1, 2, 0]
  )
  assert.deepEqual(copy.keeper.cabinet, second)
  assert(copy.keeper.travel(1))
  assert.equal(copy.keeper.cabinet[0].u, 0.38)
  reload(copy)
})

test('Equipment affects income, hatching, parent rest and pearl yield, with persistent rank costs', () => {
  const t = new Tank(),
    k = t.keeper
  assert(!k.buyGear(2, 0))
  assert(!k.buyGear(0, 1))
  assert(k.buyGear(0, 0))
  assert(!k.buyGear(0, 0))
  assert.equal(k.shells, 10)
  assert(!k.buyGear(1, 0))
  k.reward(2200, 999)
  assert(k.start(...t.fish))
  assert(k.buyGear(1, 0))
  assert.equal(k.egg.due, 32)
  assert.equal(k.hatchTime, 26)
  assert.equal(k.rest, 65)
  assert(!k.buyGear(1, 1))
  t.advance(60.1)
  assert.equal(k.minutes, 1)
  assert.equal(k.perMinute, 7)
  claim(k)
  assert(k.openTank(1, true))
  assert(k.buyGear(2, 0))
  assert.equal(k.pearlSpeed, 1.25)
  t.advance(15)
  assert(k.start(t.roster[0], t.roster[1]))
  assert.equal(k.egg.duration, 26)
  assert.equal(k.egg.due, k.time + 26)
  assert.equal(t.roster[0].profile.restUntil, k.time + 65)
  reload(t)
})

test('Last tank opens the lagoon. All milestones and gear are reachable without replacing fish', () => {
  const t = new Tank(),
    k = t.keeper
  k.reward(30000, levels.at(-1)[0])
  for (let i = 1; i <= lastTank; i++) {
    const v = vessels[i]
    assert(v.residents <= k.albumSize)
    assert(!k.openTank(i + 1, true))
    while (t.roster.length < v.residents) assert(k.purchase('fish' + (t.roster.length % 12)))
    // Isolate the economy and purchase guards from task-specific tests.
    k.claimed = goals.slice(0, v.goals - 1).map((g) => g.id)
    assert(!k.canUpgrade)
    k.claimed.push(goals[v.goals - 1].id)
    assert(k.canUpgrade)
    assert(k.openTank(i, true))
    assert.equal(k.capacity, v.capacity)
    assert.equal(k.albumSize, albumLimit(k.journey))
    reload(t)
  }
  assert(!k.canUpgrade)
  assert(unlocked('Seasonal', k.journey))
  for (const [id, e] of equipment.entries()) {
    for (let rank = 0; rank < e.prices.length; rank++) assert(k.buyGear(id, rank))
    assert(!k.buyGear(id, e.prices.length))
  }
  while (t.roster.length <= maxSwimmers) assert(k.purchase('fish5'))
  assert.equal(t.fish.length, maxSwimmers)
  assert.equal(k.albumSize, maxResidents)
  assert(!t.roster.at(-1).swimming)
  assert(k.openTank(0))
  assert.equal(t.fish.length, 3)
  assert(k.openTank(lastTank))
  assert.equal(t.fish.length, maxSwimmers)
  reload(t)
})

test('Reject damaged journeys without mutating a live aquarium. Old saves stay fully furnished', () => {
  const t = new Tank(),
    k = t.keeper
  k.reward(500, 100)
  k.purchase('fish1')
  claim(k)
  assert(k.openTank(1, true))
  const live = t.save()
  for (const alter of [
    (j) => j.homes.pop(),
    (j) => (j.current = 0),
    (j) => (j.homes[0].members = [0, 0]),
    (j) => (j.homes[0].members = [9]),
    (j) => (j.homes[0].items = [{ index: 0, shown: true, u: 0, v: 0.2 }]),
    (j) => (j.gear = [3, 1, 2]),
    (j) => (j.gear[2] = -1),
    (j) => (j.gear[1] = 0.5),
    (j) => (j.gear = null),
    (j) => (j.homes = Array(7).fill(null)),
    (j) => (j.current = 1.5)
  ]) {
    const bad = structuredClone(live)
    alter(bad.keeper.journey)
    assert(!t.restore(bad))
  }
  const damaged = structuredClone(live)
  delete damaged.keeper.journey
  assert(!t.restore(damaged))
  const locked = structuredClone(live)
  locked.ecology.prefs.windowView = 'City'
  assert(!t.restore(locked))
  assert.deepEqual(t.save(), live)
  const classic = Tank.classic()
  assert.equal(classic.roster.length, arrivals.length)
  for (const legacy of [classic.save(), lantern, willow]) {
    assert(t.restore(legacy))
    assert.equal(t.roster.length, legacy.residents.length)
    assert(!t.keeper.journey)
    assert.equal(t.keeper.albumSize, maxResidents)
    assert(t.restore(live))
  }
})
