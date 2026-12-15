// Fish keep a few firsts, even after changing homes or swimming partners.
// The short tuple is the on-disk format. A full album may have 1,000 fish.
import { skies } from './ecology.ts'
import type { Fish, Tank } from './tank.ts'
import type { Profile } from './genetics.ts'
export const moments = [
  'welcome',
  'meal',
  'pat',
  'snack',
  'game',
  'hat',
  'buddy',
  'duet',
  'child',
  'grown',
  'ribbon',
  'friend',
  'spot',
  'habit',
  'family',
  'song'
] as const
export type EventId = (typeof moments)[number]
export type Stamp = [
  event: EventId,
  day: number,
  minute: number,
  place: number,
  season: number,
  weather: number,
  hat: number,
  detail: number
]
export const noteLimit = 108
export function noteText(text: string) {
  const plain = text
    .replace(/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
  return Array.from(plain).slice(0, noteLimit).join('')
}
export function writeNote(t: Tank, f: Fish, text: string) {
  if (!f || t.roster[f.id] !== f || typeof text !== 'string') return false
  const note = noteText(text)
  if (note) f.profile.note = note
  else delete f.profile.note
  t.keeper.version++
  return true
}
export function remember(t: Tank, f: Fish, event: EventId, detail = -1) {
  const p = f.profile
  if (p.keepsakes?.some((record) => record[0] === event)) return
  if (
    event === 'child' &&
    t.roster.some((g) => g.id < detail && g.profile.origin === 'Hatched' && g.profile.parents?.includes(f.id))
  )
    return
  if (event === 'ribbon' && t.keeper.awards.some((a) => a.fish === f.id && a.show !== detail)) return
  if (event === 'spot' && t.keeper.moments.some((m) => m.fish === f.id)) return
  const e = t.eco
  const stamp: Stamp = [
    event,
    e.day,
    Math.floor(e.hour * 60) % 1440,
    t.keeper.place,
    e.season,
    skies.indexOf(e.sky),
    p.hat,
    detail
  ]
  ;(p.keepsakes ??= []).push(stamp)
  t.keeper.version++
}
const within = (n: number, size: number) => Number.isInteger(n) && n >= 0 && n < size
export function validMemories(
  p: Profile,
  id: number,
  all: { profile: Profile }[],
  day: number,
  rooms: number[],
  hats: number[],
  ribbons: { show: number; fish: number }[],
  meals: number,
  spots: number
) {
  if (
    p.note !== undefined &&
    (!p.note || typeof p.note !== 'string' || p.note.length > 2 * noteLimit || noteText(p.note) !== p.note)
  )
    return false
  if (p.keepsakes === undefined) return true
  if (!Array.isArray(p.keepsakes) || p.keepsakes.length > moments.length) return false
  const seen = new Set<EventId>()
  for (const stamp of p.keepsakes) {
    if (!Array.isArray(stamp) || stamp.length !== 8) return false
    const [event, d, minute, place, season, sky, hat, detail] = stamp
    if (
      !moments.includes(event) ||
      seen.has(event) ||
      !within(d, day + 1) ||
      d < 1 ||
      !within(minute, 1440) ||
      !rooms.includes(place) ||
      !within(season, 4) ||
      !within(sky, skies.length) ||
      !(hat === -1 || hats.includes(hat))
    )
      return false
    seen.add(event)
    switch (event) {
      case 'hat':
        if (hat === -1 || detail !== -1) return false
        break
      case 'snack':
        if (!within(detail, meals)) return false
        break
      case 'spot':
        if (!within(detail, spots)) return false
        break
      case 'ribbon':
        if (!Array.isArray(ribbons) || !ribbons.some((entry) => entry?.fish === id && entry.show === detail))
          return false
        break
      case 'buddy':
      case 'duet':
      case 'child':
        if (!within(detail, all.length) || detail === id) return false
        if (
          event === 'child' &&
          (!Array.isArray(all[detail]?.profile?.parents) || !all[detail].profile.parents!.includes(id))
        )
          return false
        break
      default:
        if (detail !== -1) return false
    }
  }
  return true
}

// Old saves may already have hatches, outings or awards. Use real dates
// retained by those records, and leave unrecorded times and places empty.
export type Memory = {
  event: EventId
  day: number
  minute?: number
  place?: number
  season?: number
  sky?: number
  hat?: number
  detail: number
}
export function memories(t: Tank, f: Fish) {
  const p = f.profile,
    k = t.keeper
  const list: Memory[] = []
  const add = (record: Memory) => {
    if (!list.some((row) => row.event === record.event)) list.push(record)
  }
  for (const [event, day, minute, place, season, sky, hat, detail] of p.keepsakes ?? []) {
    add({ event, day, minute, place, season, sky, hat, detail })
  }
  add({ event: 'welcome', day: p.born, detail: -1 })
  const first = t.roster.find((b) => b.profile.origin === 'Hatched' && b.profile.parents?.includes(f.id))
  if (first) add({ event: 'child', day: first.profile.born, detail: first.id })
  const spot = k.moments.find((row) => row.fish === f.id)
  if (spot) add({ event: 'spot', day: spot.day, place: spot.place, season: spot.season, detail: spot.spot })
  const show = k.awards.find((row) => row.fish === f.id)
  if (show) add({ event: 'ribbon', day: show.day, detail: show.show })
  // Records on the same day keep the order in which they were taken.
  // A clock can be set backwards to choose a different light.
  list.sort((a, b) => a.day - b.day || Number(b.event === 'welcome') - Number(a.event === 'welcome'))
  return list.reverse()
}
