import type { Sprite } from './anatomy.ts'
import { Tile, ink, snow } from './pixels.ts'
import { toffee, inkblue, vanilla, lemon, berry, orange, teal, ocean, lilac, eyes } from './pigments.ts'

// A few pond visitors share the reef's magical water. Each slice describes
// the snout and spine at a given height. The broad axolotl head and round
// fantail have quite different profiles as they turn toward the glass.
export const petal = [0xc14d85, 0xf18bb0, 0xffbaca, 0xffdad7, 0xfff1e4]
export const pondRamps = [orange, toffee, orange, teal, petal]
const slices = [
  {
    top: 6,
    cx: 11,
    depth: 5.45,
    rows: [
      [8, 12],
      [5, 15],
      [4, 17],
      [3, 19],
      [2, 21],
      [2, 22],
      [1, 24],
      [1, 25],
      [1, 26],
      [1, 25],
      [2, 22],
      [3, 20],
      [4, 18],
      [6, 15],
      [9, 13]
    ]
  },
  {
    top: 7,
    cx: 12,
    depth: 5.6,
    rows: [
      [10, 15],
      [8, 17],
      [6, 18],
      [5, 20],
      [4, 21],
      [3, 23],
      [3, 25],
      [2, 25],
      [2, 24],
      [2, 22],
      [1, 20],
      [2, 19],
      [5, 17],
      [10, 13]
    ]
  },
  {
    top: 5,
    cx: 11,
    depth: 7.7,
    rows: [
      [8, 14],
      [6, 16],
      [5, 18],
      [4, 19],
      [3, 20],
      [2, 21],
      [2, 22],
      [1, 23],
      [1, 24],
      [1, 24],
      [1, 24],
      [2, 22],
      [2, 21],
      [3, 20],
      [3, 19],
      [4, 18],
      [5, 17],
      [7, 15],
      [9, 13]
    ]
  },
  {
    top: 8,
    cx: 9,
    depth: 4.76,
    rows: [
      [6, 13],
      [4, 16],
      [3, 18],
      [2, 20],
      [2, 22],
      [1, 23],
      [1, 24],
      [1, 23],
      [2, 20],
      [3, 18],
      [5, 15],
      [8, 12]
    ]
  },
  {
    top: 8,
    cx: 9,
    depth: 6.3,
    rows: [
      [5, 11],
      [3, 13],
      [2, 14],
      [1, 16],
      [1, 19],
      [1, 25],
      [1, 27],
      [1, 26],
      [1, 24],
      [1, 23],
      [2, 21],
      [3, 17],
      [6, 12]
    ]
  }
]

function fins(t: Tile, k: number, plainTail: boolean) {
  const milk = vanilla[2]
  switch (k) {
    case 0: {
      // Butterfly fins, little black and vermilion flecks over the tail tips.
      t.poly([21, 14, 28, 9, 32, 7, 32, 10, 29, 14, 32, 18, 32, 21, 29, 20], vanilla[0])
      t.poly([22, 14, 29, 9, 32, 7, 31, 10, 27, 14, 31, 18, 32, 20, 28, 18], milk)
      t.path([25, 13, 29, 10, 31, 9], orange[2])
      t.path([24, 15, 28, 17, 30, 19], orange[0])
      t.line(27, 14, 29, 14, inkblue[2])
      t.poly([8, 8, 15, 4, 18, 4, 16, 6, 22, 8, 20, 11], vanilla[1])
      t.poly([11, 7, 15, 4, 18, 4, 16, 6, 19, 8], orange[2])
      t.span(15, 17, 4, snow)
      t.poly([10, 18, 12, 23, 16, 22, 14, 20, 21, 21, 18, 17], vanilla[0])
      t.line(12, 22, 15, 21, orange[2])
      t.line(19, 20, 17, 18, milk)
      break
    }
    case 1: {
      t.poly([22, 13, 30, 8, 32, 8, 30, 14, 32, 20, 30, 20, 22, 15], toffee[1])
      t.poly([22, 13, 30, 9, 28, 14, 30, 19, 22, 15], vanilla[1])
      t.path([23, 13, 28, 11, 31, 8], vanilla[3])
      t.path([23, 15, 28, 17, 30, 19], teal[3])
      t.line(24, 14, 29, 14, vanilla[0])
      t.poly([9, 9, 13, 4, 18, 2, 16, 8, 21, 6, 22, 11], inkblue[1])
      t.line(13, 5, 17, 2, inkblue[3])
      t.line(15, 6, 16, 4, inkblue[2])
      t.line(18, 8, 21, 6, vanilla[3])
      t.poly([10, 17, 14, 22, 19, 21, 16, 18, 22, 19, 20, 15], vanilla[0])
      t.span(14, 17, 21, toffee[3])
      break
    }
    case 2: {
      if (!plainTail) {
        // A double tail viewed side-on. One lobe curls down below the body.
        t.poly(
          [
            20, 14, 22, 10, 25, 6, 29, 5, 32, 6, 31, 10, 28, 13, 26, 14, 31, 16, 32, 20, 31, 22, 26, 21, 23, 19,
            20, 17
          ],
          orange[0]
        )
        t.poly([22, 14, 25, 8, 29, 6, 32, 6, 29, 10, 25, 13], orange[2])
        t.poly([22, 15, 28, 15, 31, 17, 31, 21, 26, 19], orange[1])
        t.path([23, 12, 26, 8, 29, 7, 31, 7], lemon[4])
        t.line(24, 13, 30, 9, lemon[2])
        t.path([23, 15, 28, 16, 31, 19], lemon[3])
        t.path([24, 17, 28, 20, 31, 21], lemon[1])
        t.poly([19, 15, 24, 18, 27, 23, 29, 24, 24, 25, 20, 23, 18, 18], orange[0])
        t.path([20, 18, 24, 22, 27, 23], orange[3])
        t.path([20, 20, 22, 23, 25, 24], lemon[1])
        t.line(27, 23, 29, 24, milk)
      }
      t.poly([8, 7, 12, 3, 16, 2, 20, 2, 18, 5, 22, 6, 23, 11], orange[1])
      t.path([12, 4, 16, 2, 20, 2], vanilla[3])
      t.line(16, 3, 14, 6, lemon[3])
      t.line(18, 6, 21, 6, orange[3])
      t.poly([13, 19, 14, 24, 18, 25, 19, 23, 18, 19], orange[1])
      t.path([15, 22, 16, 24, 18, 24], milk)
      break
    }
    case 3: {
      // Halfmoon fan, with rays continuing around the dorsal and anal fins.
      t.poly([9, 10, 13, 5, 19, 3, 23, 3, 20, 6, 24, 5, 21, 13], ocean[1])
      t.path([11, 9, 15, 5, 19, 3, 23, 3], teal[3])
      t.path([14, 9, 17, 6, 21, 4], ocean[3])
      t.poly([10, 15, 18, 15, 25, 21, 24, 24, 21, 23, 22, 25, 18, 24, 14, 21, 14, 24, 12, 26, 11, 20], ocean[0])
      t.poly([12, 16, 17, 16, 23, 23, 18, 21, 20, 24, 15, 21], ocean[2])
      t.path([14, 18, 18, 22, 21, 23], berry[2])
      t.line(12, 20, 12, 25, berry[3])
      t.path([8, 18, 8, 22, 10, 25, 10, 22], teal[3])
      t.line(9, 20, 9, 23, ocean[1])
      if (plainTail) break
      const tail = new Tile(34, 28)
      tail.poly(
        [19, 14, 23, 8, 24, 3, 27, 4, 30, 7, 31, 10, 32, 12, 32, 16, 31, 19, 29, 22, 25, 25, 23, 25, 22, 20],
        berry[0]
      )
      tail.poly([19, 14, 23, 10, 25, 4, 27, 5, 30, 8, 31, 12, 31, 17, 29, 21, 24, 24, 22, 18], berry[2])
      tail.poly([19, 14, 23, 10, 25, 6, 28, 8, 30, 11, 30, 17, 27, 21, 24, 22], lilac[1])
      tail.poly([19, 14, 23, 10, 25, 7, 26, 9, 28, 11, 28, 17, 25, 20, 24, 19], ocean[2])
      for (const [x, y] of [
        [26, 5],
        [29, 8],
        [31, 12],
        [31, 16],
        [29, 20],
        [25, 23]
      ]) {
        tail.line(21, 14, x, y, ocean[0])
        tail.line(21, 14, Math.round(x * 0.7 + 6.3), Math.round(y * 0.7 + 4.8), y < 14 ? teal[3] : ocean[3])
        tail.pixel(x, y, y < 14 ? vanilla[3] : berry[3])
      }
      t.paste(tail.outline(), 0, 0)
      break
    }
    case 4: {
      // A dorsal fold flows all the way around the tip of the tail.
      t.poly([11, 13, 16, 9, 21, 9, 26, 11, 30, 9, 32, 6, 32, 11, 31, 14, 28, 17, 24, 18, 17, 17], petal[0])
      t.poly([12, 13, 16, 9, 21, 9, 26, 11, 30, 9, 32, 6, 31, 11, 29, 14, 26, 16, 17, 16], petal[1])
      t.path([14, 11, 17, 9, 21, 9, 25, 11, 28, 11, 31, 8], petal[4])
      t.path([22, 13, 27, 13, 30, 11], petal[2])
      t.path([6, 11, 3, 6, 2, 4], berry[1], 1)
      t.path([9, 11, 6, 5, 7, 3], berry[1], 1)
      t.line(2, 5, 5, 10, berry[3])
      t.line(7, 3, 7, 6, berry[3])
      // Far-side toes.
      t.stamp(5, 17, ['.mm...', '.mm...', 'mmm...', 'm.m...'], { m: petal[0] })
      t.stamp(16, 18, ['mmm..', '.mmm.', '.m..m', '...m.'], { m: petal[0] })
      break
    }
  }
  t.outline()
}

function coat(k: number, x: number, y: number, tone: number) {
  switch (k) {
    case 0: {
      if (
        (x <= 10 && (x - 7.6) ** 2 + (y - 8) ** 2 < 12) ||
        (x > 12 && x < 19 && y < 12 + (x % 3)) ||
        (x > 19 && x < 25 && y > 13)
      )
        return orange[tone < 2 ? 0 : tone === 4 ? 2 : 1]
      if (
        ((x === 10 || x === 11 || x === 12) && y <= 9) ||
        (x > 18 && x <= 21 && y <= 13) ||
        (x === 9 && y === 18) ||
        (x === 8 && y === 17)
      )
        return inkblue[Math.floor(tone * 0.68)]
      return vanilla[tone]
    }
    case 1: {
      if ((Math.abs(x + y * 0.47 - 13.7) < 3.37 && y <= 15) || (x >= 20 && x <= 24 && y <= 16))
        return inkblue[Math.max(1, tone - 1)]
      if (y > 16) return vanilla[tone]
      return toffee[tone]
    }
    case 2: {
      if ((x - 11) ** 2 + 3 * (y - 22) ** 2 < 60 || (x < 4 && y > 14)) return vanilla[tone === 0 ? 1 : 2]
      if ((y < 9 && x > 7) || (x > 18 && y > 13)) return orange[Math.max(1, tone - 1)]
      return y > 15 ? orange[tone] : lemon[tone]
    }
    case 3: {
      if (y > 15 && x < 11) return berry[tone]
      if (x > 10 && ((x + y * 2) % 5 === 0 || y < 12)) return ocean[tone]
      return teal[tone]
    }
    default:
      return petal[y >= 17 && x <= 13 ? (y === 20 ? 1 : 3) : tone]
  }
}

function gills(t: Tile) {
  // Fluttery gill stalks sit in front of the neck.
  const plume = new Tile(t.w, t.h)
  plume.stamp(
    10,
    2,
    [
      '...h..h...',
      '..hhlhh...',
      '..mhlm....',
      '..hmmlh...',
      '...smlh..h',
      '...sm..hhm',
      '..hsmmhhmh',
      '...smhmms.',
      '..hmhhssm.',
      '..shms..h.',
      '...smh.h..',
      '...hmmhhh.',
      '....ssmhlh',
      '......hsm.'
    ],
    { h: berry[2], m: berry[1], s: berry[0], l: berry[4] }
  )
  plume.path([13, 13, 14, 8, 16, 5, 16, 3], berry[3])
  t.paste(plume.outline(), 0, 0)
  t.stamp(8, 17, ['.khmmk.', '.klmmk.', '.klmsk.', 'klhmmmk', 'kmkskmk', 'kk.k.kk'], {
    k: ink,
    h: petal[4],
    l: petal[3],
    m: petal[2],
    s: petal[0]
  })
  t.stamp(20, 16, ['khmmmk.', 'kklmmk.', '..khmmk', '..kmmsk', '..kkkmk', '.....kk'], {
    k: ink,
    h: petal[4],
    l: petal[3],
    m: petal[2],
    s: petal[0]
  })
}

function face(t: Tile, k: number) {
  let paddle = [vanilla, vanilla, orange, ocean, petal][k]
  switch (k) {
    case 0:
      t.path([1, 16, 1, 19, 2, 20], ink)
      t.path([6, 17, 7, 19, 9, 19], ink)
      t.span(12, 14, 8, snow)
      t.span(6, 8, 7, orange[3])
      t.pixel(5, 8, orange[4])
      t.pixel(17, 10, snow)
      t.pixel(11, 12, orange[2])
      break
    case 1:
      t.span(11, 15, 8, snow)
      t.oval(8, 13, 3.35, 3.52, inkblue[3])
      t.oval(8, 13, 2.8, 3.1, vanilla[1])
      t.pixel(8, 9, vanilla[1])
      t.path([2, 17, 1, 19, 1, 20], ink)
      t.path([3, 18, 3, 21, 4, 22], ink)
      t.path([6, 18, 7, 20, 9, 21], ink)
      for (let i = 0; i < 3; i++) t.line(14 + i * 2, 11, 13 + i * 2, 13, toffee[1])
      break
    case 2:
      t.path([4, 9, 6, 7, 9, 7], snow)
      t.line(14, 7, 16, 7, orange[3])
      t.pixel(11, 8, vanilla[3])
      for (const [x, y] of [
        [14, 10],
        [17, 11],
        [19, 13],
        [12, 12],
        [15, 18],
        [16, 9]
      ]) {
        t.span(x, x + 1, y, orange[1])
        t.pixel(x, y + 1, lemon[4])
      }
      break
    case 3:
      t.span(7, 11, 10, snow)
      for (const [x, y] of [
        [16, 11],
        [13, 12],
        [19, 13],
        [17, 14],
        [20, 14],
        [15, 16]
      ]) {
        t.pixel(x, y, snow)
        t.pixel(x + 1, y, teal[3])
      }
      break
    case 4:
      gills(t)
      t.span(6, 9, 9, 0xfff5e8)
      t.span(4, 5, 10, snow)
      t.stamp(19, 11, ['.m..mm', '..m...', '.h..m.', '..mh.h'], { m: petal[1], h: petal[4] })
      break
  }
  if (k !== 4) {
    t.stamp(
      k === 2 ? 12 : 13,
      k === 3 ? 13 : 14,
      k === 3
        ? ['..kkk.', '.khhlk', 'kllmsk', '.kssk.', '..kk..']
        : k === 0
          ? ['.kkkk...', 'khhhmkk.', 'klhhlmmk', '.klhmmsk', '..kkssk.', '....kk..']
          : ['..kkkk.', '.khhlmk', 'khllmsk', 'klmmsk.', '.kssk..', '..kk...'],
      { k: ink, h: paddle[4], l: paddle[3], m: paddle[2], s: paddle[0] }
    )
    if (k === 0) t.path([16, 16, 18, 17, 19, 17], orange[2])
    if (k === 2) t.line(15, 18, 18, 15, snow)
  }
  const x = k === 4 ? 7 : 6,
    y = k === 1 ? 11 : 10
  t.span(x + 3, x + 6, y + 5, 0xff7089)
  t.span(x + 4, x + 5, y + 6, 0xffa9ac)
  t.stamp(k === 1 ? 3 : 2, k === 1 ? 16 : 15, k === 4 ? ['x...x', '.xxx.'] : ['x..x', '.xx.'], { x: eyes })
  const closed = t.clone()
  t.stamp(x, y, ['.xxx.', 'xwwxx', 'xwwxx', 'xxxxv', 'xvvvx', '.xxx.'], { x: eyes, w: 0xffffff, v: 0x65428a })
  t.pixel(x + 3, y + 4, 0xc8bcff)
  if (k === 1) closed.oval(8, 13, 2.8, 2.8, vanilla[1])
  closed.stamp(x, y + 2, ['.xxx.', 'x...x'], { x: eyes })
  return closed
}

export function pond(kind: number, plainTail = false): Sprite {
  const k = kind - 14,
    cy = 14,
    normal = new Tile(34, 28),
    body = new Tile(34, 28)
  const { top, depth: width, cx, rows } = slices[k]
  const depth = new Float32Array(34 * 28)
  fins(normal, k, plainTail)
  for (const [j, [left, right]] of rows.entries()) {
    const y = j + top,
      h = (2 * (j + 0.5)) / rows.length - 1
    for (let x = left; x <= right; x++) {
      const light = h + (0.26 * (x - cx)) / cx
      const tone = light < -0.78 ? 4 : light < -0.32 ? 3 : light > 0.85 ? 0 : light > 0.48 ? 1 : 2
      body.pixel(x, y, coat(k, x, y, tone))
      const middle = Math.max(left, Math.min(right, cx))
      const u = (x - middle) / (x < middle ? middle - left + 0.6 : right - middle + 0.6)
      let bulge = Math.sqrt(Math.max(0, (1 - h * h) * (1 - u * u)))
      if (k === 4 && x > cx) bulge *= 1 - 0.4 * Math.min(1, (x - cx) / 6)
      depth[y * 34 + x] = 0.7 + width * bulge
    }
  }
  normal.paste(body.outline(), 0, 0)
  const closed = face(normal, k)
  for (let i = 0; i < depth.length; i++) {
    if (!normal.color[i]) {
      depth[i] = 0
      continue
    }
    const x = i % 34,
      y = Math.floor(i / 34)
    if (!depth[i]) depth[i] = 0.57
    if (k === 4 && x >= 12 && x <= 17 && y <= 13) depth[i] += 1.6
    if (k !== 4 && x >= 14 && x <= 18 && y >= 14 && y <= 17) depth[i] += (x - 13) * 0.19
  }
  return { normal, closed, cy, depth }
}
