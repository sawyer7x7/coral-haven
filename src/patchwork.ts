import { random } from './math.ts'
import { cleanName, growingTime } from './genetics.ts'
import { location, neighbors, spotNames } from './comfort.ts'
import { favoriteDish, recipes } from './tea.ts'
import type { Fish, Tank } from './tank.ts'

export const favors = ['pat', 'play', 'visit', 'taste', 'hat', 'swim'] as const
export type Favor = (typeof favors)[number]
type Invitation = { fish: number; kind: Favor; target: number }
type Stitch = { name: string; hat: number; day: number }
export type Note = Invitation & { done?: Stitch }
export type Patch = Invitation & Stitch
export type Patchwork = { turn: number; notes: Note[]; patches: Patch[]; made: number }
export const emptyBasket = (): Patchwork => ({ turn: 0, notes: [], patches: [], made: 0 })
export const patchesPerQuilt = 12,
  keptQuilts = 24
export const patchShells = 8,
  patchXp = 5
export const readyPatches = (basket: Patchwork) => basket.notes.filter((n) => n.done).length
export const quiltNumber = (b: Patchwork) => Math.max(1, Math.ceil(b.made / patchesPerQuilt))
export const oldestQuilt = (b: Patchwork) => 1 + (b.made - b.patches.length) / patchesPerQuilt
export function pagePatches(b: Patchwork, n: number) {
  const start = (n - oldestQuilt(b)) * patchesPerQuilt
  return b.patches.slice(start, start + patchesPerQuilt)
}

// Requests are optional and only begin after the keeper opens the board.
// We don't use any of the nursery, fish motion or weather random streams.
function choices(t: Tank, f: Fish): Invitation[] {
  const results: Invitation[] = []
  const k = t.keeper,
    p = f.profile
  const add = (kind: Favor, target = 0) => results.push({ fish: f.id, kind, target })
  if (k.time - p.petAt >= 15) add('pat')
  add('play')
  for (let i = 0; i < spotNames.length; i++) if (location(t, i)) add('visit', i)
  const dish = favoriteDish(p.genes)
  if (k.stock.bites && (p.bond < 20 || !k.recipes.includes(dish))) add('taste', dish)
  for (const i of k.hats) if (i !== p.hat) add('hat', i)
  if (p.buddy !== undefined && t.roster[p.buddy].swimming) add('swim', p.buddy)
  return results
}
const same = (a: Invitation, b: Invitation) => a.fish === b.fish && a.kind === b.kind && a.target === b.target
function available(t: Tank, n: Note) {
  const f = t.roster[n.fish]
  return f?.swimming && choices(t, f).some((choice) => same(choice, n))
}

function pick(t: Tank, except?: Note) {
  const k = t.keeper,
    b = k.patchwork
  const rng = random(k.seed + 4967 + 9973 * b.turn)
  let best: Invitation | null = null,
    score = -Infinity
  const start: Favor[] = ['pat', 'play', 'visit']
  for (const f of t.fish) {
    if (b.notes.some((n) => n.fish === f.id)) continue
    const p = f.profile
    const recent = b.patches.slice(-8).filter((r) => r.fish === f.id).length
    const repeatedKind = b.notes.some((n) => t.roster[n.fish].kind === f.kind)
    const sameKind = b.patches.slice(-5).filter((r) => t.roster[r.fish].kind === f.kind).length
    const weight =
      (p.favorite ? 0.7 : 0) +
      (f.age < growingTime ? 0.66 : 0) -
      recent * 1.4 +
      rng() * 1.6 -
      (repeatedKind ? 1.8 : 0) -
      sameKind * 0.58
    const all = choices(t, f)
    // Choose a kind before the target. Owning many decorations should not
    // crowd out requests for a game or a favorite treat.
    for (const kind of favors) {
      const options = all.filter((o) => o.kind === kind)
      if (!options.length) continue
      const preferred = options.find((o) => o.kind === 'visit' && o.target === p.spot)
      const job = preferred && rng() < 0.7 ? preferred : options[Math.floor(rng() * options.length)]
      const repeated = b.notes.some((n) => n.kind === kind)
      const personality =
        (['visit', 'pat', 'taste', 'hat', 'swim', 'play'] as Favor[])[p.genes.nature[0]] === kind
      const n =
        weight +
        rng() * 1.5 +
        (personality ? 0.7 : 0) +
        (kind === 'swim' ? 0.98 : 0) +
        (b.turn < start.length && start[b.turn] === kind ? 20 : 0) -
        (repeated ? 6 : 0) -
        (kind === except?.kind ? 4 : 0) -
        (except && same(job, except) ? 18 : 0) -
        (b.patches.at(-1)?.kind === kind ? 0.95 : 0)
      if (n > score) {
        score = n
        best = job
      }
    }
  }
  if (best) b.turn++
  return best
}

// Completed requests stay until stitched, even if the fish moves to the
// lagoon or its name, hat, favorite spot or swim buddy subsequently changes.
export function stockNotes(t: Tank) {
  const k = t.keeper,
    b = k.patchwork
  const kept = b.notes.filter((n) => n.done || available(t, n))
  const changed = kept.length !== b.notes.length
  b.notes = kept
  while (b.notes.length < 3) {
    const note = pick(t)
    if (!note) break
    b.notes.push(note)
    k.version++
  }
  if (changed) k.version++
}
export function swapNote(t: Tank, index: number) {
  const k = t.keeper,
    b = k.patchwork,
    old = b.notes[index]
  if (!old || old.done || !Number.isInteger(index)) return false
  b.notes.splice(index, 1)
  const replacement = pick(t, old)
  b.notes.splice(index, 0, replacement ?? old)
  if (!replacement) return false
  k.version++
  return true
}
export function completeNote(t: Tank, f: Fish, kind: Favor, target = 0) {
  const k = t.keeper
  const n = k.patchwork.notes.find((note) => same(note, { fish: f.id, kind, target }))
  if (!n || n.done || t.roster[f.id] !== f || !f.swimming) return false
  n.done = { hat: f.profile.hat, name: f.profile.name, day: t.eco.day }
  k.version++
  if (!k.lastEvent) k.lastEvent = { title: 'Patch ready · Fish requests (Q)', fish: f.id }
  return true
}
export function stitch(t: Tank, index: number) {
  const k = t.keeper,
    b = k.patchwork,
    n = b.notes[index]
  if (!n?.done || !Number.isInteger(index)) return false
  const { fish, kind, target, done } = n
  b.patches.push({ fish, kind, target, ...done })
  b.made++
  const complete = b.made % patchesPerQuilt === 0
  if (complete) k.stock.charm++
  if (b.patches.length >= patchesPerQuilt * (keptQuilts + 1)) b.patches.splice(0, patchesPerQuilt)
  b.notes.splice(index, 1)
  k.reward(patchShells, patchXp)
  stockNotes(t)
  return true
}

export function validPatchwork(
  b: Patchwork,
  size: number,
  hats: number[],
  decor: { index: number }[],
  day: number
) {
  const int = (n: number, max: number) => Number.isInteger(n) && n >= 0 && n <= max
  const allowedHat = (i: number) => hats.includes(i)
  const record = (p: Stitch) =>
    !!p &&
    int(p.day, day) &&
    p.day >= 1 &&
    (p.hat === -1 || allowedHat(p.hat)) &&
    typeof p.name === 'string' &&
    !!p.name &&
    cleanName(p.name) === p.name
  function invite(q: Invitation) {
    if (!q || !int(q.fish, size - 1) || !favors.includes(q.kind)) return false
    const target = q.target
    if (q.kind === 'visit')
      return (
        int(target, spotNames.length - 1) &&
        (target < neighbors || decor.some((d) => d.index === target - neighbors))
      )
    if (q.kind === 'swim') return int(target, size - 1) && q.fish !== target
    if (q.kind === 'taste') return int(target, recipes.length - 1)
    if (q.kind === 'hat') return allowedHat(target)
    return target === 0
  }
  return (
    !!b &&
    int(b.turn, 1e10) &&
    int(b.made, b.turn) &&
    Array.isArray(b.notes) &&
    b.notes.length <= 3 &&
    b.made + b.notes.length <= b.turn &&
    b.notes.every((n) => invite(n) && (n.done === undefined || record(n.done))) &&
    new Set(b.notes.map((n) => n.fish)).size === b.notes.length &&
    Array.isArray(b.patches) &&
    b.patches.length === Math.min(b.made, keptQuilts * patchesPerQuilt + (b.made % patchesPerQuilt)) &&
    b.patches.every((q) => invite(q) && record(q))
  )
}
