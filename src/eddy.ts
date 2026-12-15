import { clamp, random } from './math.ts'
import type { XYZ } from './math.ts'
import type { Water } from './water.ts'

type Wake = XYZ & { a: number; b: number; age: number; spread: number; power: number }
type Speck = XYZ & { phase: number; age: number; size: number; kind: number; life: number }
const step = 0.31
const { sqrt, sin, exp, min } = Math

// A fingertip moving across the glass carries water along its path. Each
// element is the curl of a little stream function. The central push and the
// return currents to either side cancel. Depth only changes the amplitude.
// psi = (a * dy - b * dx) * exp(-r² / R² - dz² / D²)
// velocity = (d psi/dy, -d psi/dx, 0)
export class Eddy {
  readonly wakes: Wake[] = []
  readonly specks: Speck[] = []
  private rng = random(2714)
  private last?: XYZ
  private carry = 0
  private budget = 28
  private seq = 0
  private strokeTime = 0
  private charge = 0
  finish() {
    this.last = undefined
    this.carry = 0
  }
  resize(ratio: number) {
    this.finish()
    for (const v of this.wakes) v.x *= ratio
    for (const v of this.specks) v.x *= ratio
  }
  // Resample in world-space distance. A 240 Hz mouse, a touch screen
  // and a single long pointer event make the same trail on a straight line.
  sweep(water: Water, from: XYZ, to: XYZ) {
    const dx = to.x - from.x,
      dy = to.y - from.y
    const length = sqrt(dx * dx + dy * dy)
    if (
      !Number.isFinite(length) ||
      length < 1e-6 ||
      length > 1e4 ||
      !Number.isFinite(to.z) ||
      !Number.isFinite(from.z)
    )
      return 0
    if (
      !this.last ||
      this.strokeTime > 0.24 ||
      (this.last.x - from.x) ** 2 + (this.last.y - from.y) ** 2 > 0.07
    ) {
      this.carry = step * 0.71
    }
    this.last = { x: to.x, y: to.y, z: to.z }
    this.strokeTime = 0
    const available = length + this.carry
    const points = Math.floor((available + 1e-9) / step)
    const allowed = min(32, points, Math.floor(this.budget))
    const a = dx / length,
      b = dy / length
    let n = 0
    for (let i = points - allowed; i < points; i++) {
      const d = step * (i + 1) - this.carry
      const x = from.x + d * a,
        y = from.y + d * b,
        z = from.z + (to.z - from.z) * (d / length)
      const mass = min(0.23, 6.9 - this.charge)
      if (mass < 0.005) break
      this.charge += mass
      this.wakes.push({ x, y, z, a, b, age: 0, spread: 1.69, power: mass })
      this.budget--
      n++
      if (this.wakes.length > 44) this.charge -= this.wakes.shift()!.power
      if (this.seq % 2 === 0) water.impulse(x, z, -mass * (0.028 + 0.158 * clamp((y + 2) / 6)))
      const rng = this.rng
      for (let j = 0; j < 3; j++) {
        const offset = (rng() - 0.5) * (0.37 + 0.35 * j)
        const kind = j === 0 ? (this.seq % 5 === 0 ? 15 : 1) : j === 1 && this.seq % 3 === 1 ? 14 : 0
        this.specks.push({
          x: x - b * offset,
          y: y + a * offset,
          z: z + 0.21 + rng() * 0.29,
          kind,
          phase: rng() * 6.28,
          age: 0,
          life: 0.74 + rng() * 1.28,
          size: kind === 0 ? 0.034 + rng() * 0.055 : kind === 1 ? 0.096 + rng() * 0.128 : 0.12 + rng() * 0.15
        })
      }
      this.seq++
    }
    this.carry = clamp(available - step * points, 0, step)
    if (this.specks.length > 162) this.specks.splice(0, this.specks.length - 162)
    return n
  }
  flow(out: XYZ, x: number, y: number, z: number) {
    for (let i = 0; i < this.wakes.length; i++) {
      const w = this.wakes[i],
        u = x - w.x,
        v = y - w.y,
        d = z - w.z
      const r = (u * u + v * v) * w.spread + 0.094 * d * d
      if (r > 11) continue
      const g = exp(-r) * w.power
      const gradient = 2 * w.spread * (w.a * v - w.b * u)
      out.x += g * (w.a - gradient * v)
      out.y += g * (w.b + gradient * u)
    }
  }
  update(water: Water, dt: number) {
    if (!this.wakes.length && !this.specks.length && this.budget === 28) return
    this.budget = min(28, this.budget + dt * 34)
    this.strokeTime += dt
    if (this.strokeTime > 0.24) this.finish()
    let n = 0
    const damping = exp(-1.54 * dt)
    this.charge = 0
    for (const w of this.wakes) {
      w.age += dt
      w.spread = 1 / (0.592 + 0.48 * w.age)
      w.power *= damping
      if (w.age < 3.33) {
        this.charge += w.power
        this.wakes[n++] = w
      }
    }
    this.wakes.length = n
    n = 0
    for (const p of this.specks) {
      p.age += dt
      if (p.age >= p.life) continue
      const flow = water.flow(p.x, p.y, p.z)
      p.x += dt * (flow.x + 0.091 * sin(p.phase + p.age * 4))
      p.y += dt * (flow.y + (p.kind === 1 ? 0.53 : 0.083) + p.size * 0.8)
      p.z += dt * flow.z
      if (p.y > 5.18) {
        if (p.kind === 1) water.impulse(p.x, p.z, p.size * 0.12)
      } else this.specks[n++] = p
    }
    this.specks.length = n
  }
}
