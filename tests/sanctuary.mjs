// Construct the same six-tank story for the browser and simulation suites.
// Only use player actions and real, uncapped background growth. These
// snapshots must be independent so an import cannot mutate a later chapter.
import assert from 'node:assert/strict'
import { Tank } from '../src/tank.ts'
import { isSave } from '../src/saves.ts'
import { vessels } from '../src/journey.ts'
import { buildProject, completeSanctuary, residents } from '../src/estates.ts'
import { growWhileAway } from '../src/whileaway.ts'
import { setNatural } from '../src/courtship.ts'
import { allFinds } from '../src/shallows.ts'

export function sanctuary() {
  const t = new Tank(),
    stops = []
  assert(t.establish(0, 2, 'Ripple'))
  const k = t.keeper
  t.feed()
  assert(k.plant())
  t.advance(1.1)
  assert(t.investigate(t.fish[0], 0))
  t.advance(43)
  const buy = (id) => {
    const result = k.purchase('fish' + id)
    assert(result?.adopted, 'Adopting fish ' + id + ' at tier ' + k.tier + ' with ' + k.shells + ' shells')
    return result.adopted
  }
  growWhileAway(t, 3600)
  const partner = buy(1)
  assert(k.tendNest(0, partner.id))
  growWhileAway(t, 3600)
  assert(k.stopNest())
  assert.equal(k.counts.hatches, 1)
  assert(k.plant())
  assert(k.plant())
  const offerings = [
    [0],
    [5, 4, 2],
    [15, 16, 17, 18],
    [11, 10, 19, 17, 12],
    [7, 5, 2, 4, 6, 7, 8, 3],
    [13, 15, 9, 3, 5, 18, 14]
  ]
  for (const [i, spec] of offerings.entries()) {
    assert.equal(k.journey.current, i)
    // Keep these particular exhibit lineups stable. Separate tests play
    // an unattended campaign with natural families enabled.
    assert(setNatural(t, i, false))
    k.localLife.focus = [2, 1, 0, 3, 0, 1][i]
    growWhileAway(t, [10, 20, 312, 72, 72, 72][i] * 3600)
    assert.equal(allFinds(k.life).length, (i + 1) * 4)
    assert(buildProject(t, i))
    for (const offer of spec) buy(offer)
    t.advance(2)
    assert.deepEqual(
      residents(k.life, i),
      t.fish.map((f) => f.id)
    )
    for (let g = 0; g < 3; g++) while (k.buyGear(g, k.journey.gear[g])) {}
    const state = JSON.parse(t.serialize())
    assert(isSave(state), 'Valid file for ' + vessels[i].name)
    stops.push(state)
    if (i < 5) {
      const pioneer = i === 0 ? 2 : t.fish.at(-1).id
      assert(k.openTank(i + 1, true, pioneer))
      assert.deepEqual(
        t.fish.map((f) => f.id),
        [pioneer]
      )
    }
  }
  assert(completeSanctuary(k.life))
  return stops
}
