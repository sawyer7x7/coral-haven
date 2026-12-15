import { catalog, quote, variety } from './catalog.ts'
import { targets } from './dreams.ts'
import type { Dream } from './dreams.ts'
import { naturalChance, freshGlows } from './genetics.ts'
import type { Genome } from './genetics.ts'
import { families, lookup, overlap } from './planner.ts'
import type { Target } from './planner.ts'
import type { Fish, Tank } from './tank.ts'

export type Method = 'natural' | 'charm' | 'wish'
export type PairPlan = { a: Fish; b: Fish; chance: number; method: Method; ready: boolean }
export type Route = { order: Fish[]; carry: Target[][]; chance: number; ready: boolean }

function copies({ key, choice }: Target, g: Genome) {
  return Number(g[key][0] === choice) + Number(g[key][1] === choice)
}

// A stepping stone only needs to pass its cards on. They count in either
// slot. If only one parent donates a matching glow, a mutation may replace
// that card when it is the one facing out.
export function carryChance(cards: Target[], a: Genome, b: Genome, charm = false, desired = 0) {
  let chance = 1
  for (const goal of cards) {
    const x = copies(goal, a) / 2,
      y = copies(goal, b) / 2
    let p = x + y - x * y
    if (goal.key === 'glow') {
      const inheritedOnce = x * (1 - y) + y * (1 - x)
      p -= (inheritedOnce * (charm ? 1 : naturalChance)) / 2
      if (!p && goal.choice !== 0 && !x && !y) {
        const fresh = freshGlows(a, b)
        p =
          charm && fresh.includes(desired)
            ? Number(goal.choice === desired)
            : (charm ? 1 : naturalChance) / fresh.length
      }
    }
    chance *= p
  }
  return chance
}

type Candidate = { fish: Fish; mask: number; ready: boolean; strength: number }
type Related = (a: Fish, b: Fish) => boolean
const flags = (g: Genome, required: Target[]) =>
  required.reduce((bits, c, i) => (copies(c, g) ? bits | (1 << i) : bits), 0)
const size = (mask: number) => {
  let n = 0
  for (; mask; mask &= mask - 1) n++
  return n
}

// Each useful group of founders must contribute at least one card unique
// to that group. With five traits there are at most 371 such sets of
// three, four or five masks, independent of the number of residents.
function covers(masks: number[], full: number) {
  const sets: number[][] = []
  function visit(chosen: number[], start: number, union: number) {
    if (union === full) {
      if (chosen.length >= 3) sets.push(chosen)
      return
    }
    for (let i = start; i < masks.length; i++) {
      const next = masks[i]
      if (!(next & ~union)) continue
      const group = [...chosen, next]
      if (group.every((x) => x & ~group.reduce((n, y) => (x === y ? n : n | y), 0)))
        visit(group, i + 1, union | next)
    }
  }
  visit([], 0, 0)
  return sets.sort((a, b) => a.length - b.length)
}
function findRoute(pool: Candidate[], required: Target[], kin: Related) {
  const groups = new Map<number, Candidate[]>()
  for (const c of pool) {
    if (!c.mask) continue
    if (!groups.has(c.mask)) groups.set(c.mask, [])
    groups.get(c.mask)!.push(c)
  }
  for (const items of groups.values())
    items.sort((a, b) => Number(b.ready) - Number(a.ready) || b.strength - a.strength)
  // For the longer routes, restrict pathological imported pedigrees so
  // the aquarium can keep swimming during a search.
  let budget = 160000
  function select(sets: Candidate[][], prefix: Candidate[]): Candidate[] | undefined {
    if (!sets.length) return prefix
    for (const c of sets[0]) {
      if (--budget < 0) return
      if (prefix.some((o) => kin(c.fish, o.fish))) continue
      const path = select(sets.slice(1), [...prefix, c])
      if (path) return path
    }
  }
  let best: Route | undefined
  for (const masks of covers([...groups.keys()], (1 << required.length) - 1)) {
    if (budget < 0 || (best && best.order.length < masks.length)) break
    const path = select(
      masks.map((mask) => groups.get(mask)!).sort((a, b) => a.length - b.length),
      []
    )
    if (!path) continue
    for (let i = 0; i < path.length; i++)
      for (let j = i + 1; j < path.length; j++) {
        const a = path[i],
          b = path[j]
        const rest = path.filter((c) => c !== a && c !== b).sort((x, y) => size(x.mask) - size(y.mask))
        const ready = a.ready && b.ready
        // At each step keep the cards that the remaining partners cannot supply.
        const carry = rest.map((_, n) => {
          const later = rest.slice(n).reduce((bits, c) => bits | c.mask, 0)
          return required.filter((_, i) => !(later & (1 << i)))
        })
        const chance = carryChance(carry[0], a.fish.profile.genes, b.fish.profile.genes)
        if (!best || (ready && !best.ready) || (ready === best.ready && chance > best.chance))
          best = { order: [a.fish, b.fish, ...rest.map((c) => c.fish)], carry, chance, ready }
      }
  }
  return best
}

function orderIdeas(t: Tank, d: Dream, required: Target[], full: number, pool: Candidate[], have: number) {
  const id = t.roster.length
  return catalog
    .filter((p) => p.fish?.kind === d.kind)
    .map((p) => {
      // A standard offer can already carry the right card. Suggest a paid
      // change only if it improves the possible matches.
      const choices: (Target | undefined)[] = [undefined, ...required.filter((c) => c.key !== 'glow')]
      return choices
        .map((order) => {
          const g = variety(p.fish!, id, order)
          const mask = flags(g, required)
          const price = quote(p, id, order)
          let partner: Fish | undefined,
            score = 0
          for (const c of pool) {
            const n = size(mask | c.mask)
            if (!partner || n > score) {
              partner = c.fish
              score = n
            }
          }
          const adds = required.filter((_, i) => mask & ~have & (1 << i))
          const completes = !!partner && score === size(full)
          return { p, order, price, adds, completes, partner, score }
        })
        .sort(
          (a, b) =>
            Number(b.completes) - Number(a.completes) ||
            b.adds.length - a.adds.length ||
            b.score - a.score ||
            a.price - b.price
        )[0]
    })
    .sort(
      (a, b) =>
        Number(t.keeper.locked(a.p)) - Number(t.keeper.locked(b.p)) ||
        Number(b.completes) - Number(a.completes) ||
        b.adds.length - a.adds.length ||
        a.price - b.price
    )
}

export function dreamPlan(t: Tank, d: Dream) {
  const wanted = targets(d)
  // A nonzero glow is always possible, either as a new mutation or by
  // inheritance. A glow-free baby needs an actual unlit card.
  const required = wanted.filter((c) => c.key !== 'glow' || !c.choice)
  const full = (1 << required.length) - 1
  const pool = t.roster
    .filter((f) => f.kind === d.kind)
    .map((fish) => ({
      fish,
      mask: flags(fish.profile.genes, required),
      ready: !t.keeper.eligible(fish),
      strength: required.reduce((n, c) => n + copies(c, fish.profile.genes), 0)
    }))
  const have = pool.reduce((bits, c) => bits | c.mask, 0)
  const missing = required.filter((_, i) => !(have & (1 << i)))
  const orders = orderIdeas(t, d, required, full, pool, have)
  const family = families(t.roster)
  const kin = (a: Fish, b: Fish) =>
    !!(a.profile.parents || b.profile.parents) && overlap(family[a.id], family[b.id])
  const natural = wanted.map((target) => lookup(t.roster, target, false, 0))
  const glow = d.picks[4]
  const magical = glow > 0 ? lookup(t.roster, { key: 'glow', choice: glow }, true, 0) : null
  const ready: Partial<Record<Method, PairPlan>> = {},
    future: Partial<Record<Method, PairPlan>> = {}
  if (!missing.length)
    for (let i = 0; i < pool.length; i++)
      for (let j = i + 1; j < pool.length; j++) {
        const x = pool[i],
          y = pool[j]
        if ((x.mask | y.mask) !== full) continue
        const a = x.fish,
          b = y.fish,
          both = x.ready && y.ready
        const best = both ? ready : future
        const mark = (method: Method, chance: number) => {
          if (chance > (best[method]?.chance ?? 0) && !kin(a, b))
            best[method] = { a, b, chance, ready: both, method }
        }
        let chance = 1
        for (let k = 0; k < required.length; k++) chance *= natural[k](a, b)
        if (!magical) {
          mark('natural', chance)
          continue
        }
        mark('natural', chance * natural[natural.length - 1](a, b))
        const rate = magical(a, b)
        if (rate > 0) {
          mark('charm', chance * rate)
          mark('wish', chance)
        }
      }
  const naturalPair = ready.natural ?? future.natural
  const pairs: PairPlan[] = []
  for (const method of ['natural', 'charm', 'wish'] as Method[]) {
    const now = ready[method],
      later = future[method]
    if (now) pairs.push(now)
    if (later && (!now || (method === 'natural' && later.chance > now.chance))) pairs.push(later)
  }
  const route =
    !naturalPair && !missing.length && required.length >= 3 ? findRoute(pool, required, kin) : undefined
  return { pairs, missing, orders, route, count: pool.length }
}
