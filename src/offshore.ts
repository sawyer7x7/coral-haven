import { ink, Tile, snow } from './pixels.ts'
import {
  toffee,
  violet,
  vanilla,
  copper,
  teal,
  lime,
  eyes,
  inkblue,
  mint,
  lemon,
  ocean,
  orange
} from './pigments.ts'
import type { Sprite } from './anatomy.ts'

// All six offshore fish have their own cross-sections. The fish maker and
// aquarium still share a 34×28 grid for inherited tails, markings and hats.
export const offshoreRamps = [toffee, violet, vanilla, copper, teal, lime]
const outlines = [
  // centre x and y, front, back, height, thickness, roundness
  [12.5, 14, 11.46, 11.9, 10.65, 8.16, 2.1],
  [11.9, 14, 11.24, 12.86, 6.54, 4.55, 1.89],
  [13.1, 14, 11.58, 11.8, 8.25, 4.08, 1.88],
  [14.4, 14, 9.41, 10.09, 9.66, 4.32, 2.19],
  [11.3, 14, 10.1, 13.17, 6.91, 5.59, 2.11],
  [11.9, 14, 10.14, 12.48, 8.46, 7.62, 3.15]
]
const { abs, sqrt, min, max, round } = Math
function fins(t: Tile, k: number) {
  const tail = [toffee, lemon, vanilla, lemon, teal, lime][k]
  if (k === 2) {
    // Streamers and white pearl spots on a dark forked tail.
    t.poly([21, 12, 25, 11, 32, 5, 32, 8, 29, 14, 32, 20, 32, 23, 25, 17, 21, 16], inkblue[1])
    t.path([24, 12, 27, 11, 32, 6], vanilla[3])
    t.path([24, 16, 27, 17, 32, 22], vanilla[2])
    t.span(23, 28, 14, vanilla[0])
    for (const y of [10, 18]) t.pixel(30, y, 0xffffff)
  } else {
    const edge =
      k === 4
        ? [22, 12, 27, 8, 31, 8, 32, 10, 32, 18, 31, 20, 27, 20, 22, 16]
        : k === 1
          ? [21, 12, 30, 7, 32, 8, 32, 10, 30, 14, 32, 18, 32, 20, 30, 21, 21, 16]
          : [22, 13, 29, 9, 31, 9, 32, 11, 32, 17, 31, 19, 29, 19, 22, 15]
    t.poly(edge, tail[1])
    t.poly([22, 13, 30, 10, 31, 11, 30, 17, 22, 15], tail[2])
    t.path([24, 12, 30, 9, 31, 10], tail[4])
    t.line(25, 14, 30, 13, tail[3])
    t.line(25, 15, 30, 17, tail[0])
    if (k === 4) {
      t.path([27, 11, 29, 13, 29, 16, 27, 17], orange[2], 1)
      t.line(31, 10, 31, 18, ocean[3])
    }
  }
  switch (k) {
    case 0:
      t.poly([15, 8, 22, 4, 24, 4, 22, 10], toffee[1])
      t.line(19, 6, 23, 4, toffee[4])
      t.poly([16, 22, 22, 22, 20, 19], toffee[1])
      break
    case 1:
      t.poly([6, 12, 10, 7, 16, 5, 19, 6, 24, 6, 24, 10, 22, 12], violet[1])
      t.path([10, 7, 16, 5, 19, 6, 24, 6], violet[4])
      t.poly([17, 6, 24, 6, 24, 11, 18, 9], lemon[3])
      t.oval(14, 7, 2, 1.5, inkblue[0])
      t.pixel(13, 6, snow)
      t.poly([11, 17, 10, 22, 15, 20, 20, 22, 23, 22, 23, 17], lemon[1])
      t.line(10, 22, 16, 19, violet[2])
      break
    case 2:
      t.poly([7, 10, 11, 3, 13, 1, 15, 6, 18, 4, 27, 1, 23, 6, 22, 11], inkblue[1])
      t.poly([7, 11, 14, 3, 12, 9], vanilla[2])
      t.path([15, 7, 21, 4, 26, 2], snow)
      t.poly([9, 19, 8, 26, 14, 21, 18, 25, 22, 26, 20, 19], inkblue[1])
      t.line(15, 20, 20, 25, vanilla[3])
      t.line(10, 24, 13, 20, vanilla[2])
      for (const [x, y] of [
        [12, 5],
        [18, 6],
        [20, 6],
        [22, 5],
        [18, 23],
        [21, 25]
      ])
        t.pixel(x, y, snow)
      break
    case 3:
      t.poly([9, 9, 12, 4, 15, 2, 21, 2, 24, 5, 24, 12], copper[2])
      t.path([13, 4, 15, 2, 21, 2, 24, 5], mint[4])
      t.poly([12, 18, 13, 23, 17, 26, 22, 26, 24, 23, 24, 18], copper[1])
      t.path([18, 25, 22, 25, 24, 22], mint[4])
      t.line(14, 22, 14, 24, copper[0])
      break
    case 4:
      t.poly([9, 11, 12, 6, 14, 2, 17, 5, 17, 8, 22, 5, 25, 6, 22, 12], teal[1])
      t.path([10, 9, 14, 2, 16, 7], orange[2])
      t.line(13, 8, 14, 6, snow)
      t.path([17, 9, 21, 6, 24, 6, 23, 9], mint[3])
      t.poly([9, 18, 8, 24, 14, 22, 18, 22, 22, 19], teal[0])
      t.path([9, 23, 13, 21, 15, 22], orange[2])
      break
    case 5:
      // Paired horns, a long tail stalk and a very small dorsal fin.
      t.poly([3, 12, 2, 3, 3, 2, 9, 9, 10, 12], lime[2])
      t.line(3, 3, 5, 9, lime[4])
      t.poly([8, 10, 10, 2, 12, 1, 14, 9], lime[1])
      t.line(12, 2, 12, 7, lime[3])
      t.poly([16, 10, 20, 4, 22, 4, 21, 10], lime[3])
      t.poly([13, 19, 23, 23, 24, 22, 21, 17], lime[1])
      break
  }
  t.outline()
}
function motif(k: number, x: number, y: number, h: number, tone: number, ramp: number[]) {
  const belly = h > 0.39 + x * 0.012
  switch (k) {
    case 0: {
      if (belly || (x < 5 && h > -0.25)) return vanilla[h > 0.84 ? 1 : 2]
      if (h < 0.08 && x >= 8 && ((x === 13 && y < 7) || (x === 19 && y < 9))) return inkblue[2]
      return ramp[tone]
    }
    case 1: {
      const edge = 16 - round(h * 2)
      if (abs(x - edge) <= 2 && (x + 2 * y) % 3 === 0) return x < edge ? lemon[2] : violet[2]
      if (x >= edge) return lemon[tone]
      if (x > 8 && x < 15 && abs(14 - y - (x - 9) * 0.66) < 0.91) return inkblue[1]
      return ramp[tone]
    }
    case 2: {
      const b = x - round(h * 0.91)
      if ((b >= 5 && b <= 7) || (b >= 12 && b <= 14) || (b >= 20 && b <= 22)) return inkblue[tone > 1 ? 1 : 0]
      if (b === 11 || b === 15 || b === 19 || b === 23) return vanilla[0]
      return ramp[tone]
    }
    case 3: {
      const mask = x + round(3.2 * h)
      if (x < 10 || mask < 11) return y < 14 ? inkblue[Math.min(2, tone)] : vanilla[tone]
      if (mask === 11 && y < 17) return vanilla[2]
      if (x < 16 && y > 14 && mask < 16) return vanilla[tone]
      if (y < 12 && x > 12) return lemon[Math.min(4, tone + 1)]
      return h > 0.25 ? copper[tone] : lemon[tone]
    }
    case 4:
      if (belly) return mint[tone]
      if (h < -0.49) return ocean[2]
      return ramp[tone]
    case 5:
      if (h > 0.58 && x < 18) return vanilla[h > 0.82 ? 1 : 2]
      if (h > 0.1) return lime[max(1, tone - 1)]
      return ramp[tone]
  }
  return ink
}
function finish(t: Tile, k: number, ramp: number[]) {
  let paddle = ramp
  switch (k) {
    case 0:
      for (const [x, y] of [
        [5, 9],
        [9, 6],
        [13, 10],
        [16, 5],
        [17, 8],
        [21, 10],
        [22, 14]
      ]) {
        t.rect(x, y, 2, 2, inkblue[1])
        t.pixel(x, y, inkblue[3])
      }
      t.oval(4, 15, 3.35, 2.3, toffee[3])
      t.span(2, 5, 14, toffee[4])
      t.stamp(2, 15, ['x..x', '.xx.'], { x: eyes })
      t.span(5, 8, 19, 0xffffff)
      paddle = copper
      break
    case 1:
      t.path([6, 9, 12, 7, 15, 7], violet[4])
      t.line(2, 12, 5, 10, violet[3])
      t.pixel(21, 11, snow)
      paddle = violet
      break
    case 2:
      for (const [x, y] of [
        [6, 8],
        [13, 8],
        [13, 11],
        [12, 14],
        [20, 9],
        [21, 12],
        [21, 16],
        [21, 18],
        [13, 19]
      ])
        t.pixel(x, y, snow)
      t.span(8, 11, 8, snow)
      break
    case 3:
      t.oval(21, 20, 2.7, 2.6, copper[4])
      t.oval(21, 20, 1.95, 1.95, inkblue[1])
      t.pixel(20, 19, snow)
      t.line(12, 8, 14, 6, vanilla[4])
      t.oval(9, 12, 3.3, 3.4, vanilla[2])
      t.stamp(0, 13, ['....kkk', '.kkkhhl', 'khhlmmm', '.kklhhh', '...kkk.'], {
        k: ink,
        h: vanilla[3],
        m: copper[2],
        l: copper[4]
      })
      break
    case 4:
      t.path([2, 13, 5, 10, 9, 8, 12, 8, 14, 11, 16, 12, 20, 9, 23, 11, 21, 14], ocean[1], 2)
      t.path([2, 13, 5, 10, 9, 8, 12, 8, 14, 11, 16, 12, 20, 9, 23, 11, 21, 14], orange[2], 1)
      t.path([7, 17, 10, 18, 13, 16, 17, 17, 20, 17, 23, 14], ocean[1], 2)
      t.path([7, 17, 10, 18, 13, 16, 17, 17, 20, 17, 23, 14], orange[3], 1)
      t.pixel(12, 8, snow)
      t.oval(20, 11, 1, 1, teal[3])
      paddle = teal
      break
    case 5:
      for (const [x, y] of [
        [6, 8],
        [11, 8],
        [15, 10],
        [19, 8],
        [21, 12],
        [13, 13],
        [18, 18],
        [20, 16],
        [13, 18]
      ]) {
        t.rect(x, y, 2, 2, teal[0])
        t.pixel(x, y, teal[4])
        t.pixel(x + 1, y, teal[3])
      }
      break
  }
  t.stamp(13, k === 0 ? 14 : 13, ['...kkkk.', '.kkhhhlk', 'khlmmmlk', 'klmmmmsk', '.klsssk.', '..kkkk..'], {
    k: ink,
    h: paddle[4],
    l: paddle[3],
    m: paddle[2],
    s: paddle[0]
  })
  const eyeX = [7, 5, 5, 7, 5, 5][k]
  const eyeY = 10
  t.rect(eyeX + 2, eyeY + 5, 4, 1, 0xff7384)
  t.span(eyeX + 3, eyeX + 4, eyeY + 6, 0xffb4bb)
  if (k !== 0) t.stamp(k === 3 ? 1 : 3, 15, ['x..x', '.xx.'], { x: eyes })
  const closed = t.clone()
  t.stamp(eyeX, eyeY, ['.xxx.', 'xwwxx', 'xwwxx', 'xxxxv', 'xvvvx', '.xxx.'], {
    x: eyes,
    w: 0xffffff,
    v: 0x5c4288
  })
  t.pixel(eyeX + 3, eyeY + 4, 0xc5aafa)
  closed.stamp(eyeX, eyeY + 2, ['.xxx.', 'x...x'], { x: eyes })
  return closed
}

export function offshore(kind: number): Sprite {
  const k = kind - 8
  const ramp = offshoreRamps[k]
  const [cx, cy, front, back, height, thickness, power] = outlines[k]
  const normal = new Tile(34, 28),
    body = new Tile(34, 28)
  fins(normal, k)
  const depth = new Float32Array(34 * 28)
  for (let y = 2; y < 27; y++) {
    const h = (y - cy) / height
    if (abs(h) > 1) continue
    const q = (1 - abs(h) ** power) ** (1 / power)
    const nose = k === 3 ? max(0, 1 - abs(h - 0.11) * 4) * 2 : 0
    const left = max(1, round(cx - front * q - nose))
    const right = min(25, round(cx + back * q + max(0, 1 - abs(h) * 3) * 1.6))
    for (let x = left; x <= right; x++) {
      const cut = abs((x - cx) / (x < cx ? front : back))
      const light = h + (0.29 * (x - cx)) / front
      const tone = light < -0.8 ? 4 : light < -0.36 ? 3 : light > 0.86 ? 0 : light > 0.42 ? 1 : 2
      body.pixel(x, y, motif(k, x, y, h, tone, ramp))
      const arc = max(0, 1 - abs(h) ** power - cut ** power)
      depth[y * 34 + x] = 0.81 + thickness * (k === 5 ? arc ** 0.33 : sqrt(arc))
    }
  }
  normal.paste(body.outline(), 0, 0)
  const closed = finish(normal, k, ramp)
  for (let i = 0; i < depth.length; i++) {
    const x = i % 34,
      y = Math.floor(i / 34)
    if (!normal.color[i]) depth[i] = 0
    else if (!depth[i]) depth[i] = 0.57
    if (x >= 14 && x <= 19 && y >= 14 && y <= 17 && depth[i]) depth[i] += (x - 13) * 0.18
  }
  return { normal, closed, depth, cy }
}
