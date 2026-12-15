import { damp, random, smooth, TAU, viewHeight } from './math.ts'
import type { XYZ } from './math.ts'
import type { Water } from './water.ts'

export const pumpModes = ['Off', 'Gentle', 'Lively'] as const
export const stoneNames = ['Whale', 'Peach', 'Teapot'] as const
export type Pump = (typeof pumpModes)[number]
export type AirSettings = { pump: Pump; stone: number; nozzle: number }
type Bubble = XYZ & { size: number; phase: number; age: number; rise: number }
const surface = 5.2

// The ceramic nozzle emits bubbles from a single world-space point.
// All motion, water impulses and gas exchange use the fixed simulation tick.
// Rendering (including a monitor mirror) never creates additional bubbles.
export class AirStone {
  x = 0
  z = 0.68
  y = 0
  width = 0
  speed = 0
  boost = 0
  active = false
  bubbles: Bubble[] = []
  private rng = random(44139)
  private budget = 0
  private rate = 0
  private normal = 0
  private scale = 1
  get vent() {
    return this.y + this.width * 0.306
  }
  position(p: AirSettings, aspect: number, ceiling: number) {
    const h = viewHeight(this.z)
    this.scale = Math.min(1, aspect / 0.95)
    this.width = h * 0.117 * this.scale
    this.x = (p.nozzle * 0.01 - 0.5) * aspect * h
    this.y = (0.5 - Math.min(0.772, ceiling - 0.075 * this.scale)) * h
    const on = p.pump !== 'Off'
    if (on && !this.active) this.budget = 1
    if (!on && this.active) {
      this.boost = 0
      this.budget = 0
    }
    this.active = on
    this.normal = p.pump === 'Lively' ? 0.71 : on ? 0.335 : 0
    this.rate = p.pump === 'Lively' ? 4.85 : on ? 2.15 : 0
  }
  burst() {
    if (!this.active || this.boost > 0.18) return false
    this.boost = 1.08
    this.budget += 4
    return true
  }
  // Axisymmetric, volume-conserving recirculation. The stream function
  // psi = U r² exp(-r²/R²) f(y) / 2 has an upward core and a broader return
  // flow. Differentiate it at the actual sample, including the changing
  // radius and the smooth cutoff at the bed and surface.
  lift(out: XYZ, x: number, y: number, z: number) {
    const above = y - this.y,
      below = surface - y
    if (above <= 0 || below <= 0 || this.speed === 0) return
    const dx = x - this.x,
      dz = z - this.z,
      r2 = dx * dx + dz * dz
    const change = 0.152 * this.scale
    const radius2 = (0.51 + 0.152 * above) * this.scale
    const s = r2 / radius2
    if (s > 12) return
    const top = Math.min(1, below / 1.65),
      base = Math.min(1, above / 1.07)
    const a = top * top * (3 - 2 * top),
      b = base * base * (3 - 2 * base),
      f = a * b
    const derivative = (a * 6 * base * (1 - base)) / 1.07 - (b * 6 * top * (1 - top)) / 1.65
    const V = this.speed * Math.exp(-s)
    const radial = -0.5 * V * (derivative + (f * s * change) / radius2)
    out.x += radial * dx
    out.z += radial * dz
    out.y += V * f * (1 - s)
  }
  resize(ratio: number) {
    for (const b of this.bubbles) b.x *= ratio
  }
  update(water: Water, dt: number) {
    if (!this.active && !this.bubbles.length && this.speed === 0) return
    this.speed = damp(this.speed, this.normal + 0.37 * smooth(0, 0.65, this.boost), 5, dt)
    if (!this.active && this.speed < 0.001) this.speed = 0
    this.budget += dt * (this.rate + 9 * this.boost)
    this.boost = Math.max(0, this.boost - dt)
    const rng = this.rng
    while (this.budget >= 1) {
      this.budget--
      if (this.bubbles.length >= 64) continue
      const size = (0.074 + 0.144 * rng() ** 1.65) * Math.sqrt(this.scale)
      this.bubbles.push({
        x: this.x + (rng() - 0.5) * this.width * 0.17,
        y: this.vent,
        z: this.z + rng() * 0.09 + 0.04,
        age: 0,
        phase: TAU * rng(),
        size,
        rise: 0.43 + Math.sqrt(size) * 2.58
      })
    }
    for (let j = this.bubbles.length - 1; j >= 0; j--) {
      const b = this.bubbles[j],
        flow = water.flow(b.x, b.y, b.z)
      b.age += dt
      const phase = b.phase + 6.3 * b.age
      b.x += dt * (flow.x + 0.235 * Math.sin(phase) + 0.095 * Math.sin(b.phase))
      b.y += dt * (flow.y + b.rise)
      b.z += dt * (flow.z + 0.18 * Math.cos(phase) + 0.059 * Math.cos(b.phase))
      if (b.y >= surface + water.height[water.sample(b.x, b.z)]) {
        water.impulse(b.x, b.z, b.size * 0.24)
        this.bubbles.splice(j, 1)
      } else if (b.age > 10) this.bubbles.splice(j, 1)
    }
  }
}
