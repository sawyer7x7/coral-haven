import { clamp, mix, smooth, viewHeight } from './math.ts'
import type { Moon } from './lunar.ts'
import type { Tank } from './tank.ts'
export type Outer = { x: number; y: number; w: number; h: number }
export type Seat = {
  width: number
  height: number
  water: Outer
  source: Outer
  cat: { x: number; y: number }
  desk: number
}
export const coats = ['Ginger', 'Cloud', 'Tuxedo', 'Calico'] as const
export type Coat = (typeof coats)[number]
export const windows = ['Coast', 'Garden', 'Lodge', 'City', 'Seasonal'] as const
export type WindowView = (typeof windows)[number]
export const viewNames = ['Lighthouse bay', 'Tea garden', 'Pine lodge', 'City lights', 'Follow seasons']
export const windowId = (v: WindowView, season: number) =>
  v === 'Seasonal' ? [1, 0, 3, 2][season] : Math.max(0, windows.indexOf(v))
export const nextView = (v: WindowView, season: number) => windows[(windowId(v, season) + 1) % 4]
export type Life = {
  room: number
  season: number
  moon: Moon
  sun: number
  night: number
  dusk: number
  ambient: number
  rain: number
  hour: number
  time: number
  eyes: number
  pat: number
  coat: Coat
}

// Use one small design grid for the room. The aquarium itself is sampled
// on a finer grid, retaining the details in faces, scales and coral.
export function seat(aspect: number, frameAspect: number, cover = false, wideRoom = false): Seat {
  const a = clamp(aspect, 0.3, 5)
  const height = Math.round(Math.max(232 / a, mix(452, 270, smooth(0.36, 1.45, a))))
  const width = Math.round(height * a)
  const wide = smooth(0.76, 1.52, a)
  // Preserve the bottom of the glass so the clock, cat and treasure stands
  // keep their footprint when more of the window comes into view.
  const space = Math.round((0.79 - 0.08 * wide - (wideRoom ? 0.136 : 0)) * height)
  const full = width - 2 * Math.round(wideRoom ? mix(25, 64, wide) : mix(12, 33, wide))
  const ratio = cover ? clamp(frameAspect, Math.max(0.38, (full / space) * 0.72), full / space) : frameAspect
  const h = Math.max(1, Math.min(space, Math.round(full / ratio)))
  const w = Math.max(1, Math.min(full, Math.round(h * ratio)))
  const x = Math.floor((width - w) * 0.5)
  const extra = space - h
  const y = Math.round((height - space) * (wideRoom ? 0.581 : 0.385) + extra * 0.68)
  const desk = y + h
  const cat = { x: width - Math.round(clamp(0.57 * x, 53, 81)), y: Math.min(height - 9, desk + 38) }
  const source = { x: 0, y: 0, w: 1, h: 1 }
  if (cover) {
    if (frameAspect > ratio) {
      source.w = ratio / frameAspect
      source.x = 0.5 - source.w * 0.5
    } else {
      source.h = frameAspect / ratio
      source.y = 0.5 - source.h * 0.5
    }
  }
  return { width, height, water: { x, y, w, h }, source, desk, cat }
}
export function cupX(s: Seat) {
  return Math.round(clamp(s.water.x + 22, 26, Math.min((s.width - 76) / 2 - 48, s.width * 0.251)))
}
export function life(t: Tank, pet: number): Life {
  const { daylight: sun, night, sunset: dusk, rain, hour, cloud } = t.eco
  const time = t.frameTime
  const elapsed = time - pet
  const eyes = smooth(0, 0.25, elapsed) * smooth(5.6, 4.8, elapsed)
  return {
    room: windowId(t.eco.prefs.windowView, t.keeper.season),
    season: t.keeper.season,
    moon: t.eco.moon,
    sun,
    night,
    dusk,
    rain,
    hour,
    time,
    ambient: cloud,
    eyes,
    pat: elapsed,
    coat: t.eco.prefs.coat
  }
}
export function pointInRoom(s: Seat, u: number, v: number) {
  const { x, y, w, h } = s.water,
    px = u * s.width,
    py = v * s.height
  if (((px - s.cat.x) / 43) ** 2 + ((py - s.cat.y + 14) / 18) ** 2 <= 1) return 'cat' as const
  if (px < x || py < y || px >= x + w || py >= y + h) return null
  const src = s.source
  return { u: src.x + ((px - x) / w) * src.w, v: src.y + ((py - y) / h) * src.h }
}
export function watching(t: Tank) {
  // When awake the little cat tracks the nearest swimmer.
  let distance = Infinity,
    focus = 0
  for (const f of t.fish) {
    const u = 0.5 + f.x / (viewHeight(f.z) * t.aspect)
    const score = (1 - u) ** 2 + 0.045 * (0.5 + f.y / viewHeight(f.z)) ** 2
    if (score < distance) {
      distance = score
      focus = u
    }
  }
  return clamp((focus - 0.68) * 4, -1, 1)
}
