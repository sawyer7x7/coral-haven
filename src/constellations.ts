import { naturalChance, wishPrice, youthLeft } from './genetics.ts'
import type { Pair, Genome } from './genetics.ts'
import { bestPairs, families, overlap } from './planner.ts'
import type { Fish, Tank } from './tank.ts'

// Glow cards still inherit as before. A second light in the carried
// slot adds a night pattern without replacing the visible trait.
export const constellations = [
  ['Butterfly', 1, 2, 'Two petals decided they would rather fly. They waited for a firefly to show them how.'],
  ['Lantern', 1, 3, 'The smallest light in the harbor stays up until the last boat comes home.'],
  ['Leaf frog', 1, 4, 'A green frog sings to each passing cloud. On rainy nights, the clouds sing back.'],
  ['Storybook', 1, 5, 'Between its pages lies a map of every place a sleeping fish has visited.'],
  ['Kite', 1, 6, 'A kite slipped free of its string and discovered that the sky has currents too.'],
  ['Strawberry', 2, 3, 'Each seed holds a little summer afternoon. Save the sweetest one for a friend.'],
  ['Water lily', 2, 4, 'The first lily to bloom at night made a landing pad for the stars.'],
  [
    'Moon bunny',
    2,
    5,
    'From the shore, two long ears peek out of the moon. Someone is listening to the waves.'
  ],
  ['Parasol', 2, 6, 'An umbrella spun so fast in the spring rain that a rainbow got caught in its ribs.'],
  ['Whale', 3, 4, 'Listen for a low note under the waves. A whale is humming the northern lights to sleep.'],
  ['Sailboat', 3, 5, 'A paper boat left the pond at dusk. By morning it had sailed around the moon.'],
  ['Rocket', 3, 6, 'A tiny rocket keeps a jar of seawater on board so the stars can hear the ocean.'],
  ['Kitten', 4, 5, 'Every night the kitten stretches one paw across the sill to bat at the northern lights.'],
  ['Seahorse', 4, 6, 'A little seahorse wound the tail of a rainbow into a perfect spiral.'],
  ['Jellyfish', 5, 6, 'A jellyfish borrowed six ribbons for the moon festival and returned them tied in bows.']
] as const

export function constellation(glow: Pair) {
  const a = Math.min(...glow),
    b = Math.max(...glow)
  if (a === 0 || a === b) return -1
  // The triangular table holds 5 + 4 + 3 + 2 + 1 unordered pairs.
  return ((a - 1) * (12 - a)) / 2 + b - a - 1
}

export function firstLights(t: Tank) {
  const discovered: (Fish | undefined)[] = Array(constellations.length)
  for (const f of t.roster) {
    const id = constellation(f.profile.genes.glow)
    if (id >= 0 && !discovered[id]) discovered[id] = f
  }
  return discovered
}
export function validLights(list: number[] | undefined, all: { profile: { genes: Genome } }[]) {
  if (list === undefined) return true
  if (!Array.isArray(list) || list.length > constellations.length || new Set(list).size !== list.length)
    return false
  return list.every(
    (id) =>
      Number.isInteger(id) &&
      id >= 0 &&
      id < constellations.length &&
      all.some((r) => constellation(r.profile.genes.glow) === id)
  )
}
export function starReward(t: Tank, i: number) {
  const k = t.keeper
  if (!Number.isInteger(i) || !constellations[i] || k.starGifts.includes(i) || !firstLights(t)[i]) return false
  k.starGifts.push(i)
  k.stock.charm++
  k.garden.pearls += wishPrice
  k.reward(0, 15)
  return true
}

// Enumerate the joint distribution, not the product of the two
// marginals. The carry slot comes from the other parent and a mutation
// can only replace the visible card with a light neither parent has.
export function starOdds(id: number, a: Pair, b: Pair, charm = false, wish = 0) {
  const row = constellations[id]
  if (!row) return 0
  const x = row[1],
    y = row[2],
    mutate = charm ? 1 : naturalChance
  const units = (v: Pair, k: number) => Number(v[0] === k) + Number(v[1] === k)
  const ax = units(a, x),
    ay = units(a, y),
    bx = units(b, x),
    by = units(b, y)
  const inherited = (ax * by + ay * bx) * 0.25 * (1 - mutate)
  if ((ax + bx && ay + by) || !(ax + bx + ay + by)) return inherited
  const missing = ax + bx ? y : x
  const held = new Set([...a, ...b].filter(Boolean))
  const chosen = charm && Number.isInteger(wish) && wish > 0 && wish <= 6 && !held.has(wish)
  if (chosen && wish !== missing) return inherited
  const choices = chosen ? 1 : 6 - held.size
  return inherited + (mutate * (ax + ay + bx + by)) / 4 / choices
}

export function nightOdds(a: Pair, b: Pair, charm: boolean, wish: number) {
  return constellations
    .map((_, i) => ({ id: i, probability: starOdds(i, a, b, charm, wish) }))
    .filter((o) => o.probability > 0)
    .sort((x, y) => y.probability - x.probability)
}

export type StarMethod = 'Natural' | 'Charm' | 'Wish'
export const starMethods = ['Natural', 'Charm', 'Wish'] as const
export function targetWish(id: number, a: Pair, b: Pair) {
  const [, x, y] = constellations[id]
  const hasX = a.includes(x) || b.includes(x),
    hasY = a.includes(y) || b.includes(y)
  return hasX === hasY ? 0 : hasX ? y : x
}
export function starPlan(t: Tank, id: number, method: StarMethod, includeResting = false) {
  const row = constellations[id]
  if (!row) return []
  // A full lagoon may have half a million pairs. Evaluate the 49
  // possible glow hands once, then use a constant-time lookup per pair.
  const hands = t.roster.map((f) => f.profile.genes.glow)
  if (!hands.some((h) => h.includes(row[1]) || h.includes(row[2]))) return []
  const key = hands.map((cards) => cards[0] * 7 + cards[1])
  const cache = new Float64Array(49 * 49).fill(-1)
  const predict = (a: Fish, b: Fish) => {
    const index = key[a.id] * 49 + key[b.id]
    if (cache[index] < 0) {
      const u = hands[a.id],
        v = hands[b.id]
      const wish = method === 'Wish' ? targetWish(id, u, v) : 0
      cache[index] = method === 'Wish' && !wish ? 0 : starOdds(id, u, v, method !== 'Natural', wish)
    }
    return cache[index]
  }
  return bestPairs(t, null, () => true, predict, includeResting).map(({ a, b, chance }) => ({
    a,
    b,
    chance,
    wish: method === 'Wish' ? targetWish(id, hands[a.id], hands[b.id]) : 0
  }))
}

export function readyIn(t: Tank, f: Fish) {
  return Math.ceil(Math.max(0, youthLeft(f.age, !!t.keeper.life?.single), f.profile.restUntil - t.keeper.time))
}

// A first glow is a two-generation project. Favor a pair with an
// unrelated third fish in the album, so no purchase is required for
// the eventual second egg. Search by species and packed family sets.
export function firstLine(t: Tank, id: number) {
  const row = constellations[id]
  if (!row) return
  const [, x, y] = row
  const related = families(t.roster)
  const separate = (u: Fish, v: Fish) => !overlap(related[u.id], related[v.id])
  const byKind = new Map<number, Fish[]>()
  for (const f of t.roster) {
    if (!byKind.has(f.kind)) byKind.set(f.kind, [])
    byKind.get(f.kind)!.push(f)
  }
  type Stage = { a: Fish; b: Fish; wish: number; partner?: Fish }
  let fallback: Stage | undefined
  for (const all of byKind.values()) {
    const ready = all.filter((f) => !t.keeper.eligible(f))
    for (let i = 0; i < ready.length; i++) {
      const a = ready[i]
      // A partner for the next generation can still be growing.
      let others: Fish[] | undefined
      for (let j = i + 1; j < ready.length; j++) {
        const b = ready[j]
        if (!separate(a, b)) continue
        const cards = [...a.profile.genes.glow, ...b.profile.genes.glow]
        const wish = cards.includes(x) ? (cards.includes(y) ? 0 : y) : x
        if (!wish) continue
        fallback ??= { a, b, wish }
        // Every resident descends from a founder in this same album.
        // A relative-free third family always has a free founder.
        others ??= all.filter((f) => !f.profile.parents && separate(a, f))
        const partner = others.find((f) => separate(b, f))
        if (partner) return { a, b, wish, partner }
      }
    }
  }
  return fallback
}
