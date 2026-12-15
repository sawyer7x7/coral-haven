import type { Tank, Fish } from './tank.ts'
import type { Weather } from './ecology.ts'
import { related, youthLeft, type Pair } from './genetics.ts'
import { occupancy, residents } from './estates.ts'
import { vessels } from './journey.ts'
import { species } from './species.ts'
import { newCourt, type Life } from './shallows.ts'

// These preferences are game rules. Each row is keyed to a species, never
// to a shop variant, a display school or a saved fish's name.
const profile = (weather: Exclude<Weather, 'Storm'>, spaces: number, minutes: number) => ({
  weather,
  spaces,
  minutes
})
export const affinities = [
  profile('Clear', 4, 9), // clownfish
  profile('Cloudy', 4, 10), // blue tang
  profile('Clear', 7, 11), // yellow tang
  profile('Cloudy', 11, 15), // emperor
  profile('Clear', 11, 17), // idol
  profile('Rain', 7, 12), // copperband
  profile('Clear', 7, 11), // anthias
  profile('Rain', 4, 9), // chromis
  profile('Cloudy', 11, 15), // dogface
  profile('Cloudy', 4, 10), // gramma
  profile('Rain', 7, 13), // cardinalfish
  profile('Clear', 11, 14), // longnose
  profile('Cloudy', 16, 18), // mandarin
  profile('Clear', 16, 19), // cowfish
  profile('Rain', 4, 10), // koi
  profile('Rain', 4, 8), // cory
  profile('Clear', 7, 12), // fantail
  profile('Cloudy', 7, 14), // betta
  profile('Rain', 11, 18) // axolotl
]
export const weatherWord = { Clear: 'clear skies', Cloudy: 'cloud cover', Rain: 'rain', Storm: 'a storm' }
export const checkEvery = 20
export const eggSeconds = (level: number, match = false) => (8 - level) * (match ? 45 : 60)
export const parentRest = (level: number) => (32 - 4 * level) * 60

// A scheduled or hand-picked pair can use the last berth. Spontaneous
// nests leave a spare place for a keeper's next adoption.
export function pairProblem(t: Tank, a: Fish, b: Fish) {
  const k = t.keeper,
    l = k.life!
  const home = l.addresses[a.id]
  if (home !== l.addresses[b.id] || !l.places[home]) return 'Move both fish into the same tank'
  if (occupancy(l, home) >= vessels[home].capacity) return 'Make room in ' + vessels[home].name + ' for an egg'
  if (t.eco.sky === 'Storm') return 'Nesting resumes after the storm'
  if (t.eco.health < 0.7) return 'Let the water recover before nesting'
  return ''
}

export function chosenHere(l: Life, home: number) {
  const s = l.nest
  return !!s && l.addresses[s.a] === home && l.addresses[s.b] === home
}
function pick(t: Tank, home: number, ready: boolean): Pair | null {
  const k = t.keeper,
    l = k.life!,
    spec = vessels[home]
  const group = residents(l, home)
  if (group.length < 2 || group.length + 1 >= spec.capacity || chosenHere(l, home)) return null
  let best: Pair | null = null,
    score = -Infinity
  for (let i = 0; i < group.length; i++) {
    const a = t.roster[group[i]],
      pref = affinities[a.kind]
    if (a.id === l.nest?.a || a.id === l.nest?.b || pref.spaces > spec.capacity || (ready && k.eligible(a)))
      continue
    for (let j = i + 1; j < group.length; j++) {
      const b = t.roster[group[j]]
      if (
        b.id === l.nest?.a ||
        b.id === l.nest?.b ||
        b.kind !== a.kind ||
        (ready && k.eligible(b)) ||
        related(a, b, t.roster)
      )
        continue
      if (!ready) {
        const rank = -Math.max(
          a.profile.restUntil - k.time,
          b.profile.restUntil - k.time,
          youthLeft(a.age, true),
          youthLeft(b.age, true),
          0
        )
        if (rank > score) {
          best = [a.id, b.id]
          score = rank
        }
        if (rank === 0) return best
        continue
      }
      // Favor the weather and close friends. Adults that have not laid
      // before get a turn, even in a school with many siblings.
      const rank =
        Number(t.eco.sky === pref.weather) * 6 +
        Number(a.profile.buddy === b.id || b.profile.buddy === a.id) * 2 +
        Number(!a.profile.restUntil) +
        Number(!b.profile.restUntil) +
        (a.profile.bond + b.profile.bond) / 40 -
        ((a.profile.restUntil + b.profile.restUntil) / Math.max(1, k.time)) * 0.15
      if (rank > score) {
        best = [a.id, b.id]
        score = rank
      }
    }
  }
  return best
}

// Keep the same bond on hold while an adoption uses their extra space.
// The main display and tank wall share these conditions.
export function activePair(t: Tank, home: number, size?: number) {
  const k = t.keeper,
    l = k.life
  const court = l?.places[home]?.court
  if (
    !l?.single ||
    !court?.on ||
    !court.pair ||
    l.berth === home ||
    chosenHere(l, home) ||
    t.eco.health < 0.7 ||
    t.eco.sky === 'Storm' ||
    k.full
  )
    return null
  if ((size ?? occupancy(l, home)) + 1 >= vessels[home].capacity) return null
  return court.pair
}

export function mayCourt(t: Tank) {
  const k = t.keeper,
    l = k.life
  if (!l?.single || k.full || k.egg) return false
  if (l.nest) {
    const { a, b } = l.nest,
      h = l.addresses[a]
    if (
      k.occupied < k.familyLimit &&
      h === l.addresses[b] &&
      l.places[h] &&
      occupancy(l, h) < vessels[h].capacity
    )
      return true
  }
  return l.places.some((p, i) => p.court?.on && !!pick(t, i, false))
}

export function setNatural(t: Tank, home: number, on: boolean) {
  const k = t.keeper,
    p = k.life?.places[home]
  if (!k.life?.single || !p || chosenHere(k.life, home)) return false
  p.court ??= newCourt()
  p.court.on = on
  k.version++
  return true
}

// One quiet nursery serves all ponds. Courtship itself happens in each
// resident tank, including those that aren't on the display. Pairings
// keep their progress through storms, a busy nursery and closing the app.
export function advanceCourts(t: Tank) {
  const k = t.keeper,
    l = k.life!,
    e = t.eco
  if (!l.single || e.sky === 'Storm' || e.health < 0.7 || k.full) return
  const count = l.places.length
  // Rotate priority after each egg so the same home cannot monopolize it.
  let laid = false
  const first = k.rolls % count
  for (let n = 0; n < count; n++) {
    const home = (first + n) % count,
      room = l.places[home],
      court = room.court
    if (!court?.on || home === l.berth || chosenHere(l, home)) continue
    const free = vessels[home].capacity - occupancy(l, home)
    if (free < 2) continue
    const old = court.pair
    if (
      !old ||
      !old.every(
        (id) => l.addresses[id] === home && id !== l.nest?.a && id !== l.nest?.b && !k.eligible(t.roster[id])
      )
    ) {
      court.pair = pick(t, home, true)
      court.progress = 0
      if (old || court.pair) k.version++
    }
    if (!court.pair) continue
    const [a, b] = court.pair.map((i) => t.roster[i])
    const pref = affinities[a.kind]
    if (a.kind !== b.kind || vessels[home].capacity < pref.spaces) continue
    const right = e.sky === pref.weather
    const roominess = 0.76 + (0.48 * free) / vessels[home].capacity
    const cover = 1 + 0.12 * Number(room.friend.some((i) => i === a.id || i === b.id))
    const comfort = a.energy >= 0.64 && b.energy >= 0.64 ? 1.15 : 1
    const delta = (checkEvery * (right ? 1 : 0.38) * roominess * cover * comfort) / (60 * pref.minutes)
    court.progress = Math.min(1, court.progress + delta)
    if (!right || court.progress < 1 || laid || k.egg) continue
    if (k.start(a, b, false, 0, undefined, true)) {
      k.lastEvent = { title: a.profile.name + ' & ' + b.profile.name + ' made a nest in ' + vessels[home].name }
      laid = true
    }
  }
}

export function courtReport(t: Tank, home: number) {
  const k = t.keeper,
    l = k.life!,
    c = l.places[home]?.court
  const group = residents(l, home)
  const room = vessels[home].capacity - group.length
  const p = c?.pair ?? pick(t, home, true)
  const pref = p ? affinities[t.roster[p[0]].kind] : null
  let message = '',
    needsPartner = false
  if (chosenHere(l, home))
    message =
      room < 1
        ? 'No space for another egg. Move a fish to make room.'
        : k.occupied >= k.familyLimit
          ? 'Your chosen pair will rest until the family has more room.'
          : 'Your chosen pair is nesting here. Other tanks can still raise families.'
  else if (l.nest && (group.includes(l.nest.a) || group.includes(l.nest.b)))
    message = 'Your chosen pair lives apart. Bring them together or stop the planned nest.'
  else if (!c?.on) message = 'Natural nesting is paused here. You can still choose a pair.'
  else if (l.berth === home) message = 'An egg already has a place here.'
  else if (room < 2)
    message =
      room === 0
        ? 'This tank is full. Move a fish to make space.'
        : 'Fish leave one space free. You can choose a pair to use it.'
  else if (!p || !pref) {
    const future = pick(t, home, false)
    if (future) {
      const pair = future.map((id) => t.roster[id])
      const rest = Math.max(...pair.map((f) => f.profile.restUntil - k.time))
      const growing = Math.max(...pair.map((f) => youthLeft(f.age, true)))
      const minutes = Math.ceil(Math.max(rest, growing) / 60)
      const span = minutes <= 1 ? 'less than a minute' : 'about ' + minutes + ' minutes'
      message =
        rest > growing ? 'The parents are resting for ' + span + '.' : 'The young need ' + span + ' to grow up.'
    } else {
      const family = group.flatMap((id, i) =>
        group
          .slice(i + 1)
          .filter((j) => t.roster[j].kind === t.roster[id].kind)
          .map((j) => [id, j])
      )
      const large = family.find(([a, b]) => !related(t.roster[a], t.roster[b], t.roster))
      if (large) {
        const kind = t.roster[large[0]].kind
        message =
          species[kind].name + ' need a tank with ' + affinities[kind].spaces + ' places for a natural nest.'
      } else {
        needsPartner = true
        message = family.length
          ? 'These fish share a family. Bring in an unrelated adult of the same species.'
          : 'Give two unrelated adults of the same species a home here.'
      }
    }
  } else if (t.eco.sky === 'Storm') message = 'Sheltering from the storm. Their bond is safe.'
  else if (t.eco.health < 0.7) message = 'They’ll resume when the water recovers.'
  else if ((c?.progress ?? 0) >= 1)
    message = k.egg
      ? 'The pair is waiting for the nursery.'
      : k.settling
        ? 'They’re giving the new hatchling a moment to settle in.'
        : t.eco.sky === pref.weather
          ? 'They’re making a nest.'
          : 'The pair is waiting for ' + weatherWord[pref.weather] + '.'
  else
    message =
      t.eco.sky === pref.weather
        ? 'They bond faster in their favorite weather.'
        : 'Bonding slowly. They nest in ' + weatherWord[pref.weather] + '.'
  return { message, needsPartner, pair: p, progress: c?.progress ?? 0, weather: pref?.weather }
}
