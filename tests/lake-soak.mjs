// The living sanctuary uses the full solver, not the offline shortcut.
// Exercise full and portrait displays, camera visits, permanent moves and
// quiet intervals while non-visible populations keep their own clocks.
import a from 'node:assert/strict'
import { showcase } from './showcase.mjs'
import { Tank } from '../src/tank.ts'
import { isSave } from '../src/saves.ts'
import { completeSanctuary, mayMove, rehouse, residents, visibleGroup } from '../src/estates.ts'
import { exhibitCount } from '../src/exhibits.ts'
import { frameInfo, takePhoto, shotCount } from '../src/study.ts'
import { viewHeight } from '../src/math.ts'

const length = Math.round(Number(process.argv[2] || 6) * 3600)
const t = new Tank()
a.ok(t.restore(showcase().at(-1)))
const count = t.roster.length
const base = t.keeper.time
const first = t.keeper.life.places.map((p) => p.age.slice())
const before = t.keeper.shells
const original = t.keeper.life.addresses.slice()
const weather = new Set()
const record = { moves: 0, visits: 0, photos: 0, guided: 0, peak: 0, warm: 0, cold: 50, lowestHealth: 1 }
const aspects = [16 / 9, 21 / 9, 9 / 16, 32 / 9, 1, 3 / 2, 4 / 3]
for (let second = 0; second < length; second++) {
  const trip = Math.floor(second / 180),
    place = trip % 6,
    s = second % 180
  const k = t.keeper,
    l = k.life
  if (!s) {
    t.resize(aspects[trip % aspects.length])
    a.ok(k.openTank(place))
    a.deepEqual(
      t.fish.map((f) => f.id),
      visibleGroup(l, place)
    )
    k.localLife.focus = Math.floor(trip / 3) % 4
    record.visits++
  }
  if (s === 7 && trip < 24) {
    const f = frameInfo(t, place, 960)
    const award = takePhoto(t, f, Math.floor(trip / 6))
    a.ok(award?.earned)
    record.photos++
    a.equal(takePhoto(t, f, Math.floor(trip / 6))?.earned, 0)
  }
  if (s === 12 && trip % 5 !== 4) {
    a.ok(t.investigate(t.fish[0], Math.floor(trip / 6) % 3))
  }
  if (s === 72 && trip % 5 !== 4) {
    a.equal(t.guide, null)
    a.ok(k.localLife.friend[Math.floor(trip / 6) % 3] >= 0)
    record.guided++
  }
  if (s === 80 && trip % 3 === 1) t.feed()
  if (s === 120 && trip % 2 === 1) {
    const dst = (place + 1) % 6
    const id = residents(l, place).at(-1)
    if (mayMove(l, id, dst)) {
      a.ok(rehouse(t, id, place, dst))
      a.ok(rehouse(t, id, dst, place))
      record.moves += 2
    }
  }
  t.advance(1)
  const e = t.eco
  weather.add(e.sky)
  record.lowestHealth = Math.min(record.lowestHealth, e.health)
  record.warm = Math.max(record.warm, e.temperature)
  record.cold = Math.min(record.cold, e.temperature)
  a.equal(k.journey.current, place)
  a.ok(t.fish.length > 0 && t.roster.length === count)
  for (const f of t.fish) {
    a.ok([f.x, f.y, f.z, f.yaw, f.pitch, f.phase, f.energy, f.length].every(Number.isFinite))
    a.ok(f.energy >= 0 && f.energy <= 1)
    a.ok(f.y / viewHeight(f.z) < 0.257, 'Stay under the lake surface')
    a.ok(Math.abs(f.x) < viewHeight(f.z) * t.aspect * 0.5 + 0.5)
    a.equal(l.addresses[f.id], place)
  }
  if (s % 5 === 0) for (const v of t.water.height) record.peak = Math.max(record.peak, Math.abs(v))
  if (s === 179 || second + 1 === length) {
    a.ok(isSave(t.save()))
    a.equal(exhibitCount(l), 6)
    a.ok(completeSanctuary(l))
    a.deepEqual(l.addresses, original)
    a.equal(shotCount(l), record.photos)
  }
  if ((second + 1) % 3600 === 0 || second + 1 === length) {
    const data = JSON.parse(t.serialize())
    a.ok(t.restore(data))
    a.ok(Math.abs(t.keeper.time - (base + second + 1)) < 0.01)
    console.log(second + 1, 'seconds', JSON.stringify(record))
  }
}
for (const [i, p] of t.keeper.life.places.entries()) {
  for (const [j, n] of p.age.entries()) a.ok(n > first[i][j])
}
a.ok(record.peak < 0.72)
a.ok(t.keeper.shells > before)
a.ok(record.lowestHealth > 0.4)
if (length >= 4320) a.equal(record.photos, 24)
console.log(
  'PASS',
  count,
  'residents, six tanks and exhibits,',
  weather.size,
  'types of weather,',
  Math.floor(t.keeper.shells - before),
  'net shells'
)
