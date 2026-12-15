// This short tour uses a completed playthrough. Build with the same shop,
// garden, breeding, construction and exhibit requirements as a normal game.
import { writeFile } from 'node:fs/promises'
import { strict as assert } from 'node:assert'
import { showcase } from '../tests/showcase.mjs'
import { growWhileAway } from '../src/whileaway.ts'
import { outlook } from '../src/fronts.ts'
import { setNatural } from '../src/courtship.ts'
import { Tank } from '../src/tank.ts'
import { rehouse } from '../src/estates.ts'
import { frameInfo, takePhoto } from '../src/study.ts'
import { isSave } from '../src/saves.ts'

const t = new Tank()
assert(t.restore(showcase().at(-1)))
const k = t.keeper
for (const [from, to] of [
  [5, 0],
  [3, 1],
  [5, 1]
]) {
  const f = k.life.addresses.lastIndexOf(from)
  assert(rehouse(t, f, from, to))
}
assert(k.openTank(0))
assert(k.purchase('fish17'))
// Begin the sample on a clear morning and let the normal forecast and
// clock carry on from there. The sample has no special weather controls.
const morning = outlook(k.seed, k.time, 12).find(
  (f) => f.sky === 'Clear' && f.end - Math.max(k.time, f.start) > 295
)
assert(morning)
if (morning.start > k.time) growWhileAway(t, morning.start - k.time + 1)
// The exhibit fixture pauses nesting while arranging the six displays.
// Give the live tour the same family behaviour as a player's own tanks.
for (const home of k.life.places.keys()) assert(setNatural(t, home, true))
t.eco.setHour(10)
t.eco.prefs.clock = 'Cycle'
t.eco.updateLight(60)
t.advance(14)
assert.equal(t.eco.sky, 'Clear')
for (let i = 0; i < 4; i++) assert(takePhoto(t, frameInfo(t, 0, 960), i))
k.newborn = null
k.life.log = null
assert(isSave(t.save()))
await writeFile(new URL('../assets/visit.json', import.meta.url), t.serialize() + '\n')
console.log('Prepared a tour of six aquariums and', t.roster.length, 'fish.')
