// The six homes are separate ecosystems with a shared, permanent family album.
// Schools can still visit other scenery without changing a fish's address.
import { lastTank, vessels } from './journey.ts'
import { allFinds, fullGarden, newCourt, newPlace, settled, type Life } from './shallows.ts'
import type { Tank } from './tank.ts'
import { finishParade } from './parade.ts'
export const works = [
  ['Pier house', 60, 0, 'A waterside workshop adds 2 shells per minute.'],
  ['Root bridge', 130, 3, 'A nursery sheltered by ferns shortens the interval between broods.'],
  ['Pearl pavilion', 245, 6, 'Clean water grows pearls 50% faster.'],
  ['Boat house', 390, 9, 'The keeper earns 2 more XP per minute.'],
  ['Wind pump', 600, 14, 'The current reaches your other habitats twice as fast.'],
  ['Observatory', 950, 20, 'An aurora lights up every home after dark.']
] as const
export function residents(l: Life, id: number) {
  const result: number[] = []
  l.addresses.forEach((n, i) => {
    if (n === id) result.push(i)
  })
  return result
}
export function occupancy(l: Life, id: number) {
  return l.addresses.reduce((n, i) => n + Number(i === id), 0)
}
export function visibleGroup(l: Life, id: number) {
  return residents(l, id).slice(0, vessels[id].capacity)
}
// Once all six tanks are open, excess fish can live in the reserve.
// It has no display of its own. Its residents can still join any school.
export const reserve = vessels.length
export const homeName = (id: number) => vessels[id]?.name ?? 'Reserve'
export function findSpace(l: Life, current: number, parents: readonly number[] | null = null) {
  if (!l.single) return current
  const room = (home: number) =>
    l.places[home] && occupancy(l, home) + Number(l.berth === home) < vessels[home].capacity
  if (parents && l.berth !== undefined) return l.berth
  // Look for a shared family home first, even if the keeper is elsewhere.
  if (parents) {
    const [a, b] = parents.map((id) => l.addresses[id])
    if (a === b && room(a)) return a
  }
  if (room(current)) return current
  const open = l.places.findIndex((_, i) => room(i))
  return open >= 0 ? open : reserve
}
export function restoreHome(t: Tank, id: number) {
  const k = t.keeper,
    l = k.life,
    j = k.journey
  if (!l || !j || j.current !== id || !l.places[id] || k.editing || t.play || k.preview !== null) return false
  const members = visibleGroup(l, id)
  if (!members.length) return false
  if (k.parade.home && !finishParade(t, true)) return false
  if (k.place !== 0) k.travel(0)
  t.showSchool({ place: null, members })
  return true
}
export function mayMove(s: Life, fish: number, to: number) {
  const from = s.addresses[fish]
  if (!Number.isInteger(fish) || !Number.isInteger(to) || from === undefined || from === to) return false
  if (from !== reserve && occupancy(s, from) <= 1) return false
  if (to === reserve) return s.single && s.places.length === reserve
  return !!s.places[to] && occupancy(s, to) + Number(s.berth === to) < vessels[to].capacity
}
// A direct exchange keeps every bed occupied, even for a lone founder
// or with all 90 places filled. Check both addresses again on confirmation.
export function maySwap(l: Life, fish: number, to: number) {
  const from = l.addresses[fish]
  return (
    l.single &&
    Number.isInteger(fish) &&
    from !== undefined &&
    Number.isInteger(to) &&
    from !== to &&
    occupancy(l, to) > 0 &&
    (!!l.places[to] || (to === reserve && l.places.length === reserve))
  )
}
export function clearCourt(l: Life, home: number, fish: number) {
  const c = l.places[home]?.court
  if (c?.pair?.includes(fish)) {
    c.pair = null
    c.progress = 0
  }
}
export function rehouse(t: Tank, fish: number, from: number, to: number, other?: number) {
  const k = t.keeper,
    l = k.life,
    j = k.journey
  if (
    !l ||
    !j ||
    l.addresses[fish] !== from ||
    !(other === undefined
      ? mayMove(l, fish, to)
      : maySwap(l, fish, to) && Number.isInteger(other) && l.addresses[other] === to) ||
    t.play ||
    k.editing ||
    k.preview !== null
  )
    return false
  if (k.parade.home && !finishParade(t, true)) return false
  clearCourt(l, from, fish)
  if (other !== undefined) clearCourt(l, to, other)
  l.addresses[fish] = to
  if (other !== undefined) l.addresses[other] = from
  for (const id of [from, to]) {
    const home = j.homes[id]
    if (home && l.single) home.members = visibleGroup(l, id)
    if (j.current === id && l.single) restoreHome(t, id)
  }
  k.version++
  return true
}
export function launchHome(t: Tank, id: number, leader: number) {
  const k = t.keeper,
    j = k.journey!,
    l = k.life!
  l.places.push(l.single ? { ...newPlace(), court: newCourt() } : newPlace())
  // The keeper selects the pioneer on the purchase page. During migration
  // existing displays retain their schools.
  const from = l.addresses[leader]
  clearCourt(l, from, leader)
  l.addresses[leader] = id
  if (!l.single) return
  const previous = j.homes[from]
  if (previous) previous.members = visibleGroup(l, from)
  t.showSchool({ members: [leader], place: null })
}
export function pioneer(t: Tank, id = -1) {
  const l = t.keeper.life
  if (!l) return -1
  const home = t.keeper.journey!.current
  const eligible = (f: number) =>
    Number.isInteger(f) &&
    f >= 0 &&
    f < t.roster.length &&
    (l.addresses[f] === reserve || occupancy(l, l.addresses[f]) > 1)
  if (id >= 0) return eligible(id) ? id : -1
  // Prefer a descendant for a new home, leaving an established pair
  // together. A keeper can still pick a different resident.
  if (l.single) {
    const founder = t.fish.find(
      (f) =>
        l.addresses[f.id] === home &&
        eligible(f.id) &&
        f.profile.parents &&
        !l.places[home].court?.pair?.includes(f.id) &&
        f.id !== l.nest?.a &&
        f.id !== l.nest?.b &&
        !t.keeper.egg?.parents.includes(f.id)
    )
    if (founder) return founder.id
  }
  return (
    t.fish.find((f) => l.addresses[f.id] === home && eligible(f.id))?.id ??
    t.roster.find((f) => eligible(f.id))?.id ??
    -1
  )
}
export function projectNeeds(t: Tank, id: number) {
  const k = t.keeper,
    s = k.life
  if (!s?.places[id] || !works[id] || s.project.includes(id)) return null
  const [, shells, pearls] = works[id]
  const local = s.places[id].age.reduce((n, _, i) => n + Number(settled(id, s.places[id], i)), 0)
  const needed = id < 2 && !s.single ? 1 : id < 4 ? 2 : 3
  return {
    shells,
    pearls,
    local,
    needed,
    ready: local >= needed && k.shells >= shells && k.garden.pearls >= pearls
  }
}
export function buildProject(t: Tank, id: number) {
  const k = t.keeper,
    s = k.life,
    cost = projectNeeds(t, id)
  if (!s || !Number.isInteger(id) || !cost?.ready || k.journey?.current !== id) return false
  k.shells -= cost.shells
  k.garden.pearls -= cost.pearls
  s.project.push(id)
  k.counts.purchases++
  k.reward(0, 25 * (id + 1))
  return true
}
export function completeSanctuary(l: Life) {
  return (
    l.places.length === lastTank + 1 &&
    l.project.length === l.places.length &&
    allFinds(l).length === 4 * l.places.length &&
    l.places.every((p, i) => fullGarden(i, p) && occupancy(l, i) >= i + 2)
  )
}
