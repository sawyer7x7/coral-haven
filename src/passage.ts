import type { Ecology } from './ecology.ts'
import { smooth } from './math.ts'
import { firstVisit, returnVisit, visitLength } from './guests.ts'

// Natural passages take place in the quiet stretch between visiting
// friends. The queue favors local conditions, with no repeated arrival
// until each of the four kinds has had a turn.
export const shoals = ['Moon jellies', 'Sunbeam shoal', 'Sea angels', 'Sea sparkle'] as const
export type Shoal = (typeof shoals)[number]
export const patterns = ['Auto', 'Off', ...shoals] as const
export type Pattern = (typeof patterns)[number]
export type Passage = { mode: Pattern; start: number; next: number; order: Shoal[]; seen: Shoal[] }
export const visitSpan = 78
export function newPassage(t = 0): Passage {
  return { mode: 'Auto', start: t, next: t + firstVisit + visitLength + 14, order: [], seen: [] }
}
const choices = (list: Shoal[]) =>
  Array.isArray(list) &&
  list.length <= shoals.length &&
  list.every((n) => shoals.includes(n)) &&
  list.length === new Set(list).size
export function validPassage(s: Passage, time: number) {
  return (
    !!s &&
    patterns.includes(s.mode) &&
    choices(s.seen) &&
    choices(s.order) &&
    s.order.every((q) => s.seen.includes(q)) &&
    Number.isFinite(s.start) &&
    s.start >= 0 &&
    s.start <= time &&
    Number.isFinite(s.next) &&
    s.next >= s.start &&
    s.next <= time + returnVisit + 0.01
  )
}
export function choosePassage(s: Passage, mode: Pattern, t: number) {
  if (!patterns.includes(mode) || mode === s.mode) return false
  s.mode = mode
  s.start = t
  // Rejoining Auto starts a fresh quiet interval. A paused clock never
  // schedules multiple arrivals at once.
  if (mode === 'Auto' || s.next <= t) s.next = t + 14
  return true
}
export function sight(s: Passage, t: number): Shoal | null {
  if (s.mode === 'Off') return null
  if (s.mode !== 'Auto') return s.mode
  return t - s.start < visitSpan && s.next - s.start > visitSpan && s.order.length ? s.order.at(-1)! : null
}
export function visibility(s: Passage, t: number) {
  if (!sight(s, t)) return 0
  const age = t - s.start
  return s.mode === 'Auto' ? smooth(0, 4, age) * smooth(0, 5, visitSpan - age) : smooth(0, 1.4, age)
}
export function passage(s: Passage, e: Ecology) {
  if (s.mode !== 'Auto' || e.elapsed + 1e-8 < s.next) return false
  if (s.order.length === shoals.length) s.order = []
  const rain = e.sky === 'Rain',
    storm = e.sky === 'Storm'
  const scores = [
    2.6 * e.night + 0.45 * e.plankton,
    e.daylight * 1.75 + Number(e.sky === 'Clear') * 0.6,
    (rain ? 3 : e.sky === 'Cloudy' ? 1.97 : 0.3) + 0.3 * e.sunset,
    (storm ? 3 : 0.2) + e.night + e.plankton + 0.8 * e.sunset
  ]
  const choice = shoals.reduce(
    (best, n, i) => (!s.order.includes(n) && (best < 0 || scores[i] > scores[best]) ? i : best),
    -1
  )
  const found = shoals[choice]
  s.order.push(found)
  if (!s.seen.includes(found)) s.seen.push(found)
  s.start = e.elapsed
  s.next = e.elapsed + returnVisit
  return true
}
