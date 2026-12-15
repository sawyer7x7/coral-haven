import { Tile, ink, snow, tint } from './pixels.ts'
import { random } from './math.ts'
import { island } from './isles.ts'
import { mascot } from './art.ts'
import type { Tank } from './tank.ts'

const { floor, round, sin, cos } = Math
export const pierW = 352,
  pierH = 94
const white = 0xfffeee,
  gold = 0xffec63,
  apricot = 0xffac42,
  red = 0xfa526c,
  navy = 0x314581,
  blue = 0x318ced
const bark = 0x753950,
  toast = 0xb95e4d,
  peach = 0xfbb26b,
  candy = 0xff8a96,
  teal = 0x25dca2
const colors = [
  [0x376fe4, 0x44b9ff, 0x9ef5ff, 0xfff9c4, 0x32dae4, 0x1f93d1, 0xfffdec, 0xa1ebff],
  [0x7653c8, 0xf677a9, 0xffb572, 0xfff19b, 0xe78db0, 0x5157b7, 0xffe4a7, 0xfa8b92],
  [0x171752, 0x303b98, 0x735cbe, 0xff99a4, 0x584fbe, 0x162469, 0x8473cd, 0x524caa]
]
const horizon = 45
function marina(key: number) {
  const [top, sky, sun, light, sea, deep, foam, shade] = colors[key]
  const t = new Tile(pierW, pierH)
  for (let j = 0; j < t.h; j++) {
    const k = j / 15
    const c =
      j >= horizon
        ? tint(sea, deep, (floor((j - horizon) / 3) * 3) / 50)
        : k < 1
          ? tint(top, sky, k)
          : k < 2
            ? tint(sky, sun, k - 1)
            : tint(sun, light, k - 2)
    t.span(0, t.w, j, c)
  }
  const r = random(8816)
  if (key === 2) {
    for (let i = 0; i < 92; i++) t.pixel(t.w * r(), r() * 37, r() > 0.5 ? 0x969df1 : 0xffd398)
    t.oval(71, 17, 10, 10, 0xc394fa)
    t.oval(71, 17, 9, 9, 0xffebb4)
    t.oval(70, 16, 8, 8, snow)
    t.oval(67, 13, 8, 8, 0x394196)
  } else {
    t.oval(68, 23, 13, 13, key === 0 ? 0x93f5ff : 0xffc992)
    t.oval(68, 23, 11, 11, gold)
    t.oval(68, 23, 10, 10, white)
  }
  for (let i = 0; i < 18; i++) {
    const x = i * 23 - 18,
      y = 22 + r() * 19,
      w = 11 + r() * 15
    for (let j = 0; j < 3; j++) {
      const xx = x + j * w * 0.4,
        a = 5 + r() * 6,
        b = 2 + r() * (j === 1 ? 8 : 4)
      t.oval(xx, y, a, b, foam)
      t.oval(xx + 2, y + 2, a, b, shade)
    }
    t.span(x - 9, x + w + 7, y + 1, foam)
    t.rect(x - 11, y + 4, w + 25, 4, t.get(1, round(y + 8)))
  }
  const sand = tint(sky, sea, 0.66)
  for (let i = 0; i < t.w; i++) {
    const height = Math.max(0, round(3 + sin(i * 0.153) + cos(i * 0.26) * 1.25 + 2 * sin(i * 0.079)))
    t.rect(i, horizon - height, 1, height, sand)
  }
  t.span(0, t.w, horizon, foam)
  t.span(0, t.w, horizon + 1, shade)
  return t
}
function captain(wink: boolean) {
  const m = mascot(wink)
  const cap = new Tile(28, 32)
  cap.paste(m, 1, 7)
  // Bubble-free edge where the hat rests. The two bubbles bob beside the cap.
  cap.rect(19, 7, 7, 4, 0)
  cap.rect(20, 11, 6, 3, 0)
  cap.rect(21, 14, 4, 2, 0)
  cap.path([18, 10, 18, 11, 19, 11, 19, 12, 20, 12, 20, 14, 21, 14, 21, 15], ink)
  cap.rect(19, 13, 1, 2, 0xff6994)
  cap.pixel(20, 15, 0xff6994)
  cap.stamp(
    3,
    0,
    [
      '.....xxxxxxxxx....',
      '..xxxwwwwwwwwwxx..',
      '.xwwwhhhhyhhhwwwx.',
      'xwhhhhhhyoyhhhhhbx',
      'xhhhhhyhhoyhhbybbx',
      '.xbbbbyyyoyyybbbx.',
      '..xxxxxxxxxxxxxx..',
      '..xuuuscsoossuux..',
      '..xuscsooyyoosux..',
      '...xxxxxxxxxxxx...',
      '..xwwwwwwwwbbx....',
      '.xbbbbbbbbbxx.....',
      '..xxxxxxxxx.......'
    ],
    { x: ink, w: white, h: 0xe6f9ff, b: 0x89cffb, s: blue, u: navy, o: apricot, y: gold, c: 0x48dfff }
  )
  return cap
}
const octos = [captain(false), captain(true)]
function bulb(t: Tile, x: number, y: number, c: number) {
  t.oval(x, y + 1, 2.6, 3.1, bark)
  t.oval(x, y + 1, 1.9, 2.25, c)
  t.pixel(x - 1, y, white)
  t.pixel(x, y + 1, white)
}
function post(t: Tile, x: number, y: number) {
  t.rect(x - 6, y, 13, 31, ink)
  t.rect(x - 5, y, 11, 30, bark)
  t.rect(x - 5, y, 8, 30, toast)
  t.rect(x - 4, y, 2, 30, peach)
  t.oval(x, y, 6, 3, ink)
  t.oval(x, y, 5, 2, peach)
  t.span(x - 2, x + 2, y, toast)
  t.span(x - 3, x + 2, y - 1, snow)
  for (const q of [6, 10]) {
    t.line(x - 6, y + q, x + 6, y + q + 2, bark, 2)
    t.line(x - 6, y + q, x + 6, y + q + 2, 0xffdc81, 1)
    t.line(x - 6, y + q + 1, x + 6, y + q + 3, 0xdc8346)
  }
}
function pier(t: Tile, key: number, time: number) {
  for (let j = 0; j < 4; j++) {
    const y = 72 + j * 7
    const x = round(sin(j * 21) * 36)
    t.rect(0, y, t.w, 7, bark)
    t.rect(0, y + 1, t.w, 5, j % 2 === 0 ? 0xda7c53 : 0xed935d)
    t.span(0, t.w, y + 1, 0xffce81)
    for (let i = x - 85; i < t.w; i += 85) {
      t.rect(i, y, 1, 7, bark)
      t.rect(i + 1, y + 1, 1, 5, toast)
      for (const dx of [5, 80]) t.span(i + dx, i + dx + 1, y + 3, bark)
      t.span(i + 21, i + 36, y + 4, peach)
      t.span(i + 29, i + 39, y + 3, toast)
      t.span(i + 47, i + 69, y + 2, toast)
    }
  }
  for (const x of [6, 118, 231, 345]) {
    post(t, x, 60)
    if (x < 300) {
      for (const [c, d, r] of [
        [ink, 1, 2],
        [toast, 1, 1],
        [0xffe6a7, 0, 1]
      ]) {
        for (let k = 10; k <= 102; k += 4) {
          const y = (i: number) => 64 + sin((i * Math.PI) / 112) * 8 + d
          t.line(x + k, y(k), x + k + 4, y(k + 4), c, r)
        }
      }
    }
  }
  const cy = 13 + round(1.3 * sin(time * 2))
  t.oval(38, 78, 29, 4, bark)
  const m = octos[time % 4.4 > 4.12 || time % 11.4 > 10.45 ? 1 : 0]
  for (let y = 0; y < m.h; y++)
    for (let x = 0; x < m.w; x++) {
      const c = m.get(x, y)
      if (c) t.rect(11 + x * 2, cy + y * 2, 2, 2, c)
    }
  for (let i = 0; i < 3; i++) {
    const y = 40 - ((time * 7 + i * 8) % 24)
    const x = 63 + 3 * sin(time * 2 + i * 4)
    const r = 1 + (y < 26 ? 0 : i % 2)
    t.oval(x, y, r + 0.4, r + 0.4, navy)
    t.oval(x, y, r, r, 0x69eaff)
    t.pixel(x - r + 1, y - 1, white)
  }
  // Bunting and lanterns span the pier.
  for (let i = 0; i < 352; i++) {
    const y = 6 * sin((Math.PI * i) / 88) - 1
    t.pixel(i, y, ink)
    t.pixel(i, y + 1, bark)
    if (i % 11 !== 6) continue
    const c = [red, gold, teal, candy, 0x7fadef][floor(i / 11) % 5]
    if (key === 2) bulb(t, i, y + 3 + sin(time + i) * 0.5, c)
    else {
      t.poly([i - 4, y + 2, i + 4, y + 2, i + sin(i + time * 3), y + 9], navy)
      t.poly([i - 3, y + 2, i + 3, y + 2, i + sin(i + time * 3), y + 8], c)
      t.span(i - 2, i + 2, y + 2, white)
    }
  }
}
const scenes: Tile[] = []
export function paintPier(t: Tile, id: number, key: number, time: number) {
  const background = (scenes[key] ??= marina(key))
  t.color.set(background.color)
  const r = random(574)
  for (let i = 0; i < 178; i++) {
    const x = r() * t.w + 3 * sin(i + time * 1.7),
      y = 46 + r() * 32
    const c = colors[key][i % 3 ? 7 : 6]
    t.span(x, x + round(r() * 6), y, c)
    if (i % 3 === 0 && cos(time * 3 + i) > 0.91) {
      t.line(x, y - 1, x, y + 1, white)
      t.span(x - 1, x + 1, y, white)
    }
  }
  island(t, id, 96, 51, time)
  pier(t, key, time)
}
class Jetty {
  buffer = new Tile(pierW, pierH)
  c: CanvasRenderingContext2D
  image: ImageData
  last = -1
  part = -1
  constructor(canvas: HTMLCanvasElement) {
    this.c = canvas.getContext('2d')!
    this.image = this.c.createImageData(pierW, pierH)
  }
  draw(t: Tank) {
    const hour = t.eco.hour
    const period = hour < 5 || hour >= 20 ? 2 : hour < 7 || hour >= 17 ? 1 : 0
    const stamp =
      t.eco.prefs.reducedFlash || matchMedia('(prefers-reduced-motion:reduce)').matches
        ? 0
        : floor(t.frameTime * 8)
    if (this.last === stamp && this.part === period) return
    this.last = stamp
    this.part = period
    paintPier(this.buffer, t.keeper.place, period, stamp / 8)
    this.buffer.rgba(this.image.data)
    this.c.putImageData(this.image, 0, 0)
  }
}
const views = new WeakMap<HTMLCanvasElement, Jetty>()
export function refreshPier(box: HTMLElement, t: Tank) {
  const canvas = box.querySelector<HTMLCanvasElement>('.pier-scene')!
  const scene = views.get(canvas) ?? new Jetty(canvas)
  views.set(canvas, scene)
  scene.draw(t)
}
