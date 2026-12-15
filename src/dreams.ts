import { genes, hatchGenes, options, word } from './genetics.ts'
import type { Genome } from './genetics.ts'
import type { Fish, Tank } from './tank.ts'
import type { Target } from './planner.ts'
import { families, overlap } from './planner.ts'
import { random } from './math.ts'
import { species } from './species.ts'

export type Dream = { kind: number; picks: number[] }
export type Tracked = { goal: Dream; carry?: Target[] }
export function validTrack(p: Tracked, kind: number) {
  if (!p || !validDream(p.goal) || p.goal.kind !== kind) return false
  const c = p.carry
  return (
    c === undefined ||
    (Array.isArray(c) &&
      c.length >= 1 &&
      c.length <= genes.length &&
      c.every(
        (t) => t && genes.includes(t.key) && t.choice >= 0 && p.goal.picks[genes.indexOf(t.key)] === t.choice
      ) &&
      new Set(c.map((t) => t.key)).size === c.length)
  )
}
export function resultOf(track: Tracked, g: Genome) {
  const cards = track.carry ?? targets(track.goal)
  return cards.map(({ key, choice }) => ({
    label: word(key, choice, track.goal.kind),
    status: g[key][0] === choice ? 'Showing' : g[key][1] === choice ? 'Hidden' : 'Missing'
  }))
}
export const pinLimit = 8
export const firstSketch: Dream = { kind: 0, picks: [3, 2, -1, -1, -1] }
export const signature = (d: Dream) => [d.kind, ...d.picks].join('.')
export const copySketch = (d: Dream): Dream => ({ kind: d.kind, picks: [...d.picks] })
export const sameSketch = (a: Dream, b: Dream) => a.kind === b.kind && a.picks.every((n, i) => n === b.picks[i])
export const traitCount = (d: Dream) => d.picks.reduce((n, value) => n + Number(value !== -1), 0)
export function validDream(d: Dream, min = 1) {
  return (
    !!d &&
    Number.isInteger(d.kind) &&
    d.kind >= 0 &&
    d.kind < species.length &&
    Array.isArray(d.picks) &&
    d.picks.length === genes.length &&
    genes.every(
      (key, i) => Number.isInteger(d.picks[i]) && d.picks[i] >= -1 && d.picks[i] < options[key].length
    ) &&
    traitCount(d) >= min
  )
}
export function validAlbum(d: Dream[]) {
  return (
    Array.isArray(d) &&
    d.length <= pinLimit &&
    d.every((x) => validDream(x)) &&
    new Set(d.map(signature)).size === d.length
  )
}
export function expression(d: Dream, g: Genome) {
  return genes.reduce((score, key, i) => score + Number(d.picks[i] === g[key][0]), 0)
}
export function dreamOf(f: Fish): Dream {
  return { kind: f.kind, picks: f.profile.dream?.slice() ?? genes.map((key) => f.profile.genes[key][0]) }
}
export function fulfilled(d: Dream, kind: number, g: Genome) {
  return d.kind === kind && genes.every((k, i) => d.picks[i] < 0 || d.picks[i] === g[k][0])
}
export function hit(pins: Dream[], kind: number, g: Genome) {
  return pins
    .filter((d) => traitCount(d) >= 2 && fulfilled(d, kind, g))
    .sort((x, y) => traitCount(y) - traitCount(x))[0]
}
export function targets(d: Dream): Target[] {
  return genes.map((key, i) => ({ key, choice: d.picks[i] })).filter((t) => t.choice >= 0)
}
export function exemplar(d: Dream) {
  const g = {} as Genome
  for (const [i, key] of genes.entries()) g[key] = [Math.max(0, d.picks[i]), 0]
  return g
}
export function nearest(t: Tank, d: Dream) {
  let best: Fish | undefined,
    score = -1,
    exact = 0
  const total = traitCount(d)
  for (const f of t.roster) {
    if (f.kind !== d.kind) continue
    const n = expression(d, f.profile.genes)
    if (n === total) exact++
    if (n > score || (n === score && f.profile.dream)) {
      score = n
      best = f
    }
  }
  return { best, score, exact }
}

// Ideas sample legal parent pairs from the existing reef without advancing
// the real egg roll. One extra choice is always available via a glow wish.
export function newIdea(t: Tank, seed: number, kind: number): Dream {
  const roll = random(17034 + seed * 1021 + kind * 347)
  const eligible = t.roster.filter((f) => !t.keeper.eligible(f))
  const family = families(t.roster)
  const pairs: Fish[][] = []
  const partners = new Set<number>()
  for (const f of eligible) {
    if (partners.has(f.kind)) continue
    const b = eligible.find((c) => c !== f && c.kind === f.kind && !overlap(family[c.id], family[f.id]))
    if (b) partners.add(f.kind)
    if (b) pairs.push([f, b])
  }
  const shortlist = pairs.filter(([a]) => a.kind === kind)
  const pool = shortlist.length && roll() < 0.65 ? shortlist : pairs
  if (!pool.length) return copySketch(firstSketch)
  const [a, b] = pool[Math.floor(roll() * pool.length)]
  const child = hatchGenes(a.profile.genes, b.profile.genes, roll, false).genes
  const slots = genes
    .map((key, i) => ({
      i,
      priority: roll() + (key === 'glow' && !child.glow[0] ? -2 : key !== 'nature' && child[key][0] ? 0.48 : 0)
    }))
    .sort((x, y) => y.priority - x.priority)
  const picks = genes.map(() => -1)
  for (const { i } of slots.slice(0, roll() < 0.5 ? 2 : 3)) picks[i] = child[genes[i]][0]
  return { kind: a.kind, picks }
}
