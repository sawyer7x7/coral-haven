import type { Tank } from './tank.ts'
import type { Life, PlaceLife } from './shallows.ts'
import { record, settled } from './shallows.ts'
import { exhibited } from './exhibits.ts'

// The lake has deterministic pixel art. Remember the conditions of the
// shutter frame instead of putting a large image in every autosave.
export type Exposure = {
  home: number
  site: number
  day: number
  minute: number
  t: number
  width: number
  age: number[]
  focus: number
  pin: number
  built: boolean
  exhibit: boolean
  aurora: boolean
  heron: boolean
  light: number[]
  size: number
}
export const cameraFee = [6, 12, 18, 25]
export const feeAt = (t: Tank, site: number) =>
  t.keeper.life?.single ? cameraFee[site] : [18, 30, 45, 75][site]
const bounds = (n: number, max: number, min = 0) => Number.isInteger(n) && n >= min && n < max
export function validPhotos(p: PlaceLife, i: number) {
  if (p.album === undefined) return true
  if (!Array.isArray(p.album) || p.album.length > 4) return false
  const seen = new Set<number>()
  for (const f of p.album) {
    if (
      !f ||
      f.home !== i ||
      !bounds(f.site, 4) ||
      seen.has(f.site) ||
      !settled(i, p, f.site) ||
      !bounds(f.day, 1e8 + 1) ||
      !bounds(f.minute, 1440) ||
      !bounds(f.width, 2181, 190) ||
      !Number.isFinite(f.t) ||
      f.t < 0 ||
      f.t > 1e12 ||
      !bounds(f.size, 1e5, 1) ||
      !bounds(f.focus, 4) ||
      !bounds(f.pin, 4, -1) ||
      !Array.isArray(f.age) ||
      f.age.length !== 4 ||
      !f.age.every((n, j) => Number.isFinite(n) && n >= 0 && n <= p.age[j]) ||
      !settled(i, { ...p, age: f.age }, f.site) ||
      ![f.built, f.exhibit, f.aurora, f.heron].every((n) => typeof n === 'boolean') ||
      !Array.isArray(f.light) ||
      f.light.length !== 8 ||
      !f.light.every((n) => Number.isFinite(n) && n >= 0 && n <= 1)
    )
      return false
    seen.add(f.site)
  }
  return true
}
export const shotCount = (l: Life) => l.places.reduce((n, p) => n + (p.album?.length ?? 0), 0)
export const photograph = (p: PlaceLife | undefined, site: number) => p?.album?.find((f) => f.site === site)
export function frameInfo(t: Tank, home: number, width: number): Exposure {
  const k = t.keeper,
    l = k.life!,
    p = l.places[home],
    e = t.eco
  return {
    home,
    site: -1,
    t: k.time,
    day: e.day,
    minute: Math.floor(e.hour * 60) % 1440,
    width,
    age: [...p.age],
    focus: p.focus,
    pin: p.pin,
    built: l.project.includes(home),
    exhibit: exhibited(l, home),
    aurora: !!k.aurora,
    heron: p.album?.length === 4,
    light: [e.daylight, e.night, e.sunset, e.wind, e.cloud, e.rain, e.lunarLight, e.moon.turns],
    size: 0
  }
}
// A retake replaces the photograph in the book. Only the first photograph
// of a species earns a fee, even after a transfer, reload or backup import.
export function takePhoto(t: Tank, frame: Exposure, site: number) {
  const k = t.keeper,
    l = k.life,
    p = l?.places[frame.home]
  if (!l || !p || !bounds(site, 4) || !settled(frame.home, p, site)) return null
  const { record: size } = record({ ...p, age: frame.age }, frame.home, site, k.seed)
  const first = !photograph(p, site)
  const album = [...(p.album ?? []).filter((f) => f.site !== site), { ...frame, site, size }]
  if (!validPhotos({ ...p, album }, frame.home)) return null
  p.album = album
  const before = k.shells
  if (first) {
    k.reward(feeAt(t, site), l.single ? 4 + site * 2 : 10 + site * 5)
    k.settle()
  } else k.version++
  return { earned: k.shells - before, complete: first && album.length === 4 }
}
