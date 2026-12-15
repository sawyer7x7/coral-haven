// This short tour uses a completed playthrough. Build with the same shop,
// garden, breeding, construction and exhibit requirements as a normal game.
import { writeFile } from 'node:fs/promises'
import { strict as assert } from 'node:assert'
import { showcase } from '../tests/showcase.mjs'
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
t.eco.prefs.clock = 'Cycle'
t.eco.setHour(10)
t.advance(14)
for (let i = 0; i < 4; i++) assert(takePhoto(t, frameInfo(t, 0, 960), i))
k.newborn = null
k.life.log = null
assert(isSave(t.save()))
await writeFile(new URL('../assets/visit.json', import.meta.url), t.serialize() + '\n')
console.log('Prepared a tour of six aquariums and', t.roster.length, 'fish.')
