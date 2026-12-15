// This is a permanent dedication, not a collection that has to stay
// equipped. Moving a featured fish never takes a completed exhibit away.
import { word, type Profile } from './genetics.ts'
import { species } from './species.ts'
import type { Life } from './shallows.ts'
import type { Tank } from './tank.ts'

type RecordFish = { kind: number; profile: Profile }
export type Exhibit = { founders: number[]; shown: boolean }
export const exhibits = [
  {
    name: 'Pebble arch',
    need: 2,
    shells: 95,
    pearls: 1,
    reward: '1 extra shell per minute',
    match: 'A parent and their own offspring',
    tip: 'Choose a parent and a child from the same branch of the family tree.'
  },
  {
    name: 'Fern refuge',
    need: 3,
    shells: 190,
    pearls: 3,
    reward: '25% faster wildlife growth here and in every other tank',
    match: 'Three different species',
    tip: 'Try bringing a new species into the hollow from another tank.'
  },
  {
    name: 'Pearl reef',
    need: 3,
    shells: 370,
    pearls: 8,
    reward: '25% extra pearl growth',
    match: 'Three different visible colors',
    tip: 'A natural coat counts as its own color. Hidden colors can appear in the next generation.'
  },
  {
    name: 'Lantern walk',
    need: 2,
    shells: 590,
    pearls: 14,
    reward: '1 extra XP per minute',
    match: 'A glowing fish and a fish without a glow',
    tip: 'A star charm and a pearl wish in the nursery can guarantee a glow.'
  },
  {
    name: 'Cloud spires',
    need: 3,
    shells: 880,
    pearls: 24,
    reward: '1 extra shell and 1 XP per minute',
    match: 'Three different tail shapes',
    tip: 'Look for classic, fan, ribbon or forked tails in the shop or family album.'
  },
  {
    name: 'Moon gate',
    need: 3,
    shells: 1400,
    pearls: 38,
    reward: '2 extra shells per minute and a trail of stars',
    match: 'Three generations in one direct line',
    tip: 'Start with a parent, choose one of their children, then a child of that fish.'
  }
] as const

export const exhibitCount = (l: Life) => l.places.filter((p) => p.exhibit).length
export const exhibitOn = (l: Life | undefined, i: number) => Number(!!l?.places[i]?.exhibit)
export const exhibited = (l: Life | undefined, i: number) => !!l?.places[i]?.exhibit?.shown
export function showcaseTag(f: RecordFish, home: number) {
  const { profile: p, kind } = f,
    g = p.genes
  switch (home) {
    case 1:
      return species[kind].name
    case 2:
      return word('color', g.color[0], kind)
    case 3:
      return g.glow[0] ? word('glow', g.glow[0], kind) : 'No glow'
    case 4:
      return word('tail', g.tail[0], kind) + ' tail'
    default:
      return 'Gen ' + p.generation
  }
}

export function qualifies(roster: RecordFish[], home: number, ids: number[]) {
  const spec = exhibits[home]
  if (
    !spec ||
    !Array.isArray(ids) ||
    ids.length !== spec.need ||
    new Set(ids).size !== ids.length ||
    !ids.every((i) => Number.isInteger(i) && i >= 0 && i < roster.length)
  )
    return false
  if (home === 0 || home === 5) {
    const child = (a: number, b: number) => roster[b].profile.parents?.includes(a)
    // Order does not matter. For three generations the middle fish must
    // be a child of one selection and a parent of the other.
    if (home === 0) return !!(child(ids[0], ids[1]) || child(ids[1], ids[0]))
    return ids.some((mid) => ids.some((a) => child(a, mid) && ids.some((b) => a !== b && child(mid, b))))
  }
  if (home === 3) return ids.filter((i) => !!roster[i].profile.genes.glow[0]).length === 1
  return new Set(ids.map((i) => showcaseTag(roster[i], home))).size === spec.need
}

export function candidates(t: Tank, home: number) {
  const l = t.keeper.life
  if (!l?.places[home]) return []
  return l.addresses.flatMap((x, id) => (x === home ? [id] : []))
}

// Keep the hint cheap in an old album of 1,000 fish. Only the residents
// of this particular habitat are candidates, never every possible trio.
export function suggest(t: Tank, home: number) {
  const ids = candidates(t, home)
  if (home === 0 || home === 5) {
    const present = new Set(ids)
    for (const child of ids)
      for (const parent of t.roster[child].profile.parents ?? []) {
        if (!present.has(parent)) continue
        if (home === 0) return [parent, child]
        for (const elder of t.roster[parent].profile.parents ?? [])
          if (present.has(elder)) return [elder, parent, child]
      }
  } else {
    const set = new Map<string, number>()
    for (const id of ids) {
      const f = t.roster[id]
      const key = home === 3 ? String(!!f.profile.genes.glow[0]) : showcaseTag(f, home)
      if (!set.has(key)) set.set(key, id)
      if (set.size === exhibits[home].need) return [...set.values()]
    }
  }
  return []
}
export function exhibitStatus(t: Tank, home: number, ids: number[]) {
  const k = t.keeper,
    l = k.life,
    p = l?.places[home],
    spec = exhibits[home]
  if (!spec || !l || !p || !Number.isInteger(home) || home !== k.journey?.current)
    return 'Visit this tank first.'
  if (!l.project.includes(home)) return 'Restore the shoreline building first.'
  if (!Array.isArray(ids) || ids.some((i) => l.addresses[i] !== home)) return 'Choose residents of this tank.'
  if (ids.length < spec.need) return 'Choose ' + (spec.need - ids.length) + ' more.'
  if (!qualifies(t.roster, home, ids)) return spec.tip
  if (!p.exhibit) {
    const costs = [
      k.shells < spec.shells ? spec.shells - k.shells + ' shells' : '',
      k.garden.pearls < spec.pearls ? spec.pearls - k.garden.pearls + ' pearls' : ''
    ].filter(Boolean)
    if (costs.length) return 'Still needed · ' + costs.join(' and ')
  }
  return ''
}
export function openExhibit(t: Tank, home: number, ids: number[]) {
  const k = t.keeper
  if (exhibitStatus(t, home, ids)) return false
  const p = k.life!.places[home],
    spec = exhibits[home]
  if (!p.exhibit) {
    k.shells -= spec.shells
    k.garden.pearls -= spec.pearls
    k.counts.purchases++
    k.reward(0, 25 * (home + 1))
  }
  p.exhibit = { founders: [...ids], shown: true }
  k.version++
  return true
}
export function validExhibit(e: Exhibit, i: number, l: Life, roster: RecordFish[]) {
  return !!e && typeof e.shown === 'boolean' && l.project.includes(i) && qualifies(roster, i, e.founders)
}
