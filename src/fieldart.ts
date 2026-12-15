import { Tile, ink, snow } from './pixels.ts'
import { firstPin, rosettes } from './rosettes.ts'
import { clamp, smooth, viewHeight } from './math.ts'
import type { Habitat } from './fishwatch.ts'
import type { Tank } from './tank.ts'

const { sin, cos } = Math
function rock(t: Tile) {
  t.poly([2, 19, 5, 15, 11, 14, 16, 16, 19, 19, 18, 20, 5, 20], 0x513376)
  t.span(4, 18, 18, 0x9164aa)
  t.span(5, 15, 17, 0xcd96ba)
  t.span(6, 13, 16, 0xfec5a0)
  t.span(7, 10, 17, 0xffe4bb)
  t.rect(15, 18, 2, 2, 0x58327b)
  t.pixel(6, 19, 0x241e56)
}
function anemone() {
  const t = new Tile(22, 22)
  rock(t)
  for (const [x, y, a] of [
    [5, 8, -2],
    [8, 3, 2],
    [16, 7, -2],
    [12, 5, 2],
    [18, 10, 1],
    [3, 12, 1],
    [7, 10, 1],
    [12, 12, -2],
    [15, 11, 1]
  ]) {
    t.path([11, 16, x + a, y + 4, x, y], 0x891461, 2)
    t.path([11, 15, x + a, y + 4, x, y], 0xff4d85, 1)
    t.oval(x, y, 2, 2, 0xff857c)
    t.line(x - 1, y, x, y - 1, 0xffdda3)
    t.pixel(x, y - 1, snow)
  }
  return t.outline()
}
function branch() {
  const t = new Tile(23, 23)
  rock(t)
  for (const path of [
    [10, 16, 8, 10, 11, 6, 10, 2],
    [9, 13, 15, 9, 15, 6],
    [15, 9, 19, 8, 19, 5],
    [8, 11, 4, 10, 3, 6],
    [10, 6, 6, 5, 6, 3]
  ]) {
    t.path(path, 0x48207f, 2)
    t.path(path, 0xb35cf3, 1)
    const [x, y] = path.slice(-2)
    t.oval(x, y, 1, 1, 0xff9eef)
    t.line(x, y - 1, x, y, 0xffedef)
  }
  return t.outline()
}
function patch(stage: number) {
  const t = new Tile(22, 22)
  rock(t)
  for (let i = 0; i < 7; i++) {
    const x = 4 + i * 2,
      y = 14 - (3 - stage) * (2 + ((i * 5) % 7) * 0.37)
    const dx = i % 2 === 0 ? 1 : -1
    t.poly([x - 1, 16, x + dx - 2, y + 2, x + dx, y, x + dx + 1, y + 2, x + 1, 17], 0x005f57)
    t.line(x, 15, x + dx, y + 1, 0x35d978)
    t.line(x + dx - 1, y + 2, x + dx, y, 0xd8ff71)
  }
  return t.outline()
}
function sponge() {
  const t = new Tile(22, 22)
  rock(t)
  for (const [x, y, w] of [
    [10, 5, 4],
    [5, 10, 3],
    [16, 8, 3],
    [12, 13, 2],
    [7, 14, 2]
  ]) {
    t.line(x, y, x, 16, 0xb54c5c, w)
    t.line(x - 1, y, x - 1, 16, 0xff8c37, w - 1)
    t.oval(x, y, w, 2, 0xffef8b)
    t.oval(x, y, w - 1, 1, 0x983353)
    t.pixel(x - 1, y, ink)
    t.pixel(x, y + 3, 0xc05848)
  }
  return t.outline()
}
function shell() {
  const t = new Tile(22, 22)
  rock(t)
  t.stamp(
    3,
    3,
    [
      '.....xxxxx',
      '...xxgggggxx',
      '..xghhhhhhggx',
      '.xghhgggghhggx',
      '.xghgppppghpgx',
      'xghgphhhppghpgx',
      'xghgpghggpghpgx',
      'xghgpgggppghpgx',
      'xgghgppppghppgx',
      '.xgghhhhggppggx',
      '.xxgggggppgxddx',
      '..xxggppggxdddx',
      '....xxxxgggddx',
      '........xxxxx'
    ],
    { x: ink, g: 0xffaa60, h: snow, p: 0xff6a78, d: 0x90355c }
  )
  return t.outline()
}
function plankton(warm: boolean) {
  const t = new Tile(8, 8)
  t.stamp(1, 1, ['..g...', '.ghg..', 'ghhgg.', '.ggpgg', '..gp..', '...g..'], {
    g: warm ? 0xffc436 : 0x2dfada,
    h: snow,
    p: warm ? 0xee6745 : 0x00acde
  })
  return t.outline(warm ? 0xa34157 : 0x0868b9)
}
function sand() {
  const t = new Tile(25, 21)
  t.poly([1, 17, 5, 14, 10, 12, 12, 12, 19, 13, 23, 17, 20, 19, 5, 19], 0xb44e6b)
  t.poly([1, 17, 5, 14, 10, 12, 12, 12, 19, 13, 23, 17, 13, 17], 0xffae61)
  t.span(4, 18, 15, 0xffdd7c)
  for (const x of [5, 7, 11, 13, 18]) t.pixel(x + (x % 3), 15 + (x % 4), snow)
  t.stamp(
    10,
    3,
    [
      '.xxxxx.',
      'xgggggx',
      'xwxgwxx',
      'xwxgwxx',
      '.xgggx.',
      '..xpx..',
      '..xgx..',
      '.xpx...',
      '.xgx...',
      '.xpx...',
      '.xgx...'
    ],
    { x: ink, w: snow, g: 0xff8d76, p: 0xfb455d }
  )
  return t.outline()
}
function lily(blossom: boolean) {
  const t = new Tile(28, 21)
  t.oval(13, 15, 12, 4, 0x194a75)
  t.oval(13, 14, 12, 4, 0x068265)
  t.oval(13, 13, 12, 4, 0x68cd4a)
  t.path([3, 11, 8, 10, 16, 9, 21, 10, 24, 12], 0xb7f56a)
  t.path([5, 15, 11, 16, 18, 16, 23, 14], 0x15925f)
  t.line(11, 13, 8, 15, 0x15a667)
  t.line(14, 13, 21, 14, 0x15a667)
  t.poly([13, 13, 15, 15, 19, 17, 14, 17], 0x056968)
  t.line(12, 13, 13, 16, 0xcffe6c)
  if (blossom) {
    const bud = new Tile(21, 16)
    for (const [x, y] of [
      [6, 2],
      [14, 2],
      [10, 1],
      [2, 5],
      [18, 5],
      [7, 6],
      [13, 5],
      [3, 10],
      [17, 10],
      [10, 7]
    ]) {
      bud.poly([9, 12, x - 1, y + 3, x, y, x + 2, y + 2, 12, 12, 10, 14], 0xe12e78)
      bud.line(x, y + 1, 10, 11, 0xff7d9c, 1)
      bud.line(x, y, Math.round(x * 0.61 + 4), Math.round(y * 0.51 + 5), 0xffcec7)
      bud.pixel(x, y, snow)
    }
    bud.span(8, 12, 12, 0xffa52b)
    bud.span(9, 11, 11, 0xfffba2)
    t.paste(bud.outline(0x901461), 3, 0)
  } else {
    t.stamp(6, 3, ['.u..', 'hfu.', 'umm.', '.smm', '.usu', '..ss'], {
      u: 0xff89ac,
      h: snow,
      f: 0xffddbb,
      m: 0xff4380,
      s: 0xaa275f
    })
    t.line(9, 7, 11, 11, 0x02a256)
    t.oval(19, 12, 2, 1, 0x0f9cb4)
    t.span(18, 19, 11, snow)
  }
  return t.outline()
}
function gravel() {
  const t = new Tile(27, 18)
  for (const [x, y, r] of [
    [9, 9, 6],
    [18, 11, 6],
    [5, 13, 4],
    [13, 13, 3],
    [22, 14, 3]
  ]) {
    const colors = x === 9 || x === 22 ? [0x383476, 0x6762ac, 0xc498d3] : [0x7a3759, 0xcc6c66, 0xffc26a]
    t.oval(x, y, r, r * 0.85, ink)
    t.oval(x, y - 0.4, r - 1, r * 0.68, colors[0])
    t.oval(x, y - 1.1, r - 1, r * 0.46, colors[1])
    t.line(x - r * 0.51, y - r * 0.36, x + 0.2, y - r * 0.53, colors[2])
    t.pixel(x - r * 0.2, y - r * 0.53, snow)
  }
  for (const path of [
    [17, 10, 16, 6, 14, 5],
    [18, 10, 19, 6, 22, 4]
  ]) {
    t.path(path, 0x0c775d, 1)
    t.path(path, 0xa6ee4b)
  }
  return t.outline()
}
function moss() {
  const t = new Tile(30, 17)
  t.rect(4, 5, 21, 10, 0x502457)
  t.rect(5, 7, 19, 5, 0xb34a41)
  t.span(6, 23, 11, 0xf78445)
  t.path([6, 12, 12, 13, 15, 12], 0x782839)
  t.oval(24, 9, 4, 6, ink)
  t.oval(24, 9, 3, 5, 0xd75649)
  t.oval(24, 9, 3, 4, 0xffb854)
  t.oval(24, 9, 2, 3, 0xa7443d)
  t.oval(24, 9, 1, 2, 0x4a2252)
  t.pixel(24, 8, 0xffd583)
  for (const [x, y, r] of [
    [4, 6, 3],
    [8, 5, 4],
    [14, 5, 4],
    [19, 5, 4],
    [22, 6, 2],
    [12, 8, 2]
  ]) {
    t.oval(x, y, r, r, 0x04545b)
    t.oval(x, y - 1, r, r - 1, 0x169a67)
    t.oval(x - 1, y - 2, r - 1, r - 2, 0x7ace32)
    t.span(x - 2, x, y - 2, 0xcefc61)
  }
  t.stamp(6, 2, ['.w.', 'wgw', '.w.'], { w: snow, g: 0xffb832 })
  t.stamp(16, 1, ['.p.', 'pgp', '.p.'], { p: 0xff8c98, g: 0xffffa3 })
  return t.outline()
}
function floatLeaf() {
  const t = new Tile(27, 16)
  t.poly([1, 5, 5, 2, 18, 2, 24, 4, 25, 6, 20, 8, 10, 9, 4, 7], 0x126960)
  t.poly([1, 5, 6, 2, 18, 2, 24, 4, 18, 6, 8, 7, 4, 6], 0x23b472)
  t.path([3, 5, 7, 3, 18, 2, 23, 4], 0xcefd54)
  t.line(6, 5, 22, 5, 0x8de636)
  t.path([5, 6, 4, 9, 6, 12, 5, 14], 0x329374)
  return t.outline()
}
export const fieldArt = [
  anemone(),
  branch(),
  patch(0),
  patch(1),
  patch(2),
  patch(3),
  sponge(),
  shell(),
  plankton(true),
  plankton(false),
  sand(),
  lily(false),
  gravel(),
  lily(true),
  floatLeaf(),
  moss()
]
export const firstField = firstPin + rosettes.length
export const habitatArt = [0, 1, 2, -1, 6, 7, 8, 9, -1, 1, 0, 6, 10, -1, 11, 12, 13, 14, 15]

type Paint = (x: number, y: number, z: number, w: number, alpha: number, sprite: number, phase?: number) => void
export function paintHabitat(paint: Paint, t: Tank, q: Habitat) {
  const a = q.kind,
    w = q.width * viewHeight(q.center.z),
    s = q.age
  const { x, y, z } = q.center
  const reach = q.reach
  const now = t.frameTime
  if (!reach) return
  if (q.drifting) {
    // A little school of plankton. The cloud thins with each mouthful.
    const count = 9 + Math.floor(t.eco.plankton * 11)
    for (let i = 0; i < count; i++) {
      const k = i * 2.57,
        d = (0.15 + (0.55 * i) / count) * w
      const fade = 1 - smooth(0, 1, q.nibbles - (i % 4))
      const dx = d * cos(k + now * 0.62),
        dy = d * sin(k + now * 0.79)
      if (fade)
        paint(
          x + dx,
          y + dy,
          z + 0.1 * sin(k),
          w * (0.163 + 0.083 * cos(i * 4) ** 2),
          fade * reach,
          firstField + 8 + (i % 3 === 1 || a === 7 ? 1 : 0)
        )
      if (i % 4 === 3)
        paint(x + dx, y + dy, z + 0.14, w * 0.24, 0.5 * reach * (0.6 + 0.4 * sin(k + now * 3)), -1)
    }
    return
  }
  if (q.bubbles) {
    for (let i = 0; i < 9; i++) {
      const u = (now * 0.21 + i * 0.33 + i * 0.017) % 1
      const fade = sin(u * Math.PI)
      paint(x + w * sin(3 * now + i) * 0.195, y + w * (u * 5 - 2.5), z, w * (0.12 + 0.25 * u), reach * fade, 1)
    }
    return
  }
  if (a === 13) {
    // Wake stars form an arc in the open channel.
    for (let i = 0; i < 7; i++) {
      const k = now * 1.44 - i * 0.43
      paint(
        x + w * q.side * (2.2 + 1.87 * cos(k)),
        y - w * 1.85 * sin(k),
        z,
        w * (0.15 + 0.12 * sin(i * 1.95) ** 2),
        reach * 0.8 * (1 - i / 9),
        14
      )
    }
    return
  }
  const sprite = habitatArt[a] + (a === 2 ? q.nibbles : 0)
  const pondSurface = a === 14 || a === 16 || a === 17
  const lift =
    a === 10 || a === 0
      ? 0.015 * sin(now * 4)
      : a === 14
        ? -0.038 * Math.max(0, sin(3.14 * s - 1.98)) ** 4
        : pondSurface
          ? 0.023 * sin(now * 1.77)
          : 0
  if (a !== 9) {
    if (!pondSurface)
      paint(x, y - w * (a === 12 ? 0.3 : a === 18 ? 0.221 : 0.35), z - 0.02, w * 1.1, 0.43 * reach, 18)
    paint(x, y + w * lift, z, w, reach, firstField + sprite, q.side > 0 ? 0 : -1)
  }
  if (a === 17) {
    // Each bubble rises and stays under the leaf with the others.
    for (let i = 0; i < 11; i++) {
      const p = clamp((s - 0.36 * i) * 1.18)
      if (!p) continue
      const x0 = ((i % 4) - 1.5) * 0.123,
        y0 = Math.floor(i / 4) * 0.11
      const dx = x0 * p + (1 - p) * 0.39 + 0.023 * sin(i + now * 3)
      const dy = -(1 - p) * 0.36 + lift - p * y0
      paint(x + w * dx * q.side, y + w * dy, z + 0.12, w * (0.147 + 0.035 * cos(i * 2)), reach * p, 1)
    }
  }
  if (a === 16) {
    for (let i = 0; i < 5; i++) {
      const r = now * 0.92 + i * 1.26
      paint(x + w * 0.61 * cos(r), y + w * (0.22 + 0.5 * sin(r)), z + 0.3 * sin(r), w * 0.14, 0.8 * reach, 14)
    }
  }
  if (q.close && [2, 4, 5, 11, 12, 15].includes(a)) {
    const sec = (s + 0.78) % 2
    for (let i = 0; i < 4; i++) {
      const p = clamp((sec - i * 0.093) / 0.82)
      if (p > 0 && p < 1)
        paint(
          x + (i * 0.08 - 0.11 + 0.18 * q.side * p) * w,
          y + w * (0.225 + p * 0.42),
          z + 0.15,
          w * 0.079,
          reach * sin(p * Math.PI),
          a === 2 ? firstField + 9 : 15
        )
    }
  }
}
