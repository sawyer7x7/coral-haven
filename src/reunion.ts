import { remember } from './milestones.ts'
import { clamp, distanceSq, fromScreen, mix, PI, smooth, viewHeight } from './math.ts'
import { growingTime } from './genetics.ts'
import type { Fish, Tank } from './tank.ts'

export function trio(t: Tank, f: Fish) {
  if (!f?.profile.parents || t.roster[f.id] !== f) return
  const [a, b] = f.profile.parents
  return [t.roster[a], t.roster[b], f] as const
}

// Siblings take different turns in a parent's wake. A shy youngster
// stays tucked in longer. A playful one dips in and out alongside.
export function familyGuide(t: Tank, f: Fish) {
  if (f.age >= growingTime || f.meal || f.eating || !f.profile.parents) return
  const [a, b] = f.profile.parents
  const left = t.roster[a],
    right = t.roster[b]
  if (!left.swimming && !right.swimming) return
  const nature = f.profile.genes.nature[0]
  const turn = Math.floor((f.age + ((f.id * 7) % 15)) / (nature === 5 ? 21 : 28))
  const first = (turn + f.id) % 2 ? left : right
  const parent = first.swimming ? first : first === left ? right : left
  const timid = nature === 3
  const night = t.eco.night
  const play = nature === 5 ? 1 - night : 0
  const wave = play * Math.sin(f.age * 1.48 + f.offset)
  const space = 0.38 * (parent.length + f.length) + 0.24
  const along = space * ((timid ? 0.97 : 1.21) + 0.31 * wave)
  const dx = parent.x - f.x - parent.heading.x * along
  const dy = parent.y - f.y - 0.27 * space + 0.35 * wave + 0.19 * Math.sin(0.82 * f.age + f.offset)
  const dz = parent.z - f.z - parent.heading.z * along + 0.28 * Math.cos(f.age * 0.43 + f.offset)
  const d = Math.max(0.001, Math.hypot(dx, dy, dz))
  // Let the fish swim with its own fins. Ease toward the parent's
  // heading as it catches up and grow more independent before adulthood.
  const grown = smooth(timid ? 0.4 : 0.21, 1, f.age / growingTime)
  const reach = smooth(0.15, 2.2, d)
  const aim = 0.88 - 0.5 * grown + 0.076 * night
  const pull = aim * mix(0.46, 0.98, reach)
  const match = (1 - reach) * 0.79
  return {
    parent,
    x: mix(dx / d, parent.heading.x, match),
    y: mix(dy / d, parent.heading.y, match),
    z: mix(dz / d, parent.heading.z, match),
    pull,
    pace: clamp(parent.speed + 0.27 * wave + 0.45 * d, 0.16, 1.57 + 0.17 * play)
  }
}

const duration = 12.8

// A family greets each other in a loose triangle. The child dips from
// parent to parent and each answers in turn. All three use the same
// swimming and fin forces as a normal swimmer, including on approach.
export class Reunion {
  readonly left: Fish
  readonly right: Fish
  readonly child: Fish
  readonly members: readonly Fish[]
  readonly manual: boolean
  readonly start: number
  readonly u: number
  readonly v: number
  met: number | null = null
  private cue = 0
  private t: Tank
  private z = 0
  private l = { x: 0, y: 0, z: 0 }
  private r = { x: 0, y: 0, z: 0 }
  private c = { x: 0, y: 0, z: 0 }
  constructor(t: Tank, group: readonly [Fish, Fish, Fish], manual: boolean) {
    const [a, b, f] = group
    this.t = t
    this.start = t.time
    this.manual = manual
    this.members = group
    this.child = f
    this.left = a.x / viewHeight(a.z) < b.x / viewHeight(b.z) ? a : b
    this.right = this.left === a ? b : a
    const drift = 0.114 * smooth(0.42, 1.27, t.aspect)
    this.u = clamp(0.5 + (a.x + b.x + f.x) / 30 / t.aspect, 0.5 - drift, 0.5 + drift)
    this.v = clamp(0.5 - (a.y + b.y + f.y) / 30, 0.418, 0.57)
    this.update()
  }
  includes(f: Fish) {
    return this.members.includes(f)
  }
  get seconds() {
    return this.met === null ? -1 : this.t.time - this.met
  }
  get finished() {
    return this.seconds >= duration || this.t.time - this.start > 40
  }
  target(f: Fish) {
    return f === this.child ? this.c : f === this.left ? this.l : this.r
  }
  private get angle() {
    return (Math.max(0, this.seconds) * 2 * PI) / duration
  }
  private get span() {
    return (this.left.length + this.right.length) * 1.21 + 0.29
  }
  update() {
    const t = this.t,
      { left: a, right: b, child: f } = this
    // Pull back at portrait aspect ratios to fit the whole family.
    const near = this.manual ? 4.01 : 1.25
    this.z = clamp(14 - (1.4 * this.span) / (0.81 * t.aspect), -5.7, near)
    const center = fromScreen(this.u, this.v, this.z, t.aspect)
    const size = Math.max(a.length, b.length)
    const rise = 0.36 * (size + f.length) + 0.245
    const r = 0.317 * (a.length + b.length) + 0.115
    const wave = Math.sin(this.angle)
    const bob = 0.072 * Math.sin(4 * this.angle)
    const lift = 0.132 * Math.sin(this.angle * 3)
    const x = center.x + (a.length - b.length) * 0.21
    const y = center.y + rise * 0.385
    this.l = { x: x - r + wave * 0.11, y: y + bob - lift, z: this.z - 0.22 * wave }
    this.r = { x: x + r + wave * 0.11, y: y - bob + lift, z: this.z + 0.22 * wave }
    const reach = Math.min(0.66 * r, 0.8)
    this.c = {
      x: x - wave * reach,
      y: y - rise + 0.113 * Math.cos(this.angle * 2),
      z: this.z + 0.28 + 0.17 * Math.cos(this.angle)
    }
    if (this.met === null && this.members.every((g) => distanceSq(g, this.target(g)) < 0.021)) {
      this.met = t.time
      remember(t, f, 'family')
    }
    const cues = [1.61, 2.74, 7.96, 9.09, 11.35]
    if (this.seconds >= cues[this.cue]) {
      if (this.cue === 4) for (const g of this.members) g.happy = 1.15
      else (this.cue === 1 ? a : this.cue === 3 ? b : f).happy = 1.15
      this.cue++
    }
  }
  clearWay(f: Fish) {
    if (!this.manual || this.includes(f)) return
    const h = viewHeight(f.z),
      a = this.t.aspect
    const dx = (f.x + f.heading.x * f.speed * 1.6) / h - (this.u - 0.5) * a
    const dy = (f.y + f.heading.y * f.speed * 0.38) / h - (0.5 - this.v)
    const w = 0.071 + (this.span * 0.54) / viewHeight(this.z) + (0.67 * f.length) / h
    const r = 0.145 + (0.42 * this.span) / viewHeight(this.z) + (0.38 * f.length) / h
    const d = (dx / w) ** 2 + (dy / r) ** 2
    if (d >= 1) return
    const amount =
      smooth(1, 0.12, d) *
      smooth(0, 0.9, this.t.time - this.start) *
      smooth(duration, duration - 1, this.seconds)
    return {
      x: (dx > 0 ? 1 : -1) * amount * (f.heading.x * dx < 0 ? 1.44 : 0.62),
      y: (dy > 0 ? 1 : -1) * amount * 1.42,
      z: -amount * 1.57 * smooth(1.45, 3.65, f.z),
      pitch: 0.38 * amount
    }
  }
  station(f: Fish) {
    return smooth(0.77, 0.39, Math.sqrt(distanceSq(f, this.target(f))))
  }
  steer(f: Fish) {
    const p = this.target(f)
    const dx = p.x - f.x,
      dy = p.y - f.y,
      dz = p.z - f.z,
      d = Math.hypot(dx, dy, dz)
    if (d > 0.46) {
      const vmax = (this.manual ? 2.12 : 1.24) * (1 + 0.28 * smooth(7, 15, d))
      return { x: dx, y: dy, z: dz, pace: Math.min(vmax, d * 1.1 + 0.055) }
    }
    const young = f === this.child
    const sign = young ? (Math.cos(this.angle + 0.25) > 0 ? -1 : 1) : f === this.left ? 1 : -1
    return {
      x: sign,
      y: dy * 0.9 + 0.073 * Math.sin(this.t.time * 3) + (young ? 0.18 : -0.128),
      z: dz * 0.57,
      pace: young ? 0.14 : 0.069
    }
  }
}
