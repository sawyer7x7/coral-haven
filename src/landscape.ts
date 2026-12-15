// A pixel-art seafloor assembled once from strata, stones, plants and shell
// patterns. Surface waves, caustics, growing polyps and moving residents are
// drawn in 3D over this colour map.
import { firstHome, homePainting, liveHome } from './aquascape.ts'
import { landmarks, changeReef, animation, motionStep } from './scenery.ts'
import { Tile, tint } from './pixels.ts'
import { makeLookup } from './frustum.ts'
import { clamp, random, smooth, TAU, RATIO } from './math.ts'

const { round, cos, sin, abs } = Math
const W = 480,
  H = 270
const jungle = [0x142964, 0x124973, 0x16847f, 0x20c284, 0x8af572, 0xfffc9d]
const aqua = [0x171d5a, 0x25467d, 0x116c8e, 0x11bbac, 0x48f3ce, 0xc4ffcb]
const rose = [0x362066, 0x832474, 0xcb2e76, 0xfb5b84, 0xff9792, 0xffdcac]
const purple = [0x2a1c62, 0x5230a2, 0x7345c4, 0xa95bfa, 0xe695ff, 0xffd4e9]
const butter = [0x4d2065, 0xa03760, 0xf36256, 0xff9442, 0xffdc5b, 0xffffb0]
const blue = [0x151e5d, 0x233782, 0x2a5ab0, 0x2e87c9, 0x53b9e0, 0x8afbf7]
const slate = [0x231a53, 0x38276c, 0x51418f, 0x7062b3, 0x8a90da, 0xc8cbf8]
const cliff = [0x171746, 0x212461, 0x293980, 0x3c56a5, 0x5484c8, 0x6bc1e1]
const coralstone = [0x252064, 0x654281, 0xb0649c, 0xd380a0, 0xfbbda8, 0xffedc1]

const deepblue = [0x234594, 0x2054aa, 0x2266ba, 0x237acb, 0x238ed9, 0x41bae6]

function sea(t: Tile, rand: () => number) {
  const levels = [
    [0, 0x38cfef],
    [0.075, 0x50f0e7],
    [0.17, 0x29ddeb],
    [0.34, 0x15b8ea],
    [0.51, 0x0e93e6],
    [0.71, 0x2064db],
    [0.87, 0x2443ac],
    [1, 0x2e327a]
  ]
  for (let y = 0; y < H; y++) {
    const v = y / H
    const k = levels.findIndex((p) => p[0] >= v)
    const [lo, start] = levels[Math.max(0, k - 1)],
      [hi, end] = levels[k]
    const c = tint(start, end, round((10 * (v - lo)) / Math.max(0.001, hi - lo)) * 0.1)
    for (let x = 0; x < W; x++) {
      const d = abs(x / W - 0.43)
      const light = clamp(1 - d * 2.75) ** 2 * (1 - smooth(0.03, 0.64, v)) * 0.27
      const shadow = d ** 2 * (0.31 + 0.24 * v)
      t.pixel(x, y, tint(tint(c, 0x193cb1, shadow), 0xc7ffed, light))
    }
  }
  // Thin, broken ribbons of the sky reflected off the underside of the waves.
  for (let j = 0; j < 13; j++) {
    const y = 1 + j * 2.9
    let x = -Math.floor(rand() * 25)
    while (x < W) {
      const length = round(3 + rand() ** 2 * (36 - j))
      const y0 = round(y + rand() * 3)
      const shade = y0 > 23 ? 0x7dfff1 : rand() < 0.36 ? 0x008bce : rand() < 0.69 ? 0xbefff5 : 0x44f3dc
      const base = t.get(Math.max(0, x), y0)
      const c = tint(base, shade, (0.63 + rand() * 0.33) * (1 - smooth(4, 38, y0)))
      t.span(x, x + length, y0, c)
      if (j < 8 && rand() > 0.2) {
        t.span(x + 4, x + length + 5, y0 - 1, c)
        t.span(x + 8, x + length + 3, y0 - 2, c)
      }
      if (rand() < 0.55) t.span(x - 4, x + 3, y0 + 1, tint(base, c, 0.6))
      if (j < 10 && rand() < 0.35) t.span(x + 1, x + length * 0.65, y0 - 1, tint(c, 0xe8fff1, rand() * 0.51))
      x += length + round(rand() * (5 + j * 1.2))
    }
  }
}

// A stationary cover keeps the actors behind every branch of the reef.
type Stage = {
  place: number
  back: Tile
  still: Tile
  cover: Uint32Array
  draw?: (map: Tile, time: number) => void
}
const actors = new Tile(W, H)
export function paintFrame(tile: Tile, stage: Stage, step: number, lookup?: Int32Array) {
  if (lookup) {
    const source = stage.draw ? actors : stage.back
    if (stage.draw) {
      source.color.set(stage.back.color)
      stage.draw(source, step / 8)
    }
    const { still } = stage
    for (let i = 0; i < lookup.length; i++) {
      const p = lookup[i]
      tile.color[i] = p < 0 ? still.color[~p] : source.color[p]
    }
    return
  }
  const { still, cover, draw } = stage
  tile.color.set(still.color)
  draw?.(tile, step / 8)
  for (let j = 0; j < cover.length; j++) {
    const i = cover[j]
    tile.color[i] = still.color[i]
  }
}

export function landscape(place = 0, capture?: (stage: Stage) => void) {
  const t = new Tile(W, H)
  const rng = random(487624)
  const n = (min: number, max: number) => round(min + rng() * (max - min))
  const flip = (x: number, sign: number) => (sign === 1 ? x : W - 1 - x)
  sea(t, rng)
  // Build ribbons from many horizontal runs, with a light-facing edge.
  function plant(
    x: number,
    y: number,
    length: number,
    slant: number,
    width: number,
    p: number[],
    phase = rng() * TAU
  ) {
    const m = 0.055 + rng() * 0.06
    let prev = round(x)
    for (let j = 0; j <= length; j++) {
      const f = j / length
      const xc = round(x + slant * f + length * m * (sin(f * 7 + phase) - sin(phase)) * (0.12 + 0.88 * f))
      const w = width * (0.5 + 0.62 * sin(f * 3.25 + 0.43)) * (0.9 + 0.15 * sin(f * 14 + phase))
      const a = round(xc - w),
        b = round(xc + w),
        yy = y - j
      const lit = sin(f * 9 + phase)
      const shade = f < 0.17 ? 1 : f < 0.41 ? 2 : 3
      t.span(Math.min(a - 1, prev), Math.max(b + 1, prev), yy, p[0])
      t.span(a, b, yy, p[shade])
      if (b - a > 0) {
        const seam = round(xc + lit * w * 0.71)
        if (f > 0.15) t.span(a, seam, yy, p[shade + 1])
        t.span(b - w * 0.29, b, yy, p[shade - 1])
        if (f > 0.62 && lit > 0.17) t.pixel(a, yy, p[5])
      }
      prev = xc
    }
  }
  function tuft(x: number, y: number, h: number, count: number, p: number[], span = 0.75) {
    for (let j = 0; j < count; j++) {
      const f = j / (count - 1) - 0.5
      const L = round(h * (0.6 + rng() * 0.52) * (1 - 0.52 * abs(f)))
      plant(x + round(f * h * 0.25), y, L, round(f * h * span), 0.5 + h * (0.026 + 0.027 * rng()), p)
    }
  }
  // Antler corals are drawn from a branching skeleton in four widths.
  function fan(x: number, y: number, r: number, p: number[], simple = false) {
    const bones: number[][] = []
    function branch(x0: number, y0: number, angle: number, length: number, size: number, level: number) {
      const u = round(x0 + sin(angle) * length),
        v = round(y0 - cos(angle) * length)
      bones.push([x0, y0, u, v, size, level])
      if (!level) return
      branch(u, v, angle * 0.65 + 0.3 * (rng() - 0.5), length * (0.65 + rng() * 0.37), size * 0.8, level - 1)
      if (rng() > 0.12 || level > 1)
        branch(
          u,
          v,
          angle * 0.73 + (rng() > 0.5 ? 1 : -1) * (0.5 + rng() * 0.64),
          length * 0.78,
          size * 0.7,
          level - 1
        )
    }
    for (let i = -2; i <= 2; i++) branch(x, y, i * 0.54, r * (0.29 + 0.19 * rng()), Math.max(0.9, r * 0.083), 3)
    for (let layer = 0; layer < (simple ? 1 : 4); layer++)
      for (const [a, b, u, v, w, level] of bones) {
        const radius = Math.max(0, round(w))
        if (layer === 0) t.line(a, b, u, v, p[0], radius + (simple ? 0 : 1))
        if (layer === 1) t.line(a, b, u, v, p[1], radius)
        if (layer === 2) t.line(a, b - 1, u, v - 1, p[3], Math.max(0, radius - 1))
        if (layer === 3 && !level) {
          t.oval(u, v - 1, Math.max(1, radius - 1), Math.max(1, radius), p[4])
          t.span(u - 1, u, v - 2, p[5])
        }
      }
  }

  // The silhouettes recede through three bands of cooler water. Leave the
  // central swimming channel open even once the live colonies have matured.
  for (const [i, level] of [0, 1, 2].entries()) {
    const deep = [0x1d72c9, 0x215aba, 0x2547a7][i]
    const light = [0x208bd5, 0x1c70cc, 0x1d55b2][i]
    for (let x = -6; x < W + 6; ) {
      const d = Math.abs(0.5 - x / W) * 2
      const y = round(194 + level * 20 - 65 * d ** 2 + n(-5, 5) + 7 * sin(x * 0.044 + level * 3))
      const r = n(8, 35)
      const h = round(n(3, 13) + d ** 3 * n(0, 38))
      const c = tint(deep, light, round(rng() * 2) / 2)
      const cap = y - h
      t.oval(x, cap, r, round(r * 0.42), c)
      t.rect(x - r, cap, r * 2, H - cap, c)
      const branches = n(1, 5)
      for (let k = 0; k < branches; k++) {
        const cx = x + n(-r * 0.9, r * 0.9),
          cy = cap - n(0, r * 0.32)
        const length = round(n(6, 22) * (1 + d ** 2))
        if (rng() < 0.22) fan(cx, cy, length, [c], true)
        else if (rng() < 0.45) {
          const b = n(1, 5)
          t.rect(cx - b, cy - length, b * 2 + 1, length + 1, c)
          t.oval(cx, cy - length, b + 1, 2, c)
        } else plant(cx, cy, length, n(-12, 12), rng() * 2, Array(6).fill(c))
      }
      x += r * 0.64 + n(4, 15)
    }
  }
  for (let i = 0; i < 6; i++) {
    const x = n(31, 444)
    for (let f = 0; f < n(3, 8); f++) {
      const u = x + n(-15, 15),
        y = round(145 + 9 * sin(0.04 * x) + n(-9, 9))
      const c = tint(t.get(u, y), 0x204db8, 0.24)
      t.oval(u, y, 2, 1, c)
      t.rect(u + 3, y - 1, 1, 3, c)
    }
  }
  landmarks(t, place)
  const draw = animation(place)
  const before = draw || capture ? t.clone() : null
  // Warm rippled sand with cool, receding shallows.
  const sand = [
    0x456ac6, 0x5e98db, 0x99cbeb, 0xffe5c1, 0xffe0a6, 0xffe4ab, 0xffefbf, 0xffefbf, 0xffe8ac, 0xfcd29d
  ]
  for (let x = 0; x < W; x++) {
    const edge = round(199 + 2 * sin(x * 0.062) + 4 * cos(0.027 * x) + 3 * sin(0.13 * x))
    for (let y = edge; y < H; y++) {
      const dist = (y - edge) / (H - edge)
      const r =
        dist * 8.9 + 0.22 * sin(x * 0.35 + y * 0.91) + 0.47 * sin(x * 0.081 + y * 0.2) + 0.18 * sin(x * 0.011)
      t.pixel(x, y, sand[Math.max(0, Math.floor(r))])
    }
  }
  for (let i = 0; i < 1020; i++) {
    const x = n(0, W - 1),
      y = n(212, H - 1)
    const k = sand.indexOf(t.get(x, y))
    if (k < 1) continue
    const w = rng() < 0.84 ? n(0, 2) : n(3, 13)
    const c = rng() < 0.55 ? (k > 3 ? 0xffffd5 : sand[k - 1]) : sand[k > 4 ? 4 : k - 1]
    t.span(x, x + w, y, c)
    if (w >= 6) t.span(x + 4, x + w + 3, y + 1, c)
  }

  // Each ledge has lit upper facets, indigo cracks and a few reflected
  // blue pixels near its lower edge.
  function stone(x: number, y: number, rx: number, ry: number, p: number[], rough = 0.12) {
    rx = round(rx)
    ry = round(ry)
    const seed = rng() * TAU
    const shape = 1.7 + rng() * 0.9
    for (let j = -ry; j <= ry; j++) {
      const f = j / ry
      const curve = Math.max(0, 1 - abs(f) ** shape) ** (1 / shape)
      const left = round(x - rx * (curve + rough * sin(seed + f * 5) * curve))
      const right = round(x + rx * (curve + rough * cos(seed + f * 6) * curve))
      t.span(left - 1, right + 1, y + j, p[0])
      if (j === ry || j === -ry) continue
      const border = 1 + round(rx * 0.06)
      const shift = rx * (0.17 + 0.24 * sin(seed + f * 2.65))
      for (let u = left; u <= right; u++) {
        const z = (u - x) / rx
        let v = 2.45 - f * 1.69 - z * 1.14 - 0.72 * z * z
        if (u < x + shift && f > 0.05) v -= 0.68
        if (u > x + rx * 0.5 - j * 0.33) v -= 0.87
        if (u > x + rx * 0.15 + j * 0.52 && f < 0.32) v += 0.38
        if (f < -0.56 + 0.12 * cos(seed + u * 0.6)) v += 0.38
        const k = clamp(Math.floor(v), 1, 4)
        t.pixel(u, y + j, p[k])
      }
      if (j < -ry * 0.32) t.span(left, left + border - 1, y + j, p[5])
      if (j === -ry + 1) t.span(left, right, y + j, p[5])
    }
    for (let j = 0; j < rx * 0.24; j++) {
      const a = x + n(-rx * 0.66, 0.7 * rx),
        b = y + n(-ry * 0.57, 0.59 * ry)
      const k = p.indexOf(t.get(a, b))
      if (k > 1) t.span(a, a + n(0, 2), b, p[k - 1])
    }
  }
  function cups(x: number, y: number, h: number, r: number, p: number[]) {
    for (let j = -1; j <= 1; j++) {
      const a = x + j * r * 1.06,
        b = x + j * r * 1.69
      const top = round(y - h * (0.52 + rng() * 0.53)),
        w = round(r * (0.69 + rng() * 0.29))
      for (let v = top; v <= y; v++) {
        const u = round(a + ((b - a) * (y - v)) / (y - top))
        t.span(u - w - 1, u + w + 1, v, p[0])
        t.span(u - w, u + w, v, p[1])
        t.span(u - w, u + 1, v, p[2])
        t.span(u - w, u - w * 0.36, v, p[3])
        if (v < top + h * 0.6) t.pixel(u - w, v, p[4])
      }
      t.oval(b, top, w + 2, round(r * 0.5) + 1, p[0])
      t.oval(b, top, w + 1, round(r * 0.5), p[4])
      t.oval(b, top, w - 1, Math.max(1, round(r * 0.22)), p[1])
      t.span(b - w + 1, b + 1, top - 1, p[0])
      t.span(b - w, b, top - round(r * 0.5) + 1, p[5])
    }
  }
  function shelf(x: number, y: number, length: number, p: number[]) {
    for (let i = 0; i < 4; i++) {
      const a = x + n(-length * 0.39, length * 0.39)
      const b = y - n(4, 9) - i * 5
      const r = n(length * 0.33, length * 0.63)
      t.rect(a - 2, b, 5, y - b + 2, p[0])
      t.oval(a, b, r, 4, p[0])
      t.oval(a, b - 1, r - 1, 3, p[2])
      t.oval(a, b - 2, r, 2, p[4])
      t.span(a - r + 2, a + 1, b - 3, p[5])
    }
  }
  // Back shelves. Smaller, cooler shapes establish distance from the
  // foreground pools where fish can swim in front of the living corals.
  for (const side of [-1, 1]) {
    const x = (a: number) => flip(a, side)
    for (let i = 0; i < 18; i++) {
      const a = n(1, 170),
        y = round(157 + 71 * Math.sqrt(a / 170))
      const b = x(a)
      if (rng() < 0.48) tuft(b, y, n(16, 41), n(3, 8), rng() < 0.5 ? deepblue : blue)
      else fan(b, y, n(9, 21), rng() < 0.5 ? deepblue : blue)
      stone(b, y, n(13, 32), n(10, 19), deepblue)
    }
    for (let i = 0; i < 13; i++) {
      const a = n(0, 129),
        y = round(198 + 42 * Math.sqrt(a / 129))
      const b = x(a)
      if (rng() < 0.38) tuft(b, y - 8, n(30, 54), n(4, 7), a < 72 ? jungle : aqua)
      if (rng() < 0.48) cups(b, y - 4, n(9, 23), n(3, 5), rng() < 0.5 ? purple : blue)
      stone(b, y, n(10, 19), n(8, 14), rng() < 0.6 ? blue : cliff)
    }
  }
  // Tall leafy kelp and the two asymmetric rock walls.
  tuft(8, 145, 86, 6, jungle, 1.04)
  tuft(34, 165, 60, 5, aqua)
  tuft(462, 149, 69, 7, aqua)
  tuft(480, 167, 100, 7, jungle, 0.76)
  fan(477, 154, 39, rose)
  for (const side of [-1, 1]) {
    const x = (a: number) => flip(a, side)
    for (let i = 0; i < 10; i++) {
      const y = 144 + i * 9 + (side < 0 ? 15 : 0)
      const a = n(10, 34) + i * 2.3
      stone(x(a - 27), y + 10, 42, 24, cliff)
      stone(x(a), y, 21, 12, cliff)
    }
    if (side === 1) {
      stone(12, 146, 34, 20, cliff)
      stone(36, 142, 18, 10, blue)
      shelf(14, 182, 27, rose)
      tuft(36, 185, 32, 7, jungle)
      cups(11, 215, 27, 7, purple)
    } else {
      shelf(471, 172, 23, butter)
      fan(431, 198, 27, rose)
      tuft(454, 204, 43, 7, jungle)
      cups(465, 222, 28, 7, purple)
    }
    for (let i = 0; i < 12; i++) {
      const d = n(2, 145)
      const b = x(d),
        y = round(228 + 15 * (d / 145) + 6 * sin(0.07 * d))
      if (i % 4 === 1) tuft(b, y, n(16, 37), n(3, 8), i % 3 ? jungle : aqua)
      stone(b, y, n(8, 20), n(6, 14), rng() < 0.64 ? cliff : slate)
    }
    tuft(x(66), 224, 45, 9, jungle, 1.14)
    tuft(x(113), 234, 30, 5, aqua)
    cups(x(88), 227, 23, 5, side === 1 ? butter : rose)
    fan(x(26), 239, 33, side === 1 ? rose : purple)
    tuft(x(123), 240, 18, 6, jungle)
    shelf(x(56), 240, 18, side === 1 ? purple : butter)
    for (let i = 0; i < 27; i++) {
      const d = n(-5, 170),
        b = x(d),
        y = round(232 + 20 * Math.sqrt(Math.max(0, d / 170)) + n(-7, 8))
      const w = n(4, 14)
      t.oval(b + 1, y + 3, w + 4, 4, 0xe9ab93)
      stone(b, y, w, n(3, 9), [cliff, slate, blue, cliff][n(0, 3)])
    }
  }
  // Pebbles and fragments closest to the glass.
  for (let i = 0; i < 119; i++) {
    const x = n(-2, W),
      y = n(239, H)
    const r = n(1, 4)
    t.oval(x, y + 2, r + 1, 1, 0xefa783)
    stone(x, y, r, round(r * 0.52), [coralstone, slate, blue][n(0, 2)])
  }
  for (const side of [-1, 1]) {
    const x = (a: number) => flip(a, side)
    for (let i = 0; i < 18; i++) {
      const d = n(1, 56),
        y = n(238, 283)
      stone(x(d), y, n(11, 23), n(9, 16), cliff)
    }
    tuft(x(19), 266, 63, 7, jungle, 0.91)
    tuft(x(40), 273, 33, 8, aqua)
    tuft(x(125), 273, 21, 6, jungle)
    cups(x(98), 275, 23, 5, side === 1 ? purple : butter)
    fan(x(9), 277, 28, side === 1 ? butter : rose)
  }
  const covered: number[] = []
  if (before) for (let i = 0; i < t.color.length; i++) if (before.color[i] !== t.color[i]) covered.push(i)
  changeReef(t, place, [cliff, slate, blue, aqua, jungle, purple, coralstone, rose, butter, deepblue], sand)
  if (before) {
    const stage = { place, back: before, still: t.clone(), cover: new Uint32Array(covered), draw }
    capture?.(stage)
    if (draw) paintFrame(t, stage, 0)
  }
  return t
}

// Shop cards and prints use the first frame forever. A second, reusable
// panel is only allocated for a moving view or a different screen shape.
const scenery = new Map<number, HTMLCanvasElement>()
const stages = new Map<number, Stage>()
type Panel = {
  step: number
  aspect: number
  lookup?: Int32Array
  map: Tile
  ctx: CanvasRenderingContext2D
  bytes: Uint8ClampedArray<ArrayBuffer>
  image: ImageData
}
const live = new Map<number, Panel>()
const buffers = new WeakMap<HTMLCanvasElement, ImageData>()
export const panelBuffer = (image: HTMLCanvasElement) => buffers.get(image)
export function backdrop(index: number) {
  if (index >= firstHome) return homePainting(index - firstHome)
  let image = scenery.get(index)
  if (!image) {
    image = landscape(index, (stage) => stages.set(index, stage)).canvas()
    scenery.set(index, image)
  }
  return image
}
export function liveBackdrop(index: number, seconds: number, aspect = RATIO) {
  if (index >= firstHome) {
    const room = liveHome(index - firstHome, aspect, seconds)
    buffers.set(room.output, room.image)
    return room.output
  }
  const still = backdrop(index)
  const stage = stages.get(index)
  if (!stage || (!stage.draw && aspect === RATIO)) return still
  let panel = live.get(index)
  live.delete(index)
  if (!panel && live.size >= 2) {
    const first = live.keys().next().value!
    panel = live.get(first)!
    live.delete(first)
    panel.aspect = -1
  }
  if (!panel) {
    const canvas = document.createElement('canvas')
    canvas.width = W
    canvas.height = H
    const ctx = canvas.getContext('2d', { alpha: false, willReadFrequently: true })!
    const map = new Tile(W, H)
    const bytes = new Uint8ClampedArray(W * H * 4)
    const image = new ImageData(bytes, W, H)
    buffers.set(canvas, image)
    panel = { step: -1, aspect: -1, map, ctx, bytes, image }
  }
  live.set(index, panel)
  const step = motionStep(index, seconds)
  if (step !== panel.step || panel.aspect !== aspect) {
    if (panel.aspect !== aspect) {
      panel.aspect = aspect
      panel.lookup = aspect === RATIO ? undefined : makeLookup(index, aspect, stage.cover)
    }
    paintFrame(panel.map, stage, step, panel.lookup)
    panel.map.rgba(panel.bytes)
    panel.ctx.putImageData(panel.image, 0, 0)
    panel.step = step
  }
  return panel.ctx.canvas
}
const previews = new Map<number, string>()
export function postcard(index: number) {
  let url = previews.get(index)
  if (!url) {
    url = backdrop(index).toDataURL('image/png')
    previews.set(index, url)
  }
  return '<img width="480" height="270" class="postcard" alt="" draggable="false" src="' + url + '">'
}
