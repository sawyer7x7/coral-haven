import { islandHat, shopHats, souvenirs } from './genetics.ts'
import type { Profile } from './genetics.ts'
import type { Fish, Tank } from './tank.ts'
import type { Keeper, KeeperSave } from './keeper.ts'

// Activities rely on lasting achievements, so a long-standing aquarium
// receives the same credit as a new player following the map from day one.
export type Seal = { island: number; fish: number; day: number; season: number }
type Progress = Pick<KeeperSave, 'counts' | 'fieldNotes' | 'recipes' | 'helpers' | 'awards' | 'memories'>
type Task = { label: string; to: string; target: number; total: number }
const mission = (label: string, to: string, target: number, total: number | undefined): Task => ({
  label,
  to,
  target,
  total: total ?? 0
})

export function tasks(k: Progress, i: number) {
  const c = k.counts
  switch (i) {
    case 0:
      return [mission('Feed the school', 'feed', 1, c.feeds), mission('Give a fish a pat', 'pat', 1, c.pats)]
    case 1:
      return [
        mission('Plant a coral', 'garden', 1, c.plants),
        mission('Gather three pearls', 'garden', 3, c.pearls)
      ]
    case 2:
      return [
        mission('Hatch a baby', 'nursery', 1, c.hatches),
        mission('Throw a fish party', 'party', 1, c.parties)
      ]
    case 3:
      return [
        mission('Hatch a new glow', 'nursery', 1, c.mutations),
        mission('Craft a decoration', 'workshop', 1, c.crafts)
      ]
    case 4:
      return [
        mission('Try two recipes', 'cafe', 2, k.recipes?.length),
        mission('Make a best friend', 'friend', 1, c.besties)
      ]
    case 5:
      return [
        mission('Reach generation 3', 'family', 3, c.generations),
        mission('Find three glows', 'glows', 3, c.found)
      ]
    case 6:
      return [
        mission('Adopt a reef helper', 'helpers', 1, k.helpers?.length),
        mission('Meet a guest', 'guests', 1, k.memories?.length)
      ]
    case 7:
      return [
        mission('Adopt an offshore fish', 'offshore', 1, c.offshore),
        mission('Send a parcel', 'parcels', 1, c.parcels)
      ]
    case 8:
      return [
        mission('Win a show ribbon', 'fair', 1, k.awards?.length),
        mission('Hatch a Dream fish', 'dreams', 1, c.dreamers)
      ]
    case 9:
      return [
        mission('Adopt a pond friend', 'pond', 1, c.pond),
        mission('Watch three habits', 'field', 3, k.fieldNotes?.filter((r) => r.watched).length)
      ]
    default:
      return []
  }
}
export const markAt = (k: Keeper, i: number) => k.passport.find((m) => m.island === i)
function finished(k: Progress, i: number) {
  const jobs = tasks(k, i)
  return jobs.length === 2 && jobs.every((job) => job.total >= job.target)
}
export function waitingAt(k: Keeper, i: number) {
  return !markAt(k, i) && finished(k, i)
}
export const upcoming = (k: Keeper) => souvenirs.findIndex((_, i) => waitingAt(k, i))
export function stamp(t: Tank, i: number, guide: Fish) {
  const k = t.keeper
  if (
    !guide ||
    t.roster[guide.id] !== guide ||
    guide.profile.born > t.eco.day ||
    !waitingAt(k, i) ||
    k.hats.includes(islandHat(i))
  )
    return false
  k.passport.push({ island: i, fish: guide.id, day: t.eco.day, season: t.eco.season })
  k.hats.push(islandHat(i))
  k.reward(0, 12)
  guide.happy = 3
  return true
}
export function validPassport(k: KeeperSave, all: { profile: Profile }[], today: number) {
  const list = k.passport ?? []
  const hats = k.hats.filter((i) => i >= shopHats.length)
  if (!Array.isArray(list) || list.length !== hats.length || k.passport === null) return false
  const seen = new Set<number>()
  for (const p of list) {
    if (
      !p ||
      !Number.isInteger(p.island) ||
      seen.has(p.island) ||
      !hats.includes(islandHat(p.island)) ||
      !Number.isInteger(p.day) ||
      p.day < 1 ||
      p.day > today ||
      !Number.isInteger(p.season) ||
      p.season < 0 ||
      p.season > 3 ||
      !Number.isInteger(p.fish) ||
      !all[p.fish]?.profile ||
      all[p.fish].profile.born > p.day ||
      !finished(k, p.island)
    )
      return false
    seen.add(p.island)
  }
  return true
}
