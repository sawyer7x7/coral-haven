import { Tile, tint } from './pixels.ts'
import { localReading } from './desk.ts'
import { cupX } from './sunroom.ts'
import type { Seat } from './sunroom.ts'
import type { Preferences } from './ecology.ts'

// Numeric 3×5 LEDs. Shadows are recessed by one pixel in the case.
const digits = [
  [7, 5, 5, 5, 7],
  [2, 6, 2, 2, 7],
  [7, 1, 7, 4, 7],
  [7, 1, 7, 1, 7],
  [5, 5, 7, 1, 1],
  [7, 4, 7, 1, 7],
  [7, 4, 7, 5, 7],
  [7, 1, 2, 2, 2],
  [7, 5, 7, 5, 7],
  [7, 5, 7, 1, 7]
]
function glyph(b: Tile, x: number, y: number, n: number, scale: number, c: number) {
  for (const [row, line] of digits[n].entries()) {
    for (let col = 0; col < 3; col++)
      if (line & (4 >> col)) {
        b.rect(x + col * scale, y + row * scale + 1, scale, scale, 0x206876)
        b.rect(x + col * scale, y + row * scale, scale, scale, c)
      }
  }
}
export function clockSize(s: Seat) {
  const big = s.width >= 312
  const center = big ? Math.round(s.width / 2) : Math.round((s.cat.x - 44 + cupX(s) + 40) / 2)
  const bottom = s.height - 8
  const width = big ? 76 : 56
  const height = big ? 30 : 24
  return { big, x: center - Math.floor(width / 2), y: bottom - height, width, height }
}
export function tableClock(b: Tile, s: Seat, mode: Preferences['desk'], night: number, now: Date) {
  if (mode === 'Off') return
  const { digits: letters, suffix } = localReading(now, mode)
  const { big, x, y, width: w, height: h } = clockSize(s)
  const glow = tint(0x84ffe0, 0xc6ffcd, night)
  const dark = 0x271d40
  b.oval(x + w * 0.5, y + h - 2, w * 0.52, 3, tint(0x923e54, 0x322044, night))
  for (const u of [x + 6, x + w - 12]) b.rect(u, y + h - 4, 7, 5, dark)
  b.rect(x + 5, y + 1, 10, 3, dark)
  b.rect(x + 6, y, 8, 2, 0xf4a269)
  b.rect(x + w - 23, y + 1, 14, 3, dark)
  b.rect(x + w - 22, y, 12, 2, 0x75ccb6)
  b.rect(x + 2, y + 2, w - 4, h - 4, dark)
  b.rect(x, y + 4, w, h - 8, dark)
  b.rect(x + 1, y + 5, w - 2, h - 10, 0x8e5053)
  b.rect(x + 2, y + 3, w - 4, h - 7, 0xb97655)
  b.rect(x + 3, y + 3, w - 6, h - 8, 0xeaa872)
  b.rect(x + 4, y + 3, w - 8, 1, 0xffda88)
  b.rect(x + 4, y + 5, w - 8, h - 12, dark)
  b.rect(x + 5, y + 6, w - 10, h - 14, 0x173a53)
  b.rect(x + 5, y + 7, w - 10, h - 17, 0x1f3352)
  b.rect(x + 7, y + 6, 6, 1, 0x345463)
  const scale = big ? 3 : 2
  const text = letters.padStart(5)
  let u = x + Math.round((w - (17 * scale + (suffix ? 9 : 0))) * 0.5)
  const v = y + (big ? 8 : 7)
  for (const ch of text) {
    if (ch === ':') {
      b.rect(u, v + scale, scale, scale, glow)
      b.rect(u, v + scale * 3, scale, scale, glow)
      u += 2 * scale
    } else {
      if (ch !== ' ') glyph(b, u, v, +ch, scale, glow)
      u += 4 * scale
    }
  }
  if (suffix) {
    b.stamp(
      u - 1,
      v + 1,
      suffix === 'AM'
        ? ['.a..a...a', 'a.a.aa.aa', 'aaa.a.a.a', 'a.a.a...a', 'a.a.a...a']
        : ['aa..a...a', 'a.a.aa.aa', 'aa..a.a.a', 'a...a...a', 'a...a...a'],
      { a: 0xffc28e }
    )
    b.rect(u - 1, v + scale * 5 - 2, 8, 1, 0xe79265)
  }
}
