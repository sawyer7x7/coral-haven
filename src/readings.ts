import { skies } from './ecology.ts'
import type { Tank } from './tank.ts'

// Observations use active reef seconds. Sun position and wall clock may
// jump on purpose. Neither should reorder or backfill the observations.
export type Reading = [
  second: number,
  day: number,
  minute: number,
  sky: number,
  light: number,
  meals: number,
  temperature: number,
  oxygen: number,
  clarity: number,
  algae: number,
  plankton: number,
  fullness: number,
  coral: number,
  waste: number
]
export const spans = [300, 3600, 86400] as const
export type Span = (typeof spans)[number]
export const units = ['°C', ' mg/L', '%', '%', '%', '%', '%', '%']
export const measures = [
  'Temperature',
  'Oxygen',
  'Clarity',
  'Algae',
  'Plankton',
  'Fullness',
  'Coral size',
  'Waste'
]
export type Chart = { span: Span; metric: number; at: number | null }
export const freshChart = (): Chart => ({ span: 300, metric: 0, at: null })
export function measure(t: Tank, second = Math.floor(t.eco.elapsed + 0.00001)): Reading {
  const e = t.eco
  return [
    second,
    e.day,
    Math.floor(e.hour * 60 + 0.000001) % 1440,
    skies.indexOf(e.sky),
    Math.round(e.daylight * 100),
    e.meals,
    Math.round(e.temperature * 100),
    Math.round(e.oxygen * 100),
    Math.round(e.clarity * 1000),
    Math.round(e.algae * 1000),
    Math.round(e.plankton * 1000),
    Math.round(t.energy * 1000),
    Math.round(e.avgGrowth * 1000),
    Math.round((e.waste * 1000) / 1.5)
  ]
}
export function readingText(metric: number, n: number) {
  return (metric < 2 ? (n / 100).toFixed(2) : (n / 10).toFixed(1)) + units[metric]
}
// Keep two seconds of detail per point for five minutes, twenty seconds
// for an hour and five minutes for a full day. At most 592 samples.
export function observe(t: Tank) {
  const now = Math.floor(t.eco.elapsed + 0.00001)
  const list = t.readings
  if (list.length && (now % 2 || list.at(-1)![0] >= now)) return
  const sample = measure(t, now)
  let count = 0
  for (const p of list) {
    const s = p[0],
      ago = now - s
    if (ago > 86400 || (ago > 3600 && s % 300 !== 0) || (ago > 300 && s % 20 !== 0)) continue
    list[count++] = p
  }
  list.length = count
  list.push(sample)
}
export function validReadings(records: Reading[], elapsed: number) {
  const max = [
    Math.floor(elapsed + 0.00001),
    1e8,
    1439,
    skies.length - 1,
    100,
    1e10,
    3000,
    900,
    1000,
    1000,
    1000,
    1000,
    1000,
    1000
  ]
  return (
    Array.isArray(records) &&
    records.length <= 600 &&
    records.every(
      (p, i) =>
        Array.isArray(p) &&
        p.length === max.length &&
        p.every((v, j) => Number.isInteger(v) && v >= 0 && v <= max[j]) &&
        p[1] >= 1 &&
        (!i || p[0] > records[i - 1][0])
    )
  )
}

export function nearest(points: Reading[], at: number | null) {
  if (at === null) return points.length - 1
  let best = 0
  for (let i = 1; i < points.length; i++) {
    if (Math.abs(points[i][0] - at) <= Math.abs(points[best][0] - at)) best = i
    if (points[i][0] > at) break
  }
  return best
}
export function series(t: Tank, span: Span) {
  const latest = measure(t),
    now = latest[0]
  const saved = t.readings.filter((q) => q[0] >= now - span && q[0] < now)
  return [...saved, latest]
}

export function band(points: Reading[], metric: number) {
  const values = points.map((p) => p[metric + 6])
  const low = Math.min(...values),
    high = Math.max(...values)
  const space = Math.max((high - low) * 0.12, [15, 10, 14, 15, 15, 25, 20, 16][metric])
  const minimum = Math.max(0, low - space)
  const maximum = Math.min(high + space, metric < 2 ? 3000 : 1000)
  return { values, low, high, minimum, maximum }
}
