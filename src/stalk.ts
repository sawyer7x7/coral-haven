import type { Tank } from './tank.ts'
import type { Fish } from './tank.ts'
import { plants } from './meadow.ts'
import { clamp, fromScreen, smooth, viewHeight } from './math.ts'
import { DT } from './water.ts'

// The beds stay clear of the crab's route. Stalks bend about their roots
// in two planes with torsional springs. Local flow and the wake of a
// passing fish act on successive segments with a small delay.
export const patches3D = [
  [0.19, 0.785, 3.33],
  [0.411, 0.865, 3.59],
  [0.8, 0.778, 3.39]
]
export function cuttingSize(id: number, amount: number, aspect: number) {
  return plants[id].height * (0.38 + 0.62 * smooth(0, 1, amount)) * clamp(aspect / 0.92, 0.65, 1)
}
export const joints = 8
export class Stalk {
  id = -1
  readonly x = new Float32Array(joints + 1)
  readonly z = new Float32Array(joints + 1)
  readonly y = new Float32Array(joints + 1)
  private ax = new Float32Array(joints)
  private az = new Float32Array(joints)
  private dx = new Float32Array(joints)
  private dz = new Float32Array(joints)
  root = { x: 0, y: 0, z: 0 }
  height = 0
  wake = 0
  brush() {
    this.wake = this.slot === 2 ? -0.6 : 0.6
    for (let j = 1; j < joints; j++) this.dx[j] += this.wake * j * 0.38
  }
  private kick(fish: Fish[], h: number) {
    let n = 0
    const p = this.root
    for (const f of fish) {
      const x = f.x - p.x,
        y = f.y - (p.y + h * 0.66),
        z = f.z - p.z
      const r = 0.76 + f.length * 0.8
      if (Math.abs(x) > r || Math.abs(y) > r || Math.abs(z) > r) continue
      const q = Math.max(0, 1 - (x * x + y * y + z * z) / (r * r))
      n += q * q * f.heading.x * f.speed * 0.42
    }
    return clamp(n, -0.41, 0.41)
  }
  readonly slot: number
  constructor(slot: number) {
    this.slot = slot
    this.reset()
  }
  private reset() {
    this.x.fill(0)
    this.z.fill(0)
    for (let j = 1; j <= joints; j++) this.y[j] = j / joints
    this.ax.fill(0)
    this.az.fill(0)
    this.dx.fill(0)
    this.dz.fill(0)
    this.wake = 0
  }
  position(t: Tank) {
    const { slots, growth } = t.keeper.meadow
    const id = slots[this.slot]
    if (id !== this.id) {
      this.reset()
      this.id = id
    }
    if (id < 0) return
    const [u, v, z] = patches3D[this.slot]
    this.root = fromScreen(u, v, z, t.aspect)
    this.height = viewHeight(z) * cuttingSize(id, growth[id], t.aspect)
  }
  step(t: Tank) {
    this.position(t)
    if (this.id < 0) return
    const h = this.height
    const p = this.root
    const velocity = t.water.flow(p.x, p.y + 0.74 * h, p.z)
    this.wake += (this.kick(t.fish, h) - this.wake) * 0.18
    const { ax, az, dx, dz, x, y, z } = this
    for (let i = 0; i < joints; i++) {
      const up = (i + 1) / joints
      const sway = 0.062 * Math.sin(1.36 * t.time + this.slot * 3 - 2.8 * up)
      const flow = clamp(velocity.x * 1.38 + this.wake, -0.52, 0.52)
      const wind = clamp(velocity.z * 1.65, -0.39, 0.39)
      const u = i ? ax[i - 1] : 0,
        v = i ? az[i - 1] : 0
      const targetX = 0.65 * u + 0.35 * up * (flow + sway)
      const targetZ = 0.65 * v + 0.35 * up * (wind + 0.029 * Math.cos(t.time - this.id))
      const stiff = 95 - 36 * up
      dx[i] += ((targetX - ax[i]) * stiff - dx[i] * 11) * DT
      dz[i] += ((targetZ - az[i]) * stiff - dz[i] * 11) * DT
      ax[i] = clamp(ax[i] + dx[i] * DT, -0.62, 0.62)
      az[i] = clamp(az[i] + dz[i] * DT, -0.44, 0.44)
      x[i + 1] = x[i] + ax[i] / joints
      z[i + 1] = z[i] + az[i] / joints
      y[i + 1] = y[i] + Math.sqrt(1 - ax[i] ** 2 - az[i] ** 2) / joints
    }
  }
}
