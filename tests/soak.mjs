// Accelerate the same 30 Hz solver that runs in the browser, including every
// wave, food particle, fish decision, time transition and ecological update.
import { strict as assert } from 'node:assert'
import { plants, validMeadow } from '../src/meadow.ts'
import { places } from '../src/scenery.ts'
import { hire } from '../src/helpers.ts'
import { beBuddies } from '../src/buddies.ts'
import { spotNames } from '../src/comfort.ts'
import { wishPrice } from '../src/genetics.ts'
import { isSave } from '../src/saves.ts'
import { projects, pearlLimit } from '../src/garden.ts'
import { Tank } from '../src/tank.ts'
import { clamp, viewHeight } from '../src/math.ts'

const duration = Math.round(Number(process.argv[2] || 24) * 3600)
const t = Tank.classic(16 / 9)
const maxFish = 30
assert(beBuddies(t, t.fish[0], t.fish[4]))
assert(beBuddies(t, t.fish[8], t.fish[17]))
const report = {
  seconds: 0,
  wavePeak: 0,
  peakFood: 0,
  temp: [30, 0],
  oxygen: [10, 0],
  health: [1, 0],
  weather: new Set(),
  cycles: 0,
  fish: 0,
  coral: 0,
  eaten: 0,
  pearls: 0,
  changes: 0,
  wildlife: 0,
  guests: 0,
  crafted: 0,
  fullness: [1, 0]
}
for (let second = 0; second < duration; second++) {
  // Feed sometimes, then leave the tank unattended through several days.
  if (second % 2700 === 60 || (second > 200 && second < 230 && second % 3 === 0)) t.feed(Math.sin(second) * 3)
  if (second === 150 || second === 250 || second === 350) t.keeper.plant()
  if ([100, 600, 1100].includes(second)) {
    const first = second === 100 ? 0 : second === 600 ? 3 : 6
    for (const n of [0, 1, 2]) assert(t.keeper.transplant(n, first + n))
  }
  if (second === 1600) assert(t.keeper.transplant(2, 9))
  if (second % 1500 === 130) t.stalks[0].brush()
  if (second % 1000 === 465) {
    t.keeper.gather()
    for (let i = 0; i < projects.length; i++) t.keeper.craft(i)
    for (const gift of t.keeper.gifts) t.keeper.gift(gift.id)
    if (t.keeper.counts.crafts === projects.length) for (let i = 0; i < 3; i++) hire(t, i)
  }
  // Exercise the unlocked catalog and long-lived resident records after
  // the original school has expanded on its own. Leave hours of quiet time.
  if (second > 7200 && second % 900 === 41) {
    const k = t.keeper
    for (const q of k.ready) assert(k.claim(q.id))
    if (!k.stock.bites) k.purchase('bites')
    for (const mem of k.memories) if ((mem.sent ?? 0) < 3) k.pack(mem.id)
    for (let n = 0; n < 6; n++) k.purchase('decor' + n)
    if (k.cabinet.length === 12 && k.moments.length === spotNames.length) {
      for (let n = 1; n < places.length; n++) k.purchase('scene' + n)
      if (k.places.length > 1) {
        if (!k.rotation.interval) {
          k.displaying = true
          k.rotateEvery(300)
        }
        k.travel(k.places[Math.floor(second / 900) % k.places.length])
        k.decorate()
        k.editing.edit('flip', t.aspect)
        k.finishDecorating(true)
      }
    }
    if (second % 2700 === 41 && k.garden.pearls >= wishPrice && k.stock.charm) {
      const wish = (k.counts.hatches % 6) + 1
      assert(k.start(t.roster[0], t.roster[1], true, wish))
      assert.equal(k.egg.genes.glow[0], wish)
      assert(isSave(t.save()))
    }
  }
  if (second % 600 === 30) t.tap({ x: 1.7, y: 2, z: 2 })
  const from = t.keeper.place
  t.advance(1)
  if (t.keeper.place !== from) report.changes++
  const e = t.eco
  assert(t.fish.length >= 24 && t.fish.length <= maxFish)
  assert(t.pellets.length <= 64 && t.disturbances.length < 90)
  assert(t.cleanup.crumbs.length <= 7 && t.readings.length <= 592)
  for (const f of t.fish) {
    assert([f.x, f.y, f.z, f.phase, f.speed, f.yaw, f.bank, f.pitch].every(Number.isFinite))
    assert(Math.abs(f.x) < viewHeight(f.z) * t.aspect * 0.5 + 0.5 && Math.abs(f.y) < 4.5)
    assert(f.energy >= 0 && f.energy <= 1 && f.z >= -6.4 && f.z <= 4.78)
  }
  for (const plot of t.keeper.garden.plots) assert(plot.charge >= 0 && plot.charge <= pearlLimit)
  for (const c of e.colonies) assert.equal(c.growth, clamp(c.growth))
  if (second % 5 === 0) {
    assert(validMeadow(t.keeper.meadow, t.eco.elapsed))
    for (const stem of t.stalks) {
      assert(stem.height >= 0 && Number.isFinite(stem.wake))
      assert(stem.y.at(-1) > 0.5 && stem.y.at(-1) <= 1)
    }
    const h = t.water.height
    let peak = 0
    for (const v of h) peak = Math.max(peak, Math.abs(v))
    assert(peak < 0.72)
    report.wavePeak = Math.max(peak, report.wavePeak)
  }
  for (const [key, v] of Object.entries({
    temp: e.temperature,
    oxygen: e.oxygen,
    health: e.health,
    fullness: t.energy
  })) {
    assert(Number.isFinite(v))
    report[key][0] = Math.min(report[key][0], v)
    report[key][1] = Math.max(report[key][1], v)
  }
  report.peakFood = Math.max(t.pellets.length, report.peakFood)
  report.weather.add(e.sky)
  if (second % 3600 === 3599 || second === duration - 1) {
    assert(isSave(t.save()))
    Object.assign(report, {
      plants: t.keeper.meadow.pollen.filter((n) => n === 1).length,
      observations: t.readings.length,
      bytes: JSON.stringify(t.save()).length,
      helperWork: t.keeper.helpers.map((h) => Math.floor(h.work)),
      wildlife: t.keeper.ocean.seen.length,
      buddies: t.roster[0].profile.outings ?? 0,
      moments: t.keeper.moments.length,
      scenes: t.keeper.places.length,
      parcels: t.keeper.counts.parcels,
      hatches: t.keeper.counts.hatches,
      pearls: t.keeper.counts.pearls,
      crafted: t.keeper.counts.crafts,
      guests: t.keeper.memories.length,
      seconds: second + 1,
      cycles: e.day - 1,
      fish: t.fish.length,
      coral: e.colonies.length,
      eaten: t.eaten
    })
    console.log(JSON.stringify({ ...report, weather: [...report.weather] }))
  }
}
if (duration > 5400) {
  assert.equal(report.fish, 30)
  assert.equal(report.plants, plants.length)
  assert.equal(report.coral, 12)
  assert.equal(report.weather.size, 4)
  assert.equal(report.guests, 6)
  assert.equal(report.wildlife, 4)
  if (duration > 7200) assert.equal(report.crafted, projects.length)
  assert(t.eco.health > 0.88)
}
if (duration >= 86400) {
  assert(report.changes > 100)
  assert(report.buddies > 10 && report.moments === spotNames.length)
  assert.equal(report.scenes, places.length)
  assert.equal(report.parcels, 18)
  assert(report.hatches > 2)
  assert.equal(report.helperWork.length, 3)
  assert(report.helperWork.every((n) => n > 0))
  assert(report.bytes < 150000)
  const copy = Tank.classic()
  assert(copy.restore(t.save()))
  assert.equal(copy.roster.length, t.roster.length)
}
assert(Math.abs(report.cycles - duration / 1800) <= 1)
