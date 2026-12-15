import { Tile, tint, ink } from './pixels.ts'
import { clamp, TAU } from './math.ts'
import { firstStar, stardust } from './starart.ts'

export const firstToy = firstStar + stardust.length
const pearl = 0xffffe2,
  white = 0xfffffe,
  gold = 0xffd83e,
  lemon = 0xfff27a,
  ochre = 0xf5a535,
  sienna = 0xc85644,
  rose = 0xff5081,
  red = 0xda3063,
  blush = 0xff8cb5,
  milk = 0xffdae2,
  lilac = 0xc0b8ff,
  purple = 0x874dc4,
  sky = 0x75ecff,
  aqua = 0x27b8ec,
  navy = 0x45408c,
  blue = 0x2669cc,
  mint = 0x59e6b4,
  green = 0x049ca4

type Maker = (step: number) => Tile
function tile() {
  return new Tile(30, 30)
}
function eye(t: Tile, x: number, y: number, shut = false) {
  if (shut) {
    t.span(x - 1, x + 1, y, ink)
    t.pixel(x, y + 1, ink)
  } else {
    t.rect(x - 1, y - 1, 3, 4, ink)
    t.rect(x, y - 2, 1, 6, ink)
    t.pixel(x - 1, y - 1, pearl)
    t.pixel(x + 1, y + 1, navy)
  }
}
function cheek(t: Tile, x: number, y: number) {
  t.rect(x - 1, y, 3, 2, blush)
}
// A meridian-striped ball sampled on a sphere, rolling around its tilted
// axis. Specular highlights stay on the sunny side as the colors turn.
function ball(step: number) {
  const t = tile()
  const roll = (step * TAU) / 24
  const colors = [rose, pearl, gold, pearl, aqua, pearl, mint, pearl]
  for (let y = 2; y < 28; y++)
    for (let x = 2; x < 28; x++) {
      const u = (x - 14.5) / 12.5,
        v = (y - 14.5) / 12.5
      const d = u * u + v * v
      if (d > 1) continue
      const z = Math.sqrt(1 - d)
      const s = Math.sin(roll),
        c = Math.cos(roll)
      const U = u * c - v * s,
        V = v * c + u * s
      const lon = Math.atan2(V * 0.83 + z * 0.558, U) + Math.PI
      const pole = -0.558 * V + 0.83 * z
      const segment = (4 * (lon / TAU + 0.067)) % 4
      const face = colors[Math.floor(segment) * 2 + Number(segment % 1 > 0.72)]
      let color = pole > 0.981 ? pearl : pole > 0.952 ? red : face
      const light = 0.73 * z - 0.44 * u - 0.55 * v
      if (light < 0.02 || d > 0.96) color = tint(color, purple, 0.52)
      else if (light < 0.32 || d > 0.87) color = tint(color, navy, 0.23)
      else if (light > 0.92) color = tint(color, white, 0.27)
      t.pixel(x, y, color)
    }
  t.path([6, 11, 7, 9, 10, 7, 12, 6], white, 1)
  t.rect(5, 14, 2, 2, white)
  return t.outline()
}

function duck(step: number) {
  const t = tile()
  // Tail, body, scarf and wing.
  t.oval(13, 19, 11, 7, ochre)
  t.poly([2, 13, 7, 16, 9, 23, 3, 21], gold)
  t.oval(13, 18, 10, 6, gold)
  t.oval(14, 17, 8, 5, lemon)
  t.oval(18, 17, 7, 2, blue)
  t.oval(18, 16, 7, 1, aqua)
  t.rect(20, 16, 3, 2, sky)
  t.path([13, 17, 9, 21, 6, 21], blue, 1)
  const flap = [0, -2, -1, 0][step]
  t.oval(10, 20 + flap, 5, 3, sienna)
  t.oval(10, 19 + flap, 5, 3, ochre)
  t.oval(9, 18 + flap, 5, 2, gold)
  t.span(6, 9, 17 + flap, pearl)
  // A sunny tuft and one near eye.
  t.oval(18, 10, 7, 7, ochre)
  t.oval(18, 9, 7, 6, gold)
  t.oval(18, 8, 6, 5, lemon)
  t.oval(15, 5, 2, 1, pearl)
  t.path([16, 4, 14, 2, 18, 3, 19, 1, 21, 4], gold)
  t.oval(25, 12, 3, 2, sienna)
  t.oval(25, 11, 3, 1, ochre)
  t.span(24, 26, 10, 0xffda8b)
  t.span(24, 27, 12, 0xc93e44)
  eye(t, 20, 9, step === 2)
  cheek(t, 16, 12)
  return t.outline()
}
function sub(step: number) {
  const t = tile()
  // Tiny periscope with a red tip.
  t.rect(11, 4, 3, 7, navy)
  t.rect(12, 4, 4, 2, sky)
  t.rect(15, 3, 3, 4, red)
  t.rect(15, 3, 2, 2, blush)
  t.rect(9, 8, 10, 4, ink)
  t.rect(10, 9, 8, 3, aqua)
  t.rect(3, 16, 8, 3, navy)
  const h = [6, 4, 2, 4][step]
  t.oval(3, 17, h < 4 ? 2 : 1, h, red)
  t.rect(3, 17 - h, 1, h, blush)
  t.rect(2, 16, 3, 3, lemon)
  t.oval(17, 17, 11, 8, sienna)
  t.oval(17, 16, 11, 7, ochre)
  t.oval(17, 15, 10, 6, gold)
  t.rect(10, 11, 5, 2, pearl)
  t.rect(8, 17, 4, 1, 0xc85c41)
  t.rect(8, 19, 4, 1, 0xc85c41)
  t.oval(20, 16, 6, 6, ink)
  t.oval(20, 16, 5, 5, pearl)
  t.oval(20, 16, 4, 4, blue)
  t.oval(20, 15, 4, 3, aqua)
  t.oval(18, 14, 1, 1, white)
  t.pixel(22, 17, sky)
  t.poly([9, 22, 5, 24, 6, 19, 9, 19], red)
  t.oval(15, 24, 4, 2, red)
  t.oval(15, 23, 3, 1, blush)
  t.rect(25, 19, 3, 2, lemon)
  return t.outline()
}

function spinner(step: number) {
  const t = tile()
  const paint = [
    [blush, red],
    [lemon, ochre],
    [sky, blue],
    [mint, green]
  ]
  for (let i = 0; i < 4; i++) {
    const theta = (i * TAU) / 4 + (step * TAU) / 24
    const s = Math.sin(theta),
      c = Math.cos(theta)
    const rot = (...p: number[]) =>
      p.map((_, i) => {
        const at = i - (i % 2)
        return Math.round(14.5 + (i % 2 ? s * p[at] + c * p[at + 1] : c * p[at] - s * p[at + 1]))
      })
    t.poly(rot(0, 0, -7, -7, 7, -11, 5, -4), ink)
    t.poly(rot(0, -1, -5, -7, 6, -10, 4, -4), paint[i][0])
    t.poly(rot(0, 0, 0, -6, 6, -10, 5, -3), paint[i][1])
    t.line(...(rot(-4, -7, 0, -8) as [number, number, number, number]), pearl)
  }
  t.oval(15, 15, 5, 5, ink)
  t.oval(15, 15, 4, 4, gold)
  t.span(13, 16, 12, lemon)
  t.rect(13, 14, 1, 2, ink)
  t.rect(17, 14, 1, 2, ink)
  t.pixel(15, 16, ink)
  return t.outline()
}

function bell(step: number) {
  const t = tile(),
    clapper = 14 + [-2, 0, 2, 0][step]
  t.oval(clapper, 24, 4, 3, ink)
  t.oval(clapper, 24, 3, 2, sienna)
  t.span(clapper - 1, clapper + 1, 24, lemon)
  t.oval(14, 14, 8, 8, ochre)
  t.oval(14, 14, 7, 7, gold)
  t.rect(6, 14, 17, 5, gold)
  t.rect(19, 11, 3, 8, ochre)
  t.rect(8, 11, 2, 6, pearl)
  t.rect(11, 10, 2, 1, lemon)
  t.rect(5, 18, 19, 3, ochre)
  t.rect(3, 20, 23, 3, sienna)
  t.rect(3, 20, 23, 1, lemon)
  t.rect(4, 21, 21, 1, gold)
  t.oval(14, 15, 4, 4, sienna)
  t.oval(14, 14, 4, 4, red)
  t.stamp(11, 11, ['...h...', '..hhh..', 'hhhhhhh', '.hhhhh.', '..hhh..', '.hh.hh.'], { h: pearl })
  for (const x of [9, 19]) {
    t.oval(x, 5, 4, 4, ink)
    t.oval(x, 5, 3, 3, rose)
    t.oval(x, 6, 2, 1, red)
    t.span(x - 1, x + 1, 3, milk)
  }
  t.oval(14, 6, 3, 3, ink)
  t.oval(14, 6, 2, 2, blush)
  t.span(13, 15, 7, rose)
  return t.outline()
}

function sheep(step: number) {
  const t = tile(),
    flap = [0, 1, 2, 1][step]
  for (const x of [8, 22]) {
    t.oval(x, 23, 3, 3, ink)
    t.oval(x, 22, 2, 3, navy)
  }
  const wool = [
    [6, 16, 5],
    [9, 11, 6],
    [15, 9, 6],
    [21, 11, 6],
    [23, 17, 5],
    [19, 20, 5],
    [12, 20, 5]
  ]
  for (const [x, y, r] of wool) t.oval(x, y, r, r, lilac)
  for (const [x, y, r] of wool) t.oval(x, y - 1, r - 1, r - 1, white)
  t.oval(15, 15, 8, 7, navy)
  t.oval(15, 14, 8, 6, milk)
  t.oval(15, 14, 7, 5, pearl)
  for (const x of [6, 24]) {
    t.oval(x, 13 - flap, 3, 3, purple)
    t.oval(x, 12 - flap, 2, 2, blush)
    t.span(x - 1, x, 11 - flap, milk)
  }
  for (const x of [12, 18]) {
    t.oval(x, 7, 4, 3, lilac)
    t.oval(x, 6, 4, 3, white)
    eye(t, x, 14, step !== 2)
    cheek(t, x === 12 ? 10 : 20, 16)
  }
  t.pixel(15, 16, red)
  t.span(14, 16, 15, blush)
  t.stamp(12, 3, ['...y...', '..yyy..', 'yywywyy', '.yyyyy.', '..y.y..'], { w: pearl, y: gold })
  return t.outline()
}

const models: [Maker, number][] = [
  [ball, 24],
  [duck, 4],
  [sub, 4],
  [spinner, 24],
  [bell, 4],
  [sheep, 4]
]
export const toyTiles: Tile[] = []
export const toysAt = models.map(([make, count]) => {
  const start = toyTiles.length
  for (let i = 0; i < count; i++) toyTiles.push(make(i))
  return { start, count, tile: toyTiles[start] }
})
export function toyFrame(id: number, turn: number) {
  const { start, count } = toysAt[id]
  return firstToy + start + clamp(Math.floor((turn - Math.floor(turn)) * count), 0, count - 1)
}

import type { Tank } from './tank.ts'
import type { FloatToy } from './toywater.ts'

type Plot = (x: number, y: number, z: number, size: number, alpha: number, kind: number, flip?: number) => void
export function paintToy(t: Tank, toy: FloatToy, paint: Plot) {
  const { id, turn, face, hit, width: w } = toy
  const { x, y, z } = toy.pose(t)
  const now = t.frameTime
  const flip = (id === 1 || id === 2) && face < 0
  const age = now - hit.time
  const wobble = !t.eco.prefs.reducedFlash && age >= 0 && age < 0.4 ? Math.sin((age * TAU) / 0.4) * 0.039 : 0
  if (id === 1 || id === 2 || id === 5)
    for (let i = 0; i < 4; i++) {
      const n = (now * (id === 5 ? 0.38 : 0.77) + i * 0.25) % 1
      const behind = id === 5 ? 0 : -face * w * (0.29 + n * 0.42)
      const u = x + behind + w * Math.sin(n * 5.8 + 1.43 * i) * (id === 5 ? 0.28 : 0.068)
      const v = y + w * (n * 0.54 - (id === 5 ? 0.03 : 0.11))
      const fade = Math.sin(Math.PI * n)
      paint(u, v, z - 0.02, w * (0.064 + 0.082 * n), fade * 0.91, id === 5 ? (i % 2 ? 14 : 15) : 1)
    }
  paint(x, y, z, w * (1 + wobble), 1, toyFrame(id, turn), flip ? -1 : 0)
  if (age >= 0 && age < 1.17) {
    const s = age / 1.17
    for (let i = 0; i < 5; i++) {
      const a = (i * TAU) / 5 + 0.47 * hit.direction
      const d = (0.11 + 0.69 * Math.sqrt(s)) * w
      const shape = hit.favorite && i % 2 === 0 ? 5 : id === 4 ? 124 : i % 2 ? 15 : 1
      const fade = clamp(s * 13) * Math.sin((1 - s) * 1.74)
      paint(
        hit.x + d * Math.cos(a),
        hit.y + d * 0.83 * Math.sin(a) + w * s * 0.48,
        hit.z + 0.28,
        (0.15 + 0.04 * (i % 3)) * w,
        fade,
        shape
      )
    }
  }
}
