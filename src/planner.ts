import { genes, hatchGenes, options, outcomes } from './genetics.ts'
import type { Gene, Genome } from './genetics.ts'
import { random } from './math.ts'
import type { Fish, Tank } from './tank.ts'

export type Target = { key: Gene; choice: number }
export type Wish = { target: Target; extra?: Target; pinned: boolean }
export const firstWish: Wish = { target: { key: 'color', choice: 6 }, pinned: false }
export const startOf = (key: Gene): Target => ({
  key,
  choice: { color: 6, pattern: 2, tail: 2, nature: 5, glow: 1 }[key]
})
export const addWish = (target: Target): Target => startOf(target.key === 'pattern' ? 'color' : 'pattern')
export type Match = { a: Fish; b: Fish; chance: number; affection: number }

// A packed family set lets us check all pairs even in a large lagoon.
// Both founders and hatched residents precede their descendants in the
// validated roster. Include each fish itself to rule out direct ancestry.
export function families(roster: Fish[]) {
  const table: Uint32Array[] = []
  for (const f of roster) {
    const bits = new Uint32Array((f.id >>> 5) + 1)
    bits[f.id >>> 5] = 1 << (f.id & 31)
    for (const id of f.profile.parents ?? []) {
      const older = table[id]
      for (let i = 0; i < older.length; i++) bits[i] |= older[i]
    }
    table.push(bits)
  }
  return table
}
export function overlap(a: Uint32Array, b: Uint32Array) {
  for (let i = Math.min(a.length, b.length) - 1; i >= 0; i--) if (a[i] & b[i]) return true
  return false
}
export function lookup(roster: Fish[], target: Target, charm: boolean, desired: number) {
  const { key, choice } = target,
    base = options[key].length,
    n = base ** 2
  const memo = new Float64Array(n * n).fill(-1)
  const codes = roster.map((f) => f.profile.genes[key][0] * base + f.profile.genes[key][1])
  return (a: Fish, b: Fish) => {
    const i = codes[a.id] * n + codes[b.id]
    if (memo[i] < 0)
      memo[i] =
        outcomes(key, a.profile.genes, b.profile.genes, charm, desired).find(([id]) => id === choice)?.[1] ?? 0
    return memo[i]
  }
}
export function suggest(t: Tank, wish: Wish, first: Fish, charm: boolean, desired = 0) {
  const pin = wish.pinned ? first : null
  const predict = lookup(t.roster, wish.target, charm, desired)
  const plus =
    wish.extra && wish.extra.key !== wish.target.key ? lookup(t.roster, wish.extra, charm, desired) : null
  return bestPairs(
    t,
    pin,
    (f) => !(desired > 0 && charm && f.profile.genes.glow.includes(desired)),
    (a, b) => {
      const p = predict(a, b)
      // Each trait rolls independently.
      return p && plus ? p * plus(a, b) : p
    }
  )
}

export function bestPairs(
  t: Tank,
  pin: Fish | null,
  allow: (f: Fish) => boolean,
  predict: (a: Fish, b: Fish) => number,
  includeResting = false
) {
  const best: Match[] = []
  if (pin && (t.keeper.eligible(pin) || !allow(pin))) return best
  const family = families(t.roster)
  const available = t.roster.filter(
    (f) => allow(f) && (includeResting || !t.keeper.eligible(f)) && (!pin || f.kind === pin.kind)
  )
  const scores = t.roster.map((f) => f.profile.bond + (f.profile.favorite ? 100 : 0))
  const limit = 4
  for (let i = 0; i < available.length; i++) {
    const a = pin ?? available[i]
    for (let j = pin ? 0 : i + 1; j < available.length; j++) {
      const b = available[j]
      if (a.kind !== b.kind || a === b) continue
      const chance = predict(a, b)
      if (!chance) continue
      const affection = scores[a.id] + scores[b.id]
      const last = best[limit - 1]
      if (
        !chance ||
        (last && (last.chance > chance || (last.chance === chance && last.affection >= affection)))
      )
        continue
      if ((a.profile.parents || b.profile.parents) && overlap(family[a.id], family[b.id])) continue
      best.push({ a, b, chance, affection })
      best.sort((x, y) => y.chance - x.chance || y.affection - x.affection)
      if (best.length > limit) best.pop()
    }
    if (pin) break
  }
  return best
}

// Samples have a separate stream. No game state or egg roll is consumed.
export function previews(a: Fish, b: Fish, charm: boolean, page: number, desired = 0): Genome[] {
  const rng = random(88303 + a.id * 1009 + b.id * 137 + page * 59117)
  const result: Genome[] = []
  const seen = new Set<string>()
  for (let i = 0; result.length < 3; i++) {
    const g = hatchGenes(a.profile.genes, b.profile.genes, rng, charm, desired).genes
    const id = genes.map((k) => g[k][0]).join('.')
    if (!seen.has(id) || i >= 16) result.push(g)
    seen.add(id)
  }
  return result
}
