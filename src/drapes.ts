import { Tile, ink, snow } from './pixels.ts'
import { clamp, random } from './math.ts'
import type { Life, Seat } from './sunroom.ts'
const { sin, cos, round, floor } = Math

// Changing the finish leaves the furnishings, cat and aquarium palette
// intact. Rows correspond to window timbers and desktop planks.
const planks = [
  [
    0x41204b, 0x8a4355, 0xad5150, 0xda7b56, 0xffe1a2, 0xf9bc73, 0xf6a467, 0xd57959, 0x994856, 0xf4a264,
    0xc56c56, 0xe48755, 0xf19c60, 0xaa5353
  ],
  [
    0x421e42, 0x822536, 0xb73338, 0xd4583f, 0xffdb76, 0xff9053, 0xe86538, 0x9c4443, 0x5d2336, 0xd47a4f,
    0x8b303b, 0xbd5746, 0xd16b47, 0x78283a
  ],
  [
    0x292342, 0x523542, 0x74424a, 0xa06354, 0xffc98d, 0xea945a, 0xcf7d47, 0x9b5942, 0x5c3242, 0xc87f4d,
    0x834243, 0xb26948, 0xc87c4a, 0x683646
  ],
  [
    0x362359, 0x654990, 0x945caa, 0xc387c8, 0xffe0dc, 0xffaece, 0xe398c4, 0xce90bd, 0x835692, 0xffc7de,
    0xb07dac, 0xe0adce, 0xf0b4d0, 0x875686
  ]
]
const finishes = planks.map((row) => new Map(planks[0].map((color, i) => [color, row[i]])))
export const finish = (room: number, c: number) => finishes[room]?.get(c) ?? c
export const drapes = [
  [0xb2475c, 0xe96267, 0xf97970, 0xff9580, 0xffb081, 0xffe1a2],
  [0x2b516e, 0x237679, 0x34aea3, 0x61c4a1, 0x88ecb5, 0xe2ffd8],
  [0x213965, 0x325691, 0x4482b7, 0x64a1cd, 0x8acde1, 0xf0e9dd],
  [0x5b3687, 0x8042aa, 0xad5eca, 0xc878d3, 0xec9fef, 0xffddfa]
]
export const fairyColors = [
  [0xff6875, 0xf9b64b, 0x78ecb2, 0x60c9df],
  [0xff5652, 0xffcf57, 0xff8f8a, 0xffc060],
  [0xffde74, 0xc4ffff, 0xff9c45, 0x75ffbf],
  [0xff8ec7, 0x67f5fc, 0xff89e5, 0xffd353]
]
function wisteria(t: Tile, x: number, y: number, h: number, sign: number, time: number) {
  const r = random(x + 31)
  for (let j = 0; j < 5; j++) {
    const height = round((r() * 0.6 + 0.4) * h),
      base = x + sign * (j - 2) * 6
    for (let i = 0; i < height; i += 2) {
      const xx = base + round(sin(i * 0.29 + j) * 1.6 + sin(time * 0.75 + j) * i * 0.045)
      const w = (1 - i / height) * 3.2
      const pal = j % 2 ? [0x63429a, 0xad6ae1, 0xffbafa] : [0x65309b, 0x9266e8, 0xe6adfb]
      t.oval(xx, y + i, w + 1, 2, pal[0])
      t.span(xx - w, xx + w, y + i - 1, pal[1])
      t.pixel(xx - w + 1, y + i - 1, pal[2])
    }
    for (let i = 0; i < 4; i++) {
      const u = base + round(r() * 8 - 5),
        v = y + 3 + round(r() * 7)
      t.line(base, y, u, v, 0x1b604c, 2)
      t.line(base, y, u - 1, v, 0x48bd5b, 1)
      t.pixel(u - 2, v, 0xc2ec71)
    }
  }
}
export function paperLights(t: Tile, s: Seat, m: Life) {
  const { width: w, water: q } = s
  const gap = 28,
    count = Math.max(4, round(w / gap))
  const colors = fairyColors[1]
  t.rect(0, 0, w, 4, ink)
  t.span(0, w, 1, 0xd94639)
  t.span(0, w, 2, 0xff9b60)
  for (let i = 0; i < count; i++) {
    const x = round(((i + 0.5) * w) / count)
    const len = round(clamp(q.y * 0.42, 11, 25))
    const y = round(len * (i % 2 ? 0.93 : 0.65))
    const c = colors[i % 4]
    t.line(x, 3, x, y, ink)
    t.rect(x - 3, y - 5, 7, 11, ink)
    t.oval(x, y, 5.65, 5.35, ink)
    t.oval(x, y, 4.65, 4.95, 0xe9494b)
    t.oval(x - 1, y, 3.5, 4.8, c)
    t.rect(x - 2, y - 3, 3, 7, 0xffdf94)
    t.span(x - 3, x + 3, y - 3, c)
    t.span(x - 4, x + 4, y, c)
    t.span(x - 3, x + 3, y + 3, c)
    t.pixel(x - 2, y - 2, snow)
    t.rect(x - 2, y + 5, 5, 2, 0x582844)
    const u = x + round(sin(m.time * 1.22 + i) * 1.42)
    t.line(x, y + 7, u, y + 11, 0xf26251)
    t.oval(u, y + 9, 1.1, 1.38, 0xffc958)
  }
  const a = round(clamp(q.x + 4, 25, 111))
  for (const d of [1, -1]) {
    const x = d === 1 ? a : w - a
    wisteria(t, x, 0, round(Math.min(q.y - 5, 39)), d, m.time)
  }
}
export function trailLights(t: Tile, s: Seat, m: Life) {
  const { width: w, water: q } = s
  const n = round(w / 33)
  const hue = [0x164260, 0x127264, 0x2b9878, 0x97d98c]
  const r = random(44178)
  const peak = Math.min(15, q.y * 0.33)
  for (let x = 0; x < w + 4; x++) {
    const y = round(peak * sin((((x * n) / w) % 2) * Math.PI * 0.5))
    for (const side of [1, -1]) {
      const j = round(r() * 5) + 4
      t.line(x, y, x - 3, y + j * side, hue[floor(r() * 3)])
      if (r() < 0.32) t.line(x - 3, y + j * side, x - 1, y + (j - 3) * side, hue[3])
    }
    if (x % 7 === 0) {
      t.oval(x, y, 2, 2, 0xc83d4f)
      t.pixel(x - 1, y - 1, 0xffc679)
    }
    if (x % 10 === 2) {
      const l = round(y + (q.y < 40 ? 3 : 8))
      t.line(x, y, x, l, 0x8a565a)
      t.oval(x, l, 2, 2, 0xf6833a)
      t.oval(x, l, 1, 1, snow)
    }
  }
  for (let j = 0; j < n / 2; j++) {
    const x = round((w * (j * 2 + 1)) / n)
    const off = round(cos(m.time + j))
    t.line(x, peak, x + off, peak + 9, ink)
    for (const d of [-1, 1]) {
      t.oval(x + d * 3, peak + 1, 4, 3, 0xce2d57)
      t.oval(x + d * 3, peak, 3, 2, 0xf53b4a)
    }
    t.oval(x, peak, 2, 2, 0xffb548)
    if (q.y > 43) {
      t.oval(x + off, peak + 9, 4, 5, 0xb96632)
      t.oval(x + off - 1, peak + 9, 3, 4, 0xffc449)
      t.oval(x + off - 2, peak + 8, 1.2, 2, snow)
    }
  }
}
