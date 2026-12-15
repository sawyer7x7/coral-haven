import { clamp } from './math.ts'

export const shapes = ['Wide', 'Square', 'Phone', 'Screen'] as const
export const edges = ['Clean', 'Picnic', 'Moon', 'Film'] as const
export type Shape = (typeof shapes)[number]
export type Edge = (typeof edges)[number]
export type Shot = {
  width: number
  height: number
  screenRatio?: number
  shape: Shape
  edge: Edge
  caption: string
  day: number
  u: number
  v: number
  zoom: number
}
export type WindowBox = { x: number; y: number; w: number; h: number }
export function newShot(name: string, day: number, width: number, height: number): Shot {
  return {
    width,
    height,
    shape: width < height ? 'Phone' : 'Wide',
    edge: 'Clean',
    caption: name,
    day,
    u: 0.5,
    v: 0.5,
    zoom: 1
  }
}
// Design on a small integer grid. Every frame pixel scales by the same
// integer at preview, print and video sizes, even on a tall phone.
export function grid(shot: Shot) {
  if (shot.shape === 'Square') return { w: 240, h: 240 }
  if (shot.shape === 'Phone') return { w: 180, h: 320 }
  if (shot.shape === 'Screen') {
    const a = clamp(shot.screenRatio ?? shot.width / shot.height, 1 / 6, 6)
    const even = (x: number) => 2 * Math.round(x / 2)
    return a >= 1 ? { w: 320, h: even(320 / a) } : { w: even(320 * a), h: 320 }
  }
  return { w: 320, h: 180 }
}
export const printScale = (s: Shot) => (s.shape === 'Square' ? 9 : 12)
export function inset(shot: Shot): WindowBox {
  const { w, h } = grid(shot)
  if (shot.edge === 'Clean') return { x: 0, y: 0, w, h }
  const film = shot.edge === 'Film'
  const x = film ? 11 : 7,
    y = film ? 4 : 7
  return { x, y, w: w - 2 * x, h: h - y - (film ? 19 : 24) }
}
export function crop(shot: Shot) {
  const area = inset(shot),
    a = area.w / area.h
  const w = Math.min(shot.width, shot.height * a) / shot.zoom,
    h = w / a
  return {
    x: clamp(shot.u * shot.width - w / 2, 0, shot.width - w),
    y: clamp(shot.v * shot.height - h / 2, 0, shot.height - h),
    w,
    h
  }
}
export function center(shot: Shot) {
  shot.u = 0.5
  shot.v = 0.5
  shot.zoom = 1
}
function align(shot: Shot) {
  const r = crop(shot)
  shot.u = (r.x + r.w * 0.5) / shot.width
  shot.v = (r.y + r.h * 0.5) / shot.height
}
export function shift(shot: Shot, x: number, y: number) {
  const box = crop(shot)
  shot.u = (box.x + (0.5 - x) * box.w) / shot.width
  shot.v = (box.y + (0.5 - y) * box.h) / shot.height
  align(shot)
}
export function magnify(shot: Shot, multiplier: number, px = 0.5, py = 0.5) {
  const b = crop(shot)
  shot.zoom = clamp(shot.zoom * multiplier, 1, 4)
  const next = crop(shot)
  shot.u = (b.x + next.w * 0.5 + (b.w - next.w) * clamp(px)) / shot.width
  shot.v = (b.y + next.h * 0.5 + (b.h - next.h) * clamp(py)) / shot.height
  align(shot)
}
