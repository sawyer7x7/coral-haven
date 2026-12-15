import { TAU, clamp, smooth } from './math.ts'
export const phases = [
  'New moon',
  'Waxing crescent',
  'First quarter',
  'Waxing gibbous',
  'Full moon',
  'Waning gibbous',
  'Last quarter',
  'Waning crescent'
] as const
export const tideNames = ['Low', 'Rising', 'High', 'Falling'] as const
export const automatic = -1
export const validPhase = (phase: number) =>
  Number.isInteger(phase) && phase >= automatic && phase < phases.length
export type Moon = ReturnType<typeof moonAt>

// One fictional lunar month spans eight reef days. Sum the principal
// lunar and solar semidiurnal harmonics. Positive velocity is flood.
// Use a reference time well after sundown so a full moon spans midnight.
export function moonAt(day: number, hour: number, phase = automatic) {
  const solar = TAU * ((hour - 21) / 24)
  const drift = phase === automatic ? 1 / phases.length : 0
  const turns = phase === automatic ? 0.5 + (((day - 1) % 8) + (hour - 21) / 24) * drift : phase / phases.length
  const angle = TAU * turns
  const lunar = 2 * (solar - angle)
  const lit = 0.5 - 0.5 * Math.cos(angle)
  const index = ((Math.round(turns * phases.length) % phases.length) + phases.length) % phases.length
  const height = 0.5 + 0.5 * (0.71 * Math.cos(lunar) + 0.29 * Math.cos(2 * solar))
  const velocity = -0.71 * (1 - drift) * Math.sin(lunar) - 0.29 * Math.sin(2 * solar)
  const state = Math.abs(velocity) < 0.078 ? (height > 0.5 ? 2 : 0) : velocity > 0 ? 1 : 3
  return {
    lit,
    index,
    turns: turns - Math.floor(turns),
    height: clamp(height),
    velocity,
    state,
    range: 0.5 + 0.5 * Math.cos(2 * angle)
  }
}

export function nextTides(day: number, hour: number, phase: number) {
  const turns: { at: number; high: boolean; height: number }[] = []
  let v = moonAt(day, hour, phase).velocity
  for (let i = 1; turns.length < 2 && i <= 96; i++) {
    const to = hour + i * 0.25
    const w = moonAt(day, to, phase).velocity
    if (v > 0 !== w > 0) {
      let lo = to - 0.25,
        hi = to
      for (let n = 0; n < 12; n++) {
        const mid = (lo + hi) * 0.5
        if (moonAt(day, mid, phase).velocity > 0 === v > 0) lo = mid
        else hi = mid
      }
      if (hi - hour > 1 / 120) turns.push({ at: hi, high: v > 0, height: moonAt(day, hi, phase).height })
    }
    v = w
  }
  return turns
}
export const moonlight = (moon: Moon, night: number, cloud: number) =>
  night * smooth(0.96, 0.992, moon.lit) * (1 - 0.53 * cloud)
