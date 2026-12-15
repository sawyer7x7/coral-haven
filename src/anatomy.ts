import type { Genome } from './genetics.ts'
import { Tile, ink } from './pixels.ts'

import { orange, ocean, lemon, lilac, berry, mint, vanilla, inkblue, eyes, dyes } from './pigments.ts'
import { pond, pondRamps, petal } from './pond.ts'
import { isTiny, pondKind } from './species.ts'
import { offshore, offshoreRamps } from './offshore.ts'

export type Sprite = { normal: Tile; closed: Tile; cy: number; depth: Float32Array }
const bases = [orange, ocean, lemon, lilac, vanilla, berry]
const fins = [orange, ocean, orange, lilac, lemon, berry]
function bigFish(kind: number): Sprite {
  const base = bases[kind],
    fin = fins[kind]
  const chunky = kind === 2 || kind === 4
  const t = new Tile(34, 28),
    cy = 14,
    depth = new Float32Array(t.w * t.h)
  const tail = new Tile(t.w, t.h)
  const tailRamp = kind === 1 || kind === 3 ? lemon : kind === 4 ? inkblue : fin
  // Four different fans. The narrow neck is hidden under the trunk.
  if (kind === 1 || kind === 2 || kind === 4) {
    tail.poly([22, 13, 30, 8, 31, 8, 31, 11, 30, 14, 31, 17, 31, 20, 30, 20, 22, 15], tailRamp[1])
    tail.poly([23, 13, 30, 9, 29, 14, 30, 18, 23, 15], tailRamp[2])
    tail.line(25, 12, 30, 9, tailRamp[3])
    tail.line(26, 14, 30, 13, tailRamp[3])
    tail.line(26, 15, 30, 18, tailRamp[0])
  } else {
    tail.poly([20, 13, 27, 9, 30, 9, 31, 10, 32, 12, 32, 16, 31, 18, 30, 19, 27, 19, 20, 15], tailRamp[0])
    tail.poly([21, 13, 27, 9, 30, 9, 31, 10, 31, 16, 29, 18, 27, 18, 21, 15], tailRamp[1])
    tail.poly([22, 13, 28, 9, 30, 10, 30, 14, 28, 16, 22, 15], tailRamp[2])
    tail.line(25, 12, 29, 10, tailRamp[3])
    tail.line(26, 14, 30, 13, tailRamp[3])
    tail.line(27, 16, 29, 17, tailRamp[0])
    tail.line(30, 10, 31, 12, tailRamp[4])
  }
  if (kind === 4) {
    tail.poly([8, 8, 11, 3, 16, 2, 24, 2, 29, 4, 22, 3, 17, 4, 16, 10], vanilla[1])
    tail.path([10, 6, 13, 3, 16, 2, 23, 2, 27, 3], vanilla[4])
    tail.poly([15, 6, 18, 4, 23, 7, 24, 11, 15, 10], lemon[2])
  } else if (kind === 2) {
    tail.poly([8, 6, 13, 3, 18, 2, 20, 2, 23, 5, 23, 11, 17, 10], orange[2])
    tail.path([10, 5, 17, 2, 20, 2, 22, 4], lemon[3])
    tail.line(18, 3, 17, 6, orange[1])
  } else if (kind === 3 || kind === 5) {
    tail.poly([8, 7, 14, 3, 20, 3, 25, 7, 25, 11, 17, 10], fin[1])
    tail.path([10, 6, 15, 3, 20, 3, 23, 5], kind === 3 ? lemon[3] : berry[4])
    tail.line(22, 6, 24, 8, kind === 3 ? lemon[1] : berry[3])
  } else {
    tail.poly([8, 6, 11, 3, 15, 3, 18, 5, 19, 5, 22, 5, 24, 7, 24, 11, 17, 10], fin[1])
    tail.poly([9, 6, 12, 3, 15, 3, 17, 5], fin[2])
    tail.span(11, 15, 3, fin[3])
    tail.span(20, 22, 5, fin[3])
    tail.pixel(14, 4, fin[1])
  }
  tail.poly([10, 19, 12, 25, 15, 25, 17, 22, 21, 23, 24, 20, 23, 17], fin[0])
  tail.poly([11, 20, 12, 24, 15, 24, 17, 21, 21, 22, 23, 20, 22, 18], fin[1])
  tail.span(13, 15, 24, fin[2])
  t.paste(tail.outline(), 0, 0)
  // Each row controls the silhouette and thickness of one horizontal section.
  const body = new Tile(t.w, t.h)
  const radius = [8.65, 8.5, 9.0, 8.9, 9.18, 8.5][kind]
  for (let y = 4; y <= 24; y++) {
    const h = (y - cy) / radius
    if (Math.abs(h) > 1) continue
    const x0 = 12.55 - 11.95 * Math.sqrt(1 - h * h)
    const x1 = 12.55 + 11.54 * Math.sqrt(1 - h * h * 0.98) + Math.max(0, 0.35 - Math.abs(h)) * 3.2
    for (let x = Math.round(x0); x <= Math.round(x1); x++) {
      const section = (x - x0) / (x1 - x0)
      const v = Math.max(0, 1 - ((x - 12) / 12) ** 2 - h * h)
      const q = 0.91 * h + 0.35 * (section - 0.45)
      const glow = (x - x0 < 1.25 && y < 13) || h < -0.79
      const level = q > 0.78 ? 0 : q > 0.47 ? 1 : q < -0.52 ? 3 : 2
      const tone = glow ? Math.min(4, level + 1) : level
      const belly = h > 0.5 + 0.25 * (section - 0.5) + 0.4 * (section - 0.5) ** 2 && x < 19
      let c = base[tone]
      if (belly) c = vanilla[q > 0.83 ? 1 : 2]
      if (kind === 0) {
        const band = Math.abs(x - (13 + 0.13 * (y - 14) + Math.round(Math.cos(y * 0.58) * 0.53)))
        const tip = Math.abs(x - (21.8 + 0.11 * (y - 14)))
        if (band < 2.8 || tip < 2) {
          if (band < 1.65 || tip < 1.08) c = vanilla[tone]
          else c = inkblue[level > 1 ? 1 : 0]
        }
      } else if (kind === 1) {
        if (
          (y <= 12 && x > 6 && x < 24 && y > 6 && x > 10 - Math.round(h * 1.8) && x + y > 19) ||
          (x > 16 && Math.abs((x - 20.5) * 0.56 + (y - 14)) < 1.55)
        )
          c = inkblue[tone > 2 ? 2 : 1]
        if ((x - 16.5) ** 2 / 10 + (y - 10.5) ** 2 / 3.2 < 1) c = ocean[2]
        if (x > 11 && q > 0.28 && q < 0.54) c = ocean[3]
        if (x > 20 && Math.abs(y - 14) < (x - 20) * 0.58) c = lemon[tone]
      } else if (kind === 2) {
        if (q > 0.27 && !belly) c = lemon[Math.max(0, tone - 1)]
        if (q > 0.7 && !belly) c = orange[1]
        if (x > 19 && y < 13 && x % 3 === 0) c = lemon[3]
      } else if (kind === 3) {
        // Small golden curves echo the juvenile angelfish's markings.
        const b = x - Math.round(h * h * 4)
        if (x > 10 && (b === 12 || b === 17 || b === 21)) c = b === 17 ? lemon[3] : lilac[4]
        if (x > 11 && (b === 13 || b === 18 || b === 22)) c = lilac[1]
        if (x < 9 && y > 14 && y < 19) c = lilac[3]
      } else if (kind === 4) {
        const b = x - Math.round(1.65 * h)
        if ((b > 9 && b < 14) || (b > 20 && b < 24)) c = inkblue[tone]
        if (b > 15 && b <= 20) c = lemon[tone]
        if (b === 15) c = vanilla[1]
      } else {
        const b = x - Math.round(h * 2.55)
        if (b === 10 || b === 11 || b === 16 || b === 17 || b === 22) c = vanilla[tone]
        if (b === 12 || b === 18) c = berry[1]
        if ((x - 20) ** 2 + (y - 11) ** 2 < 3) c = inkblue[2]
      }
      body.pixel(x, y, c)
      depth[y * t.w + x] = 0.83 + (chunky ? 6.25 : 5.65) * Math.sqrt(v)
    }
  }
  body.outline(ink)
  t.paste(body, 0, 0)
  t.span(7, 10, 7, kind === 4 ? 0xffffff : base[4])
  t.span(5, 6, 8, 0xfffbe4)
  t.pixel(4, 9, base[4])
  if (kind === 2) {
    t.rect(15, 9, 2, 2, 0xfff8ae)
    t.pixel(17, 8, 0xffffff)
    t.pixel(18, 11, 0xfffaaf)
  }
  // Paddle fins move separately from the tail and hide the gill seam.
  const paddle = kind === 1 ? lemon : kind === 4 ? vanilla : fin
  t.stamp(13, 13, ['...kkkk.', '.kkhhhlk', 'khlmmmlk', 'klmmmmsk', '.klsssk.', '..kkkk..'], {
    k: ink,
    h: paddle[4],
    l: paddle[3],
    m: paddle[2],
    s: paddle[0]
  })
  t.rect(8, 15, 4, 1, kind === 5 ? 0xfb356a : 0xff7584)
  t.span(9, 10, 16, 0xffacaa)
  // The snout's smile is visible even on the smallest of the large swimmers.
  t.stamp(2, 15, ['k..k', '.kk.'], { k: eyes })
  const closed = t.clone()
  t.stamp(5, 9, ['.xxx.', 'xwwxx', 'xwwxx', 'xxxxv', 'xvvvx', '.xxx.'], { x: eyes, w: 0xffffff, v: 0x55387a })
  t.pixel(8, 13, 0xb799f6)
  closed.stamp(5, 11, ['.xxx.', 'x...x'], { x: eyes })
  for (let i = 0; i < depth.length; i++) {
    if (t.color[i] && !depth[i]) depth[i] = 0.55
    const x = i % t.w,
      y = Math.floor(i / t.w)
    if (x >= 14 && x <= 19 && y >= 14 && y <= 17) depth[i] += (x - 13) * 0.23
  }
  return { normal: t, closed, cy, depth }
}

function youngFish(kind: number): Sprite {
  const b = kind === 6 ? berry : mint
  const t = new Tile(17, 12)
  t.stamp(
    1,
    1,
    kind === 6
      ? [
          '.....hhll......',
          '...hhlllll....l',
          '..hwwwlllld..ll',
          '.hllllllmmmlld.',
          'hmmmmmmmsmmml..',
          'lmmmmmmmlldml..',
          '.lppsmmmmmlsdl.',
          '..wwwwwsssd..ll',
          '....sssss.....l',
          '......d........'
        ]
      : [
          '.....hhh.......',
          '...hhhhhl......',
          '..hwwlllmml..lh',
          '.hlllllmmml.llm',
          'hmmmmmmmsmmlml.',
          'lmmmmmmmlldmlm.',
          '.lppsmmmmmlsmmm',
          '..wwwwwwssd..lm',
          '....sssssd.....',
          '......dd.......'
        ],
    { h: b[4], l: b[3], m: b[2], s: b[1], d: b[0], w: 0xfffcdd, p: 0xff8792 }
  )
  t.outline()
  const closed = t.clone()
  t.stamp(3, 4, ['xx', 'xw', 'xx'], { x: eyes, w: 0xffffff })
  closed.span(3, 4, 5, eyes)
  const depth = new Float32Array(t.color.length)
  t.color.forEach((c, i) => {
    if (c)
      depth[i] =
        0.45 +
        1.94 *
          Math.sqrt(Math.max(0, 1 - (((i % t.w) - 6) / 5.4) ** 2 - ((Math.floor(i / t.w) - 5.5) / 4.2) ** 2))
  })
  return { normal: t, closed, cy: 5.75, depth }
}
export const anatomy = [
  ...Array.from({ length: 8 }, (_, k) => (k < 6 ? bigFish(k) : youngFish(k))),
  ...offshoreRamps.map((_, k) => offshore(k + 8)),
  ...pondRamps.map((_, k) => pond(k + 14))
]
const bodyRamps = [...bases, berry, mint, ...offshoreRamps, ...pondRamps]

// Hand-painted ramps for the new colour cards. Only the base pigments
// change. The white bellies, eyes, rosy cheeks and outlines stay intact.
export const palettes = [
  [0x41315a, 0x8465ab, 0xffad6a, 0xffd389, 0xffffff],
  [0xaf3463, 0xee6163, 0xff9377, 0xffbc8e, 0xffe6b7],
  [0x432382, 0x5144c5, 0x5c7cfc, 0x86baff, 0xc3f3ff],
  [0x0d6f86, 0x0dac94, 0x35eab6, 0x7ff7ca, 0xdeffcb],
  [0x75259a, 0x9e50d1, 0xbe80fb, 0xe7bcff, 0xffe6fa],
  [0xe56538, 0xf99723, 0xffd237, 0xffed79, 0xfff6bb],
  [0xb62b6d, 0xed4c86, 0xff86b7, 0xffb3d7, 0xffdfef],
  [0x4865c7, 0x49aff1, 0x63e6ff, 0xa2f3ff, 0xf0ffff]
]
export const glowColors = [0x89869c, 0xf9ff7c, 0xff8aca, 0xffbc30, 0x61ffc7, 0xa394ff, 0xff6e7c]

// The same portrait produces the shop swatch, album card and actual
// voxel mesh. A weak cache lets portraits leave memory with their owner.
const pondBases = pondRamps.map((_, k) => pond(k + 14, true))
const looks = new WeakMap<Genome, Sprite>()
export function personalSprite(kind: number, g: Genome): Sprite {
  const [hue, pattern, tail, glow] = [g.color[0], g.pattern[0], g.tail[0], g.glow[0]]
  const base = pondKind(kind) && tail ? pondBases[kind - 14] : anatomy[kind]
  if (!hue && !pattern && !tail && !glow) return base
  const known = looks.get(g)
  if (known) return known
  const big = !isTiny(kind)
  const ramp = hue ? palettes[hue] : bodyRamps[kind]
  const accent = hue ? [mint, lemon, lilac, lemon, berry, orange, lemon, lilac][hue] : ramp
  const dark = 0x2a174e
  const pale = 0xfffbd6
  const paint = (t: Tile) => {
    if (hue) {
      for (let i = 0; i < t.color.length; i++) {
        const c = t.color[i]
        if (!c) continue
        const x = i % t.w,
          y = Math.floor(i / t.w)
        for (const palette of [...dyes, petal, ...(kind === 4 || kind === 10 ? [vanilla] : [])]) {
          const tone = palette.indexOf(c)
          if (tone < 0) continue
          t.color[i] = (x > (big ? 24 : 11) || y < (big ? 5 : 1) ? accent : ramp)[tone]
          break
        }
      }
    }
    // The tail silhouette is edited on the grid, so each fin has a
    // different cross-section during a turn.
    if (tail) {
      const tip = new Tile(t.w, t.h)
      if (kind === 18) {
        t.rect(25, 0, 9, 28, 0)
        const contour = [
          [],
          [23, 12, 27, 9, 30, 8, 32, 9, 32, 14, 30, 17, 27, 18, 23, 17],
          [23, 12, 28, 9, 29, 6, 32, 4, 32, 8, 29, 13, 32, 17, 32, 19, 29, 19, 26, 17, 23, 17],
          [23, 12, 27, 10, 32, 7, 32, 9, 29, 14, 32, 16, 32, 18, 28, 18, 23, 17]
        ][tail]
        tip.poly(contour, accent[1])
        tip.path(contour, accent[0])
        tip.path([23, 13, 26, 12, 29, 11, 31, tail === 2 ? 6 : 9], accent[4])
        tip.path([23, 15, 27, 15, 29, 14], accent[3])
      } else if (big) {
        if (pondKind(kind)) t.rect(25, 0, 9, 28, 0)
        else t.rect(25, 5, 9, 19, 0)
        if (kind === 10) {
          t.pixel(32, 4, 0)
          t.pixel(32, 24, 0)
        }
        const edges = [
          [],
          [24, 13, 28, 8, 31, 7, 32, 9, 32, 19, 31, 21, 28, 20, 24, 16],
          [24, 12, 27, 9, 29, 6, 32, 5, 32, 8, 29, 13, 29, 15, 32, 20, 32, 23, 29, 22, 27, 19, 24, 16],
          [24, 13, 31, 8, 32, 8, 29, 14, 32, 20, 31, 20, 24, 16]
        ][tail]
        tip.poly(edges, accent[2])
        tip.path(edges, accent[0])
        tip.line(25, 13, 30, tail === 1 ? 9 : tail === 2 ? 7 : 10, accent[4])
        tip.line(25, 15, 30, tail === 1 ? 19 : tail === 2 ? 21 : 18, accent[1])
        if (tail === 1) {
          tip.line(27, 13, 31, 12, accent[3])
          tip.line(27, 15, 31, 16, accent[1])
          tip.line(31, 8, 31, 11, accent[4])
        }
        if (tail === 2) tip.pixel(31, 6, pale)
      } else {
        t.rect(12, 0, 5, 12, 0)
        tip.stamp(
          11,
          1,
          tail === 1
            ? ['...h.', '..hh.', '.hhm.', 'hmmm.', 'mmmm.', 'lmmm.', '.llm.', '..ll.', '...l.']
            : tail === 2
              ? ['...h.', '..hh.', '.hh..', 'hm...', 'mm...', 'lm...', '.ll..', '..ll.', '...l.']
              : ['.....', '...h.', '..hh.', '.hm..', 'ml...', '.lm..', '..ll.', '...l.', '.....'],
          { h: accent[4], m: accent[2], l: accent[0] }
        )
      }
      t.paste(tip.outline(), 0, 0)
    }
    const x = big ? 13 : 7,
      y = big ? 8 : 3
    if (kind === 18) {
      const mark =
        pattern === 1
          ? ['l....l.', 's..l.s.', '...s...', '.l..l..', '.s..s..']
          : pattern === 2
            ? ['.hh.hh.', 'hrrhrrh', 'hwhrrrh', '.hrrrh.', '..hrh..', '...h...']
            : pattern === 3
              ? ['...h..', '..hyh.', '.hwywh', '..hyh.', '...h..']
              : pattern === 4
                ? ['.h.h.h.', 'h.h.h..', 'h.h.h..', '.h.h.h.']
                : null
      if (mark)
        t.stamp(18, 11, mark, { l: pale, s: ramp[0], h: 0xfffee3, r: 0xff3265, w: 0xffffff, y: 0xffcc31 })
    } else if (pattern === 1) {
      for (const [dx, dy] of big
        ? [
            [0, 1],
            [3, 3],
            [6, 1],
            [9, 5],
            [1, 11],
            [8, 10]
          ]
        : [
            [0, 2],
            [2, 0],
            [3, 3]
          ]) {
        t.rect(x + dx, y + dy, big ? 2 : 1, big ? 2 : 1, ramp[0])
        t.pixel(x + dx, y + dy, pale)
      }
    } else if (pattern === 2) {
      t.stamp(
        x,
        y,
        big ? ['.hh.hh.', 'hwwhwrh', 'hrrrrrh', '.hrrrh.', '..hrh..', '...s...'] : ['r.r', 'rrr', '.s.'],
        { h: 0xfffee3, r: 0xff3265, w: 0xffffff, s: 0xc52864 }
      )
    } else if (pattern === 3) {
      t.stamp(
        x,
        y - 1,
        big ? ['...w...', '..wyw..', '..wyw..', 'wwyyyww', '..wyw..', '...w...'] : ['.w.', 'wyw', '.w.'],
        { w: 0xffffff, y: 0xffcc31 }
      )
      if (big) t.stamp(20, 11, ['.y.', 'ywy', '.y.'], { y: 0xffd730, w: pale })
    } else if (pattern === 4) {
      if (big) {
        for (const dx of [0, 4, 8]) t.path([x + dx, y - 1, x + dx - 1, y + 2, x + dx, y + 4], pale)
      } else for (const dx of [0, 2]) t.line(x + dx, y, x + dx, y + 3, pale)
    }
    if (glow) {
      const c = glowColors[glow]
      if (big) {
        t.stamp(kind === 18 ? 16 : 19, kind === 18 ? 5 : 6, ['..s..', '.shs.', 'shwhs', '.shs.', '..s..'], {
          s: dark,
          h: c,
          w: 0xffffff
        })
        t.span(7, 9, 16, c)
      } else t.span(9, 10, 5, c)
    }
    return t
  }
  const normal = paint(base.normal.clone()),
    closed = paint(base.closed.clone()),
    depth = base.depth.slice()
  for (let i = 0; i < depth.length; i++) depth[i] = normal.color[i] ? depth[i] || 0.55 : 0
  const result = { normal, closed, depth, cy: base.cy }
  looks.set(g, result)
  return result
}
