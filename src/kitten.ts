import { Tile, tint } from './pixels.ts'
import { coats } from './sunroom.ts'
import type { Life, Coat } from './sunroom.ts'

const colors: Record<Coat, number[]> = {
  Ginger: [0xf89552, 0xffc66e, 0xe76744, 0xb64c40, 0xffefd0, 0xffedb4],
  Cloud: [0xd7ceef, 0xfffaff, 0xac99cb, 0x766aa8, 0xfffbe6, 0xf0f6ff],
  Tuxedo: [0x393459, 0x585076, 0x30284e, 0x282345, 0xffedd9, 0x9080aa],
  Calico: [0xffe9cf, 0xfffce2, 0xee8b45, 0x6a425a, 0xfff8da, 0xfffcc5]
}
const outline = 0x382042
const { round, sin } = Math
function pad(b: Tile, x: number, y: number) {
  const edge = 0x61345a
  b.oval(x, y + 1, 45, 6, 0x934c58)
  b.oval(x, y - 1, 40, 7, edge)
  b.rect(x - 43, y - 9, 87, 10, edge)
  b.rect(x - 41, y - 11, 83, 14, edge)
  b.rect(x - 39, y - 12, 79, 16, edge)
  b.rect(x - 42, y - 8, 85, 8, 0xaf4762)
  b.rect(x - 40, y - 10, 81, 10, 0xe75273)
  b.rect(x - 38, y - 11, 77, 13, 0xf6738e)
  b.oval(x, y - 7, 40, 6, 0xffabb0)
  b.oval(x, y - 6, 35, 5, 0xb04b69)
  b.rect(x - 40, y - 3, 81, 3, 0xcd5074)
  b.rect(x - 38, y - 4, 78, 1, 0xffc6a7)
  b.line(x - 41, y - 4, x - 40, y - 4, 0xffc6a7)
  b.rect(x - 35, y, 70, 2, 0xe95e7e)
  for (let i = -32; i < 39; i += 11) {
    b.path([x + i - 1, y - 1, x + i, y, x + i + 1, y - 2], 0xffccac)
    b.pixel(x + i + 2, y - 1, 0xffccac)
  }
  for (const i of [-1, 1]) {
    b.oval(x + i * 40, y - 10, 3, 2, 0xfd91a0)
    b.pixel(x + i * 41, y - 11, 0xffcad1)
  }
}
function purr(
  b: Tile,
  x: number,
  y: number,
  m: Pick<Life, 'time' | 'coat' | 'eyes' | 'pat' | 'night'>,
  look: number
) {
  const [fur, light, stripe, dark, white, glint] = colors[m.coat]
  const shade = tint(white, 0x9a4978, 0.29)
  const calico = m.coat === 'Calico'
  const t = m.time
  const awake = m.eyes
  const inhale = round(0.7 * sin(t * 1.88))
  const up = round(awake * 5)
  const tip = round((awake * 1.9 + 0.4 + 0.54 * Math.pow(0.5 + 0.5 * sin(t * 0.64), 4)) * sin(t * 2.14))
  const blink = sin(t * 2.01) > 0.982
  // Curved tail, loosely wrapped along the cat's flank.
  const tail = [
    x + 26,
    y - 9,
    x + 33,
    y - 10,
    x + 36,
    y - 14,
    x + 37,
    y - 19 + tip,
    x + 35,
    y - 23 + tip,
    x + 32,
    y - 25 + 2 * tip,
    x + 29,
    y - 25 + 2 * tip
  ]
  b.path(tail, outline, 4)
  b.path(tail, dark, 3)
  b.path(tail, fur, 2)
  b.oval(x + 29, y - 25 + tip * 2, 3, 3, white)
  b.oval(x + 30, y - 26 + tip * 2, 1, 1, 0xfffbd3)
  b.line(x + 36, y - 19 + tip, x + 39, y - 20 + tip, stripe)
  b.line(x + 36, y - 18 + tip, x + 39, y - 19 + tip, stripe)
  const top = y - 14 - inhale
  b.oval(x + 10, top, 23, 14, outline)
  b.oval(x + 10, top, 22, 13, fur)
  b.oval(x + 8, top - 3, 22, 9, light)
  b.oval(x + 11, top + 1, 19, 11, fur)
  b.oval(x + 19, top + 2, 12, 8, calico ? dark : stripe)
  b.oval(x + 14, top + 1, 12, 9, fur)
  b.rect(x - 5, y - 8, 28, 4, fur)
  b.oval(x + 7, y - 6, 22, 5, dark)
  for (const dx of [0, 8, 15]) {
    const dy = dx === 0 ? 1 : 0
    b.path(
      [x + dx, top - 11 + dy, x + dx + 3, top - 8 + dy, x + dx + 3, top - 5 + dy],
      calico && dx === 0 ? dark : stripe,
      1
    )
  }
  b.line(x + 4, top - 12, x + 10, top - 12, glint)
  b.rect(x + 16, top - 11, 4, 1, glint)
  // Back paw and tucked chest.
  b.oval(x + 16, y - 5, 9, 4, outline)
  b.oval(x + 16, y - 5, 8, 3, shade)
  b.oval(x + 14, y - 6, 6, 2, white)
  b.oval(x + 6, y - 7, 8, 5, fur)
  b.line(x + 1, y - 7, x + 9, y - 5, light, 1)
  const a = x - 13 - round(awake * 2),
    h = y - 14 - up
  const ears = round(1.4 * Math.pow(0.5 + 0.5 * sin(t * 0.99), 12) * sin(t * 8))
  for (const j of [-1, 1]) {
    const e = a + j * 12
    const tip = e + j * (2 + (j === 1 ? ears : 0))
    b.poly([e - j * 7, h - 8, tip, h - 19, e + j * 2, h - 19, e + j * 4, h - 6], outline)
    b.poly([e - j * 5, h - 8, tip, h - 17, e + j * 3, h - 6], light)
    b.poly([e - j * 3, h - 9, tip, h - 15, e + j * 2, h - 7], 0xf57f7b)
  }
  b.oval(a, h, 17, 12, outline)
  b.rect(a - 13, h - 8, 27, 17, outline)
  b.oval(a, h, 16, 11, fur)
  b.oval(a, h - 2, 15, 9, light)
  b.oval(a, h + 1, 16, 9, fur)
  b.oval(a, h + 4, 14, 6, white)
  if (calico) {
    b.oval(a - 8, h - 5, 6, 5, dark)
    b.oval(a + 8, h - 5, 6, 5, stripe)
  } else
    for (const k of [-4, 0, 4]) {
      b.line(a + k, h - 9, a + k * 0.7, h - (k === 0 ? 5 : 7), stripe, 1)
    }
  b.rect(a - 6, h - 10, 3, 1, glint)
  b.rect(a + 3, h - 10, 5, 1, glint)
  for (const j of [-1, 1]) {
    b.oval(a + j * 11, h + 3, 3, 1, 0xff9690)
    b.pixel(a + j * 12, h + 2, 0xffb7a4)
    const ex = a + j * 7
    if (awake > 0.6 && !blink) {
      const dx = round(look)
      b.oval(ex, h, 2, 3, outline)
      b.rect(ex - 1, h - 2, 3, 4, outline)
      b.rect(ex + dx - 1, h - 2, 2, 2, 0xfffee6)
      b.pixel(ex + 1, h + 1, 0xb7c4e2)
    } else {
      b.path([ex - 2, h, ex - 1, h + 1, ex + 1, h + 1, ex + 2, h], outline)
      b.line(ex - 2, h + 1, ex + 2, h + 1, outline)
    }
    b.line(a + j * 13, h + 2, a + j * 18, h + 1, 0x9e605b)
    b.line(a + j * 13, h + 4, a + j * 17, h + 5, 0x9e605b)
  }
  b.path(
    [a - 3, h + 4, a - 2, h + 5, a - 1, h + 5, a, h + 4, a + 1, h + 5, a + 2, h + 5, a + 3, h + 4],
    outline
  )
  b.line(a, h + 3, a, h + 4, outline)
  b.rect(a - 1, h + 2, 3, 1, 0x823645)
  if (awake > 0.56) {
    b.rect(a - 1, h + 5, 3, 2, 0xea657e)
    b.pixel(a, h + 7, 0x923955)
  }
  for (const dx of [-8, 5]) {
    b.oval(a + dx, y - 4, 6, 4, outline)
    b.oval(a + dx, y - 4, 5, 3, shade)
    b.oval(a + dx, y - 5, 4, 2, white)
    for (const i of [-1, 2]) b.line(a + dx + i, y - 3, a + dx + i - 1, y - 2, 0xc68b87)
  }
}
export function kitten(
  b: Tile,
  x: number,
  y: number,
  m: Pick<Life, 'time' | 'coat' | 'eyes' | 'pat' | 'night'>,
  look: number
) {
  pad(b, x, y)
  purr(b, x, y - 6, m, look)
  if (m.pat >= 0 && m.pat < 3)
    for (let j = 0; j < 3; j++) {
      const q = (m.pat - j * 0.36) / 1.95
      if (q > 0 && q < 1) {
        const xx = round(x - 17 + sin(q * 4 + j) * 7)
        const yy = round(y - 44 - q * 25)
        b.stamp(xx, yy, ['.aa.aa.', 'arrarra', 'ahrrrra', 'arrrrra', '.arrra.', '..ara..', '...a...'], {
          a: 0x9c3459,
          r: 0xff5074,
          h: 0xffe2cf
        })
      }
    }
  else if (m.night > 0.4 && m.eyes === 0) {
    const phase = (m.time % 4) / 4
    if (phase < 0.84) {
      const xx = x - 29 + round(4 * sin(phase * 6)),
        yy = y - 45 - round(phase * 13)
      b.stamp(xx, yy, ['.aaaaa.', 'awwwwwa', '.aaawa.', '..awa..', '.awaaa.', 'awwwwwa', '.aaaaa.'], {
        a: 0x614976,
        w: 0xffecc9
      })
    }
  }
}

let catalog: string[] | undefined
export function catPortrait(index: number) {
  if (!catalog)
    catalog = coats.map((coat) => {
      const b = new Tile(90, 51)
      kitten(b, 45, 44, { coat, time: 1.5, night: 0, pat: 7, eyes: 1 }, 0)
      return b.svg('cat-picture')
    })
  return catalog[index]
}
export function catButtons() {
  return coats
    .map(
      (coat, i) =>
        `<button type="button" data-choice="coat" data-value="${coat}" aria-pressed="false">${catPortrait(i)}<span>${coat}</span></button>`
    )
    .join('')
}
