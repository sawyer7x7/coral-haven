// Small perspective rasterizer for computers where hardware graphics are
// disabled. It consumes the same triangle meshes, camera, bones, water grid
// and simulation state as the WebGL renderer. Shading is done at the vertices.
import { soften } from './glass.ts'
import { cellX, cellY } from './spritegrid.ts'
import { firstStar } from './starart.ts'
import * as T from 'three'
import { panelBuffer } from './landscape.ts'
import type { Tank } from './tank.ts'
import { clamp, mix, smooth } from './math.ts'

const STRIDE = 12
const { sin, cos, min, max, abs, ceil, floor } = Math
type Surface = T.Mesh<T.BufferGeometry, T.ShaderMaterial>
type MapData = { width: number; height: number; data: Uint8ClampedArray }

// Pack through the same byte order as the destination ImageData.
const channels = new Uint8ClampedArray(4)
const native = new Uint32Array(channels.buffer)
function opaque(r: number, g: number, b: number) {
  channels[0] = r
  channels[1] = g
  channels[2] = b
  channels[3] = 255
  return native[0]
}
const outline = opaque(28, 23, 78),
  reedInk = opaque(24, 41, 44)

function pixels(t: T.Texture): MapData {
  const image = t.image as HTMLCanvasElement
  return (
    panelBuffer(image) ??
    image.getContext('2d', { willReadFrequently: true })!.getImageData(0, 0, image.width, image.height)
  )
}

export class Software {
  private ctx: CanvasRenderingContext2D
  private maps: MapData[]
  private w = 0
  private h = 0
  private frame!: ImageData
  private packed!: Uint32Array
  private readonly palette = new Uint32Array(7)
  private inkCount = 0
  private edges!: Uint32Array
  private depth!: Float32Array
  private verts = new Float32Array(STRIDE * 8000)
  private skewX = 0
  private skewY = 0
  private vp = new T.Matrix4()
  private mvp = new T.Matrix4()
  private scene: T.Scene
  private tank: Tank
  constructor(canvas: HTMLCanvasElement, tank: Tank, scene: T.Scene, maps: T.Texture[]) {
    this.ctx = canvas.getContext('2d', { alpha: false })!
    this.tank = tank
    this.scene = scene
    this.maps = maps.map(pixels)
  }
  // In Eco, the quiet scenery can last for a second frame. Preserve both
  // colour and depth so a fish can weave between branches at full speed.
  private bed?: { color: Uint32Array; depth: Float32Array; view: T.Matrix4; at: number; version: number }
  replaceReef(texture: T.Texture) {
    this.maps[0] = pixels(texture)
    if (this.bed) this.bed.at = -1
  }
  resize(width: number, height: number) {
    this.ctx.canvas.width = this.w = width
    this.ctx.canvas.height = this.h = height
    this.bed = undefined
    this.depth = new Float32Array(width * height)
    this.inkDepth = new Float32Array(width * height)
    this.frame = this.ctx.createImageData(width, height)
    this.packed = new Uint32Array(this.frame.data.buffer)
    this.edges = new Uint32Array(width * height)
  }
  private project(i: number, x: number, y: number, z: number) {
    const e = this.mvp.elements,
      a = this.verts,
      k = i * STRIDE
    const iw = 1 / (e[3] * x + e[7] * y + e[11] * z + e[15])
    a[k] = ((e[0] * x + e[4] * y + e[8] * z + e[12]) * iw + 1) * this.w * 0.5
    a[k + 1] = (1 - (e[1] * x + e[5] * y + e[9] * z + e[13]) * iw) * this.h * 0.5
    a[k + 2] = iw
    return iw
  }
  private triangles(g: T.BufferGeometry) {
    const fish = !!g.attributes.pigment
    const outlined = !!g.attributes.traits
    const packed = this.packed
    const palette = this.palette
    const indices = g.index?.array
    const count = min(g.drawRange.count, indices ? indices.length : g.getAttribute('position').count)
    const d = this.depth,
      a = this.verts,
      dest = this.frame.data
    for (let i = 0; i < count; i += 3) {
      const A = (indices ? indices[i] : i) * STRIDE,
        B = (indices ? indices[i + 1] : i + 1) * STRIDE,
        C = (indices ? indices[i + 2] : i + 2) * STRIDE
      if (!fish && a[A + 11] === 0 && a[B + 11] === 0 && a[C + 11] === 0) continue
      const ax = a[A],
        ay = a[A + 1],
        bx = a[B],
        by = a[B + 1],
        cx = a[C],
        cy = a[C + 1]
      // Front-facing faces of the solid fish have negative screen area.
      const det = (by - cy) * (ax - cx) + (cx - bx) * (ay - cy)
      if ((fish && det > 0) || abs(det) < 0.000001) continue
      const x0 = max(0, ceil(min(ax, bx, cx))),
        y0 = max(0, ceil(min(ay, by, cy)))
      const x1 = min(this.w - 1, floor(max(ax, bx, cx))),
        y1 = min(this.h - 1, floor(max(ay, by, cy)))
      if (x1 < x0 || y1 < y0) continue
      const dxA = (by - cy) / det,
        dxB = (cy - ay) / det,
        dyA = (cx - bx) / det,
        dyB = (ax - cx) / det
      for (let y = y0; y <= y1; y++) {
        let f = (x0 - cx) * dxA + (y - cy) * dyA
        let j = (x0 - cx) * dxB + (y - cy) * dyB
        let o = y * this.w + x0
        for (let x = x0; x <= x1; x++, f += dxA, j += dxB, o++) {
          const k = 1 - f - j
          if (f < -0.0001 || j < -0.0001 || k < -0.0001) continue
          const iz = a[A + 2] * f + a[B + 2] * j + a[C + 2] * k
          if (iz <= d[o]) continue
          const p = o * 4
          if (fish) {
            // A quad has one palette entry on all four vertices.
            dest[p] = a[A + 5]
            dest[p + 1] = a[A + 6]
            dest[p + 2] = a[A + 7]
            dest[p + 3] = 255
            d[o] = iz
            continue
          }
          const alpha = a[A + 11] * f + a[B + 11] * j + a[C + 11] * k
          if (alpha < 0.03) continue
          const value = a[A + 3] * f + a[B + 3] * j + a[C + 3] * k
          const band = max(0, min(6, floor(value * 6))) * 3
          const rr = this.bands[band],
            gg = this.bands[band + 1],
            bb = this.bands[band + 2]
          if (alpha > 0.55 && outlined) {
            if (!this.inkDepth[o]) this.edges[this.inkCount++] = o
            this.inkDepth[o] = iz
          }
          if (alpha >= 0.99999) {
            packed[o] = palette[band / 3]
            d[o] = iz
            continue
          }
          dest[p] = dest[p] * (1 - alpha) + rr * alpha
          dest[p + 1] = dest[p + 1] * (1 - alpha) + gg * alpha
          dest[p + 2] = dest[p + 2] * (1 - alpha) + bb * alpha
          dest[p + 3] = 255
          d[o] = iz
        }
      }
    }
  }
  // The reef is a single opaque surface covering the window. Walk its
  // projected triangles in horizontal spans. Interpolate inverse depth, UV
  // and lighting with additions in the pixel loop instead of testing every
  // pixel in a bounding box. The texture stays pinned when the camera pans.
  private spans(g: T.BufferGeometry, map: MapData) {
    const index = g.index!.array,
      a = this.verts,
      d = this.depth,
      dest = this.frame.data
    const w = this.w,
      h = this.h,
      tw = map.width,
      th = map.height,
      src = map.data
    const lamp = 0.74 * this.tank.eco.night
    const step = new Float64Array(STRIDE),
      start = new Float64Array(STRIDE)
    for (let i = 0; i < index.length; i += 3) {
      let A = index[i] * STRIDE,
        B = index[i + 1] * STRIDE,
        C = index[i + 2] * STRIDE
      if (a[A + 1] > a[B + 1]) {
        const x = A
        A = B
        B = x
      }
      if (a[A + 1] > a[C + 1]) {
        const x = A
        A = C
        C = x
      }
      if (a[B + 1] > a[C + 1]) {
        const x = B
        B = C
        C = x
      }
      const ax = a[A],
        ay = a[A + 1],
        bx = a[B],
        by = a[B + 1],
        cx = a[C],
        cy = a[C + 1]
      const top = max(0, ceil(ay - 0.00001)),
        bottom = min(h - 1, floor(cy + 0.00001))
      if (top > bottom || cy - ay < 0.00001) continue
      const inv = 1 / (cy - ay),
        slope = (cx - ax) * inv
      const span = bx - ax - (by - ay) * slope
      if (abs(span) < 0.00001) continue
      const near = by - ay > 0.00001 ? (bx - ax) / (by - ay) : 0
      const far = cy - by > 0.00001 ? (cx - bx) / (cy - by) : 0
      for (let n = 2; n < 11; n++) {
        const down = (a[C + n] - a[A + n]) * inv
        step[n] = (a[B + n] - a[A + n] - (by - ay) * down) / span
      }
      const dz = step[2],
        du = step[3],
        dv = step[4]
      const dr = step[5],
        dg = step[6],
        db = step[7],
        dr2 = step[8],
        dg2 = step[9],
        db2 = step[10]
      for (let y = top; y <= bottom; y++) {
        const xA = ax + (y - ay) * slope,
          xB = y < by ? ax + (y - ay) * near : cx + (y - cy) * far
        const x0 = max(0, ceil(min(xA, xB) - 0.0001)),
          x1 = min(w - 1, floor(max(xA, xB) + 0.0001))
        if (x0 > x1) continue
        const t = (y - ay) * inv
        for (let n = 2; n < 11; n++) start[n] = a[A + n] * (1 - t) + a[C + n] * t + (x0 - xA) * step[n]
        let iz = start[2],
          u = start[3],
          v = start[4],
          r = start[5],
          green = start[6],
          b = start[7]
        let rr = start[8],
          gg = start[9],
          bb = start[10]
        let o = y * w + x0
        for (let x = x0; x <= x1; x++, o++) {
          const tx = min(tw - 1, (u / iz) | 0),
            ty = min(th - 1, (v / iz) | 0)
          const p = o * 4,
            m = (ty * tw + tx) * 4
          dest[p] = src[m] * r + rr
          dest[p + 1] = src[m + 1] * green + gg
          dest[p + 2] = src[m + 2] * b + bb
          if (lamp > 0 && src[m] === 255) {
            const g = src[m + 1],
              blue = src[m + 2]
            if ((g === 222 && blue === 128) || (g === 239 && blue === 176) || (g === 172 && blue === 95)) {
              dest[p] = mix(dest[p], 255, lamp)
              dest[p + 1] = mix(dest[p + 1], g, lamp)
              dest[p + 2] = mix(dest[p + 2], blue, lamp)
            }
          }
          dest[p + 3] = 255
          d[o] = iz
          iz += dz
          u += du
          v += dv
          r += dr
          green += dg
          b += db
          rr += dr2
          gg += dg2
          bb += db2
        }
      }
    }
  }
  private reef(m: Surface) {
    const g = m.geometry,
      pos = g.attributes.position.array,
      uv = g.attributes.uv.array
    const map = this.maps[0],
      { eco: e, water, frameTime: time } = this.tank
    const a = this.verts,
      flash = e.flash * 0.5,
      dusk = e.sunset
    const dark = 1 - e.daylight
    const moon = 0.44 + 0.56 * e.lunarLight
    const shafts = e.night * e.lunarLight ** 2 * (1 - 0.81 * e.cloud)
    const path = 0.015 * sin(time * 0.21)
    const red = (1 - 0.84 * dark + 0.24 * dusk) * (1 - e.cloud * 0.55) + flash
    const green = (1 - 0.71 * dark) * (1 - e.cloud * 0.38) + flash
    const blue = (1 - 0.47 * dark) * (1 - e.cloud * 0.28) + flash
    for (let i = 0, t = 0, k = 0; i < pos.length; i += 3, t += 2, k += STRIDE) {
      const u = uv[t],
        v = 1 - uv[t + 1]
      const waterTop = this.tank.keeper.natural ? smooth(0.068, 0, abs(0.238 - v)) : smooth(0.22, 0.03, v)
      const cell = water.sample(pos[i] * m.scale.x, pos[i + 2])
      const h = water.height[cell],
        s = water.u[cell]
      const iw = this.project(i / 3, pos[i], pos[i + 1] + waterTop * h * 4, pos[i + 2])
      if (this.tank.keeper.natural) {
        const f = smooth(0.235, 0.37, v)
        const gain = 1 + clamp((h + s * 0.28) * (f * 2.25 + waterTop * 5), -0.085, 0.115)
        const cloudy = f * (1 - e.clarity)
        a[k + 3] = u * map.width * iw
        a[k + 4] = v * map.height * iw
        a[k + 5] = gain * (1 - 0.22 * cloudy)
        a[k + 6] = gain * (1 - 0.09 * cloudy)
        a[k + 7] = gain * (1 - 0.04 * cloudy)
        a[k + 8] = a[k + 9] = a[k + 10] = 0
        a[k + 11] = 1
        continue
      }
      const sun = max(0, 1 - Math.hypot((u - 0.33) * 1.6, v) * 1.62)
      const rays = sin(((u - 0.33) / (v + 0.28)) * 87 + time * 0.36)
      const brightness =
        1 -
        0.11 * ((u - 0.5) ** 2 + (v - 0.5) ** 2) * 3 +
        sun * rays * 0.052 +
        clamp((h + s * 0.35) * (waterTop * 5.5 + smooth(0.65, 0.97, v) * 7), -0.22, 0.32)
      const warm = (1 - v) ** 2 * dusk * (1 - e.cloud * 0.6)
      a[k + 3] = u * map.width * iw
      a[k + 4] = v * map.height * iw
      a[k + 5] = brightness * red
      a[k + 6] = brightness * green * (1 - 0.4 * warm)
      a[k + 7] = brightness * blue * (1 - 0.29 * warm)
      let beam = 0
      if (shafts > 0.01 && v < 0.71) {
        const sx = u + v * 0.23 + path
        const ribbons =
          Math.abs(sx - 0.38) < 0.038
            ? 0.61
            : Math.abs(sx - 0.45) < 0.014
              ? 0.33
              : Math.abs(sx - 0.292) < 0.017
                ? 0.21
                : Math.abs(sx - 0.72) < 0.034
                  ? 0.3
                  : 0
        beam = shafts * ribbons * (1 - smooth(0.03, 0.7, v))
      }
      a[k + 8] = warm * 176 + sun * warm * 61 + 5 + beam * 22
      a[k + 9] = warm * 52 + dark * sun * 24 * moon + beam * 32
      a[k + 10] = dark * sun * 54 * moon + beam * 44
      a[k + 11] = 1
    }
    this.spans(g, map)
  }
  // Sine and cosine are shared by an entire column of the sprite. The
  // static fin weights only depend on which geometry a species uses.
  private finWeights = new WeakMap<T.BufferGeometry, Float32Array>()
  private joints = new Float32Array(4 * 97)
  private fish(m: Surface) {
    const u = m.material.uniforms,
      g = m.geometry,
      attrs = g.attributes,
      pos = attrs.position.array
    const lamp = attrs.lamp.array,
      gleam = u.gleam.value * 255
    const pigment = (u.blink.value ? attrs.squint : attrs.pigment).array
    const spine = u.spine.value as T.Vector3[]
    const a = this.verts,
      cols: number = g.userData.columns,
      e = this.mvp.elements
    const ec = this.tank.eco,
      phase = u.phase.value,
      flash = ec.flash * 0.27
    const height = 0.023 * sin(phase * 1.6 + 0.4),
      flap = 0.06 + 0.19 * sin(phase * 1.6)
    const fog = clamp((1.7 - m.position.z) * 0.013, 0, 0.14)
    const shade = (1 - fog) * 255 * (1 + 0.028 * u.variation.value)
    const red = shade * (1 - 0.38 * ec.night + 0.08 * ec.sunset) * (1 - 0.2 * ec.cloud)
    const green = shade * (1 - 0.35 * ec.night - 0.045 * ec.sunset) * (1 - 0.14 * ec.cloud)
    const blue = shade * (1 - 0.07 * ec.night - 0.12 * ec.sunset) * (1 - 0.08 * ec.cloud)
    const rAdd = (flash + 0.008 * ec.night) * 255 + fog * (14 + 22 * ec.night)
    const gAdd = (flash + 0.018 * ec.night) * 255 + fog * (143 - 112 * ec.night)
    const bAdd = (flash + 0.058 * ec.night) * 255 + fog * (232 - 115 * ec.night)
    let wing = this.finWeights.get(g)
    if (!wing) {
      wing = new Float32Array(pos.length / 3)
      for (let i = 0; i < pos.length; i += 3)
        wing[i / 3] = max(0, 1 - 6.6 * Math.hypot((pos[i] + 0.015) * 1.12, pos[i + 1] + 0.041))
      this.finWeights.set(g, wing)
    }
    const joints = this.joints
    for (let i = 0; i <= cols; i++) {
      const q = (i * (spine.length - 1)) / cols,
        idx = min(floor(q), spine.length - 2)
      const l = spine[idx],
        r = spine[idx + 1],
        t = q - idx,
        theta = mix(l.z, r.z, t)
      joints[i * 4] = mix(l.x, r.x, t)
      joints[i * 4 + 1] = mix(l.y, r.y, t)
      joints[i * 4 + 2] = sin(theta)
      joints[i * 4 + 3] = cos(theta)
    }
    // Match the weak perspective projection of the WebGL shader and keep
    // full depth at every vertex. The skew terms are for zoomed views.
    const sx = (this.w * 0.5) / e[15],
      sy = (this.h * 0.5) / e[15],
      w = this.w * 0.5,
      h = this.h * 0.5
    for (let i = 0, k = 0; i < pos.length; i += 3, k += STRIDE) {
      const off = 4 * Math.round((0.5 - pos[i]) * cols)
      const radius = pos[i + 2] * (1 + flap * wing[i / 3])
      const x = joints[off] - radius * joints[off + 2]
      const y = pos[i + 1] + height * wing[i / 3]
      const z = joints[off + 1] + radius * joints[off + 3]
      const dw = e[3] * x + e[7] * y + e[11] * z
      a[k] = (e[0] * x + e[4] * y + e[8] * z + e[12] + this.skewX * dw) * sx + w
      a[k + 1] = h - (e[1] * x + e[5] * y + e[9] * z + e[13] + this.skewY * dw) * sy
      a[k + 2] = 1 / (e[15] + dw)
      a[k + 5] = red * pigment[i] + rAdd
      a[k + 6] = green * pigment[i + 1] + gAdd
      a[k + 7] = blue * pigment[i + 2] + bAdd
      if (lamp[i / 3]) {
        a[k + 5] = pigment[i] * gleam
        a[k + 6] = pigment[i + 1] * gleam
        a[k + 7] = pigment[i + 2] * gleam
      }
    }
    this.triangles(g)
  }
  private seaPlant(g: T.BufferGeometry) {
    const pos = g.attributes.position.array,
      color = g.attributes.pigment.array
    const vertices = (g.drawRange.count * 2) / 3
    for (let n = 0; n < vertices; n++) {
      const k = 3 * n,
        j = this.project(n, pos[k], pos[k + 1], pos[k + 2])
      if (j <= 0) continue
      const d = n * STRIDE + 5
      this.verts[d] = color[k] * 255
      this.verts[d + 1] = color[k + 1] * 255
      this.verts[d + 2] = color[k + 2] * 255
    }
    this.triangles(g)
  }
  private bands = new Uint8ClampedArray(7 * 3)
  private inkDepth = new Float32Array(0)
  // Growth and sway are animated at each render, but these local lighting
  // and bending weights only depend on the topology of a colony.
  private bulbs = new WeakMap<T.BufferGeometry, Float64Array>()
  private coral(m: Surface) {
    const g = m.geometry,
      attrs = g.attributes
    const pos = attrs.position.array,
      n = attrs.normal.array
    const base = attrs.origin.array,
      traits = attrs.traits.array
    const u = m.material.uniforms
    let staticData = this.bulbs.get(g)
    if (!staticData) {
      staticData = new Float64Array(pos.length)
      const soft = u.softness.value
      for (let i = 0, h = 0; i < pos.length; i += 3, h += 4) {
        const y = pos[i + 1],
          z = pos[i + 2],
          height = max(y, 0)
        const exposure = smooth(-0.12, 0.89, y + z * 0.15)
        const nl = (-0.53 * n[i] + 0.76 * n[i + 1] + 0.38 * n[i + 2]) * (n[i + 2] < 0 ? -1 : 1)
        const value = exposure * 0.45 + traits[h + 3] * 0.32 + traits[h + 2] * 0.12 + nl * 0.31
        staticData[i] = value > 0.92 ? 1.07 : value
        staticData[i + 1] = height * height * (0.024 + 0.12 * soft)
        staticData[i + 2] = traits[h + 2] * 1.31 - height * 1.6
      }
      this.bulbs.set(g, staticData)
    }
    const progress = u.growth.value,
      phase = this.tank.frameTime * 1.21,
      a = this.verts
    for (let i = 0, h = 0, k = 0; i < pos.length; i += 3, h += 4, k += STRIDE) {
      let x = pos[i],
        y = pos[i + 1],
        z = pos[i + 2]
      if (progress < traits[h + 1]) {
        const t = smooth(traits[h], traits[h + 1], progress)
        x = mix(base[i], x, t)
        y = mix(base[i + 1], y, t)
        z = mix(base[i + 2], z, t)
      }
      this.project(i / 3, x + staticData[i + 1] * sin(phase + staticData[i + 2]), y, z)
      a[k + 3] = staticData[i]
      a[k + 11] = traits[h] > progress ? 0 : smooth(-0.09, 0.061, y + z * 0.09)
    }
  }
  private model(m: Surface) {
    const g = m.geometry,
      attrs = g.attributes,
      pos = attrs.position.array
    const { eco: e, frameTime: time } = this.tank
    const a = this.verts,
      u = m.material.uniforms
    const traits = attrs.traits?.array,
      leaf = attrs.leaf?.array,
      root = attrs.base?.array
    // The palette is shared by every branch of a colony. Interpolate the
    // lighting within a triangle before looking up one of seven colours.
    const color = u.rootColor?.value as T.Color,
      tip = u.tipColor?.value as T.Color
    const dark = e.night,
      flash = e.flash * 117
    const red = (1 - 0.6 * dark + 0.18 * e.sunset) * (1 - e.cloud * 0.42)
    const green = (1 - 0.6 * dark - 0.05 * e.sunset) * (1 - e.cloud * 0.28)
    const blue = (1 - 0.13 * dark - 0.12 * e.sunset) * (1 - e.cloud * 0.17)
    for (let i = 0; i < 7; i++) {
      let r = 0,
        g = 0,
        b = 0
      if (traits) {
        const weight = [0.32, 0.68, 1, 1, 1, 1, 1][i],
          amount = [0, 0, 0, 0.45, 0.78, 1, 1][i]
        const lake = this.tank.keeper.natural
        r = mix(lake ? 24 : 29, mix(color.r, tip.r, amount) * 255, weight)
        g = mix(lake ? 41 : 24, mix(color.g, tip.g, amount) * 255, weight)
        b = mix(lake ? 44 : 82, mix(color.b, tip.b, amount) * 255, weight)
        if (i === 6) {
          r = mix(r, 255, 0.54)
          g = mix(g, 255, 0.54)
          b = mix(b, 226, 0.54)
        }
        if (lake) {
          const y = 0.33 * r + 0.54 * g + 0.13 * b
          r = mix(mix(r, y, 0.31), 59, 0.14)
          g = mix(mix(g, y, 0.31), 96, 0.14)
          b = mix(mix(b, y, 0.31), 93, 0.14)
        }
      } else {
        const c = [0x141b52, 0x141b52, 0x07486a, 0x008780, 0x1bbfa8, 0x54e880, 0xceff72][i]
        r = c >> 16
        g = (c >> 8) & 255
        b = c & 255
      }
      const glow = traits && i > 3 ? dark : 0
      this.bands[3 * i] = r * red + flash + glow * 18
      this.bands[3 * i + 1] = g * green + flash + glow * 52
      this.bands[3 * i + 2] = b * blue + flash + glow * 66
      this.palette[i] = opaque(this.bands[i * 3], this.bands[i * 3 + 1], this.bands[i * 3 + 2])
    }
    if (traits) this.coral(m)
    else
      for (let i = 0, h = 0, k = 0; i < pos.length; i += 3, h += 4, k += STRIDE) {
        let x = pos[i],
          y = pos[i + 1],
          z = pos[i + 2]
        const height = leaf[h + 1],
          s = time * (0.82 + e.wind * 0.52) + root[i] * 0.65
        const bend = 0.48 * sin(s - 4.3 * height) + 0.31 * sin(s * 1.37 + leaf[h + 2] - 3.5 * height)
        const twist = leaf[h + 2] + height * 6.3 + 0.67 * bend
        x += root[i] + height * leaf[h + 3] * (bend * (0.12 + 0.22 * e.wind) + 0.12) + leaf[h] * cos(twist)
        z += root[i + 2] + height * leaf[h + 3] * 0.091 * cos(s * 1.27 - 4.5 * height) + leaf[h] * sin(twist)
        y += root[i + 1]
        a[k + 3] = 0.66 * height + 0.17 * cos(twist) + (leaf[h] === 0 ? 0.48 : -0.08)
        const alpha = smooth(0, 0.17, height)
        this.project(i / 3, x, y, z)
        a[k + 11] = alpha
      }
    this.triangles(g)
  }
  // One-pixel silhouette around the colonies. Only darken more distant
  // pixels so a swimming fish always passes in front of a deeper branch.
  private ink() {
    const z = this.inkDepth,
      d = this.depth,
      w = this.w
    const frame = this.packed
    const edge = this.tank.keeper.natural ? reedInk : outline
    // Only visit pixels covered by coral. Fish depth can change each frame.
    for (let n = 0; n < this.inkCount; n++) {
      const i = this.edges[n],
        depth = z[i]
      if (i < w || i >= z.length - w) continue
      if (d[i - w] + 0.003 < depth) frame[i - w] = edge
      if (d[i + w] + 0.003 < depth) frame[i + w] = edge
      if (d[i - 1] + 0.003 < depth && i % w !== 0) frame[i - 1] = edge
      if (d[i + 1] + 0.003 < depth && (i + 1) % w !== 0) frame[i + 1] = edge
    }
  }
  private particles(g: T.BufferGeometry, zoom: number) {
    const pos = g.attributes.position.array,
      info = g.attributes.detail.array
    const a = this.verts,
      col = this.frame.data
    for (let i = 0; i < g.drawRange.count; i++) {
      const index = i * 3
      const iz = this.project(0, pos[index], pos[index + 1], pos[index + 2])
      const r = clamp(info[i * 4] * this.h * 0.7 * zoom * iz, 0.58, this.h * 0.15)
      const type = info[i * 4 + 2],
        x = a[0],
        y = a[1],
        opacity = info[i * 4 + 1]
      for (let j = max(0, ceil(y - r)); j <= min(this.h - 1, y + r); j++) {
        for (let k = max(0, ceil(x - r)); k <= min(this.w - 1, x + r); k++) {
          const addr = j * this.w + k
          if (iz < this.depth[addr]) continue
          const u = (k - x) / r,
            v = (j - y) / r
          if (type >= 5) {
            const sprite = type - 5,
              tex = this.maps[1].data
            const sx = cellX(sprite) + clamp(floor(16 + (info[i * 4 + 3] < -0.5 ? -u : u) * 16), 0, 31),
              sy = cellY(sprite) + clamp(floor(16 + v * 16), 0, 31)
            const patch = (sy * this.maps[1].width + sx) * 4
            if (tex[patch + 3] < 100) continue
            let p = addr * 4
            const dark =
              (type >= 6 && type <= 13) ||
              (type >= 17 && type <= 36 && type !== 24 && type !== 30) ||
              (type >= 43 && type <= 50) ||
              (type >= 56 && type < 125) ||
              (type >= 168 && type < firstStar)
                ? this.tank.eco.night * 0.33
                : 0
            for (let c = 0; c < 3; c++)
              col[p + c] = mix(col[p + c], tex[patch + c] * (1 - dark * (c === 2 ? 0.45 : 1)), opacity)
            continue
          }
          const len = u * u + v * v
          if (len > 1) continue
          let alpha = opacity
          if (type === -2 || type === -3) {
            const rose = info[i * 4 + 3] < 0.5
            const at = addr * 4
            const center = (u + 0.17) ** 2 + (v + 0.17) ** 2 < 0.62 ** 2
            const halo = type === -2
            if (halo) alpha *= floor(9 * (1 - len) ** 2 + 0.5) / 9
            col[at] = mix(col[at], 255, alpha)
            col[at + 1] = mix(col[at + 1], halo ? (rose ? 64 : 158) : center ? 255 : rose ? 130 : 199, alpha)
            col[at + 2] = mix(col[at + 2], halo ? (rose ? 163 : 64) : center ? 219 : rose ? 191 : 87, alpha)
            continue
          }
          if (type === -1) {
            const p = addr * 4
            const a = 1 - len
            alpha *= floor(10 * a * a + 0.5) * 0.1
            col[p] = mix(col[p], 10 + 56 * a, alpha)
            col[p + 1] = mix(col[p + 1], 161 + 94 * a, alpha)
            col[p + 2] = mix(col[p + 2], 255 - 20 * a, alpha)
            continue
          }
          if (type === 0) alpha *= (1 - len) * 0.69
          if (type === 1) alpha *= clamp(0.05 + smooth(0.28, 0.72, len) * 0.53 + (u < 0 && v < -0.3 ? 0.48 : 0))
          if (type === 2) alpha *= 1 - smooth(0.34, 0.67, len)
          if (type === 3) alpha *= clamp(0.64 - abs(0.8 - len) * 6)
          if (type === 4) alpha *= clamp(0.57 - abs(0.71 - u * u - v * v * 9.6) * 3)
          const p = addr * 4
          col[p] = mix(col[p], type === 2 ? 255 : 200, alpha)
          col[p + 1] = mix(col[p + 1], type === 2 ? 154 : 249, alpha)
          col[p + 2] = mix(col[p + 2], type === 2 ? 35 : 255, alpha)
        }
      }
    }
  }
  private mesh(obj: T.Object3D) {
    const m = obj as Surface
    this.mvp.multiplyMatrices(this.vp, m.matrixWorld)
    const size = m.geometry.attributes.position.count * STRIDE
    if (size > this.verts.length) this.verts = new Float32Array(size)
    if (m.userData.fish) this.fish(m)
    else if (m.material.uniforms.reef) this.reef(m)
    else if (m.userData.seaPlant) this.seaPlant(m.geometry)
    else this.model(m)
  }
  private scenery() {
    const t = this.tank
    const eco = t.eco.prefs.quality === 'Eco'
    const still = eco && !t.water.eddy.wakes.length && t.eco.flash < 0.001
    const time = t.frameTime
    const cache = this.bed
    if (
      still &&
      cache &&
      time > cache.at &&
      time - cache.at < 1 / 16 &&
      cache.version === t.keeper.version &&
      cache.view.equals(this.vp)
    ) {
      this.packed.set(cache.color)
      this.depth.set(cache.depth)
      cache.at = -1
      return
    }
    this.depth.fill(0)
    this.inkDepth.fill(0)
    this.inkCount = 0
    this.packed.fill(0)
    for (const obj of this.scene.children) {
      if (obj.visible && !(obj instanceof T.Points) && !obj.userData.fish) this.mesh(obj)
    }
    if (!eco) this.bed = undefined
    else if (still) {
      const bed =
        cache ??
        (this.bed = {
          color: new Uint32Array(this.packed.length),
          depth: new Float32Array(this.depth.length),
          at: -1,
          version: -1,
          view: new T.Matrix4()
        })
      bed.view.copy(this.vp)
      bed.at = time
      bed.version = t.keeper.version
      bed.color.set(this.packed)
      bed.depth.set(this.depth)
    } else if (cache) cache.at = -1
  }
  render(camera: T.PerspectiveCamera) {
    this.skewX = camera.projectionMatrix.elements[8]
    this.skewY = camera.projectionMatrix.elements[9]
    this.vp.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
    this.scene.updateMatrixWorld()
    this.scenery()
    for (const obj of this.scene.children) if (obj.visible && obj.userData.fish) this.mesh(obj)
    this.ink()
    for (const obj of this.scene.children) {
      if (obj instanceof T.Points) {
        this.mvp.copy(this.vp)
        this.particles(obj.geometry, camera.zoom)
      }
    }
    soften(this.frame.data)
    this.ctx.putImageData(this.frame, 0, 0)
  }
}
