import { cupX } from './sunroom.ts'
import type { Seat, Life, Outer } from './sunroom.ts'
import { clockSize } from './tableclock.ts'
import type { Tank } from './tank.ts'
import { Tile, tint } from './pixels.ts'
import { deskArt } from './deskart.ts'
import { clamp } from './math.ts'

const { round, sin, floor, min } = Math
type Stands = { left: Outer; right: Outer }
export function sites(s: Seat, clock: boolean): Stands {
  const c = clockSize(s),
    q = s.water
  const a = cupX(s) + 47,
    b = s.cat.x - 46
  const left = clock ? c.x - 3 : floor((a + b) * 0.5) - 1
  const right = clock ? c.x + c.width + 3 : left + 2
  const wide = min(left - a, b - right)
  function spot(cx: number, y: number, width: number) {
    const w = min(width, 42),
      h = round((w * 36) / 42)
    return { x: round(cx - w * 0.5), y: y - h, w, h }
  }
  if (wide >= 27) {
    const y = s.height - 8
    // Favor an even arrangement around the clock on ultra-wide displays.
    return {
      left: spot(left - min(87, (left - a) * 0.5), y, wide),
      right: spot(right + min(87, (b - right) * 0.5), y, wide)
    }
  }
  // On a narrow desk the working clock fits in the middle and the
  // keepsakes sit on top of the tank lid, clear of the kitten and tea.
  const at = min(q.w * 0.28, 72)
  const y = q.y - (at < 22 ? 11 : 9)
  const w = min(42, floor(((y - 2) * 42) / 36), floor(q.w * 0.47))
  return { left: spot(s.width * 0.5 - at, y, w), right: spot(s.width * 0.5 + at, y, w) }
}
type Placed = { id: number; box: Outer }
export function hitTest(placed: Placed[], x: number, y: number) {
  return placed.find(({ box: b }) => x >= b.x && x < b.x + b.w && y >= b.y && y < b.y + b.h)?.id
}
function light(b: Tile, cx: number, cy: number, r: number, c: number, strength: number) {
  if (strength < 0.02) return
  for (let y = cy - r; y <= cy + r; y++)
    for (let x = cx - r; x <= cx + r; x++) {
      const old = b.get(x, y)
      const f = 1 - ((cx - x) ** 2 + (cy - y) ** 2) / (r * r)
      if (old && f > 0) b.pixel(x, y, tint(old, c, f * f * strength))
    }
}
function pop(b: Tile, id: number, cx: number, top: number, a: number) {
  if (a < 0 || a > 1.5) return
  const shot = clamp(a / 1.5)
  for (let i = -1; i <= 1; i++) {
    const x = cx + round(i * (7 + 13 * shot) + 1.6 * sin(a * 6))
    const y = top + 7 - round((19 - 5 * Math.abs(i)) * shot)
    const palette = { p: 0xff728c, f: 0xffd2d0, g: 0xffde75, a: 0xfff994 }
    const heart = ['.ff.ff.', 'fpppppf', 'fpfpppf', '.fpppf.', '..fpf..', '...f...']
    const note = ['..ggggg', '..gaaag', '..g...g', 'ggg.ggg', 'aaa.aaa']
    if (a <= 1 && i === 0 && (id === 0 || id === 5 || id === 10)) {
      b.stamp(x - 3, y - 3, id === 10 ? note : heart, palette)
    } else {
      const n = round(2.4 * sin(shot * Math.PI))
      b.span(x - n, x + n, y, i === 0 ? 0xfff2a0 : 0xffc6e8)
      b.rect(x, y - n, 1, 2 * n + 1, 0xfffdcc)
    }
  }
}
export function decorateDesk(b: Tile, s: Seat, t: Tank, m: Life, clock: boolean) {
  const o = t.keeper.ornaments
  if (o.left < 0 && o.right < 0) return []
  const mounts = sites(s, clock)
  const placed: Placed[] = []
  const age = t.frameTime - t.chime.at
  for (const side of ['left', 'right'] as const) {
    const id = o[side]
    if (id < 0) continue
    const box = mounts[side]
    placed.push({ box, id })
    const { x, w, h } = box
    const y = box.y + h
    const cx = x + floor(w / 2)
    b.oval(cx, y - 1, round(w * 0.46), 2, tint(0x914352, 0x34204c, m.night))
    const selected = id === t.chime.id && age >= 0 && age < 1.5
    const bounce = selected ? min(box.y, round(3 * sin(clamp(age / 0.43) * Math.PI))) : 0
    const top = box.y - bounce
    const lamp = id === 4 || id === 8 || id === 2
    if (lamp || selected) {
      light(
        b,
        cx,
        round(top + h * 0.45),
        w,
        id === 4 ? 0xff9cdb : 0xffd383,
        0.5 * m.night + (selected ? 0.24 * (1 - age / 1.5) : 0)
      )
    }
    const item = deskArt(id, t.roster[o.photo], m.time + (selected ? age * 2 : 0))
    const shade = clamp(0.12 * m.ambient + 0.11 * m.dusk + (lamp ? 0.16 : 0.54) * m.night)
    for (let j = 0; j < h; j++)
      for (let i = 0; i < w; i++) {
        const color = item.get(floor(((i + 0.5) * item.w) / w), floor(((j + 0.5) * item.h) / h))
        if (color) b.pixel(x + i, top + j, tint(color, 0x2a2058, shade))
      }
    if (selected) pop(b, id, cx, Math.max(14, top), age)
  }
  return placed
}
