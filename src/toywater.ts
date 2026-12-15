import { clamp, damp, mix, viewHeight, TAU } from './math.ts'
import type { XYZ } from './math.ts'
import { DT } from './water.ts'
import { favoriteToy, toys, owns, tried } from './toybox.ts'
import type { Fish, Tank } from './tank.ts'

const { abs, sin, cos, hypot } = Math
const height = [0.167, 0.243, 0.064, 0.161, 0.197, 0.116]
type Hold = { dx: number; dy: number; ms: number }
type Hit = { time: number; x: number; y: number; z: number; favorite: boolean; direction: number }
export function useToy(t: Tank, id: number) {
  const k = t.keeper
  if (!Number.isInteger(id) || (id !== -1 && !owns(k.toys, id))) return false
  if (t.toy?.id === id || (!t.toy && id < 0)) return false
  k.toys.selected = id
  t.toy = id >= 0 ? new FloatToy(t, id) : null
  k.version++
  return true
}
export function busyWith(t: Tank, f: Fish) {
  return !!(t.swimDate?.includes(f) || t.reunion?.includes(f) || t.outing?.fish === f || f.meal || f.eating > 0)
}
// A small buoy moves in the same three-dimensional lanes as the fish.
// Vertical ballast, drag, restitution, propulsion and torque give each
// shape its own response to the current and to a nudge from the school.
export class FloatToy {
  id: number
  name: string
  last = -5
  x = 0
  y = 0
  z = 1.65
  vx = 0
  vy = 0
  vz = 0
  old: XYZ
  turn = 0
  spin = 0
  face = 1
  width = 1
  player: Fish | null = null
  arriveBy = 0
  previous = -1
  next = 0
  hit: Hit = { time: -100, x: 0, y: 0, z: 0, direction: 1, favorite: false }
  serial = 0
  tune = 0
  held: Hold | null = null
  constructor(t: Tank, id: number) {
    this.id = id
    this.name = toys[id].name + ' · Tap or drag'
    this.x = -0.095 * viewHeight(this.z) * Math.min(t.aspect, 2.4)
    this.y = 1.3
    this.old = { x: this.x, y: this.y, z: this.z }
    this.vx = id === 2 ? 1.7 : 0.71
    this.vy = -1.5
    this.next = t.time + 0.35
    this.resize(t, 1)
  }
  resize(t: Tank, ratio: number) {
    this.x *= ratio
    this.held = null
    this.width = clamp(t.aspect / 1.08, 0.57, 1.04) * (this.id === 2 ? 1.44 : 1.27)
    this.confine(t)
    this.sync()
  }
  private sync() {
    this.old.x = this.x
    this.old.y = this.y
    this.old.z = this.z
  }
  pose(t: Tank) {
    return {
      x: mix(this.old.x, this.x, t.fraction),
      y: mix(this.old.y, this.y, t.fraction),
      z: mix(this.old.z, this.z, t.fraction)
    }
  }
  get radius() {
    return this.width * (this.id === 2 ? 0.375 : 0.401)
  }
  get size() {
    return this.width
  }
  hidden(t: Tank) {
    return !!t.play || t.keeper.preview !== null || t.keeper.editing
  }
  contains(t: Tank, p: XYZ) {
    return !this.hidden(t) && hypot(this.x - p.x, this.y - p.y) < this.width * 0.53
  }
  grab(t: Tank, p: XYZ, ms: number) {
    if (!this.contains(t, p) || this.held) return false
    this.held = { dx: this.x - p.x, dy: this.y - p.y, ms }
    this.vx = this.vy = this.vz = 0
    this.sync()
    return true
  }
  move(t: Tank, p: XYZ, ms: number) {
    if (!this.held) return
    const a = this.held
    const dt = clamp((ms - a.ms) / 1000, 0.012, 0.19)
    const u = this.x,
      v = this.y
    this.x = p.x + a.dx
    this.y = p.y + a.dy
    this.confine(t)
    const dx = this.x - u,
      dy = this.y - v
    this.vx = clamp(damp(this.vx, dx / dt, 31, dt), -7, 7)
    this.vy = clamp(damp(this.vy, dy / dt, 31, dt), -6, 6)
    if (abs(dx) > 0.05) this.face = dx > 0 ? 1 : -1
    if (this.id === 3 || this.id === 0) this.turn -= dx / Math.max(0.4, this.width)
    this.sync()
    a.ms = ms
    if (hypot(dx, dy) > 0.14) t.water.impulse(this.x, this.z, -0.043)
  }
  release(t: Tank, ms: number, dragged: boolean, cancel = false) {
    if (!this.held) return
    const held = this.held
    this.held = null
    if (cancel) {
      this.vx = this.vy = 0
      return
    }
    if (!dragged) {
      this.tap(t)
      return
    }
    const carry = clamp(1 - (ms - held.ms) / 154)
    this.vx *= carry
    this.vy *= carry
    this.spin = this.vx * 0.3
    this.splash(t, this.vx < 0 ? -1 : 1, false)
    if (!this.player) this.next = t.time + 0.45
  }
  tap(t: Tank) {
    if (this.held || this.hidden(t)) return false
    const direction = this.id === 2 ? -this.face : abs(this.x) < 0.35 ? -this.face : this.x > 0 ? -1 : 1
    this.kick(t, direction, 1.4, null)
    this.next = t.time + 0.19
    this.player = null
    return true
  }
  private splash(t: Tank, direction: number, favorite: boolean) {
    this.hit = { x: this.x, y: this.y, z: this.z, time: t.time, direction, favorite }
    t.water.impulse(this.x, this.z, -0.045 - 0.034 * clamp((this.y + 2) / 4))
    this.serial++
    this.tune = [0, 2, 4, 5, 3, 4, 1, 0][(this.serial - 1) % 8]
  }
  private kick(t: Tank, direction: number, force: number, f: Fish | null) {
    const liked = !!f && favoriteToy(f.profile.genes) === this.id
    const big = this.id === 0
    this.face = direction
    this.vx = direction * force * (big ? 4.1 : this.id === 2 ? 3.6 : this.id === 5 ? 1.7 : 2.8)
    this.vy = force * (this.id === 5 ? -1.92 : this.y > 1.1 ? -2.49 : this.id === 1 ? 3.62 : 2.78)
    this.vz = force * (this.z > 1.8 ? -0.81 : 0.82)
    this.spin = direction * force * (this.id === 3 ? 2.6 : 1.4)
    this.splash(t, direction, liked)
    if (f) {
      this.previous = f.id
      this.player = null
      t.keeper.bop(f, this.id)
      // A leisurely pause leaves space for courtship, feeding and visits.
      this.next = t.time + (this.serial < 3 ? 6 : 18 + 8 * (0.5 + 0.5 * cos(0.57 * this.serial)))
    }
  }
  invite(t: Tank, f: Fish) {
    if (
      this.hidden(t) ||
      this.held ||
      !f?.swimming ||
      f !== t.roster[f.id] ||
      t.change ||
      t.feeding ||
      busyWith(t, f)
    )
      return false
    this.player = f
    const d = hypot(this.x - f.x, this.y - f.y, this.z - f.z)
    this.arriveBy = t.time + 9 + d * 0.92
    return true
  }
  private choose(t: Tank) {
    // Let every newcomer have a go. A sociable swimmer likes to pass
    // the toy to a buddy. Distance still matters across a large screen.
    let best = -Infinity,
      player: Fish | undefined
    const buddy = t.roster[this.previous]?.profile.buddy
    for (const f of t.fish) {
      if (busyWith(t, f)) continue
      const liked = favoriteToy(f.profile.genes) === this.id
      const distance = hypot(f.x - this.x, f.y - this.y, f.z - this.z)
      const first = !tried(t.keeper.toys, f, this.id)
      const score =
        Number(first) * 4.6 +
        Number(liked) * 2 +
        Number(f.id === buddy) * 1.7 -
        Number(f.id === this.previous) * 10 -
        distance * 0.38 +
        sin(this.serial * 3.08 + f.offset) * 0.8
      if (score > best) {
        best = score
        player = f
      }
    }
    if (!player || !this.invite(t, player)) this.next = t.time + 2
  }
  private confine(t: Tank) {
    this.z = clamp(this.z, 0.4, 3.3)
    const h = viewHeight(this.z),
      side = Math.max(0.02, t.aspect * h * 0.48 - this.width * 0.52)
    const top = h * (t.keeper.natural ? 0.254 : 0.38) - this.width * 0.47,
      bottom = -h * 0.3 + this.width * 0.47
    const bounce = this.id === 0 ? 0.77 : this.id === 5 ? 0.17 : 0.44
    if (abs(this.x) > side) {
      this.face = this.x > 0 ? -1 : 1
      this.x = -this.face * side
      this.vx = this.face * abs(this.vx) * bounce
      this.spin *= -0.59
    }
    if (this.y < bottom) {
      this.y = bottom
      this.vy = abs(this.vy) * bounce
    }
    if (this.y > top) {
      this.y = top
      this.vy = -abs(this.vy) * bounce
    }
  }
  tick(t: Tank) {
    const now = t.time
    if (this.hidden(t) || t.feeding || t.change) {
      this.player = null
      this.next = now + 2.4
      if (this.held && this.hidden(t)) this.release(t, 0, false, true)
    }
    if (this.held) {
      if (this.player) this.arriveBy += DT
      return
    }
    if (this.player && (!this.player.swimming || busyWith(t, this.player) || now > this.arriveBy)) {
      this.player = null
      this.next = now + 3
    }
    if (!this.player && now > this.next && !this.hidden(t) && !t.feeding && !t.change) {
      if (t.eco.night > 0.71 && this.id !== 5 && now - this.hit.time > 3 && this.serial > 0) this.next = now + 4
      else this.choose(t)
    }
    const flow = t.water.flow(this.x, this.y, this.z)
    const sink = this.id === 5,
      sub = this.id === 2,
      ball = this.id === 0
    const floatAt = t.keeper.natural ? Math.min(0.161, height[this.id]) : height[this.id]
    const y0 = floatAt * viewHeight(this.z) + sin(now * 1.74 + this.id) * 0.13 + sin(now * 0.62) * 0.08
    const drag = ball ? 0.89 : sub ? 1.8 : sink ? 2.85 : 1.53
    const travel = sub
      ? (this.player ? 0.36 : 0.96) * this.face
      : sin(0.71 * now + this.id) * 0.087 - clamp(this.x * 0.055, -0.24, 0.24)
    // Forces act relative to the moving fluid. Spring-like buoyancy keeps
    // neutrally weighted toys at different depths. Viscous drag removes
    // energy so a player can't accelerate a toy indefinitely by tapping.
    this.vx += DT * (flow.x * 1.6 + travel - this.vx) * drag
    this.vy +=
      DT * ((y0 - this.y) * (this.id === 1 ? 4.5 : sink ? 0.77 : 1.73) + (flow.y * 1.38 - this.vy) * drag)
    this.vz += DT * ((1.72 - this.z) * 1.3 + (flow.z - this.vz) * 1.4)
    this.sync()
    this.x += DT * this.vx
    this.y += DT * this.vy
    this.z += DT * this.vz
    this.confine(t)
    if (!sub && abs(this.vx) > 0.2) this.face = this.vx < 0 ? -1 : 1
    this.spin = damp(this.spin, 0, this.id === 3 ? 0.9 : 1.7, DT)
    const quick =
      this.id === 3
        ? this.spin + flow.x * 1.3 + flow.y + flow.z * 0.8 + 0.061
        : ball
          ? this.spin * 0.18 - this.vx / (TAU * this.radius)
          : sub
            ? 1.72 + abs(this.vx) * 0.26
            : this.id === 4
              ? this.spin * 0.65 + 0.117
              : 0.2 + abs(this.spin) * 0.45
    this.turn = (this.turn + quick * DT) % 1
  }
  steer(f: Fish, t: Tank) {
    if (f !== this.player || this.held) return
    const dx = this.x - f.x,
      dy = this.y - f.y,
      dz = this.z - f.z
    const d = hypot(dx, dy, dz)
    const r = f.length * 0.39
    const nx = dx - r * f.heading.x,
      ny = dy - r * f.heading.y,
      nz = dz - r * f.heading.z
    const gap = hypot(nx, ny, nz)
    const nature = f.profile.genes.nature[0]
    const like = favoriteToy(f.profile.genes) === this.id
    const eager = nature === 5 ? 1.16 : nature === 1 ? 0.88 : 1
    if (gap < this.radius + Math.min(0.14, 0.085 * f.length) || d < this.radius * 0.91) {
      const direction = abs(f.heading.x) > 0.25 ? Math.sign(f.heading.x) : this.x > 0 ? -1 : 1
      this.kick(t, direction, eager * (like ? 1.21 : 1), f)
      return
    }
    const lead = clamp((d - this.radius - r) * 0.19, 0, 0.52)
    const pace = Math.min(2.56 + 0.25 * Number(like), 0.56 + d * 0.67) * eager
    return { x: dx + lead * this.vx, y: dy + lead * this.vy, z: dz + lead * this.vz, pace }
  }
}
