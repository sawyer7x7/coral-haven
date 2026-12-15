import { Tile, tint } from './pixels.ts'
import { clamp, random } from './math.ts'
import { meniscus } from './coastline.ts'

const { round, sin, cos, min, max, floor, PI } = Math

// Each stretch of water has its own silhouette. These are baked once
// into the distant layer, leaving the middle of the glass open for fish.
export function banks(g: Tile, id: number, water: number[], leaf: number[]) {
  if (id === 0) return
  const w = g.w,
    r = random(2087 + w * 173 + id * 79),
    s = clamp(w / 840, 0.45, 1.16)
  const n = (x: number) => floor(r() * x)
  const fog = water[2]
  for (const side of [-1, 1]) {
    const start = side === 1 ? 0 : w - 1
    const at = (x: number) => round(start + x * side)
    const line = (x: number, y: number, u: number, v: number, c: number, z = 0) =>
      g.line(at(x), y, at(u), v, c, z)
    if (id === 1) {
      // Water lilies hang over a root bank. Light catches the fine root
      // hairs and the spear-shaped tips of the leaves beneath them.
      for (let j = 12; j >= 0; j--) {
        const q = (0.4 + r() * 0.64) * s,
          x = round(w * (0.038 + r() ** 1.4 * 0.267))
        const y = round(meniscus + 2 + r() ** 2 * 23),
          width = (18 + n(34)) * q
        const c = leaf.map((a) => tint(a, water[2], 0.37 - 0.022 * j))
        const length = (70 + n(156)) * q * (j === 3 ? 1.25 : 0.84)
        let ox = x,
          oy = y
        const d = r() - 0.35,
          turn = r() * 6
        for (let i = 1; i <= length; i++) {
          const f = i / length
          const a = x + (sin(f * 6 + turn) * 12 + d * 36 * f) * q,
            py = y + i
          line(ox, oy, a, py, c[2], i < length * 0.6 && q > 0.7 ? 1 : 0)
          if (i % 4) line(a + 1, py, a + 1, py, c[4])
          if (i % 8 === 0) {
            const dx = (i % 16 ? 1 : -1) * (9 + r() * 12) * q
            line(a, py, a + dx, py + 6 * q, c[2])
            line(a + dx, py + 6 * q, a + dx * 0.64, py + 12 * q, c[2])
            if (i % 24 === 0) {
              g.oval(at(a + dx), py + 8 * q, 3 * q, 6 * q, c[3])
              line(a + dx, py + 4 * q, a + dx, py + 12 * q, c[5])
            }
          }
          ox = a
          oy = py
        }
        g.oval(at(x), y, width, 4 * q, c[1])
        g.oval(at(x), y - 2, width * 0.98, 3 * q, c[3])
        g.oval(at(x + width * 0.15), y - 4, width * 0.72, q, c[5])
        line(x, y, x + width * 0.9, y - 2, c[1])
        for (let i = 0; i < 8; i++) g.pixel(at(x + width * r()), y - n(4), c[5])
      }
    }
    if (id === 2) {
      // A sea fan grows in two dimensions. Branches divide and rejoin,
      // with bone-white polyps clinging to the furthest twig.
      for (let j = 0; j < 4; j++) {
        const x = min(w * 0.186, 148) * (j % 2 ? 0.38 : 1),
          y = (j < 2 ? 380 : 415) - n(42)
        const tone = [0x631f4e, 0xba535d, 0xdf8d76, 0xf0af89, 0xffe7b1].map((k) =>
          tint(k, water[3], j < 2 ? 0.64 : 0.28)
        )
        const length = (j < 2 ? 68 : j === 2 ? 47 : 37) * (side > 0 ? 1 : 0.83) * s
        const coral = (x: number, y: number, angle: number, v: number, depth: number) => {
          let a = x,
            b = y
          const c = depth >= 3 ? 1 : depth >= 1 ? 2 : 3
          const count = 4 + n(3)
          for (let i = 0; i < count; i++) {
            const dx = ((sin(angle) + 0.64 * (r() - 0.43)) * v) / count
            const dy = (-(cos(angle) + 0.48 * (r() - 0.55)) * v) / count
            const radius = round(s * (depth ** 1.5 * 0.245))
            line(a, b, a + dx, b + dy, tone[0], radius + 1)
            line(a, b, a + dx, b + dy, tone[c], radius)
            line(a + radius, b, a + dx + radius, b + dy, tone[c + 1])
            a += dx
            b += dy
            if (depth < 2 && r() > 0.35) g.pixel(at(a + 1), b - 1, tone[4])
            if (i === 2 && depth > 1) coral(a, b, angle + (r() < 0.5 ? -0.63 : 0.63), v * 0.52, depth - 2)
          }
          if (depth > 0) {
            const v1 = v * 0.65
            coral(a, b, angle * 0.73 - 0.34 - r() * 0.41, v1, depth - 1)
            coral(a, b, angle * 0.78 + 0.21 + r() * 0.56, v1, depth - 1)
          } else g.oval(at(a), b, 1, 1, tone[4])
        }
        for (let k = -1; k <= 1; k++) coral(x, y, k * 0.93 + 0.15, length, 4)
      }
    }
    if (id === 3) {
      // Remains of the ferry dock with a submerged cross brace, a
      // loop of hemp and a handful of amber glass floats.
      const x0 = side > 0 ? w * 0.089 : w * 0.061,
        d = min(w * 0.12, 128)
      const rope = tint(0xb08a68, water[2], 0.42)
      const wood = [0x201b2a, 0x362735, 0x593736, 0x714539, 0x976959, 0xe4a772].map((a) => tint(a, fog, 0.31))
      for (const dir of [1, -1]) {
        const top = 150,
          low = top + d * 1.1
        const x = x0 + (dir === 1 ? 0 : d)
        line(x, top, x + d * dir, low, wood[0], round(5 * s))
        line(x, top - 2, x + d * dir, low - 2, wood[2], round(3 * s))
        line(x, top - 5 * s, x + d * dir, low - 5 * s, wood[4])
      }
      for (let j = 0; j < 2; j++) {
        const center = x0 + d * j,
          size = (j === 0 ? 20 : 11) * s
        for (let k = -round(size); k <= size; k++) {
          const p = clamp((k / size + 0.62) * 0.51 + r() * 0.35)
          const c = wood[floor(p * 4)]
          line(center + k, meniscus, center + k, 452, c)
          for (let i = 0; i < 8; i++) {
            const a = center + k,
              b = meniscus + r() * 257
            line(a, b, a + sin(i), b + n(18), wood[n(4)])
          }
        }
        for (const y of [177, 253 + 28 * j]) {
          for (let i = 0; i < 4; i++) {
            const a = y + 4 * i
            line(center - size - 1, a, center + size + 1, a - 4, wood[0], 2)
            line(center - size - 1, a - 1, center + size + 1, a - 5, rope)
          }
        }
      }
      for (let k = 0; k < d; k++) {
        const f = k / d,
          y = 169 + f * 16 + 54 * 4 * f * (1 - f)
        line(x0 + k, y, x0 + k, y + 2, wood[0])
        if (k % 5) g.pixel(at(x0 + k), y, rope)
        if (k % 20 === 9) {
          line(x0 + k, y, x0 + k, y + 11, wood[0])
          g.oval(at(x0 + k), y + 12, 4, 5, wood[0])
          g.oval(at(x0 + k), y + 12, 3, 4, 0xd38b48)
          g.oval(at(x0 + k + 1), y + 11, 1.5, 2, 0xffd68a)
        }
      }
    }
    if (id === 4) {
      // The terrace is columnar basalt under pale, chipped ice. Shaded
      // seams run across several faces, catching light on the lower lip.
      const ice = [0x162b45, 0x243a58, 0x31526a, 0x528198, 0x8ab2be, 0xbad4d3, 0xe3e7d7]
      for (let layer = 0; layer < 2; layer++) {
        const p = ice.map((a) => tint(a, fog, layer ? 0.19 : 0.53))
        const value = Array.from({ length: 61 }, (_, i) =>
          tint(p[floor(i / 10)], p[min(6, floor(i / 10) + 1)], (i % 10) / 10)
        )
        let x = round(min(w * 0.31, 292) - layer * w * 0.073)
        while (x > -6) {
          const width = max(5, round((14 + n(29)) * s))
          const top = max(143, round(353 - (1 - x / (w * 0.27)) ** 2 * 186 - 47 * r() - layer * 39))
          const edge = width * (0.43 + 0.22 * r()),
            slope = 0.24 + 0.15 * r(),
            phase = r() * 9
          const height = 12 + n(29)
          let rough = 0,
            streak = 0
          for (let u = 0; u <= width; u++) {
            // Small changes to the facet angle keep light and reflection
            // connected at the rim. The back edge recedes into blue mist.
            const col = at(x - width + u)
            rough = clamp(0.77 * rough + (r() - 0.5) * 2, -2.5, 2.5)
            const rim = top + round(slope * min(u * 1.45, (width - u) * 0.78 + width * 0.43) + rough)
            const peak = top + round(-slope * min(u * 0.64, (width - u) * 1.24) + rough * 0.6)
            for (let y = peak; y <= rim; y++) {
              const shine = sin(0.73 * y + 0.34 * u + phase) + 0.54 * sin(0.82 * u - 0.39 * y)
              const light = (y === rim ? 54 : 46) + shine * 3.2 + 6 * (r() - 0.5)
              g.pixel(col, y, value[clamp(round(light), 35, 60)])
            }
            if (r() < 0.44) streak = (r() - 0.5) * 6
            const slopeY = round(u < edge ? u * 0.32 : edge * 0.32 - (u - edge) * 0.24)
            const ledge = top + height + slopeY + round(rough)
            for (let y = rim + 1; y < 448; y++) {
              const depth = y - rim
              const stone = u + sin(0.058 * y + phase) * 1.1 + sin(0.21 * y + phase) * 0.7
              const split = stone - edge
              const stratum = (y - ledge + 36) % 36
              const seam = stratum < 2 ? -5 : stratum === 2 ? 4 : 0
              const highlights = (depth < 6 ? 8 - depth : 0) + (split >= 0 && split < 1.4 && depth < 73 ? 7 : 0)
              const dark = (u > width - 2 ? 7 : 0) + clamp((y - 211) / 22, 0, 10)
              const face = split < 0 ? 23 : 32
              const fleck = r()
              const light =
                face +
                seam +
                streak +
                highlights -
                dark +
                2.1 * sin(stone * 0.73 + phase) +
                1.7 * cos(0.17 * y + u * 0.22) +
                (fleck < 0.018 ? 7 : fleck * 3 - 1.5)
              g.pixel(col, y, value[clamp(round(light), 2, 51)])
            }
          }
          x -= width - 1
        }
      }
    }
    if (id === 5) {
      // Fragments of the old moon court. A low aqueduct loops into
      // the distance behind the taller fluted doorway.
      const p = [0x181e3b, 0x25284b, 0x393660, 0x585077, 0x827095, 0xb399a4, 0xe4c3ad]
      const portal = (x: number, y: number, size: number, amount: number) => {
        const q = p.map((a) => tint(a, fog, amount))
        const masonry = size * 0.2
        for (let row = 0; row < 13; row++) {
          const a = (row * PI) / 13,
            b = a + PI / 13
          const strip = (radius: number, c: number, m = 1) => {
            const x0 = x + (size + radius) * cos(a),
              y0 = y - (size + radius) * sin(a)
            line(x0, y0, x + (size + radius) * cos(b), y - (size + radius) * sin(b), c, m)
          }
          strip(0, q[1], round(masonry * 0.67))
          strip(0, q[2 + (row % 2)], round(masonry * 0.48))
          strip(masonry * 0.54, q[4], 1)
          strip(-masonry * 0.49, q[3], 1)
          if (row === 6) strip(masonry * 0.21, q[4], round(masonry * 0.67))
          const cx = x + cos(a) * size,
            cy = y - sin(a) * size
          line(
            cx - masonry * 0.55 * cos(a),
            cy + masonry * 0.55 * sin(a),
            cx + masonry * 0.54 * cos(a),
            cy - masonry * 0.54 * sin(a),
            q[1]
          )
        }
        for (const d of [-1, 1]) {
          const u = x + d * size
          for (let j = -round(masonry * 0.47); j <= round(masonry * 0.47); j++) {
            const c = q[floor(2.25 + 0.93 * cos(j * 0.95) + 0.88 * sin((j / masonry) * PI))]
            line(u + j, y, u + j, 430, c)
          }
          for (let j = 0; j < 4; j++) {
            const a = masonry * (0.61 + 0.24 * sin(j))
            line(u - a, y + j * 3, u + a, y + j * 3, q[j % 2 === 0 ? 4 : 1], 1)
          }
          const v = y + 17
          line(u, v, u + 3, v + 7, q[5])
          line(u, v, u - 3, v + 7, q[4])
          line(u - 3, v + 7, u, v + 15, q[5])
          line(u + 3, v + 7, u, v + 15, q[4])
        }
      }
      for (let i = 0; i < 3; i++) portal(min(0.235 * w, 220) + i * 45 * s, 357 + i * 12, 22 * s, 0.72)
      portal(min(0.13 * w, 129), side > 0 ? 267 : 233, min(0.112 * w, 93 * s), 0.28)
    }
  }
}
