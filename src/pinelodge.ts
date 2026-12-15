import { Tile, tint, ink, snow } from './pixels.ts'
import { clamp, random } from './math.ts'
import { halo, type Vista } from './panorama.ts'
const { sin, cos, round, floor, abs, min, max } = Math
const warm = 0xffd266,
  lit = 0xffefab,
  pumpkin = 0xff921e

// Thin vertical rays inside two curtains of light. The lower envelope
// moves more quickly than the tips and disappears in cloud cover.
export function northernLights(b: Tile, v: Vista) {
  const { line, night, cloud, at, width: w } = v
  const glow = night * (1 - cloud * 0.91)
  if (glow < 0.04) return
  const a = at * 0.094
  for (let x = 0; x < w; x++) {
    const u = x / w
    for (let layer = 0; layer < 2; layer++) {
      const y0 = round(
        line *
          (0.2 +
            0.15 * layer +
            0.165 * cos(u * 9 + a * 0.88 + layer) +
            0.094 * sin(u * 26 - a * 0.95 + layer * 4))
      )
      const flux = clamp(
        0.81 + 0.19 * cos(22 * u - a) + 0.068 * cos(x * 1.64) + 0.094 * sin(x * 0.56 + a * 1.52)
      )
      const br = glow * flux * (layer ? 0.81 : 0.55)
      const rise = round(9 + flux * 29 + 7 * sin(x * 0.24 + a * 2))
      const hue = tint(layer ? 0x5ff8bc : 0x7d6ded, layer ? 0x29dbe2 : 0xff8edb, 0.5 + 0.46 * sin(u * 23 + a))
      for (let h = -4; h < rise; h++) {
        const y = y0 - h
        if (y < 0) break
        const c = b.get(x, y)
        if (!c) continue
        const k = (h < 0 ? 1 + h / 4 : (1 - h / rise) ** 2) * br
        b.pixel(x, y, tint(c, h < 0 ? hue : tint(hue, 0xa376ff, h / rise), k))
      }
    }
  }
}
const pineColors = [
  [0x14435e, 0x0b725d, 0x1b996b, 0xa6df69],
  [0x154465, 0x0d6261, 0x128576, 0x6bbe66],
  [0x6d364e, 0xa04343, 0xe56b32, 0xffb347],
  [0x20446f, 0x3865a0, 0x97c8e0, 0xf0ffff]
]
function colors(v: Vista) {
  const { season: k, shade: d } = v
  return {
    fir: pineColors[k].map((c, i) => tint(c, 0x1b254d, d * (1 - 0.065 * i))),
    soil: tint([0x699b50, 0x26704f, 0xb75536, 0x7fb2db][k], 0x252a65, d),
    grass: tint([0xa9d944, 0x74d266, 0xf69a36, 0xcae5fe][k], 0x344589, d),
    lime: tint([0xe1f772, 0xb7ef72, 0xffde5d, 0xf8fff7][k], 0x5772bc, d),
    frost: tint(0xeaf8ff, 0x91afff, d),
    sky: tint(0x99b3dc, 0x514d99, d),
    bark: tint(0x623040, 0x301f50, d),
    plank: tint(0xad5341, 0x79415e, d),
    wood: tint(0xf8994c, 0xc46350, d),
    roof: tint(0xdc3640, 0x962848, d),
    stone: tint(0x725d77, 0x38305d, d),
    brick: tint(0xb88b93, 0x594481, d),
    blue: tint(0x39779e, 0x27346b, d),
    train: tint(0xe92f39, 0xc82650, d * 0.63),
    tender: tint(0x16827f, 0x24336d, d),
    trim: tint(0xe2913e, 0xf58130, d),
    head: tint(0xfffcd2, 0xffdf64, d)
  }
}
type Alpine = ReturnType<typeof colors>
function ridge(b: Tile, v: Vista, p: Alpine) {
  const { width: w, edge, line, shade } = v
  const n = max(3, round(w / 102))
  const unit = w / n
  const face = tint(0x657eba, 0x362b70, shade)
  const sun = tint(0xa8c8e4, 0x65609c, shade)
  const mist = tint(0x95c2dc, 0x515092, shade)
  const r = random(8034)
  for (let i = -1; i < n + 1; i++) {
    const cx = round(unit * (i + 0.47) + r() * 16)
    const h = line * (0.36 + 0.46 * sin(((cx - edge) / w) * 5) ** 2)
    for (let j = -unit; j <= unit; j++) {
      const x = round(cx + j)
      if (x < 0 || x >= w) continue
      const slope = h * (1 - abs(j / unit) * 0.96) + 1.75 * sin(j * 0.28) + 0.94 * sin(j * 0.85)
      if (slope < 1) continue
      const top = round(line - slope)
      const rim = round(top + max(0, h * 0.29 - abs(j) * 0.45 + 3 * sin(0.37 * j) + 3 * sin(0.78 * j)))
      const lit = j < sin(j * 0.35) * 1.55
      for (let y = top; y < line; y++) {
        const q = (y - top) / slope
        const d = sin(x * 0.73 - y * 0.42) + 0.4 * sin(x * 0.9 + y * 0.29)
        const c = y <= rim ? (lit ? p.frost : p.sky) : lit ? sun : face
        const m = d < -0.58 && y > rim ? tint(c, face, 0.54) : c
        b.pixel(x, y, tint(m, mist, q * q * 0.8))
      }
    }
  }
  const k = tint(p.fir[1], mist, 0.48)
  for (let x = 0; x < w; x++) {
    const y = round(line * (0.78 + 0.067 * sin(0.065 * x) + 0.12 * cos(x * 0.028))) + floor(r() * 4)
    b.rect(x, y, 1, line - y + 3, k)
    if (r() > 0.73) b.line(x, y, x, y - 3, k)
  }
}
function pine(b: Tile, x: number, y: number, h: number, p: Alpine) {
  const [ink, deep, c, cap] = p.fir
  const w = round(h * 0.2)
  b.rect(x - 1, y - h * 0.85, 3, h * 0.85, p.bark)
  for (let j = 0; j < 4; j++) {
    const ww = round(w * (1 - j * 0.14)),
      base = round(y - h * (0.1 + 0.19 * j)),
      tip = round(y - h * (0.57 + j * 0.15))
    for (let i = -ww; i <= ww; i++) {
      const branch = round(base - abs(i) * 0.16 + 1.44 * sin(i * 0.87 + j))
      const high = round(tip + ((base - tip - 3) * abs(i)) / ww)
      const xx = x + i
      b.rect(xx, high, 1, branch - high + 2, ink)
      b.rect(xx, high, 1, branch - high, i < 1 ? c : deep)
      b.rect(xx, high, 1, min(5, h * 0.099 + 1.8 * cos(i * 0.65)), i < 1 ? cap : c)
      if (i < 0 && i % 3 === 0) b.pixel(xx, branch - 1, cap)
    }
  }
}
function chimney(b: Tile, x: number, y: number, time: number, p: Alpine) {
  for (let i = 0; i < 6; i++) {
    const a = (i / 6 + time * 0.26) % 1
    const r = 1 + round(3.5 * a)
    const xx = round(x + sin(a * 4 + time) * 2 + a * 9),
      yy = round(y - a * 27)
    const cc = b.get(xx, yy)
    b.oval(xx, yy, r + 1, r, cc ? tint(cc, p.frost, 0.94 * (1 - a)) : p.sky)
  }
}
function chalet(b: Tile, x: number, y: number, p: Alpine, v: Vista) {
  b.rect(x - 17, y - 20, 35, 22, p.bark)
  for (let i = 0; i < 5; i++) {
    b.rect(x - 16, y - 18 + i * 4, 33, 3, p.plank)
    b.span(x - 15, x + 14, y - 18 + i * 4, p.wood)
  }
  b.rect(x + 5, y - 13, 8, 14, p.bark)
  b.rect(x + 6, y - 12, 6, 12, p.wood)
  b.rect(x + 7, y - 11, 4, 5, warm)
  b.pixel(x + 10, y - 4, lit)
  b.rect(x - 14, y - 14, 16, 11, p.bark)
  b.rect(x - 13, y - 13, 14, 8, lit)
  b.rect(x - 13, y - 8, 14, 3, warm)
  b.rect(x - 7, y - 13, 2, 8, p.plank)
  b.span(x - 14, x, y - 10, p.plank)
  b.rect(x - 15, y - 4, 17, 2, p.fir[1])
  for (let i = 0; i < 5; i++) b.pixel(x - 14 + i * 3, y - 5, p.train)
  halo(b, x - 6, y - 11, 16, pumpkin, v.night * 0.52)
  b.rect(x + 8, y - 37, 7, 20, p.bark)
  b.rect(x + 9, y - 36, 4, 16, p.plank)
  b.rect(x + 7, y - 37, 9, 2, p.stone)
  chimney(b, x + 11, y - 38, v.at, p)
  b.poly([x - 18, y - 18, x, y - 38, x + 18, y - 18], p.bark)
  b.poly([x - 15, y - 20, x, y - 34, x + 15, y - 20], p.wood)
  for (const dir of [-1, 1]) {
    for (let j = 0; j < 22; j++) {
      const xx = x + dir * j,
        u = y - 39 + round(j * 0.91)
      b.rect(xx, u, 1, 6, ink)
      b.rect(xx, u, 1, 4, p.roof)
      b.rect(xx, u, 1, 1 + Number(j % 3 === 1), v.season === 3 ? p.frost : p.wood)
      if (j % 4 === 2) b.pixel(xx, u + 5, j % 3 === 0 ? warm : snow)
    }
  }
  b.oval(x, y - 25, 4, 4, p.bark)
  b.oval(x, y - 25, 3, 3, warm)
  b.line(x, y - 28, x, y - 22, p.plank)
  b.span(x - 3, x + 3, y - 25, p.plank)
  halo(b, x, y - 25, 9, pumpkin, v.night * 0.41)
}

function viaduct(b: Tile, v: Vista, p: Alpine, deck: number) {
  const { width: w, bottom } = v
  for (let x = 0; x < w; x++) {
    const u = (x % 32) - 16
    const h = abs(u) >= 14 ? bottom - deck : 27 - round(Math.sqrt(1 - (u / 14) ** 2) * 18)
    b.rect(x, deck, 1, h + 3, p.bark)
    b.rect(x, deck, 1, h, p.stone)
    for (let j = 5; j < h; j += 4) {
      b.rect(x, deck + j, 1, min(h - j, 3), (u + (3 * j) / 4) % 7 === 0 ? p.stone : p.brick)
    }
    if (x % 4) b.rect(x, deck + h - 2, 1, 2, p.brick)
    if (x % 12 === 0) b.rect(x, deck - 5, 1, 6, ink)
  }
  b.span(0, w, deck - 5, p.bark)
  b.rect(0, deck, w, 2, ink)
  b.rect(0, deck + 2, w, 2, p.brick)
  b.span(0, w, deck + 2, p.wood)
}
function express(t: Tile, v: Vista, p: Alpine, deck: number) {
  const { width: w, at } = v
  const interval = w + 273
  const offset = at * 24 + round(w * 0.19)
  const left = floor(offset / interval) % 2 === 1
  const head = round(offset % interval) - 22
  if (head > w + 136) return
  const x = (a: number) => (left ? w - head + a : head - a)
  const y = deck - 1
  const bar = (a: number, d: number, y0: number, h: number, c: number) =>
    t.rect(min(x(a), x(a + d - 1)), y + y0, d, h, c)
  for (let i = 0; i < 4; i++) {
    const a = 4 + 30 * i
    const color = i % 2 ? p.tender : p.train
    bar(a - 2, 32, -4, 2, p.bark)
    bar(a, 28, -15, 12, ink)
    bar(a + 1, 26, -15, 11, color)
    bar(a - 1, 30, -16, 2, p.blue)
    bar(a + 1, 26, -17, 1, p.frost)
    bar(a + 1, 26, -7, 1, p.head)
    for (let j = 0; j < 4; j++) {
      const n = a + 2 + 6 * j
      bar(n, 5, -13, 5, p.bark)
      bar(n + 1, 4, -13, 4, v.night > 0.28 ? p.head : (j + i) % 3 ? p.frost : 0xa2d7e7)
      if ((j + i) % 3 === 1) t.pixel(x(n + 3), y - 10, p.plank)
    }
    for (const u of [a + 6, a + 21]) {
      t.oval(x(u), y - 2, 2.9, 2, ink)
      t.span(x(u) - 1, x(u) + 1, y - 2, p.brick)
    }
  }
  bar(0, 6, -5, 3, p.train)
  bar(1, 5, -10, 6, p.roof)
  bar(3, 4, -14, 5, p.frost)
  bar(1, 2, -8, 2, p.head)
  bar(13, 7, -19, 2, p.bark)
  t.path([x(16), y - 19, x(20), y - 23, x(16), y - 26], ink)
  t.span(x(16) - 3, x(16) + 4, y - 26, ink)
  halo(t, x(2), y - 7, 9, 0xffda62, 0.29 + 0.5 * v.night)
}
export function lodgeView(t: Tile, v: Vista) {
  const p = colors(v)
  const { width: w, line, bottom, slim, edge } = v
  const r = random(5593)
  const deck = slim ? line + 1 : line + round(clamp((bottom - line) * 0.34, 18, 39))
  const x = round(clamp(edge * 0.54, 29, 137))
  ridge(t, v, p)
  t.rect(0, line, w, bottom - line, p.grass)
  for (let i = 0; i < w / 8; i++) {
    const u = round(i * 8)
    const y = round(line + 2 + sin(i * 0.65) * 1.7 + r() * 3)
    const tall = round(13 + r() * 14)
    if (!slim || tall < 19) pine(t, u, y, tall, p)
  }
  if (!slim) {
    t.oval(x, line + 14, 38, 12, p.soil)
    t.oval(x, line + 8, 37, 7, p.lime)
    for (let i = 0; i < 5; i++) pine(t, x - 16 + i * 12, line + 14, round(r() * 19) + 24, p)
    chalet(t, x, line + 10, p, v)
    const right = round(w - 1.05 * x)
    for (let i = 0; i < 7; i++) {
      const u = right - 33 + i * 12,
        y = line + 10 + round(r() * 8)
      const tall = round(r() * 31 + 34)
      pine(t, u, y, tall, p)
    }
    for (let j = 0; j < 4; j++) {
      const y = deck + 12 + j * 21
      const ground = tint(p.soil, p.lime, j * 0.21)
      for (let u = 0; u < w; u++) {
        const yy = round(y + 5 * sin(u * 0.031 + j * 1.2) + 5 * cos(u * 0.011 + j))
        t.rect(u, yy, 1, bottom - yy, ground)
        t.rect(u, yy, 1, 2, p.lime)
      }
    }
  }
  t.span(0, w, deck - 26, ink)
  for (let j = 0; j < w; j += 77) {
    const x = j + 12
    t.rect(x, deck - 32, 3, 34, p.stone)
    t.rect(x + 1, deck - 31, 1, 32, p.brick)
    t.rect(x - 5, deck - 30, 13, 2, p.stone)
    t.line(x - 4, deck - 29, x - 4, deck - 26, p.stone)
    t.pixel(x - 5, deck - 30, p.head)
  }
  viaduct(t, v, p, deck)
  express(t, v, p, deck)
  const ground = slim ? deck + 57 : bottom - 6
  for (let i = 0; i < round(w / 24); i++) {
    const xx = i * 24 + round(9 * r()),
      yy = ground + round(7 * r())
    if (!slim && xx > edge && xx < w - edge) continue
    const h = round(17 + r() * 39)
    pine(t, xx, yy, h, p)
  }
  if (slim) {
    for (let j = ground; j < bottom + 12; j += 45) {
      for (let i = 0; i < 7; i++) {
        const x = round(r() * edge)
        pine(t, i % 2 ? w - x : x, j, round(36 + 22 * r()), p)
      }
    }
  }
}
