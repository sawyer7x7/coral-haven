import { strict as a } from 'node:assert'
import { Tank } from '../src/tank.ts'
import { isSave } from '../src/saves.ts'
import { maxResidents } from '../src/genetics.ts'
import { growWhileAway } from '../src/whileaway.ts'
import { occupancy, residents, completeSanctuary } from '../src/estates.ts'
import { catalog } from '../src/catalog.ts'
import { vessels } from '../src/journey.ts'
import sample from '../assets/visit.json' with { type: 'json' }

// Populate every home with a mix of offers, keeping the exhibited
// families intact. The reserve is large enough for many pages.
export function fillLake(total = maxResidents) {
  const t = new Tank()
  a.ok(t.restore(sample))
  const k = t.keeper
  growWhileAway(t, 50 * 86400)
  const fish = catalog.filter((o) => o.fish).map((o) => o.id)
  while (t.roster.length < total) {
    const id = fish[t.roster.length % fish.length]
    a.ok(
      k.purchase(id)?.adopted,
      'Adoption ' + id + ' failed at ' + t.roster.length + ' fish, ' + k.shells + ' shells'
    )
  }
  a.ok(completeSanctuary(k.life))
  const used = vessels.reduce((n, v, i) => {
    a.equal(occupancy(k.life, i), v.capacity)
    return n + v.capacity
  }, 0)
  a.equal(residents(k.life, 6).length, total - used)
  a.ok(isSave(t.save()))
  return t
}
