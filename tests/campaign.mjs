// Play the full journey at the usual 30 Hz. Use only actions available to
// a player. This also catches goals that would require a larger tank first.
import assert from 'node:assert/strict'
import { Tank } from '../src/tank.ts'
import { isSave } from '../src/saves.ts'
import { vessels, lastTank } from '../src/journey.ts'

let t = new Tank()
const costs = []
export const tour = [t.save()]
for (let turn = 0; turn <= 360; turn++) {
  const k = t.keeper
  const [a, b] = t.roster
  assert(k.occupied <= k.albumSize)
  if (turn === 0) {
    assert(k.start(a, b))
    k.followed()
    k.serve(a, 0)
    k.serve(b, 1)
    k.serve(a, 2)
  }
  if (turn === 2) {
    assert(k.purchase('hat0'))
    assert(k.wear(a, 0))
  }
  if (turn % 2 === 0) {
    if (t.energy < 0.94) t.feed()
    if (turn < 5) k.plant()
    k.pat(t.roster[(turn / 2) % t.roster.length])
    k.greet()
    for (let i = 0; i < 3; i++) k.tend(i)
    k.gather()
    for (let i = 0; i < 6; i++) k.craft(i)
    for (const gift of k.gifts) assert(k.gift(gift.id))
  }
  if (!k.egg && !k.full && !k.eligible(a) && !k.eligible(b)) {
    assert(k.start(a, b, k.stock.charm > 0))
  }
  if (k.egg) k.cuddle()
  for (const goal of k.ready) assert(k.claim(goal.id))
  if (k.canUpgrade) {
    const id = k.tier + 1
    const snapshot = [vessels[id].name, turn / 2, t.roster.length, k.level, k.claimed.length, k.shells]
    const price = vessels[id].price
    const before = k.shells
    assert(k.openTank(id, true))
    assert.equal(k.shells, before - price + 25 * (k.level - snapshot[3]))
    costs.push(price)
    console.log('Reached tank, minute, residents, level, claims, shells before purchase', ...snapshot)
    assert.equal(k.journey.current, id)
    const file = t.serialize()
    assert(isSave(JSON.parse(file)))
    t = new Tank()
    assert(t.restore(JSON.parse(file)))
    tour.push(t.save())
    if (id === lastTank) break
  } else if (k.tier === 1 && k.counts.adopted === 0 && !k.full && k.shells >= 55) {
    assert(k.purchase('fish0')?.adopted)
  } else if (k.tier >= 1 && k.shells >= 45 && !k.journey.gear[0]) {
    assert(k.buyGear(0, 0))
  } else if (k.tier >= 2 && k.shells >= 55 && !k.journey.gear[1]) {
    assert(k.buyGear(1, 0))
  } else if (k.tier >= 3 && k.shells >= 65 && !k.journey.gear[2]) {
    assert(k.buyGear(2, 0))
  }
  t.advance(30)
}
const k = t.keeper
assert.deepEqual(
  costs,
  vessels.slice(1).map((v) => v.price)
)
assert.equal(k.tier, lastTank)
assert(k.counts.adopted > 0 && k.counts.hatches >= 5)
assert.deepEqual(k.journey.gear, [1, 1, 1])
assert.equal(k.albumSize, 1000)
assert.equal(k.capacity, 30)
for (let id = 0; id <= lastTank; id++) {
  assert(k.openTank(id))
  assert.equal(k.journey.current, id)
  assert.equal(k.counts.hatches + 2 + k.counts.adopted, t.roster.length)
  assert(isSave(t.save()))
}
console.log(
  'PASS All six tanks by normal adoption, hatching, garden, claim and care actions. Revisited every tank after a save.'
)
