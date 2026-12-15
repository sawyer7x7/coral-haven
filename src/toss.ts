import { clamp, fromScreen, smooth, viewHeight } from './math.ts'
import type { XYZ } from './math.ts'
import type { Tank, Fish } from './tank.ts'

export const starGoal = 3
export const playReward = 8
type Star = XYZ & { u: number; v: number; start: number }

// A short game stays with the individual fish. The aim point is on the
// glass. The star descends into the water in that fish's own depth range.
export class Toss {
  fish: Fish
  star: Star | null = null
  caught = 0
  until: number
  mark = -100
  burst = { u: 0, v: 0 }
  aim = { u: 0.5, v: 0.5 }
  aiming = false
  private t: Tank
  constructor(t: Tank, f: Fish) {
    this.t = t
    this.fish = f
    this.until = t.time + 45
    this.defaultAim()
  }
  get finished() {
    return this.caught >= starGoal
  }
  get ready() {
    return !this.star && !this.finished && this.t.time - this.mark > 0.38
  }
  private defaultAim() {
    const f = this.fish
    const a = this.t.aspect
    const x = f.x / (viewHeight(f.z) * a)
    this.aim = {
      u: clamp(0.5 + x - (x < 0 ? -1 : 1) * clamp(0.52 / a, 0.16, 0.5), 0.18, 0.82),
      v: [0.41, 0.62, 0.36][this.caught % 3]
    }
  }
  nudge(x: number, y: number) {
    this.aim.u = clamp(this.aim.u + x * 0.06, 0.1, 0.9)
    this.aim.v = clamp(this.aim.v + y * 0.06, this.t.keeper.natural ? 0.346 : 0.23, 0.74)
    this.aiming = true
    this.until = this.t.time + 45
  }
  toss(u = this.aim.u, v = this.aim.v) {
    if (!this.ready || !Number.isFinite(u + v)) return false
    const z = clamp(this.fish.z * 0.85, -3.2, 3.2)
    const pad = clamp(0.075 / this.t.aspect, 0.067, 0.19)
    u = clamp(u, pad, 1 - pad)
    // The lakeside view has a farther shoreline. Even a toss over
    // the trees must drop below the surface, within reach of a fry.
    v = clamp(v, this.t.keeper.natural ? 0.346 : 0.205, 0.766)
    const target = fromScreen(u, v, z, this.t.aspect)
    this.star = { ...target, u, v, start: this.t.time }
    this.aiming = false
    this.until = this.t.time + 45
    this.fish.meal = null
    this.t.water.impulse(target.x, z, -0.12)
    this.t.disturbances.push({ ...target, size: 0.74, age: 0 })
    return true
  }
  update() {
    const t = this.t,
      s = this.star,
      f = this.fish
    if (!s || this.finished) return
    const wait = t.time - s.start
    const dest = fromScreen(s.u, s.v, s.z, t.aspect)
    s.x = dest.x
    s.y = dest.y + 1.32 * (1 - smooth(0, 0.55, wait)) + 0.082 * Math.sin(wait * 3.1)
    const { x, y, z } = f.heading
    const mouth = f.length * 0.39
    const dx = s.x - f.x,
      dy = s.y - f.y,
      dz = s.z - f.z
    const d = Math.hypot(dx, dy, dz)
    const md = Math.hypot(dx - x * mouth, dy - y * mouth, dz - z * mouth)
    // Once a fish reaches the star it bounces free. Tiny fry and large
    // adults can both catch it while coming out of a banking turn.
    const radius = 0.255 + 0.1 * f.length + smooth(4, 7, wait) * 0.45
    if (wait >= 0.6 && (md < radius || d < radius + 0.12)) {
      this.caught++
      this.mark = t.time
      this.burst.u = s.u
      this.burst.v = s.v
      this.star = null
      this.defaultAim()
      f.happy = 1.82
      t.water.impulse(f.x, f.z, -0.07)
      t.disturbances.push({ x: f.x, y: f.y, z: f.z, age: 0, size: 0.52 })
      this.until = t.time + (this.finished ? 2.5 : 45)
      if (this.finished) t.keeper.played(f)
    }
  }
}
