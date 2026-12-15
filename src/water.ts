import { Eddy } from './eddy.ts'
import { AirStone } from './air.ts'
import { clamp, random } from './math.ts'

// Linearised shallow-water equations on a staggered grid. Heights live at cell
// centres, velocities at their positive x and z faces. The sign convention for
// z is towards the viewer. CFL at 30 Hz = sqrt(2gh) dt / dx = 0.59.
export const W = 160,
  H = 128,
  CELL = 0.25,
  DT = 1 / 30
const DEPTH = 1,
  GRAVITY = 9.81,
  STEP = DT / CELL
const ORIGIN_X = (-W * CELL) / 2,
  ORIGIN_Z = -24

export class Water {
  eddy = new Eddy()
  stone = new AirStone()
  height = new Float32Array(W * H)
  u = new Float32Array(W * H)
  v = new Float32Array(W * H)
  pixels = new Uint8Array(W * H * 4)
  // Ring buffer of surface contacts for the visible splash rings.
  rainContacts = new Float32Array(3 * 256)
  private contactIndex = 0
  private edge = new Float32Array(W * H)
  private rng = random(128)
  private rainBudget = 0
  private windBudget = 0
  private time = 0
  tide = 0
  wind = 0.32
  revision = 0

  constructor() {
    for (let j = 0; j < H; j++)
      for (let i = 0; i < W; i++) {
        const a = j * W + i
        this.edge[a] = 0.995 - 0.23 * clamp(1 - Math.min(i, j, W - 1 - i, H - 1 - j) / 7) ** 2
        this.height[a] =
          0.014 * Math.sin(0.23 * i + 0.31 * j) +
          0.009 * Math.sin(-0.34 * i + 0.58 * j) +
          0.004 * Math.cos(0.88 * i - 0.22 * j)
      }
    this.encode()
  }

  // Displace water with a compensating rim so an impact adds no net volume.
  impulse(x: number, z: number, strength: number) {
    const i = Math.round((x - ORIGIN_X) / CELL),
      j = Math.round((z - ORIGIN_Z) / CELL)
    if (i < 2 || i >= W - 2 || j < 2 || j >= H - 2) return
    const a = j * W + i,
      h = this.height
    h[a] += strength
    for (const d of [1, -1, W, -W]) h[a + d] -= strength * 0.25
  }

  step(wind: number, rain: number) {
    const { u, v, height: h, edge, rng } = this
    this.time += DT
    this.wind = wind
    // Incoming swell and wind chop. Rain acts as discrete pressure impulses.
    this.rainBudget += rain * 390 * DT
    this.windBudget += (17 + 40 * wind) * DT
    while (this.rainBudget >= 1) {
      this.rainBudget--
      const x = (rng() - 0.5) * 35,
        z = rng() * 29 - 23
      this.impulse(x, z, -0.034 - rng() * 0.085)
      const i = (this.contactIndex++ % 256) * 3
      this.rainContacts[i] = x
      this.rainContacts[i + 1] = z
      this.rainContacts[i + 2] = this.time
    }
    while (this.windBudget >= 1) {
      this.windBudget--
      const a = (4 + Math.floor(rng() * (H - 8))) * W + 4 + Math.floor(rng() * (W - 8))
      const f = (0.014 + wind * 0.052) * (rng() - 0.5)
      h[a] += f
      h[a + 1] += f
      h[a - 1] += f
      h[a + W] -= f
      h[a - W] -= f
      h[a + W + 1] -= f
    }
    for (let j = 1; j < H - 1; j++) {
      const offset = j * W
      h[offset + 6] += (0.002 + 0.026 * wind) * Math.sin(4 * this.time + j * 0.25)
      for (let a = offset + 1; a < offset + W - 1; a++) {
        u[a] = edge[a] * (u[a] - STEP * GRAVITY * (h[a + 1] - h[a]))
        v[a] = edge[a] * (v[a] - STEP * GRAVITY * (h[a + W] - h[a]))
      }
    }
    for (let j = 1; j < H - 1; j++) {
      for (let a = j * W + 1, end = (j + 1) * W - 1; a < end; a++)
        h[a] = edge[a] * (h[a] - STEP * DEPTH * (u[a] - u[a - 1] + v[a] - v[a - W]))
    }
    this.eddy.update(this, DT)
    this.stone.update(this, DT)
    this.revision++
  }

  // Surface slopes, displacement and convergence are shared by the optical
  // shaders. Curvature determines which areas of the seabed focus light.
  encode() {
    const h = this.height,
      tex = this.pixels
    for (let a = W; a < W * (H - 1); a++) {
      const k = 4 * a
      tex[k] = clamp(128 + (h[a + 1] - h[a - 1]) * 2700, 0, 255)
      tex[k + 1] = clamp(128 + (h[a + W] - h[a - W]) * 2700, 0, 255)
      tex[k + 2] = clamp(128 + h[a] * 3500, 0, 255)
      tex[k + 3] = clamp(128 + (h[a + 1] + h[a - 1] + h[a + W] + h[a - W] - 4 * h[a]) * 4100, 0, 255)
    }
  }

  sample(x: number, z: number) {
    const i = clamp(Math.floor((x - ORIGIN_X) / CELL), 1, W - 2)
    const j = clamp(Math.floor((z - ORIGIN_Z) / CELL), 1, H - 2)
    return j * W + i
  }

  // Mean flow speed across the fish lanes. In the display tank one world
  // unit represents ten centimetres. Sample all three velocity components.
  meanCurrent() {
    let sum = 0
    for (let j = 0; j < 4; j++)
      for (let i = 0; i < 7; i++) {
        const v = this.flow((i - 3) * 1.93, 0.6 + Math.sin(3 * i - j) * 1.85, j * 2.1 - 3.6)
        sum += Math.hypot(v.x, v.y, v.z)
      }
    return (sum * 10) / 28
  }

  // A slowly rotating, divergence-free background current plus the simulated
  // surface velocity attenuated with depth according to the wave number.
  flow(x: number, y: number, z: number) {
    const i = this.sample(x, z),
      t = this.time
    const k = Math.exp(-0.42 * Math.max(0, 4.5 - y)) * 2.2
    const w = 0.042 + 0.14 * this.wind
    const ax = 0.53 * x + 0.21 * t,
      ay = 0.53 * y - 0.16 * t,
      az = 0.53 * z - 0.26 * t
    const result = {
      x: w * (Math.sin(ay) + Math.cos(az)) + this.u[i] * k,
      y: w * 0.36 * (Math.sin(az) + Math.cos(ax)) + this.height[i] * k,
      z: w * 0.55 * (Math.sin(ax) + Math.cos(ay)) + this.v[i] * k
    }
    // A slow exchange with the open reef. The return path sits in the
    // deeper lanes. Each component stays independent of its own axis.
    if (this.tide) {
      const push = 0.093 * this.tide
      result.x += push * clamp(0.39 + 0.14 * y + 0.13 * z, -0.78, 1)
      result.z += push * 0.32 * Math.sin(x * 0.43)
    }
    if (this.eddy.wakes.length) this.eddy.flow(result, x, y, z)
    if (this.stone.speed) this.stone.lift(result, x, y, z)
    return result
  }
}
