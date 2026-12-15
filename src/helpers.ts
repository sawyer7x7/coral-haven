import { clamp, damp, viewHeight } from './math.ts'
import { DT } from './water.ts'
import type { Tank } from './tank.ts'

export const helpers = [
  {
    name: 'Button',
    kind: 'Sea snail',
    cost: 2,
    coats: ['Lavender', 'Buttercup', 'Rosebud'],
    description: 'Grazes extra algae on the glass and leaves a little for the fish.',
    greeting: 'wiggled both feelers!'
  },
  {
    name: 'Panko',
    kind: 'Cleaner shrimp',
    cost: 4,
    coats: ['Peppermint', 'Blueberry', 'Lime'],
    description: 'Scurries after crumbs on the sand once the fish finish eating.',
    greeting: 'did a tiny dance!'
  },
  {
    name: 'Puff',
    kind: 'Tube sponge',
    cost: 6,
    coats: ['Peach', 'Pistachio', 'Bluebell'],
    description: 'Filters drifting waste. Some of those nutrients become food for plankton.',
    greeting: 'blew you a bubble!'
  }
] as const
export const specialAt = 5
export type HelperRecord = { fish: number; kind: number; day: number; count: number }
export type Helper = {
  friends?: HelperRecord[]
  id: number
  active: boolean
  coat: number
  elapsed: number
  work: number
  hellos: number
}
export function validHelpers(
  list: Helper[],
  elapsed: number,
  all: { kind: number; profile: { born: number } }[],
  day: number
) {
  const whole = (n: number, max: number) => Number.isInteger(n) && n >= 0 && n <= max
  return (
    Array.isArray(list) &&
    list.length <= helpers.length &&
    list.every(
      (r) =>
        !!r &&
        whole(r.id, helpers.length - 1) &&
        typeof r.active === 'boolean' &&
        whole(r.coat, (r.friends?.length ?? 0) >= specialAt ? 2 : 1) &&
        (r.friends === undefined ||
          (Array.isArray(r.friends) &&
            r.friends.length <= all.length &&
            r.friends.every(
              (row) =>
                row &&
                whole(row.fish, all.length - 1) &&
                row.kind === all[row.fish]?.kind &&
                whole(row.day, day) &&
                row.day >= all[row.fish]?.profile?.born &&
                whole(row.count, 1e10) &&
                row.count > 0
            ) &&
            new Set(r.friends.map((row) => row.kind)).size === r.friends.length)) &&
        Number.isFinite(r.elapsed) &&
        r.elapsed >= 0 &&
        r.elapsed <= elapsed + 0.0001 &&
        Number.isFinite(r.work) &&
        r.work >= 0 &&
        r.work <= 1e12 &&
        whole(r.hellos, 1e10)
    ) &&
    list.length === new Set(list.map((h) => h.id)).size
  )
}
export function hire(t: Tank, id: number) {
  const k = t.keeper,
    spec = helpers[id],
    g = k.garden
  if (!Number.isInteger(id) || !spec || g.pearls < spec.cost || k.helpers.some((r) => r.id === id)) return false
  g.pearls -= spec.cost
  k.helpers.push({ id, active: true, coat: 0, elapsed: 0, work: 0, hellos: 0 })
  k.reward(0, 8)
  return true
}
export function chooseColor(t: Tank, id: number, index: number) {
  const h = t.keeper.helpers.find((row) => row.id === id)
  if (!h || !Number.isInteger(index) || index < 0 || index >= ((h.friends?.length ?? 0) >= specialAt ? 3 : 2))
    return false
  h.coat = index
  t.keeper.version++
  return true
}
export function helperAction(t: Tank, id: number, choice: 'rest' | 'coat' | 'hello') {
  const h = t.keeper.helpers.find((r) => r.id === id)
  if (!h) return false
  if (choice === 'rest') {
    h.active = !h.active
    if (!h.active && id === 1) t.cleanup.clear()
    if (!h.active && t.outing?.team?.helper === h) t.outing = null
  } else if (choice === 'coat') h.coat = (h.coat + 1) % ((h.friends?.length ?? 0) >= specialAt ? 3 : 2)
  else if (h.active) h.hellos++
  else return false
  t.keeper.version++
  return true
}

type Crumb = { u: number; weight: number; expires: number }
export class Cleanup {
  // Transient crumbs are a visible portion of waste that has already
  // settled. Resting a shrimp or reloading never erases this waste.
  crumbs: Crumb[] = []
  shrimp = 0.332
  facing = 1
  nom = -10
  private next = 0
  private roaming = 0
  private goal = 0.324
  private target?: Crumb
  clear() {
    this.crumbs = []
    this.target = undefined
    this.nom = -10
  }
  settle(t: Tank, x: number, z: number, amount: number) {
    if (!t.keeper.helpers.some((r) => r.id === 1 && r.active)) return
    const u = clamp(0.5 + x / (viewHeight(z) * t.aspect), 0.22, 0.78)
    this.drop(t, u, amount)
  }
  private drop(t: Tank, u: number, amount: number) {
    const at = this.crumbs.find((c) => Math.abs(c.u - u) < 0.025)
    if (at) at.weight = Math.min(0.075, amount + at.weight)
    else if (this.crumbs.length < 7) this.crumbs.push({ u, weight: amount, expires: t.time + 23 })
  }
  private forage(t: Tank, h: Helper) {
    const time = t.time,
      e = t.eco
    if (time >= this.next) {
      this.next = time + 22
      if (!this.crumbs.length && e.waste > 0.018) this.drop(t, 0.5 + 0.222 * Math.cos(time * 0.19), 0.004)
    }
    for (let i = this.crumbs.length - 1; i >= 0; i--) {
      if (e.waste <= 0.00001 || time > this.crumbs[i].expires) this.crumbs.splice(i, 1)
    }
    if (time - this.nom < 0.9) return
    if (!this.target || !this.crumbs.includes(this.target)) {
      this.target = undefined
      for (const c of this.crumbs) {
        if (!this.target || Math.abs(c.u - this.shrimp) < Math.abs(this.target.u - this.shrimp)) this.target = c
      }
    }
    if (!this.target && time >= this.roaming) {
      this.roaming = time + 7.6
      this.goal = 0.5 + 0.194 * Math.sin(time * 0.263 + 2)
    }
    const dx = (this.target?.u ?? this.goal) - this.shrimp
    if (Math.abs(dx) > 0.01) this.facing = Math.sign(dx)
    const step = (DT * (this.target ? 0.165 : 0.026)) / Math.max(0.9, t.aspect)
    this.shrimp += clamp(dx, -step, step)
    if (this.target && Math.abs(dx) < 0.012) {
      const n = Math.min(e.waste, this.target.weight * 0.8)
      e.waste -= n
      h.work++
      this.nom = time
      this.crumbs.splice(this.crumbs.indexOf(this.target), 1)
      this.target = undefined
    }
  }
  step(t: Tank) {
    const e = t.eco
    for (const h of t.keeper.helpers) {
      if (!h.active) continue
      h.elapsed += DT
      if (h.id === 0) {
        // The grazer slows down before algae become scarce.
        const bite = Math.max(0, e.algae - 0.215) * 0.003 * DT
        e.algae -= bite
        h.work += bite * 100
      } else if (h.id === 1) {
        if (t.outing?.team?.helper !== h || t.outing.elapsed < 0) this.forage(t, h)
      } else {
        const filtered = e.waste * (0.002 + 0.0014 * e.wind) * DT
        e.waste -= filtered
        e.plankton = Math.min(0.93, e.plankton + 0.36 * filtered)
        e.clarity = damp(e.clarity, Math.min(0.996, e.clarity + 0.075 * e.waste), 0.026, DT)
        h.work += filtered * 100
      }
    }
  }
}
export function helperStat(t: Tank, h: Helper) {
  const units = Math.floor(h.work)
  const value =
    units +
    ' ' +
    (h.id === 0
      ? units === 1
        ? 'algae bite'
        : 'algae bites'
      : h.id === 1
        ? units === 1
          ? 'crumb cleared'
          : 'crumbs cleared'
        : units === 1
          ? 'filter pass'
          : 'filter passes')
  const now = !h.active
    ? 'At rest'
    : t.outing?.team?.helper === h
      ? t.outing.act.action
      : h.id === 0
        ? t.eco.algae > 0.215
          ? 'Grazing'
          : 'Exploring'
        : h.id === 1
          ? t.time - t.cleanup.nom < 0.9
            ? 'Munching'
            : t.cleanup.crumbs.length
              ? 'On the hunt'
              : 'Patrolling'
          : 'Filtering'
  return now + ' · ' + value
}
