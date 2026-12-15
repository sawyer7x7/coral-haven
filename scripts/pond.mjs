// Rebuild the Willow Pond starter aquarium through regular play. The seed
// gives the koi and axolotl families their particular inherited cards.
import { writeFile } from 'node:fs/promises'
import { strict as assert } from 'node:assert'
import { Tank } from '../src/tank.ts'
import { hire } from '../src/helpers.ts'
import { fileSchool } from '../src/schools.ts'
import { beBuddies } from '../src/buddies.ts'
import { listing } from '../src/catalog.ts'
import { isSave } from '../src/saves.ts'
import { displayTreasure, picture } from '../src/ornaments.ts'

const t = Tank.classic(),
  k = t.keeper
k.seed = 3438785103
t.aquarium = 'Willow Pond'
function care() {
  for (const g of k.ready) k.claim(g.id)
  k.greet()
  for (let i = 0; i < 10; i++) k.pat(t.roster[(Math.floor(k.time / 21) * 10 + i) % t.roster.length])
  for (let i = 0; i < 3; i++) k.tend(i)
  k.gather()
  k.growCuttings(true)
  for (const m of k.gifts) k.gift(m.id)
}
function day(turns) {
  for (let i = 0; i < turns; i++) {
    care()
    if (t.energy < 0.79 && t.eco.waste < 0.26 && !t.feeding) t.feed()
    t.advance(21)
  }
  console.log('Care', Math.round(k.time), 'seconds,', k.shells, 'shells, level', k.level)
}
function buy(id, card) {
  const p = k.purchase(id, card)
  assert(p, id + ' · ' + k.unavailable(listing(id), card))
  return p.adopted
}
function adopt(i, name, key, choice) {
  const f = buy('fish' + i, key ? { key, choice } : undefined)
  assert(k.rename(f, name))
  return f
}
function hatch(a, b, name, wish = 0) {
  if (!k.stock.charm) buy('charm')
  assert(k.start(a, b, true, wish))
  day(2)
  assert.notEqual(k.newborn, null)
  const c = t.roster[k.newborn]
  k.newborn = null
  assert(k.rename(c, name))
  c.profile.favorite = true
  assert.deepEqual(c.profile.parents, [a.id, b.id])
  console.log(
    name,
    Object.values(c.profile.genes).map((q) => q[0])
  )
  return c
}

for (let i = 0; i < 3; i++) {
  assert(k.plant())
  assert(k.transplant(i, i))
}
care()
assert(hire(t, 0))
const maple = adopt(15, 'Maple', 'color', 3)
const chestnut = adopt(15, 'Chestnut', 'pattern', 2)
assert(k.pin({ kind: 14, picks: [3, 2, -1, -1, -1] }))
const matcha = hatch(maple, chestnut, 'Matcha')
assert(matcha.profile.dream)
assert(k.enterShow(1, matcha))
const sesame = adopt(16, 'Sesame')
for (const [i, f] of [maple, chestnut, sesame].entries()) {
  assert(k.serve(f, i))
  assert(t.watchHabit(f))
  for (let j = 0; j < 64 && t.outing?.elapsed < 2; j++) t.advance(0.3)
}
assert(k.fieldNotes.filter((q) => q.watched).length >= 2)
assert(t.watchHabit(t.fish[0]))
t.advance(17)
day(3)
const bean = adopt(19, 'Sugar', 'color', 7)
const plum = adopt(19, 'Marshmallow', 'pattern', 3)
assert(k.pin({ kind: 18, picks: [7, 3, 0, -1, -1] }))
const snow = hatch(bean, plum, 'Snowdrop')
assert(snow.profile.dream)
assert(k.enterShow(3, snow))
day(2)
const gold = adopt(17, 'Buttercup')
const silk = adopt(18, 'Sapphire')
const pepper = adopt(16, 'Pepper')
assert(beBuddies(t, sesame, pepper))
assert(beBuddies(t, matcha, gold))
day(3)
const ume = adopt(15, 'Ume', 'color', 4)
buy('scene1')
buy('scene2')
buy('hat1')
assert(k.wear(pepper, 1))
assert(k.pin({ kind: 14, picks: [4, 2, -1, -1, 2] }))
day(3)
const blossom = hatch(matcha, ume, 'Blossom', 2)
assert(blossom.profile.dream)
assert.deepEqual(blossom.profile.genes.glow, [2, 5])
assert.equal(blossom.profile.generation, 3)
assert(k.enterShow(0, blossom))
assert(k.pin({ kind: 15, picks: [5, 1, -1, -1, -1] }))
assert(k.pin({ kind: 18, picks: [3, 2, -1, -1, -1] }))
if (!k.stock.charm) buy('charm')
if (k.stock.bites < 3) buy('bites')
buy('scene9')
for (const f of [maple, bean, silk]) f.profile.favorite = true
const schools = [
  {
    name: 'Lily pond',
    place: 1,
    members: [bean, maple, silk, gold, sesame, matcha, pepper, snow, blossom].map((f) => f.id)
  },
  { name: 'Maple family', place: 2, members: [maple, chestnut, matcha, ume, blossom].map((f) => f.id) },
  { name: 'Pillow fort', place: 1, members: [plum, bean, snow, pepper, sesame].map((f) => f.id) },
  { name: 'Mill holiday', place: 9, members: [snow, maple, silk, gold, pepper, matcha, ume].map((f) => f.id) },
  { name: 'First friends', place: 0, members: Array.from({ length: 24 }, (_, i) => i) }
]
for (const [index, g] of schools.entries()) assert(fileSchool(t, index, g))
assert(t.showSchool(schools[0]))
assert(picture(t, snow.id))
assert(displayTreasure(t, 0, 'left'))
assert(displayTreasure(t, 3, 'right'))
t.eco.setWeather('Clear')
t.eco.setHour(9.64)
t.eco.prefs.clock = 'Cycle'
t.advance(8)
Object.assign(t.eco.prefs, { coat: 'Calico', reducedFlash: true, sunroom: false })
const data = t.save()
assert.equal(data.keeper.counts.pond, 5)
assert.equal(data.keeper.counts.offshore, 0)
assert(isSave(data))
console.log(
  data.aquarium,
  data.residents.length,
  'residents,',
  data.active.length,
  'swimming,',
  k.shells,
  'shells, level',
  k.level
)
await writeFile(new URL('../assets/pond.json', import.meta.url), JSON.stringify(data) + '\n')
