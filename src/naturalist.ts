import { Tile, tint } from './pixels.ts'
import { clamp, random } from './math.ts'
import { glowColors, type Sprite } from './anatomy.ts'
import type { Genome } from './genetics.ts'

// Side elevations measured from the spine. Each triplet is an x coordinate,
// height of the back and depth of the belly. Narrow tails, raised shoulders
// and turned-down mouths all give different silhouettes, even at a distance.
const clown = [2, 0, 3, 5, 4, 7, 12, 10, 11, 24, 14, 15, 35, 15, 15, 47, 13, 13, 58, 10, 10, 69, 6, 5, 76, 5, 4]
const tang = [2, -1, 3, 6, 5, 8, 14, 14, 14, 25, 18, 17, 38, 19, 18, 50, 17, 16, 63, 10, 10, 71, 4, 4, 76, 3, 3]
const sail = [2, -2, 5, 9, 0, 6, 16, 10, 13, 25, 18, 18, 38, 21, 19, 49, 18, 17, 62, 12, 10, 72, 4, 4, 75, 3, 3]
const longnose = [
  2, -4, 6, 13, -2, 7, 18, 0, 8, 26, 12, 13, 34, 18, 17, 47, 18, 16, 59, 13, 11, 69, 4, 5, 76, 3, 3
]
const minnow = [2, 2, 2, 11, 7, 8, 25, 11, 11, 39, 11, 9, 52, 7, 7, 66, 3, 3, 71, 3, 3]
const profiles = [
  clown,
  tang,
  sail,
  [2, 0, 3, 5, 5, 7, 14, 13, 14, 27, 18, 17, 42, 18, 16, 57, 15, 12, 69, 7, 6, 75, 4, 4],
  longnose,
  longnose,
  minnow,
  [2, 1, 2, 8, 7, 7, 19, 12, 12, 28, 14, 14, 41, 12, 11, 60, 6, 5, 68, 3, 3],
  [2, 1, 4, 7, 5, 9, 14, 10, 15, 25, 14, 18, 37, 14, 17, 53, 11, 11, 66, 5, 5, 75, 3, 3],
  minnow,
  minnow,
  longnose,
  [2, -1, 4, 10, 6, 8, 22, 11, 10, 34, 10, 10, 52, 6, 7, 70, 3, 3],
  [2, -5, 8, 10, 0, 12, 15, 11, 14, 26, 15, 15, 46, 12, 13, 54, 8, 9, 59, 4, 4, 72, 2, 2],
  [2, 0, 2, 8, 5, 6, 20, 10, 10, 32, 12, 11, 43, 10, 10, 57, 7, 7, 68, 4, 4, 73, 3, 3],
  [2, -5, 7, 9, 1, 8, 17, 9, 10, 31, 13, 10, 45, 10, 9, 60, 5, 5, 71, 3, 3],
  [2, 0, 3, 6, 5, 7, 12, 10, 12, 24, 14, 16, 36, 12, 14, 47, 6, 7, 55, 2, 4],
  [2, 3, 0, 7, 5, 5, 19, 9, 9, 29, 8, 9, 44, 6, 5, 53, 3, 3],
  [2, 0, 3, 5, 4, 6, 14, 6, 7, 25, 5, 5, 39, 6, 6, 51, 5, 5, 62, 4, 4, 79, 3, 2, 93, 1, 0]
]
const eyes = [
  [13, -4],
  [12, -6],
  [20, -5],
  [13, -5],
  [25, -3],
  [26, -4],
  [12, -3],
  [12, -3],
  [15, -4],
  [11, -3],
  [13, -2],
  [26, -3],
  [13, -3],
  [16, -6],
  [13, -2],
  [14, -2],
  [12, -3],
  [11, -1],
  [10, -2]
]
const midnight = 0x192330,
  milk = 0xf9f4dc,
  iris = 0x17151b,
  gold = 0xfabf44,
  orange = 0xdf6126
const pigments = [
  0xee752c,
  0x437cd7,
  0xf7cf3f,
  0x4867a6,
  milk,
  0xeee3cb,
  0xe57564,
  0x61b8b6,
  0xb69e7c,
  0x935ea8,
  0xd2c5ac,
  0xf8d051,
  0x409ba4,
  0xe5bd53,
  milk,
  0xd2b698,
  0xf8962d,
  0x4485a1,
  0xf4d6bf
]
const hues = [0, 0xe98c66, 0x5f82c9, 0x68c0a3, 0xb692ca, 0xf4bd4d, 0xdb7084, 0xa4d7e7]
const { round, sqrt, abs, pow, sin, cos, min, max, floor } = Math
const change = (c: number, k: number) =>
  k < 0 ? tint(c, 0x172033, -clamp(k, -0.88, 0)) : tint(c, 0xfff8e0, clamp(k, 0, 0.88))
export const coatKey = (kind: number, g?: Genome) =>
  [kind, g?.color[0] || 0, g?.pattern[0] || 0, g?.tail[0] || 0, g?.glow[0] || 0].join('.')
const swatches = new Map<string, Sprite>()
export function naturalFish(kind: number, g?: Genome): Sprite {
  const key = coatKey(kind, g)
  let found = swatches.get(key)
  if (!found) {
    if (swatches.size >= 96) swatches.delete(swatches.keys().next().value!)
    swatches.set(key, (found = drawFish(kind, g)))
  }
  return found
}
function drawFish(k: number, g?: Genome): Sprite {
  const t = new Tile(96, 78),
    depth = new Float32Array(t.color.length),
    cy = 39
  const r = random(152348 + 32 * k)
  const a = profiles[k],
    end = a[a.length - 3]
  const [ex, ey] = eyes[k],
    ec = cy + ey
  const hue = g?.color[0] || 0,
    tail = g?.tail[0] || 0,
    pattern = g?.pattern[0] || 0,
    glow = g?.glow[0] || 0
  const primary = hues[hue] || pigments[k]
  const secondary = hue
    ? change(hues[hue], 0.46)
    : [
        orange,
        gold,
        gold,
        gold,
        0xeab443,
        0xd78741,
        0xead175,
        0x4487a3,
        milk,
        gold,
        milk,
        milk,
        orange,
        milk,
        0xd8592a,
        0x8d6448,
        0xd75621,
        0xd35b51,
        0xd37283
      ][k]
  const rim = tint(midnight, primary, 0.24)
  const coord = (p: number[]) => p.map((v, i) => (i % 2 ? v + cy : v))
  const line = (p: number[], c: number, w = 0) => t.path(coord(p), c, w)
  const fill = (p: number[], c: number) => t.poly(coord(p), c)
  // Fin rays radiate out from a joint. The membrane grows lighter at
  // the tip, with a darker edge on species with black fin margins.
  function fin(u: number, v: number, p: number[], base: number, band = false, n = 10) {
    const wing = new Tile(t.w, t.h)
    wing.poly(coord([u, v, ...p]), base)
    for (let i = 2; i < p.length; i += 2) {
      const len = Math.hypot(p[i] - p[i - 2], p[i + 1] - p[i - 1])
      for (let j = 0; j < len; j += 1.3) {
        const f = j / len,
          x = p[i - 2] * (1 - f) + p[i] * f,
          y = p[i - 1] * (1 - f) + p[i + 1] * f
        const c = change(base, (r() - 0.48) * 0.46)
        wing.line(u, cy + v, x, cy + y, c)
        if (j % 2 < 1) wing.line((x * 2 + u) / 3, cy + (y * 2 + v) / 3, x, cy + y, change(c, 0.32))
      }
    }
    const edge = coord(p)
    if (band) wing.path(edge, midnight, n > 8 ? 1.45 : 1)
    else wing.path(edge, change(base, -0.41))
    for (let i = 2; i < p.length; i += 2) {
      if (p[i + 1] < 0 || (i > 4 && r() < 0.4)) {
        const u = p[i - 2],
          v = p[i - 1] + cy
        wing.line(u, v, u + (p[i] - u) * 0.7, v + (p[i + 1] + cy - v) * 0.7, change(base, 0.52))
      }
    }
    t.paste(wing, 0, 0)
  }

  const edged = k === 0 || k === 1 || k === 4 || k === 10
  const tailColor =
    k === 4 ? midnight : [1, 3, 9, 10, 14, 15, 18].includes(k) ? (k === 14 ? primary : secondary) : primary
  // Caudal fins. A visible inherited tail takes precedence over the
  // species' default cut. Long-tailed pond fish have shorter spines.
  const fork = (w: number) => [end + 8, -7, 91, -w, 93, -w, 87, -4, 85, 0, 89, 6, 93, w, 89, w - 1, end + 8, 7]
  const fan = (w: number) => [
    end + 4,
    -7,
    84,
    -w,
    89,
    1 - w,
    92,
    5 - w,
    93,
    0,
    91,
    w - 4,
    87,
    w,
    82,
    w,
    end + 5,
    8
  ]
  if (k !== 18 || tail) {
    if (k === 16 && !tail) {
      fin(
        51,
        0,
        [58, -9, 71, -16, 84, -19, 93, -17, 84, -14, 68, 0, 89, 6, 91, 11, 78, 9, 67, 6],
        change(secondary, -0.24)
      )
      fin(
        52,
        0,
        [65, -9, 78, -13, 92, -11, 88, -10, 79, -8, 69, -1, 86, 7, 91, 14, 91, 19, 84, 16, 72, 14, 61, 9],
        primary
      )
    } else if (k === 17 && !tail) {
      fin(
        49,
        -1,
        [
          54, -9, 64, -17, 73, -22, 79, -22, 82, -19, 87, -18, 92, -10, 91, -5, 93, 0, 92, 9, 87, 18, 83, 18,
          78, 22, 66, 20, 57, 14
        ],
        secondary
      )
      fin(48, 0, [60, -9, 80, -12, 93, -6, 76, -6, 68, -1, 84, 4, 91, 10, 74, 8, 60, 10], primary)
    } else {
      const p =
        tail === 1
          ? fan(17)
          : tail === 2
            ? [
                end + 4,
                -9,
                81,
                -15,
                93,
                -20,
                90,
                -15,
                80,
                -3,
                87,
                -2,
                86,
                2,
                79,
                3,
                86,
                10,
                93,
                20,
                90,
                19,
                77,
                13,
                end + 4,
                10
              ]
            : tail === 3
              ? fork(18)
              : k === 6 || k === 10
                ? [73, -8, 82, -13, 93, -21, 90, -13, 82, -4, 80, 0, 84, 8, 91, 16, 93, 20, 79, 11, 72, 8]
                : [0, 3, 8, 12, 13].includes(k)
                  ? fan(k === 13 ? 8 : 11)
                  : fork(k === 14 || k === 7 ? 14 : 13)
      fin(end - 6, 0, p, tailColor, edged)
      if (k === 1) {
        fill([71, 2, 93, 12, 91, 14, 77, 7], midnight)
        fill([73, -2, 92, -12, 92, -14, 75, -7], midnight)
      }
      if (k === 10) for (let j = -1; j <= 1; j += 2) line([73, 3 * j, 82, 7 * j, 89, 15 * j], midnight, 1)
    }
  }
  const dorsal =
    k === 0
      ? [20, -12, 25, -18, 30, -20, 36, -19, 43, -16, 51, -17, 58, -16, 64, -12, 62, -8, 58, -6]
      : k === 2
        ? [17, -10, 25, -24, 32, -28, 42, -28, 58, -20, 66, -13, 68, -7, 61, -5]
        : k === 4
          ? [22, -4, 27, -21, 32, -24, 37, -22, 44, -20, 53, -17, 66, -9, 64, -6]
          : k === 6
            ? [13, -7, 24, -14, 31, -20, 33, -14, 48, -12, 55, -9, 58, -5]
            : k === 8 || k === 13
              ? [47, -7, 51, -12, 61, -16, 63, -12, 59, -7]
              : k === 10
                ? [16, -8, 24, -23, 43, -33, 37, -27, 34, -20, 40, -10, 46, -16, 67, -23, 58, -15, 56, -7]
                : k === 12
                  ? [16, -8, 24, -20, 28, -24, 32, -11, 38, -10, 46, -18, 59, -16, 57, -9, 52, -4]
                  : k === 14
                    ? [25, -7, 34, -15, 39, -16, 53, -13, 57, -9]
                    : k === 15
                      ? [24, -8, 30, -22, 35, -17, 42, -11, 46, -8]
                      : k === 16
                        ? [14, -6, 22, -17, 29, -20, 39, -17, 43, -12, 42, -8]
                        : k === 17
                          ? [22, -7, 36, -13, 54, -20, 65, -19, 70, -15, 58, -8, 44, -4]
                          : k === 18
                            ? [37, -4, 55, -8, 72, -7, 91, -3, 94, 0, 91, 3, 63, 6, 50, 4]
                            : k === 7 || k === 9
                              ? [17, -10, 25, -15, 38, -14, 51, -10, 57, -6, 54, -4]
                              : [17, -11, 22, -16, 30, -21, 43, -22, 57, -18, 67, -11, 69, -7, 66, -4]
  const finColor = [5, 12, 17].includes(k) ? secondary : k === 15 ? midnight : primary
  fin(k === 18 ? 53 : k === 17 ? 25 : 38, 0, dorsal, finColor, edged && k !== 4)
  if (k === 4) {
    fill(
      [
        24, -8, 30, -24, 36, -29, 49, -32, 66, -33, 84, -29, 90, -26, 82, -28, 62, -30, 45, -28, 37, -22, 34,
        -14
      ],
      milk
    )
    line([29, -16, 33, -23, 41, -27, 55, -30, 64, -30], 0xc2beab)
  }
  if (k === 13)
    for (const x of [13, 46]) {
      fill([x, -8, x - 4, -20, x + 3, -10], gold)
      line([x, -8, x - 4, -20], milk)
    }
  if (k !== 18) {
    const bottom =
      k === 17
        ? [20, 5, 24, 13, 35, 17, 49, 19, 61, 20, 58, 15, 48, 4]
        : k === 16
          ? [22, 10, 26, 20, 33, 23, 31, 17, 38, 12, 43, 17, 52, 18, 48, 12, 44, 5]
          : k === 10 || k === 12
            ? [25, 5, 36, 16, 50, 20, 60, 19, 57, 13, 53, 4]
            : [1, 2, 3, 4, 5, 11].includes(k)
              ? [27, 12, 35, 21, 42, 22, 51, 19, 64, 13, 68, 8, 60, 5]
              : k === 0
                ? [41, 10, 45, 16, 55, 17, 61, 13, 63, 8, 54, 7]
                : [39, 7, 49, 12, 57, 14, 56, 8, 53, 4]
    fin(35, 1, bottom, change(finColor, -0.13), edged)
    if (k !== 8 && k !== 13 && k !== 15) {
      const x = ex + 12,
        z = k === 17 ? 25 : k === 14 ? 15 : 19
      fin(x, 4, [x, z - 6, x + 3, z, x + 9, z + 1, x + 7, z - 6, x + 13, 8], change(finColor, -0.19), edged, 6)
    }
  }

  // Markings wrap with the flank rather than following the screen. Use
  // an anatomical map for the ocelli, stripes, saddles and masks.
  function coat(x: number, y: number, v: number) {
    const band = (t: number, w: number, c: number, lip = midnight, s = 1) =>
      abs(t) < w ? c : abs(t) < w + s ? lip : primary
    if (k === 0) {
      const g = abs(x - 22 - sin(y * 0.19) * 1.8 - y * 0.09),
        s = abs(x - 47 + 5 * max(0, 1 - abs(y + 3) * 0.18) - y * 0.13),
        b = abs(x - 68 - 0.11 * y)
      return g < 4.15 || s < 4.35 || b < 2.25
        ? milk
        : g < 5.7 || s < 6 || b < 3.5 || x >= 74
          ? midnight
          : primary
    }
    if (k === 1) {
      const line = -11 + pow((x - 29) / 11, 2)
      if (x >= 67) return x > 72 ? gold : midnight
      if (x > 6 && x < 31 && abs(y + 3 + 0.33 * x) < 4) return midnight
      if ((x - 44) ** 2 / 151 + (y + 2) ** 2 / 22 < 1) return primary
      if (
        (x > 8 && y < line + 3 && y > line - 5) ||
        (x > 29 && x < 58 && y > line - 8 && y < line + 7 - abs(x - 44) * 0.6) ||
        (x > 49 && abs(y - 0.18 * (x - 50) + 4) < 6)
      )
        return midnight
      if (y > 11) return change(primary, -0.14)
    }
    if (k === 2 && x >= 60 && x < 69 && abs(y) < 1.3) return milk
    if (k === 3) {
      if (x < 9 && y > -6) return milk
      if (x < 20 && x > 9 && abs(y + 5 - 0.2 * (x - 12)) < 5) return midnight
      if (x >= 19 && x < 28 + y * 0.23 && x > 20 + y * 0.23) return milk
      if (x >= 24 + y * 0.23 && (y + (x - 27) * 0.17 + sin(x * 0.15) + 47) % 4.5 < 2) return secondary
    }
    if (k === 4 || k === 5 || k === 11) {
      if (x < 18) return milk
      if (k === 4)
        return x < 28 - 0.2 * y || x > 51 - y * 0.18 ? midnight : x < 35 - 0.24 * y ? milk : secondary
      if (k === 11) return x < 32 - y * 0.55 ? (y > -2 ? milk : midnight) : x > 53 && y > 0 ? milk : primary
      if ((x - 55) ** 2 + (y + 9) ** 2 < 25) return (x - 55) ** 2 + (y + 9) ** 2 < 14 ? midnight : milk
      return [25, 38, 51, 65].some((j) => abs(x - j + y * 0.25) < 3) ? secondary : primary
    }
    if (k === 6 && y > 4 - 0.08 * x) return tint(primary, secondary, 0.57)
    if (k === 7 && y < -1) return tint(primary, 0x6c97cb, 0.35)
    if (k === 8) {
      if (v > 0.16 + sin(x * 0.24) * 0.12) return secondary
      if (x > 17 && sin(0.59 * x) + cos(0.89 * y) > 1.71) return midnight
      if (((x - 13) / 9) ** 2 + ((y + 4) / 5.5) ** 2 < 1) return change(primary, -0.46)
    }
    if (k === 9) {
      if (x + r() * 6 > 39 + 1.1 * y) return secondary
      if (x < 25 && abs(y + 9 - x * 0.41) < 1.3) return midnight
    }
    if (k === 10) {
      if ([13, 29, 48, 63].some((j) => abs(x - j + y * 0.28) < 3.8)) return midnight
      if (sin(0.7 * x) + cos(1.3 * y) > 1.08) return milk
    }
    if (k === 12) {
      const z = sin(0.27 * x + cos(y * 0.39)) + cos(0.48 * y + 0.09 * x)
      return z > 0.36 ? secondary : z > -0.1 ? midnight : primary
    }
    if (k === 13 && sin(x * 0.79) + cos(y * 0.73 + x * 0.34) > 1.22) return milk
    if (k === 14) {
      const u = x + sin(0.69 * y + x * 0.18) * 1.4 + sin(0.8 * x + 0.23 * y),
        w = y + sin(0.35 * x) * 1.4
      if (
        (u - 29) ** 2 / 37 + (w - 4) ** 2 / 18 < 1 ||
        (u - 52) ** 2 / 42 + (w - 1) ** 2 / 32 < 1 ||
        (u > 66 && y < 0 && u < 71)
      )
        return midnight
      if (
        (u - 13) ** 2 / 67 + (w + 6) ** 2 / 24 < 1 ||
        (u - 34) ** 2 / 127 + (w + 6) ** 2 / 56 < 1 ||
        (u - 43) ** 2 / 43 + (w - 2) ** 2 / 26 < 1 ||
        (u - 60) ** 2 / 41 + (w + 4) ** 2 / 21 < 1
      )
        return secondary
    }
    if (k === 15)
      return x < 31 ? band(x - 15 + 0.59 * y, 4, midnight) : x > 58 ? midnight : v > 0.22 ? milk : primary
    if (k === 16 && y > 5 + 2 * sin(x * 0.31)) return milk
    if (k === 17 && x > 24 && sin(x * 0.52 + 0.5 * y) + cos(y * 0.67) > 1.18) return secondary
    if (k === 18 && x > 14 && sin(x * 0.76) + cos(y * 0.82 + x * 0.31) > 1.63) return change(primary, -0.43)
    return primary
  }
  // A half-ellipsoid at each station. Adjacent columns share a sidewall
  // in the mesh. A restrained broken highlight picks out staggered scales.
  let index = 0
  for (let x = a[0]; x <= end; x++) {
    if (x > a[index + 3]) index += 3
    const u = (x - a[index]) / (a[index + 3] - a[index])
    const sample = (j: number) => a[index + j] * (1 - u) + a[index + j + 3] * u
    const top = -round(sample(1)),
      bottom = round(sample(2)),
      h = max(0.5, (bottom - top) * 0.5)
    const depthRadius = min(h * 0.65, 7.8) * ([2, 3, 4, 5, 10, 11].includes(k) ? 0.68 : k === 8 ? 1.48 : 1)
    for (let y = top; y <= bottom; y++) {
      const v = (y - top) / h - 1,
        edge = abs(v)
      let c = coat(x, y, v)
      const scale = (x + (floor((y + 24) / 2) % 2) * 2) % 4
      const flat = k !== 18 && k !== 8 && x > ex + 8 && edge < 0.9
      const flick = flat && scale === 0 ? 0.09 * r() + 0.04 : flat && scale === 1 ? -0.055 : 0
      const sun =
        v < -0.67
          ? 0.24
          : v < -0.47
            ? 0.16
            : v < -0.24
              ? 0.09
              : v < 0.03
                ? 0.03
                : v < 0.28
                  ? -0.03
                  : v < 0.58
                    ? -0.14
                    : v < 0.78
                      ? -0.22
                      : -0.42
      if (v > 0.49 && c !== midnight) c = tint(c, 0xfff6cc, v > 0.8 ? 0.21 : 0.12)
      if (v < -0.86 && x > ex + 5 && x < 58) c = tint(c, milk, r() * 0.27)
      c = change(c, sun + flick + (0.5 - r()) * 0.042)
      if (y === bottom) c = change(c, -0.29)
      t.pixel(x, cy + y, c)
      depth[x + (cy + y) * t.w] = max(0.65, depthRadius * sqrt(max(0.04, 1 - v * v)))
    }
  }
  // Operculum and the nearer pectoral are painted over the scales.
  const gx = ex + (k === 0 ? 4 : k === 14 ? 8 : k === 18 ? 6 : 10)
  if (k !== 18) {
    line([gx, -3, gx + 1, 1, gx, 5, gx - 2, 7], change(primary, -0.44))
    line([gx - 1, 0, gx - 1, 4, gx - 3, 6], change(primary, 0.27))
    const sz = k === 14 ? 12 : k === 0 ? 10 : k === 12 ? 12 : 8
    const px = k === 0 ? 27 : gx + 1
    const pc = [0, 2, 14, 16, 7].includes(k) ? primary : k === 1 ? gold : secondary
    fin(
      px,
      2,
      [px + sz * 0.7, 0, px + sz + 3, 1, px + sz + 4, 4, px + sz + 2, 7, px + sz - 2, 8, px + 2, 5],
      change(pc, -0.09),
      k === 0 || k === 1,
      6
    )
    line([px + 1, 2, px + sz - 2, 1, px + sz + 2, 2], change(pc, 0.42))
    if (k === 14 || k === 15) {
      line([4, 3, 5, 7, 9, 10], 0xe4bb87)
      line([3, 3, 2, 8, 5, 10], change(primary, -0.22))
    }
  } else {
    for (let j = 0; j < 3; j++) {
      const y = -3 + j * 3,
        h = j === 0 ? -15 : j === 1 ? -7 : 2
      const x = 23 + 5 * j
      line([18, y, x, h], change(secondary, -0.16), 1.45)
      for (let s = 0; s < 5; s++) {
        const w = 18 + ((x - 18) * s) / 5,
          b = y + ((h - y) * s) / 5
        line([w, b, w + 5, b - 2], secondary)
        line([w, b, w - 2, b - 4], secondary)
      }
      line([18, y, x, h], change(secondary, 0.36))
    }
    for (const [x, d] of [
      [28, -1],
      [52, 1]
    ]) {
      line([x, 2, x + 5 * d, 9, x + 2 * d, 15], change(primary, -0.27), 1.6)
      line([x, 2, x + 5 * d, 9, x + 2 * d, 15], primary)
      for (let j = -1; j <= 1; j++) line([x + 2 * d, 14, x + 2 * d + j * 3, 17 - abs(j)], primary)
    }
  }

  const nose = round((a[2] - a[1]) / 2)
  line([2, nose, 4, nose + 1, k === 18 ? 11 : 6, nose], midnight)
  line([2, nose + 1, 4, nose + 2], change(primary, 0.44))
  t.pixel(ex - 5, ec + 1, rim)
  const sx = ex + 18
  if (pattern === 1) {
    for (let j = 0; j < 28; j++) {
      const x = round(sx + r() * (end - sx - 5)),
        y = cy + round(r() * 11 - 6)
      if (depth[x + y * t.w] > 2) t.oval(x, y, j % 3 === 0 ? 1.5 : 1, 1, j % 2 ? milk : midnight)
    }
  } else if (pattern === 2 || pattern === 3) {
    for (const [x, y] of [
      [sx + 4, cy - 4],
      [sx + 13, cy + 3],
      [sx + 21, cy - 2]
    ])
      if (x < end - 2) {
        t.stamp(
          x - 3,
          y - 3,
          pattern === 2
            ? ['.ww.ww.', 'wrrwrrw', 'wrrrrrw', '.wrrrw.', '..wrw..', '...w...']
            : ['...w...', '..wgw..', '.wgggw.', 'wggwggw', '.wgggw.', '..wgw..', '...w...'],
          { w: milk, g: gold, r: 0xcd5365 }
        )
      }
  } else if (pattern === 4) {
    for (let x = sx; x < end - 4; x += 9)
      for (let y = -17; y <= 17; y++) {
        const j = x + round(y * 0.22)
        if (depth[j + (cy + y) * t.w] > 1.5) t.span(j, j + 1, cy + y, change(primary, -0.54))
        if (depth[j + (cy + y) * t.w] > 2.8) t.pixel(j - 1, cy + y, change(primary, 0.51))
      }
  }
  if (glow) {
    for (let x = ex + 7; x < end; x += 5) {
      const y = round(cy + 4 * sin((x - end) * 0.12))
      if (t.get(x, y)) t.oval(x, y, 1, 1, glowColors[glow])
    }
    for (let j = -1; j <= 1; j += 2) t.line(end, cy + j, end + 6, cy + 4 * j, glowColors[glow])
  }
  // A discontinuous edge keeps pale fins readable across dark and light.
  const core = t.clone()
  t.outline(rim)
  for (let i = 0; i < t.color.length; i++) {
    if (!t.color[i]) continue
    if (!core.color[i] && core.color[i + t.w] && !core.color[i - t.w])
      t.color[i] = change(core.color[i + t.w], -0.27)
    if (depth[i] === 0) depth[i] = 0.55
  }
  const closed = t.clone()
  closed.path([ex - 3, ec, ex - 1, ec + 1, ex + 1, ec + 1, ex + 3, ec], midnight)
  // Brass iris, dark pupil and a single broken catchlight.
  t.oval(ex, ec, 4, 3.7, change(primary, -0.38))
  t.oval(ex, ec, 3.3, 3.2, k === 18 ? midnight : tint(primary, gold, 0.7))
  t.oval(ex, ec, 2.75, 2.7, iris)
  t.span(ex - 1, ex, ec - 1, milk)
  t.pixel(ex - 1, ec - 2, milk)
  t.pixel(ex + 1, ec + 1, 0x758598)
  if (k !== 18) t.span(ex - 1, ex + 1, ec + 3, milk)
  return { normal: t, closed, cy, depth }
}
