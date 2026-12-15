import type { Fish, Tank } from './tank.ts'
import type { Profile, Pair } from './genetics.ts'
import { favoriteDish, flavors, recipes } from './tea.ts'

// Parties follow elapsed reef days, even when the sky or season is held.
// Neither the system date nor time spent away can expire an invitation.
export type Party = { day: number; place: number; season: number; icing: number; guests: Pair }
export type Invitation = { photo: Party; open: boolean; start: number }
export const yearOf = (born: number, day: number) => Math.max(0, Math.floor((day - born) / 8))
export const anniversary = (f: Fish, day: number) => f.profile.born + (yearOf(f.profile.born, day) + 1) * 8
export function occasion(f: Fish, day: number) {
  const n = yearOf(f.profile.born, day)
  return n === 0
    ? f.profile.origin === 'Hatched'
      ? 'Hatch party'
      : 'Welcome party'
    : n === 1
      ? 'First reef birthday'
      : 'Reef birthday · ' + n
}
export const canHost = (f: Fish, day: number) => {
  const recent = f.profile.parties?.at(-1)
  return !recent || yearOf(f.profile.born, recent.day) < yearOf(f.profile.born, day)
}
function index(n: number, size: number) {
  return Number.isInteger(n) && n >= 0 && n < size
}
function valid(seats: Party, id: number, count: number, rooms: number[]) {
  return (
    !!seats &&
    Number.isInteger(seats.day) &&
    seats.day >= 1 &&
    rooms.includes(seats.place) &&
    index(seats.season, 4) &&
    index(seats.icing, flavors.length) &&
    Array.isArray(seats.guests) &&
    seats.guests.length === 2 &&
    seats.guests[0] !== seats.guests[1] &&
    seats.guests.every((n) => index(n, count) && n !== id)
  )
}
export function validParties(
  p: Profile,
  id: number,
  residents: { profile: Profile }[],
  rooms: number[],
  day: number
) {
  const list = p.parties
  if (list === undefined) return true
  if (!Array.isArray(list) || !list.length || list.length > yearOf(p.born, day) + 1) return false
  let last = -1
  for (const scene of list) {
    if (!valid(scene, id, residents.length, rooms) || scene.day > day || scene.day < p.born) return false
    if (!scene.guests.every((i) => residents[i]?.profile?.born <= scene.day)) return false
    const year = yearOf(p.born, scene.day)
    if (year <= last) return false
    last = year
  }
  return true
}
function pickGuests(t: Tank, f: Fish): Pair {
  const p = f.profile
  const near = [
    ...(p.parents ?? []),
    p.buddy,
    ...t.roster.filter((g) => g.profile.parents?.includes(f.id)).map((g) => g.id),
    ...t.roster.filter((g) => g.profile.favorite).map((g) => g.id),
    ...t.fish.map((g) => g.id),
    ...t.roster.map((g) => g.id)
  ]
  const ids = new Set<number>()
  for (const id of near) {
    if (id !== undefined && id !== f.id) ids.add(id)
    if (ids.size === 2) break
  }
  return Array.from(ids) as Pair
}
export function invitation(t: Tank, f: Fish, index?: number): Invitation {
  const day = t.eco.day
  const entry =
    index === undefined ? (canHost(f, day) ? undefined : f.profile.parties?.at(-1)) : f.profile.parties?.[index]
  return entry
    ? { photo: structuredClone(entry), open: false, start: -100 }
    : {
        photo: {
          day,
          place: t.keeper.place,
          season: t.eco.season,
          icing: recipes[favoriteDish(f.profile.genes)].mix[0],
          guests: pickGuests(t, f)
        },
        open: true,
        start: -100
      }
}
export function inviteGuest(t: Tank, f: Fish, draft: Invitation, seat: 0 | 1, id: number) {
  if (
    !draft.open ||
    !t.roster[id] ||
    id === f.id ||
    id === draft.photo.guests[1 - seat] ||
    !index(id, t.roster.length)
  )
    return false
  draft.photo.guests[seat] = id
  return true
}
export function keepParty(t: Tank, f: Fish, draft: Invitation) {
  if (
    !f ||
    f !== t.roster[f.id] ||
    !draft.open ||
    !canHost(f, t.eco.day) ||
    !valid(draft.photo, f.id, t.roster.length, t.keeper.places)
  )
    return false
  const p = f.profile,
    now = t.eco.day
  if (now < p.born || draft.photo.guests.some((id) => t.roster[id].profile.born > now)) return false
  const photo = draft.photo
  photo.day = now
  photo.place = t.keeper.place
  photo.season = t.eco.season
  const album = (p.parties ??= [])
  album.push(structuredClone(photo))
  draft.open = false
  draft.start = t.frameTime
  return true
}
