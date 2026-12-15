import type { Weather } from './ecology.ts'

// Time and the save's own seed are the entire forecast. Loading a file,
// pinning sunset or changing the drawing rate never rerolls a rain shower.
export type Front = { sky: Weather; start: number; end: number }
const storm: Weather[] = [
  'Clear',
  'Cloudy',
  'Rain',
  'Storm',
  'Rain',
  'Cloudy',
  'Clear',
  'Cloudy',
  'Rain',
  'Cloudy'
]
const showers: Weather[] = [
  'Clear',
  'Rain',
  'Cloudy',
  'Rain',
  'Cloudy',
  'Clear',
  'Cloudy',
  'Clear',
  'Rain',
  'Cloudy'
]
const mild: Weather[] = [
  'Clear',
  'Cloudy',
  'Clear',
  'Cloudy',
  'Rain',
  'Cloudy',
  'Rain',
  'Clear',
  'Rain',
  'Cloudy'
]
const change = [0, 420, 840, 1230, 1335, 1620, 2040, 2550, 2910, 3240, 3600]
function mix(n: number) {
  n = Math.imul(n ^ (n >>> 16), 0x7feb352d)
  n = Math.imul(n ^ (n >>> 15), 0x846ca68b)
  return (n ^ (n >>> 16)) >>> 0
}
export function frontAt(seed: number, time: number): Front {
  const hour = Math.floor((time + 1e-7) / 3600)
  // A 27 hour cycle lets the same real-world hour feel different on
  // consecutive days. It also lets multi-year absences be integrated exactly.
  const salt = mix(seed + Math.imul(hour % 27, 751))
  // A squall at least once every three hours. Each calm weather type
  // always has a window, so no family is permanently unlucky.
  const order = hour % 3 === 0 || salt % 5 === 0 ? storm : salt % 2 ? showers : mild
  let start = hour * 3600
  for (let i = 1; i <= 10; i++) {
    const drift = i === 10 ? 0 : (mix(salt ^ i) % 61) - 30
    const end = hour * 3600 + change[i] + drift
    if (end > time + 1e-7 || i === 10) return { sky: order[i - 1], start, end }
    start = end
  }
  throw new Error('Missing weather interval')
}

export function eachFront(
  seed: number,
  start: number,
  end: number,
  visit: (sky: Weather, span: number) => void
) {
  // Growth can be combined after all four discovery thresholds have
  // passed. Even the slowest, unattended home settles in under a week.
  const period = 27 * 3600
  const cycles = Math.max(0, Math.floor((end - start - 7 * 86400) / period))
  const stop = end - cycles * period
  while (start < stop) {
    const front = frontAt(seed, start)
    const until = Math.min(stop, front.end)
    visit(front.sky, until - start)
    start = until
  }
  if (!cycles) return
  const time = { Clear: 0, Rain: 0, Storm: 0, Cloudy: 0 }
  for (let i = 0; i < period; ) {
    const f = frontAt(seed, i)
    time[f.sky] += f.end - i
    i = f.end
  }
  for (const sky of Object.keys(time) as Weather[]) visit(sky, cycles * time[sky])
}

export function outlook(seed: number, time: number, count = 3) {
  const list: Front[] = []
  for (let i = 0; i < count; i++) {
    const at = frontAt(seed, time)
    list.push(at)
    time = at.end
  }
  return list
}

export const weatherNotes: Record<Weather, string> = {
  Clear: 'Sunlight helps seagrass take root. Clownfish like to nest in the clear.',
  Cloudy: 'Soft light helps the glow garden. Blue tangs are drawn to the shade.',
  Rain: 'Rain stirs the shell bank. Koi often lay eggs in the fresh current.',
  Storm: 'Fish shelter together. New nests wait for calmer water. Eggs stay safe.'
}
export function weatherGrowth(sky: Weather, site: number) {
  return (sky === 'Clear' && site === 0) || (sky === 'Rain' && site === 1) || (sky === 'Cloudy' && site === 2)
    ? 1.4
    : 1
}
