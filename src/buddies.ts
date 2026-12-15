import { remember } from './milestones.ts'
import { clamp, fromScreen, viewHeight, distanceSq, PI, smooth } from './math.ts'
import type { Fish, Tank } from './tank.ts'

export function buddyOf(t: Tank, f: Fish) {
  const id = f.profile.buddy
  return id === undefined ? undefined : t.roster[id]
}
export function separate(t: Tank, f: Fish) {
  const other = buddyOf(t, f)
  if (!other || t.roster[f.id] !== f) return false
  delete other.profile.buddy
  delete f.profile.buddy
  if (t.swimDate?.includes(f)) t.swimDate = null
  t.keeper.version++
  return true
}
export function beBuddies(t: Tank, f: Fish, b: Fish) {
  if (!f || !b || f === b || t.roster[f.id] !== f || t.roster[b.id] !== b || buddyOf(t, b)) return false
  separate(t, f)
  f.profile.buddy = b.id
  remember(t, f, 'buddy', b.id)
  remember(t, b, 'buddy', f.id)
  b.profile.buddy = f.id
  t.keeper.version++
  return true
}

const duration = 7.2,
  greeting = 2.34
// A pair first approaches a common depth, faces inward, then crosses in
// two different vertical lanes. These are swimming goals only. The usual
// angular speed, pitch, acceleration and local currents still drive motion.
export class Duet {
  a: Fish
  b: Fish
  start: number
  met: number | null = null
  manual: boolean
  private t: Tank
  private u: number
  private v: number
  private z: number
  private targetA = { x: 0, y: 0, z: 0 }
  private targetB = { x: 0, y: 0, z: 0 }
  constructor(t: Tank, f: Fish, g: Fish, watch: boolean) {
    this.t = t
    this.start = t.time
    this.manual = watch
    const x = f.x / viewHeight(f.z),
      y = g.x / viewHeight(g.z)
    this.a = x < y ? f : g
    this.b = x < y ? g : f
    const offset = 0.12 * smooth(0.38, 1.16, t.aspect)
    this.u = clamp(0.5 + ((x + y) * 0.5) / t.aspect, 0.5 - offset, 0.5 + offset)
    this.v = clamp(0.5 - (f.y + g.y) / 20, 0.418, 0.569)
    this.z = watch ? 2.46 + 1.19 * smooth(0.41, 0.67, t.aspect) : clamp(0.5 * (f.z + g.z) + 0.62, -1.46, 2.5)
    this.update()
  }
  includes(f: Fish) {
    return f === this.a || f === this.b
  }
  get seconds() {
    return this.met === null ? -1 : this.t.time - this.met
  }
  private get cross() {
    return clamp((this.seconds - greeting) / duration)
  }
  get finished() {
    return this.seconds >= duration + greeting + 0.85 || this.t.time - this.start > 36
  }
  target(f: Fish) {
    return f === this.a ? this.targetA : this.targetB
  }
  private get radius() {
    return Math.min(0.19 * this.t.aspect * viewHeight(this.z), (this.a.length + this.b.length) * 0.316 + 0.155)
  }
  update() {
    const a = this.a,
      b = this.b,
      t = this.t
    const center = fromScreen(this.u, this.v, this.z, t.aspect)
    const angle = PI * this.cross
    const r = this.radius
    const x = r * Math.cos(angle)
    const up = Math.sin(angle)
    const y = up * clamp(0.71 * r + 0.44, 0.77, 1.48)
    this.targetA = { x: center.x - x, y: center.y + y, z: this.z + 0.36 * up }
    this.targetB = { x: center.x + x, y: center.y - y, z: this.z - 0.36 * up }
    if (this.met === null && distanceSq(a, this.targetA) < 0.015 && distanceSq(b, this.targetB) < 0.015) {
      this.met = t.time
      for (const f of [a, b]) {
        remember(t, f, 'duet', f === a ? b.id : a.id)
        f.profile.outings = (f.profile.outings ?? 0) + 1
        f.happy = 2.12
        if (this.manual) t.keeper.favor(f, 'swim', f === a ? b.id : a.id)
      }
      t.keeper.version++
    }
  }
  clearWay(f: Fish) {
    if (!this.manual || this.includes(f)) return
    // In a watched swim the rest of the school can see both friends.
    // Anticipate the pair's path and take a deeper or higher lane.
    const h = viewHeight(f.z)
    const a = this.t.aspect
    const dx = (f.x + f.heading.x * f.speed * 1.7) / h - (this.u - 0.5) * a
    const dy = (f.y + f.heading.y * f.speed * 0.41) / h - (0.5 - this.v)
    const size = (this.a.length + this.b.length) / viewHeight(this.z)
    const w = 0.098 + size * 0.52 + (0.66 * f.length) / h
    if (Math.abs(dx) >= w) return
    const r = 0.185 + size * 0.185 + (0.32 * f.length) / h
    const dist = (dx / w) ** 2 + (dy / r) ** 2
    if (dist >= 1) return
    const amount =
      smooth(1, 0.075, dist) * smooth(0, 0.83, this.t.time - this.start) * smooth(10.35, 8.7, this.seconds)
    const side = dy > 0 ? 1 : -1
    const turn = dx > 0 ? 1 : -1
    const crossing = f.heading.x * turn < 0
    return {
      x: turn * amount * (crossing ? 1.32 : 0.56),
      y: side * amount * 1.31,
      z: -amount * 1.52 * smooth(1.5, 3.65, f.z),
      pitch: 0.36 * amount
    }
  }
  station(f: Fish) {
    // A hovering fish can scull with its pectoral fins, including a
    // little sideways or backwards motion, without turning its body.
    if (this.cross > 0) return 0
    return smooth(0.65, 0.34, Math.sqrt(distanceSq(f, this.target(f))))
  }
  steer(f: Fish) {
    const p = this.target(f)
    const sign = f === this.a ? 1 : -1
    const dx = p.x - f.x,
      dy = p.y - f.y,
      dz = p.z - f.z,
      d = Math.hypot(dx, dy, dz)
    const nearing = this.met === null
    const cross = this.cross
    if (nearing && d > 0.39) {
      const vmax = (this.manual ? 2.04 : 1.11) * (1 + 0.17 * smooth(7, 15, d))
      return { x: dx, y: dy, z: dz, pace: Math.min(vmax, d * 1.06 + 0.045) }
    }
    if (cross <= 0) {
      return { x: sign, y: dy * 0.9 + 0.055 * Math.sin(this.t.time * 3), z: dz * 0.6, pace: 0.048 }
    }
    const angle = PI * cross
    const omega = cross === 1 ? 0 : PI / duration,
      r = this.radius
    const vx = omega * r * Math.sin(angle),
      vy = omega * clamp(0.71 * r + 0.44, 0.77, 1.48) * Math.cos(angle)
    const x = dx * 1.2 + sign * (vx + 0.083),
      y = dy * 1.3 + sign * vy,
      z = dz * 1.3 + sign * omega * 0.36 * Math.cos(angle)
    return { x, y, z, pace: clamp(Math.hypot(x, y, z), 0.26, 1.38) }
  }
}

// Only one pair takes the stage at a time. No automatic duet interrupts
// feeding or star toss. Resting a buddy in the lagoon keeps their link.
export function pickDuo(t: Tank, last: number) {
  let best: Fish | undefined,
    score = -Infinity
  for (const a of t.fish) {
    const b = buddyOf(t, a)
    if (!b?.swimming || a.id >= b.id || a.eating || b.eating || a.meal || b.meal) continue
    const value =
      (a.profile.genes.nature[0] === 4 ? 0.28 : 0) +
      Math.cos(t.time * 0.41 + a.offset * 2) -
      Math.sqrt(distanceSq(a, b)) * 0.13 -
      (a.id === last ? 6 : 0)
    if (value > score) {
      score = value
      best = a
    }
  }
  return best
}
