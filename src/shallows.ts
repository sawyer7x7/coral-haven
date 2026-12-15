// Small neighbours live in the scenery. They never take a fish slot.
// Local clocks run at full speed here and a quarter speed in older tanks.
import { weatherGrowth } from './fronts.ts'
import type { Weather } from './ecology.ts'
import { validPhotos, type Exposure } from './study.ts'
import type { Tank } from './tank.ts'
import { type Exhibit, validExhibit } from './exhibits.ts'
import { related } from './genetics.ts'
import { clamp } from './math.ts'
export const patchAt = (n: number) => [0.233, 0.5, 0.767][n]
export const patchFloor = (n: number) => [0.82, 0.842, 0.82][n]
export const sites = ['Seagrass', 'Shell bank', 'Glow garden', 'Open water'] as const
export const currents = ['Wander', 'Meadow', 'Shore', 'Lantern'] as const
export const benefits = [
  'All three corners grow together.',
  'More pearls from your corals.',
  'More shells with every tide.',
  'More keeper experience.'
]
export const modes = ['glide', 'crawl', 'float', 'soar'] as const

export type Form =
  | 'prawn'
  | 'crab'
  | 'bunny'
  | 'ray'
  | 'slug'
  | 'snail'
  | 'newt'
  | 'turtle'
  | 'hermit'
  | 'jelly'
  | 'dragon'
  | 'squid'
  | 'nautilus'
  | 'angel'
  | 'whale'
  | 'phoenix'
export type Animal = {
  name: string
  form: Form
  palette: number
  size: number
  about: string
}
function animal(name: string, form: Form, palette: number, size: number, about: string): Animal {
  return { name, form, palette, size, about }
}
// Size is the typical length in millimetres. Each species has its own
// silhouette, preferred stretch of water and notebook observation.
export const animals: Animal[][] = [
  [
    animal('Pea shrimp', 'prawn', 0, 19, 'Combs crumbs out of the grass, then rubs its whiskers clean.'),
    animal('Mitten crab', 'crab', 1, 38, 'It sleeps with a pebble in each mitten. Nobody knows why.'),
    animal('Rose sea bunny', 'bunny', 2, 23, 'Those velvet ears can smell a flower opening in the dark.'),
    animal('Patchwork ray', 'ray', 3, 410, 'It folds its wings over sleepy fish like a quilt.')
  ],
  [
    animal('Lettuce slug', 'slug', 4, 31, 'Sunlight feeds the tiny green gardens along its back.'),
    animal('Acorn snail', 'snail', 5, 29, 'A silver line across the driftwood shows where it has been.'),
    animal('Moss newt', 'newt', 0, 82, 'Every evening it counts the fern tips with its nose.'),
    animal('Orchard turtle', 'turtle', 4, 287, 'Small leaves grow on its shell all the way to the waterline.')
  ],
  [
    animal('Poppy bunny', 'bunny', 1, 34, 'It grazes on pink sponge. That is where the freckles come from.'),
    animal('Bonnet hermit', 'hermit', 2, 45, 'The bonnet was a gift from a very well-dressed snail.'),
    animal('Lace jelly', 'jelly', 6, 76, 'Each pulse draws a little lace curtain across the garden.'),
    animal('Pearl dragon', 'dragon', 2, 610, 'An old pearl rolls down its back for every spring tide.')
  ],
  [
    animal('Sunset shrimp', 'prawn', 5, 27, 'Waves its striped tail in time with the bridge lanterns.'),
    animal('Festival crab', 'crab', 7, 60, 'Taps a pair of smooth shells together to call a friend.'),
    animal('Firefly squid', 'squid', 1, 63, 'A hundred pinpricks of light flicker under its fins.'),
    animal(
      'Copper nautilus',
      'nautilus',
      5,
      235,
      'Every chamber in the shell holds the echo of a different bell.'
    )
  ],
  [
    animal('Honey slug', 'slug', 5, 21, 'It leaves a trail of gold dust on the windmill steps.'),
    animal('Cloud snail', 'snail', 6, 47, 'Traps a bubble under its foot and sails up to the surface.'),
    animal('Sky angel', 'angel', 3, 36, 'A swimming snail with wings, barely larger than a thimble.'),
    animal('Nimbus whale', 'whale', 6, 1240, 'Its soft whistle sets the blades of the windmill turning.')
  ],
  [
    animal('Stardust newt', 'newt', 7, 94, 'The map on its back is a tiny copy of the night sky.'),
    animal('Eclipse hermit', 'hermit', 3, 52, 'At new moon it carries a spark of sunlight in its shell.'),
    animal('Comet jelly', 'jelly', 7, 133, 'Its ribbons keep glowing after the last palace light goes out.'),
    animal('Moon phoenix', 'phoenix', 2, 915, 'Once a tide it unfurls a whole sky of glowing feathers.')
  ]
]
export const habitatPace = [1, 1.7, 2.8, 4.4, 6.5, 10]
export const duration = (home: number, site: number) =>
  Math.round(habitatPace[home] * [70, 275, 780, 1560][site])
export const prize = [12, 24, 44, 80]
export const learning = [20, 35, 60, 100]
export const homeNames = [
  'Tide pools',
  'Fern woods',
  'Rose shallows',
  'Firefly quay',
  'Cloud springs',
  'Star sea'
]
export const spotId = (home: number, site: number) => home * 4 + site
export const animalAt = (id: number) => animals[Math.floor(id / 4)]?.[id % 4]
export const starters = [0, 1, 14]
export type Court = { on: boolean; pair: [number, number] | null; progress: number }
export const newCourt = (): Court => ({ on: true, pair: null, progress: 0 })
export type PlaceLife = {
  court?: Court
  album?: Exposure[]
  exhibit?: Exhibit
  focus: number
  // age in habitat seconds. Once settled, the same clock records return visits.
  age: number[]
  friend: number[] // the fish that first investigated each patch, if any
  pin: number // show a particular neighbour, or cycle through residents
}
export type NurseryPair = { a: number; b: number; next: number }
export type Log = {
  duration: number
  shells: number
  xp: number
  pearls: number
  hatched: number[]
  grown: number
  finds: number[]
  gifts: number
  goals: number
}
export type Life = {
  single: boolean
  guided?: boolean
  berth?: number
  places: PlaceLife[]
  // A resident belongs to one home, even when visiting another school.
  addresses: number[]
  project: number[]
  natural: boolean
  nest: NurseryPair | null
  collect: boolean
  away: boolean
  last: number
  log: Log | null
  // Remainders remove any benefit from closing and reopening a window
  // just before a minute boundary.
  paid: number
}
export const newPlace = (): PlaceLife => ({ focus: 0, age: [0, 0, 0, 0], friend: [-1, -1, -1], pin: -1 })
export const newLife = (n = 1, fish = 2, single = false): Life => ({
  single,
  addresses: Array.from({ length: fish }, (_, i) => Math.min(i, n - 1)),
  project: [],
  natural: true,
  places: Array.from({ length: n }, () => (single ? { ...newPlace(), court: newCourt() } : newPlace())),
  ...(single ? { guided: true } : {}),
  nest: null,
  collect: true,
  away: true,
  last: 0,
  log: null,
  paid: 0
})

export const atHome = (t: Tank) => t.keeper.journey?.current ?? 0
export function settled(home: number, p: PlaceLife, n: number) {
  return p.age[n] >= duration(home, n)
}
export function fullGarden(home: number, p: PlaceLife) {
  return settled(home, p, 0) && settled(home, p, 1) && settled(home, p, 2)
}
export function allFinds(s: Life) {
  const ids: number[] = []
  s.places.forEach((p, i) =>
    p.age.forEach((_, n) => {
      if (settled(i, p, n)) ids.push(spotId(i, n))
    })
  )
  return ids
}
// A keeper can gently direct a current. Every other corner keeps growing.
// The fourth animal comes when there is a home for its whole food chain.
export function rate(room: PlaceLife, site: number) {
  if (site === 3)
    return 1 + (Number(room.friend[0] >= 0) + Number(room.friend[1] >= 0) + Number(room.friend[2] >= 0)) / 6
  return (room.focus === site + 1 ? 2 : room.focus === 0 ? 1.2 : 1) * (room.friend[site] >= 0 ? 1.5 : 1)
}
export function remaining(home: number, room: PlaceLife, n: number) {
  return Math.max(0, (duration(home, n) - room.age[n]) / rate(room, n))
}
export const ripeness = (home: number, room: PlaceLife, n: number) => clamp(room.age[n] / duration(home, n))
// Habitat ages stay in the same units as the original albums so a
// previously discovered animal or photograph can never become locked.
export const lakePace = [0.43, 0.32, 0.16, 0.25]
export function growLife(
  life: Life,
  current: number,
  dt: number,
  awarded: (id: number) => void,
  sky?: Weather
) {
  if (life.places[1]?.exhibit) dt *= 1.25
  for (let i = 0; i < life.places.length; i++) {
    const s = life.places[i]
    const passed = i === current ? dt : dt * (life.project.includes(4) ? 0.5 : 0.25)
    let tail = passed
    for (let n = 0; n < 4; n++) {
      const elapsed = n < 3 ? passed : tail
      const threshold = duration(i, n)
      const was = s.age[n]
      const speed = rate(s, n) * (life.single ? lakePace[n] * (sky ? weatherGrowth(sky, n) : 1) : 1)
      s.age[n] += elapsed * speed
      if (n < 3) tail = Math.min(tail, Math.max(0, passed - (threshold - was) / speed))
      if (was < threshold && s.age[n] + 1e-7 >= threshold) {
        s.age[n] = Math.max(threshold, s.age[n])
        awarded(spotId(i, n))
      }
    }
  }
}
// Repeat sightings use a bounded low-discrepancy sequence. No missed
// windows, rerolls on load or loop over a long absence. A later visit
// can add a record without replacing the illustrated entry.
export function record(p: PlaceLife, home: number, site: number, seed: number) {
  const species = animals[home][site]
  const visits = Math.max(
    0,
    1 + Math.floor((p.age[site] - duration(home, site)) / [360, 640, 1100, 2200][site])
  )
  let record = 0
  const offset = (((seed >>> 3) % 101) + spotId(home, site) * 23) % 101
  for (let i = 0; i < Math.min(visits, 101); i++) {
    const f = ((offset + 37 * i) % 101) / 100
    record = Math.max(record, Math.round(species.size * (0.74 + 0.88 * f * f)))
  }
  return { visits, record }
}
export const sizeText = (mm: number) =>
  mm >= 1000 ? (mm / 1000).toFixed(2) + ' m' : (mm / 10).toFixed(1) + ' cm'
export const spanText = (seconds: number) => {
  const m = Math.floor(seconds / 60),
    h = Math.floor(m / 60)
  return h > 47
    ? Math.floor(h / 24) + 'd ' + (h % 24) + 'h'
    : h > 0
      ? h + 'h ' + (m % 60) + 'm'
      : m > 0
        ? m + ' min'
        : 'A moment'
}
const index = (n: number, max: number, min = 0) => Number.isInteger(n) && n >= min && n < max
export function validLife(
  s: Life,
  n: number,
  fish: Tank['roster'] | ReturnType<Tank['save']>['residents'],
  elapsed: number
) {
  const limit = fish.length
  if (
    !s ||
    !n ||
    !Array.isArray(s.places) ||
    s.places.length !== n ||
    n > animals.length ||
    !index(s.last, 8640000000000000) ||
    typeof s.away !== 'boolean' ||
    typeof s.collect !== 'boolean' ||
    !Number.isFinite(s.paid) ||
    s.paid < 0 ||
    s.paid >= 60
  )
    return false
  if (
    typeof s.single !== 'boolean' ||
    (s.guided !== undefined && typeof s.guided !== 'boolean') ||
    (s.berth !== undefined && (!s.single || !index(s.berth, n))) ||
    typeof s.natural !== 'boolean' ||
    !Array.isArray(s.addresses) ||
    s.addresses.length !== limit ||
    !s.addresses.every((i) => index(i, n + Number(s.single && n === animals.length))) ||
    s.places.some((_, i) => !s.addresses.includes(i)) ||
    !Array.isArray(s.project) ||
    new Set(s.project).size !== s.project.length ||
    !s.project.every((i) => index(i, n))
  )
    return false
  if (
    !s.places.every(
      (p, i) =>
        !!p &&
        index(p.focus, 4) &&
        Array.isArray(p.age) &&
        p.age.length === 4 &&
        p.age.every((v) => Number.isFinite(v) && v >= 0 && v <= 1e13) &&
        (!p.age[3] || fullGarden(i, p)) &&
        Array.isArray(p.friend) &&
        p.friend.length === 3 &&
        p.friend.every((v) => index(v, limit, -1)) &&
        index(p.pin, 4, -1) &&
        (p.pin === -1 || settled(i, p, p.pin))
    )
  )
    return false
  if (
    !s.places.every(
      (p, i) => validPhotos(p, i) && (p.exhibit === undefined || validExhibit(p.exhibit, i, s, fish))
    )
  )
    return false
  for (const [id, home] of s.places.entries()) {
    const c = home.court
    if (c === undefined) continue
    if (
      !s.single ||
      !c ||
      typeof c.on !== 'boolean' ||
      !Number.isFinite(c.progress) ||
      c.progress < 0 ||
      c.progress > 1
    )
      return false
    if (c.pair === null) {
      if (c.progress !== 0) return false
      continue
    }
    if (
      !Array.isArray(c.pair) ||
      c.pair.length !== 2 ||
      !c.pair.every((i) => index(i, limit) && s.addresses[i] === id)
    )
      return false
    const [x, y] = c.pair
    if (x === y || fish[x].kind !== fish[y].kind) return false
    const kin = fish.map(({ kind, profile }, id) => ({ id, kind, profile }))
    if (related(kin[x], kin[y], kin)) return false
  }
  if (s.nest !== null) {
    const r = s.nest
    if (
      !r ||
      !index(r.a, limit) ||
      !index(r.b, limit) ||
      !Number.isFinite(r.next) ||
      r.next < 0 ||
      r.next > elapsed + (s.single ? 5401 : 601)
    )
      return false
    const a = fish[r.a],
      b = fish[r.b]
    const relatives = fish.map(({ kind, profile }, id) => ({ id, kind, profile }))
    if (r.a === r.b || a.kind !== b.kind || related(relatives[r.a], relatives[r.b], relatives)) return false
  }
  const log = s.log
  if (log === null) return true
  return (
    !!log &&
    [log.duration, log.shells, log.xp, log.pearls, log.grown, log.gifts, log.goals].every((v) =>
      index(v, 1e11)
    ) &&
    Array.isArray(log.hatched) &&
    log.hatched.length <= (s.single ? 90 : 30) &&
    new Set(log.hatched).size === log.hatched.length &&
    log.hatched.every((i) => index(i, limit) && fish[i].profile.origin === 'Hatched') &&
    Array.isArray(log.finds) &&
    log.finds.length <= 4 * n &&
    new Set(log.finds).size === log.finds.length &&
    log.finds.every((i) => index(i, n * 4) && settled(Math.floor(i / 4), s.places[Math.floor(i / 4)], i % 4))
  )
}
