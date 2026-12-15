import { clamp } from './math.ts'
import { initialGrowth } from './ecology.ts'
import type { Ecology } from './ecology.ts'

export const bedNames = ['Sun fan', 'Cloud puff', 'Wave bells']
export const coralColors: [string, number, number][] = [
  ['Mandarin', 0xe02d48, 0xffc45a],
  ['Lilac', 0x5734cd, 0xefaaff],
  ['Lagoon', 0x0363a8, 0x76fff9],
  ['Pistachio', 0x119570, 0xe5ff70],
  ['Candy', 0xbc327d, 0xffd7e3],
  ['Honey', 0xe68424, 0xfffea3]
]
export const projects = [
  { name: 'Dew lamp', pearls: 2, u: 0.394, v: 0.764, h: 0.115, info: 'A tiny glowworm lights the way home.' },
  {
    name: 'Snail mail',
    pearls: 4,
    u: 0.633,
    v: 0.821,
    h: 0.117,
    info: 'A little post box for a pen pal with a shell.'
  },
  {
    name: 'Wind bell',
    pearls: 6,
    u: 0.2,
    v: 0.27,
    h: 0.145,
    info: 'A glass bell that sways with the current.',
    floating: true
  },
  {
    name: 'Mushroom inn',
    pearls: 8,
    u: 0.743,
    v: 0.745,
    h: 0.167,
    info: 'A warm place to rest under a spotted cap.'
  },
  {
    name: 'Book nook',
    pearls: 10,
    u: 0.277,
    v: 0.728,
    h: 0.14,
    info: 'Little books and a reading light for the whole school.'
  },
  {
    name: 'Cloud swing',
    pearls: 14,
    u: 0.836,
    v: 0.257,
    h: 0.158,
    info: 'A soft swing for a sleepy little star.',
    floating: true
  }
]
export const shopDecorCount = 6
export const waitForCare = 34
export const pearlLimit = 3
export type Plot = { charge: number; tended: number; shade: number }
export type Garden = { pearls: number; plots: Plot[] }
export function newGarden(): Garden {
  return { pearls: 0, plots: bedNames.map((_, shade) => ({ charge: 0, tended: -waitForCare, shade })) }
}
export function grown(e: Ecology, i: number) {
  return e.colonies[initialGrowth.length + i]
}
export function ready(plot: Plot) {
  return Math.floor(plot.charge)
}
export function yieldRate(e: Ecology, i: number) {
  const c = grown(e, i)
  if (!c) return 0
  // Each site gets a favorite weather bonus, but still grows pearls
  // in every light and every weather, including a fixed night sky.
  const specialty = i === 0 ? e.daylight : i === 1 ? e.night : e.rain
  return ((0.58 + 0.42 * c.growth) * (0.57 + 0.43 * e.health) * (1 + 0.36 * specialty)) / 112
}
export function growPearls(garden: Garden, e: Ecology, dt: number) {
  let changed = false
  for (let i = 0; i < garden.plots.length; i++) {
    const p = garden.plots[i]
    if (p.charge >= pearlLimit || !grown(e, i)) continue
    const before = ready(p)
    p.charge = clamp(p.charge + dt * yieldRate(e, i), 0, pearlLimit)
    if (ready(p) > before) changed = true
  }
  return changed
}
export function validGarden(g: Garden, elapsed: number, sites: number) {
  return (
    !!g &&
    Number.isSafeInteger(g.pearls) &&
    g.pearls >= 0 &&
    g.pearls < 1e10 &&
    Array.isArray(g.plots) &&
    g.plots.length === bedNames.length &&
    g.plots.every(
      (p, i) =>
        !!p &&
        Number.isFinite(p.charge) &&
        p.charge >= 0 &&
        p.charge <= pearlLimit &&
        (sites > i || p.charge === 0) &&
        Number.isFinite(p.tended) &&
        p.tended <= elapsed &&
        Number.isInteger(p.shade) &&
        p.shade >= 0 &&
        p.shade < coralColors.length
    )
  )
}
