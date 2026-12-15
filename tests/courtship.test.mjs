import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Tank } from '../src/tank.ts'
import { isSave } from '../src/saves.ts'
import { catalog } from '../src/catalog.ts'
import { growWhileAway } from '../src/whileaway.ts'
import { starters, newLife, growLife } from '../src/shallows.ts'
import { buildProject, rehouse, occupancy, residents } from '../src/estates.ts'
import { species } from '../src/species.ts'
import { frontAt, outlook, eachFront } from '../src/fronts.ts'
import { vessels, familyGoal } from '../src/journey.ts'
import {
  affinities,
  activePair,
  advanceCourts,
  courtReport,
  setNatural,
  eggSeconds,
  parentRest
} from '../src/courtship.ts'
import { youthLeft, growingTime, related } from '../src/genetics.ts'
import { chapters, lakeHint } from '../src/lakeside.ts'

const adopt = (t, kind) => {
  const offer = catalog.find((p) => p.fish?.kind === kind)
  const f = t.keeper.purchase(offer.id)?.adopted
  assert(f, 'adopt ' + species[kind].name + ' in ' + t.keeper.journey.current)
  return f
}
function solo(kind = 0) {
  const t = new Tank()
  assert(t.establish(kind, 0, 'Minnow'))
  return t
}
function pair(kind = 0) {
  const t = solo(kind)
  t.keeper.reward(1000, 100)
  adopt(t, kind)
  return t
}
function reload(t) {
  const save = JSON.parse(t.serialize())
  assert(isSave(save))
  const u = new Tank()
  assert(u.restore(save))
  return u
}

test('the opening reveals one activity at a time and spare money cannot skip a shore', () => {
  const t = solo(14),
    k = t.keeper
  assert.deepEqual(chapters(t), { shop: false, nursery: false, expansion: false, shore: false })
  assert.equal(lakeHint(t).task, 'feed')
  assert(t.feed())
  t.advance(0.1)
  assert.equal(lakeHint(t).task, 'plant')
  assert(k.plant())
  t.advance(0.2)
  assert.equal(lakeHint(t).task, 'habitats')
  assert(t.investigate(t.roster[0], 0))
  t.advance(20)
  assert.equal(chapters(t).shop, true)
  assert.equal(chapters(t).nursery, false)
  assert(k.shells < 20)
  assert.equal(k.purchase('fish15'), null)
  k.reward(100000, 100000)
  adopt(t, 14)
  adopt(t, 1)
  assert(chapters(t).nursery)
  assert(!k.canUpgrade)
  assert(!k.openTank(1, true))
  assert(!buildProject(t, 0))
  assert.equal(k.tier, 0)
})
test('the front schedule is continuous, predictable and separate from the sun and display clock', () => {
  for (const seed of [0, 5, 1137, 0xffffffff]) {
    let time = 0,
      storm = 0
    for (let h = 0; h < 48; h++) {
      const list = outlook(seed, time, 10)
      const seen = new Set()
      for (const f of list) {
        assert.equal(f.start, time)
        assert(f.end > f.start)
        assert.equal(frontAt(seed, (time + f.end) / 2).sky, f.sky)
        seen.add(f.sky)
        time = f.end
      }
      assert.equal(time, 3600 * (h + 1))
      assert(seen.has('Clear') && seen.has('Rain') && seen.has('Cloudy'))
      if (seen.has('Storm')) storm++
    }
    assert(storm >= 16)
  }
  const t = solo()
  t.eco.setWeather('Storm')
  assert.equal(t.eco.sky, 'Clear')
  const { seed } = t.keeper
  const storm = outlook(seed, 0, 5).find((f) => f.sky === 'Storm')
  growWhileAway(t, storm.start + 1)
  assert.equal(t.eco.sky, 'Storm')
  t.eco.setHour(12)
  assert.equal(reload(t).eco.sky, 'Storm')
  assert.equal(t.eco.prefs.weather, 'Auto')
  const legacy = new Tank()
  legacy.eco.setWeather('Cloudy')
  assert.equal(legacy.eco.sky, 'Cloudy')
})
test('one long absence or many short ones give the same exposure and discoveries', () => {
  const seed = 42271
  const times = [0.01, 231, 420.77, 3903, 86401, 200000, 1800000.65]
  const a = newLife(4, 4, true),
    b = structuredClone(a),
    seenA = [],
    seenB = []
  const apply = (s, seen, start, end) =>
    eachFront(seed, start, end, (sky, span) => growLife(s, 3, span, (i) => seen.push(i), sky))
  apply(a, seenA, 0, times.at(-1))
  for (const [i, end] of times.entries()) apply(b, seenB, i === 0 ? 0 : times[i - 1], end)
  assert.deepEqual(seenA, seenB)
  assert.equal(seenA.length, 16)
  a.places.forEach((p, i) => p.age.forEach((val, j) => assert(Math.abs(val - b.places[i].age[j]) < 1e-6)))
  const sunny = newLife(1, 1, true),
    rainy = newLife(1, 1, true)
  growLife(sunny, 0, 60, () => {}, 'Clear')
  growLife(rainy, 0, 60, () => {}, 'Rain')
  assert(sunny.places[0].age[0] > rainy.places[0].age[0])
  assert(sunny.places[0].age[1] < rainy.places[0].age[1])
})
test('natural pairs grow slowly, court in the water, pause through storms and never spend a keeper’s supplies', () => {
  const t = pair(14),
    k = t.keeper
  const original = k.counts.purchases
  assert.equal(k.egg, null)
  t.advance(22)
  const court = k.localLife.court
  assert.deepEqual(court.pair, [0, 1])
  assert(court.progress > 0 && court.progress < 0.1)
  assert(t.fish.some((f) => f.behaviour === 'Courting'))
  assert(setNatural(t, 0, false))
  const start = court.progress
  growWhileAway(t, 180)
  assert.equal(court.progress, start)
  assert(!reload(t).keeper.localLife.court.on)
  const storm = outlook(k.seed, k.time, 6).find((f) => f.sky === 'Storm')
  growWhileAway(t, storm.start - k.time - 100)
  assert(setNatural(t, 0, true))
  growWhileAway(t, storm.start - k.time + 5)
  const midway = court.progress
  assert.equal(t.eco.sky, 'Storm')
  assert(!k.start(...t.roster))
  assert.match(courtReport(t, 0).message, /storm/i)
  t.advance(8)
  assert(t.fish.some((f) => f.behaviour === 'Sheltering'))
  assert.equal(court.progress, midway)
  const stock = { ...k.stock }
  growWhileAway(t, storm.end - k.time + 60)
  assert(court.progress > midway)
  for (let i = 0; i < 160 && !k.egg; i++) growWhileAway(t, 20)
  assert.equal(k.egg?.nestStory?.sky, 'Rain')
  assert.equal(k.egg.nestStory.natural, true)
  for (const item of Object.keys(stock)) assert(k.stock[item] >= stock[item])
  assert.equal(k.counts.purchases, original)
  assert.equal(k.egg.duration, 360)
  const u = reload(t),
    baby = k.egg.genes
  assert(setNatural(u, 0, false))
  growWhileAway(u, u.keeper.egg.due - u.keeper.time + 0.01)
  assert.deepEqual(u.roster[2].profile.genes, baby)
  assert.deepEqual(u.roster[2].profile.parents, [0, 1])
  assert.deepEqual(u.roster[2].profile.nestStory, { home: 0, sky: 'Rain', natural: true })
  assert.equal(u.keeper.life.berth, undefined)
  assert(Math.abs(youthLeft(u.roster[2].age, true) - 1440) < 0.1)
  growWhileAway(u, 1439)
  assert(u.roster[2].age < growingTime)
  growWhileAway(u, 1)
  assert(u.roster[2].age >= growingTime)
  assert(u.keeper.eligible(u.roster[0]).startsWith('Resting'))
  growWhileAway(u, 400)
  assert(!u.keeper.eligible(u.roster[0]))
  assert(related(u.roster[0], u.roster[2], u.roster))
  assert(!u.keeper.start(u.roster[0], u.roster[2]))
  reload(u)
})

test('a busy nursery, crowding, tank size, poor water, kinship and moving house matter', () => {
  const t = pair(0),
    k = t.keeper
  t.eco.oxygen = 1
  t.eco.clarity = 0.25
  advanceCourts(t)
  assert(!k.localLife.court.progress)
  assert.match(courtReport(t, 0).message, /water/)
  t.eco.oxygen = 8
  t.eco.clarity = 1
  advanceCourts(t)
  assert(k.localLife.court.progress > 0)
  adopt(t, 1)
  growWhileAway(t, 3600)
  assert.equal(t.roster.length, 3)
  assert.match(courtReport(t, 0).message, /one space/)
  assert(k.start(t.roster[0], t.roster[1]))
  assert(k.full)
  assert.equal(k.purchase('fish0'), null)
  growWhileAway(t, 3600)
  assert.equal(t.roster.length, 4)
  assert(buildProject(t, 0))
  assert(k.openTank(1, true, 2))
  assert(rehouse(t, 1, 0, 1))
  assert(!k.start(t.roster[0], t.roster[1]))
  assert(!k.start(t.roster[1], t.roster[2]))
  growWhileAway(t, 3600)
  assert.equal(t.roster.length, 4)
  assert.match(courtReport(t, 0).message, /family/)
  assert(rehouse(t, 0, 0, 1))
  growWhileAway(t, 140)
  assert(k.localLife.court.progress > 0)
  assert(rehouse(t, 1, 1, 0))
  assert.equal(k.localLife.court.progress, 0)
  assert.equal(k.localLife.court.pair, null)
  reload(t)
})
test('a player can pick a pair, take the last space, and incubate safely through a storm', () => {
  const t = pair(14),
    k = t.keeper
  assert(setNatural(t, 0, false))
  const storm = outlook(k.seed, 0, 5)[3]
  growWhileAway(t, storm.start - 40)
  const fish = adopt(t, 1)
  assert(k.start(t.roster[0], t.roster[1]))
  assert.equal(k.egg.duration, eggSeconds(0, true))
  assert.equal(k.egg.nestStory.natural, false)
  assert(!k.cuddle())
  assert.equal(k.life.berth, 0)
  assert.equal(k.egg.parents.includes(fish.id), false)
  growWhileAway(t, 60)
  assert.equal(t.eco.sky, 'Storm')
  const genes = structuredClone(k.egg.genes)
  assert(k.egg)
  growWhileAway(t, 400)
  assert.deepEqual(t.roster[3].profile.genes, genes)
  assert.equal(t.roster[3].profile.nestStory.natural, false)
  assert.equal(k.occupied, 4)
  growWhileAway(t, 45 * 86400)
  assert.equal(t.roster.length, 4)
  reload(t)
})
test('the lamp, parent rest and the preferred weather affect new eggs without rewriting old ones', () => {
  for (const kind of starters) {
    for (const rank of [0, 1]) {
      const t = pair(kind),
        k = t.keeper
      if (rank) assert(k.buyGear(1, 0))
      const stock = { ...k.stock }
      assert(k.start(t.roster[0], t.roster[1]))
      assert.equal(k.egg.duration, eggSeconds(rank, kind === 0))
      assert.equal(t.roster[0].profile.restUntil, parentRest(rank))
      assert.deepEqual(k.stock, stock)
      const due = k.egg.due
      if (!rank) assert(k.buyGear(1, 0))
      assert.equal(reload(t).keeper.egg.due, due)
    }
  }
})
test('v4 fish, shelters, fixed weather settings and eggs migrate without disturbing a backup', () => {
  const t = pair(0)
  t.keeper.start(...t.roster)
  const save = t.save()
  delete save.keeper.life.guided
  delete save.keeper.life.berth
  delete save.keeper.life.places[0].court
  delete save.keeper.egg.nestStory
  save.ecology.prefs.weather = 'Rain'
  save.keeper.egg.duration = 32
  save.keeper.egg.due = 32
  const original = structuredClone(save)
  const u = new Tank()
  assert(u.restore(save))
  assert.deepEqual(save, original)
  assert.equal(u.eco.prefs.weather, 'Auto')
  assert(u.keeper.localLife.court.on)
  assert(u.keeper.life.guided)
  growWhileAway(u, 33)
  assert.equal(u.roster.length, 3)
  assert.deepEqual(u.roster[2].profile.genes, save.keeper.egg.genes)
  assert(!u.roster[2].profile.nestStory)
  reload(u)
})
test('malformed court and reservation records cannot replace a working aquarium', () => {
  const t = pair(14),
    k = t.keeper
  advanceCourts(t)
  for (const broken of [
    { on: 1, pair: null, progress: 0 },
    { on: true, pair: [0, 0], progress: 0 },
    { on: true, pair: [0, 2], progress: 1 },
    { on: true, pair: null, progress: 0.1 },
    { on: true, pair: [0, 1], progress: 1.1 }
  ]) {
    const s = t.save()
    s.keeper.life.places[0].court = broken
    assert(!isSave(s))
    assert(!t.restore(s))
  }
  assert(k.start(...t.roster))
  for (const damage of [
    (s) => delete s.keeper.life.berth,
    (s) => (s.keeper.life.berth = 1),
    (s) => (s.keeper.egg.nestStory.sky = 'Storm'),
    (s) => (s.keeper.egg.nestStory.natural = 'yes'),
    (s) => (s.keeper.egg.duration = 0),
    (s) => (s.keeper.egg.nestStory.natural = true),
    (s) => (s.keeper.egg.duration = 225)
  ]) {
    const s = t.save()
    damage(s)
    assert(!isSave(s))
  }
  reload(t)
})

// Build small, otherwise empty tanks for each species without editing a
// save. Only the fixture budget is advanced. Every unlock is checked.
const spares = new Map()
function studyHome(home) {
  if (spares.has(home)) {
    const copy = new Tank()
    assert(copy.restore(spares.get(home)))
    return copy
  }
  const t = solo(),
    k = t.keeper
  for (let n = 0; n < 3; n++) assert(k.plant())
  k.reward(200000, 20000)
  for (let i = 0; i < home; i++) {
    assert(setNatural(t, i, false))
    while (t.roster.length < familyGoal(i + 1)) adopt(t, 0)
    growWhileAway(t, 2 * 86400)
    assert(buildProject(t, i))
    assert(k.openTank(i + 1, true, 0))
  }
  spares.set(home, t.save())
  return t
}
test('all 19 species can pair in a suitable home, only in their own weather', () => {
  assert.equal(affinities.length, species.length)
  for (const [kind, pref] of affinities.entries()) {
    const home = vessels.findIndex((v, id) => id > 0 && v.capacity >= pref.spaces)
    const t = studyHome(home),
      k = t.keeper
    if (kind !== 0) adopt(t, kind)
    adopt(t, kind)
    const before = t.roster.length
    for (let step = 0; step < 150 && !k.egg; step++) growWhileAway(t, 30)
    assert(k.egg, species[kind].name)
    assert.equal(k.egg.kind, kind)
    assert.equal(k.egg.nestStory.natural, true)
    assert.equal(k.egg.nestStory.home, home)
    assert.equal(k.egg.nestStory.sky, pref.weather)
    assert.equal(k.egg.duration, 360)
    assert.equal(frontAt(k.seed, k.egg.start).sky, pref.weather)
    assert(k.egg.start >= 172800 * home + 300)
    growWhileAway(t, 360)
    assert.equal(t.roster.length, before + 1)
    reload(t)
  }
})
test('habitat size can block natural pairing while the keeper can still choose one nest', () => {
  const t = studyHome(1),
    k = t.keeper
  const a = adopt(t, 12),
    b = adopt(t, 12)
  growWhileAway(t, 3600)
  assert.match(courtReport(t, 1).message, /16 places/)
  assert(!k.egg)
  assert(k.start(a, b))
  reload(t)
})
test('keepers can go away for years without filling a pond or losing a single egg reservation', () => {
  const t = studyHome(2),
    k = t.keeper
  const number = t.roster.length
  assert(setNatural(t, 0, true))
  assert(setNatural(t, 1, true))
  adopt(t, 0)
  const purchases = k.counts.purchases
  growWhileAway(t, 10 * 365 * 86400)
  assert(t.roster.length > number + 2)
  assert.equal(k.counts.purchases, purchases)
  for (let i = 0; i <= 2; i++) {
    const ids = residents(k.life, i)
    assert.equal(occupancy(k.life, i), vessels[i].capacity - 1)
    assert(ids.some((id) => t.roster[id].profile.nestStory?.natural))
  }
  assert(!k.egg)
  assert(k.life.log.hatched.length > 1)
  reload(t)
})

test('a new resident puts a pair on hold, with room and consent both enforced in each view', () => {
  const t = pair(0),
    k = t.keeper
  growWhileAway(t, 60)
  assert.deepEqual(activePair(t, 0), [0, 1])
  const bond = k.localLife.court.progress
  assert(bond > 0)
  setNatural(t, 0, false)
  assert.equal(activePair(t, 0), null)
  setNatural(t, 0, true)
  assert.deepEqual(activePair(t, 0), [0, 1])
  adopt(t, 1)
  assert.equal(activePair(t, 0), null)
  growWhileAway(t, 4 * 3600)
  assert.equal(k.localLife.court.progress, bond)
  assert.equal(t.roster.length, 3)
  assert(buildProject(t, 0))
  assert(k.openTank(1, true, 2))
  assert.deepEqual(activePair(t, 0), [0, 1])
  growWhileAway(t, 3600)
  assert.equal(t.roster[3].profile.nestStory.home, 0)
  assert.deepEqual(residents(k.life, 1), [2])
  reload(t)
})

test('a recurring pair leaves other homes free to raise families while off screen', () => {
  const t = studyHome(1),
    k = t.keeper
  const mate = adopt(t, 0)
  assert(k.openTank(0))
  assert(k.tendNest(1, 2))
  assert.deepEqual(k.egg.nestStory, { home: 0, natural: false, sky: 'Clear' })
  const u = reload(t)
  growWhileAway(u, 3 * 3600)
  const eggs = u.roster.slice(4)
  assert(eggs.length >= 2)
  const first = eggs[0].profile,
    second = eggs[1].profile
  assert(!first.nestStory.natural)
  assert(second.nestStory.natural)
  assert.equal(second.nestStory.home, 1)
  assert.deepEqual(second.parents, [0, mate.id])
  assert.equal(u.keeper.journey.current, 0)
  assert.equal(u.keeper.life.addresses[eggs[1].id], 1)
  assert(!eggs[1].swimming)
  assert(u.keeper.life.nest)
  reload(u)
})

test('a reload during an egg never shifts the courtship clock in another home', () => {
  const t = studyHome(1),
    k = t.keeper
  const friend = adopt(t, 0)
  assert(setNatural(t, 0, true))
  growWhileAway(t, 13)
  assert(k.start(t.roster[0], friend))
  assert.equal(k.life.berth, 1)
  const copy = reload(t)
  growWhileAway(t, 51)
  for (const step of [7, 20, 20, 4]) growWhileAway(copy, step)
  const closed = k.life.places[0].court,
    returned = copy.keeper.life.places[0].court
  assert(closed.progress > 0)
  assert.deepEqual(closed, returned)
  assert.equal(k.egg.due, copy.keeper.egg.due)
  assert.deepEqual(k.egg.genes, copy.keeper.egg.genes)
})

test('a hatch gets a quiet welcome before another tank can claim the nursery', () => {
  const t = studyHome(1),
    k = t.keeper
  const friend = adopt(t, 0)
  assert(setNatural(t, 0, true))
  assert(k.start(t.roster[0], friend))
  growWhileAway(t, 320)
  const pair = k.life.places[0].court
  assert.deepEqual(pair.pair, [1, 2])
  // Put the first tank at full bond while it waits for its turn.
  pair.progress = 1
  growWhileAway(t, 40.2)
  assert(k.settling)
  assert.equal(k.newborn, 4)
  assert(!k.egg)
  assert.match(courtReport(t, 0).message, /settle/)
  const other = reload(t)
  assert(other.keeper.settling)
  assert(other.keeper.start(other.roster[1], other.roster[2]))
  assert(!other.keeper.egg.nestStory.natural)
  growWhileAway(t, 119)
  assert(!k.egg)
  growWhileAway(t, 3600)
  assert.equal(t.roster[5].profile.nestStory.home, 0)
  assert(t.roster[5].profile.nestStory.natural)
  reload(t)
})
