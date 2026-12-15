// Reproduce the optional Lantern Cove save through the same keeper actions
// as a player. This script is only run to refresh the bundled example.
import { writeFile } from 'node:fs/promises'
import { strict as assert } from 'node:assert'
import { Tank } from '../src/tank.ts'
import { displayTreasure, picture } from '../src/ornaments.ts'
import { hire } from '../src/helpers.ts'
import { fileSchool } from '../src/schools.ts'
import { beBuddies } from '../src/buddies.ts'
import { isSave } from '../src/saves.ts'
import { favoriteDish } from '../src/tea.ts'
import { listing } from '../src/catalog.ts'

const t = Tank.classic(),
  k = t.keeper,
  people = t.roster
k.seed = 171
for (let i = 0; i < 3; i++) {
  k.plant()
  k.tend(i)
}
k.gather()
const adopt = (i, name) => {
  const result = k.purchase('fish' + i)
  if (!result) throw Error('Cannot buy ' + i + ' at level ' + k.level + ' with ' + k.shells + ' shells.')
  const f = result.adopted
  if (name) k.rename(f, name)
  return f
}
const buy = (id) => {
  assert.ok(k.purchase(id), id + ' · ' + k.unavailable(listing(id)))
}
const pair = (a, b) => {
  if (!k.stock.charm) buy('charm')
  assert(k.start(a, b, true))
}
const care = () => {
  k.greet()
  for (const g of k.ready) k.claim(g.id)
  for (let i = 0; i < 3; i++) k.tend(i)
  k.gather()
  for (const m of k.gifts) k.gift(m.id)
}
const next = (turn) => {
  for (let i = 0; i < turn; i++) {
    if (t.energy < 0.74 && !t.feeding && t.eco.waste < 0.21) t.feed()
    for (let j = 0; j < 9; j++) k.pat(people[(t.eco.meals + 3 * i + 2 * j) % people.length])
    care()
    t.advance(34)
  }
  console.log(
    'Day',
    t.eco.day,
    'level',
    k.level,
    'shells',
    k.shells,
    'pearls',
    k.garden.pearls,
    'seconds',
    Math.round(t.eco.elapsed)
  )
}
const recent = (label) => {
  assert(Number.isInteger(k.newborn))
  const f = people[k.newborn]
  k.newborn = null
  k.rename(f, label)
  f.profile.favorite = true
  return f
}
const poppy = adopt(1, 'Poppy')
care()
const softMint = { kind: 0, picks: [3, 2, -1, -1, -1] }
assert(k.pin(softMint))
pair(people[0], poppy)
next(1)
const mallow = recent('Mallow')
assert.deepEqual(mallow.profile.dream, softMint.picks)
buy('bites')
for (const f of [mallow, people[0], people[1]]) k.serve(f, favoriteDish(f.profile.genes))
buy('hat1')
k.wear(poppy, 1)
next(7)
const snow = adopt(8, 'Sundae')
pair(mallow, snow)
next(1)
const candy = recent('Bonbon')
for (let i = 0; i < 3; i++) assert(hire(t, i))
const puff = adopt(9, 'Custard'),
  mochi = adopt(9, 'Marzipan')
next(7)
pair(puff, mochi)
next(1)
const bun = recent('Mooncake')
assert(beBuddies(t, mallow, bun))
assert(beBuddies(t, people[0], poppy))
const tang = adopt(0, 'Sherbet')
next(7)
pair(people[2], tang)
next(1)
const ripple = recent('Ripple')
buy('bites')
for (const m of k.memories) k.pack(m.id)
next(9)
const figs = adopt(1, 'Fig')
pair(candy, figs)
next(1)
const bean = recent('Pebble')
next(9)
const jelly = adopt(10, 'Jelly'),
  ribbon = adopt(11, 'Ribbon')
const herb = adopt(13, 'Basil')
buy('hat4')
k.wear(puff, 4)
buy('scene1')
buy('scene2')
for (const i of [3, 4, 6, 7, 8]) buy('scene' + i)
buy('scene5')
buy('decor2')
k.position(2, 0.889, 0.375)
buy('decor0')
k.position(0, 0.263, 0.755)
k.craft(0)
k.craft(4)
k.position(10, 0.697, 0.742)
k.position(6, 0.354, 0.774)
k.travel(2)
k.travel(5)
next(4)
const star = adopt(14, 'Pudding')
assert(beBuddies(t, jelly, star))
buy('scene9')
for (const f of [puff, star, herb]) f.profile.favorite = true
const small = [9, 10, 11, 12, 13, 16, 17, 18, 19, 20, 21, 22, 23]
const schools = [
  {
    name: 'Moonlight café',
    place: 5,
    members: [0, 3, 4, mallow.id, ripple.id, bun.id, star.id, herb.id, jelly.id, ...small]
  },
  {
    name: 'Family picnic',
    place: 2,
    members: [
      0,
      1,
      poppy.id,
      snow.id,
      figs.id,
      mallow.id,
      candy.id,
      bean.id,
      2,
      tang.id,
      ripple.id,
      ...small.slice(6)
    ]
  },
  {
    name: 'Lily pads',
    place: 1,
    members: [puff.id, mochi.id, bun.id, jelly.id, star.id, ribbon.id, herb.id, ...small.slice(0, 5)]
  },
  { name: 'First friends', place: 0, members: Array.from({ length: 24 }, (_, i) => i) }
]
schools.forEach((group, i) => assert(fileSchool(t, i, group)))
assert(t.showSchool(schools[0]))
k.rotateEvery(300)
t.eco.setWeather('Clear')
t.eco.setHour(20.4)
Object.assign(t.eco.prefs, { music: 'Night', pump: 'Gentle', stone: 2, nozzle: 43, reducedFlash: true })
t.advance(17)
care()
assert(k.enterShow(1, bun))
assert(k.enterShow(3, ripple))
assert(k.enterShow(11, bean))
assert(picture(t, star.id))
assert(displayTreasure(t, 0, 'left'))
assert(displayTreasure(t, 4, 'right'))
assert(k.pin({ kind: 0, picks: [7, 2, 2, -1, 4] }))
// Keep the usual quiet start in open water until W is pressed.
t.eco.prefs.sunroom = false
const data = t.save()
data.aquarium = 'Lantern Cove'
assert(isSave(data))
console.log(
  'Prepared',
  data.residents.length,
  'fish',
  data.active.length,
  'swimming,',
  k.glowList,
  'glows,',
  k.shells,
  'shells left'
)
await writeFile(new URL('../assets/lantern.json', import.meta.url), JSON.stringify(data) + '\n')
