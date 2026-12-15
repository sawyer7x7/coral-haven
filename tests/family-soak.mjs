// Let a complete player's collection run with no input beyond touring.
// Compare the real 30 Hz simulation to a single absence of the same length.
import { readFile } from 'node:fs/promises'
import a from 'node:assert/strict'
import { Tank } from '../src/tank.ts'
import { residents, occupancy } from '../src/estates.ts'
import { affinities } from '../src/courtship.ts'
import { isSave } from '../src/saves.ts'
import { related } from '../src/genetics.ts'
import { vessels } from '../src/journey.ts'
import { growWhileAway } from '../src/whileaway.ts'
import { frontAt } from '../src/fronts.ts'
let t = new Tank()
const data = JSON.parse(await readFile(new URL('../assets/visit.json', import.meta.url)))
a(t.restore(data))
a(t.keeper.life.places.every((p) => p.court.on))
const start = t.keeper.time,
  before = t.roster.length,
  stocks = { ...t.keeper.stock }
let eggs = 0,
  lastSeen = null,
  lastHatch = -Infinity
const homes = new Set(),
  skies = new Set(),
  actions = new Set(),
  log = []
const run = 3 * 3600
console.log(
  'Loaded',
  before,
  'fish, all natural',
  t.keeper.life.places.map((p) => p.court.on)
)
for (let sec = 0; sec < run; sec++) {
  const k = t.keeper,
    l = k.life
  if (sec % 180 === 0) {
    const i = Math.floor(sec / 180) % vessels.length
    if (k.journey.current !== i) a(k.openTank(i))
    a.deepEqual(
      t.fish.map((f) => f.id),
      residents(l, i)
    )
  }
  const prior = t.roster.length
  t.advance(1)
  const e = k.egg
  skies.add(t.eco.sky)
  t.fish.forEach((f) => actions.add(f.behaviour))
  if (e && e.start !== lastSeen) {
    const { natural, home, sky } = e.nestStory
    const [x, y] = e.parents.map((id) => t.roster[id])
    a(natural)
    a(!related(x, y, t.roster))
    a.equal(x.kind, y.kind)
    a.equal(l.berth, home)
    a.equal(sky, affinities[x.kind].weather)
    a.equal(sky, frontAt(k.seed, e.start).sky)
    a.equal(x.kind, e.kind)
    a(e.start - lastHatch > 119.94)
    a(occupancy(l, home) + 1 < vessels[home].capacity)
    a(e.parents.every((id) => l.addresses[id] === home))
    log.push([Math.round(e.start - start), home, sky, e.parents])
    eggs++
    lastSeen = e.start
  }
  if (t.roster.length !== prior) {
    lastHatch = k.time
    const f = t.roster.at(-1)
    a.equal(prior + 1, t.roster.length)
    a(f.profile.nestStory.natural)
    const home = f.profile.nestStory.home
    homes.add(home)
    a.equal(l.addresses[f.id], home)
    a.equal(k.newborn, f.id)
    a(k.settling)
    a(!k.egg)
    a.equal(f.swimming, home === k.journey.current)
  }
  if (sec % 600 === 599 || sec === run - 1) {
    a.equal(k.counts.purchases, data.keeper.counts.purchases)
    a(k.stock.charm >= stocks.charm)
    const blob = t.serialize()
    a(isSave(JSON.parse(blob)))
    if (sec % 1800 === 1799) {
      console.log(
        'Played',
        (sec + 1) / 3600,
        'hours,',
        t.roster.length - before,
        'new fish,',
        skies,
        'from homes',
        homes
      )
      const again = new Tank()
      a(again.restore(JSON.parse(blob)))
      t = again
    }
  }
}
console.log('Living world', log, 'behaviours', actions)
a(actions.has('Courting'))
a(actions.has('Sheltering'))
a.equal(skies.size, 4)
a(homes.size >= 2)
a(eggs >= 3)
console.log('All independent households OK')
const u = new Tank()
a(u.restore(data))
growWhileAway(u, run)
a(isSave(u.save()))
const sequence = (t) =>
  t.roster.slice(before).map((f) => [f.profile.nestStory.home, f.profile.parents, f.profile.nestStory.sky])
a.deepEqual(sequence(t), sequence(u))
a.deepEqual(
  t.roster.slice(before).map((f) => f.profile.genes),
  u.roster.slice(before).map((f) => f.profile.genes)
)
console.log(
  'Offline and running aquariums agree for',
  t.roster.length - before,
  'offspring, including genealogy, weather and inherited traits.'
)
