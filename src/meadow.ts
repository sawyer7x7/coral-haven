// The sea garden is a collection of perennial cuttings. A stored specimen
// keeps its growth. Only the three growing together contribute to the water
// and exchange pollen. All timers follow the fixed reef clock.
import { clamp } from './math.ts'
import type { Ecology } from './ecology.ts'
export type PlantSpec = {
  name: string
  likes: 'Sun' | 'Night' | 'Rain'
  parents: number[]
  height: number
  form: 'leaf' | 'bell' | 'star' | 'heart' | 'pearl' | 'lotus' | 'plume' | 'fan' | 'lace' | 'prism'
  colors: [number, number, number, number]
  note: string
}
export const plants: PlantSpec[] = [
  {
    name: 'Sea mint',
    likes: 'Rain',
    height: 0.178,
    form: 'leaf',
    parents: [],
    colors: [0x08666a, 0x13ac73, 0x9df77a, 0xf2ffb2],
    note: 'Tiny silver drops gather on the tips of each leaf.'
  },
  {
    name: 'Sun bells',
    likes: 'Sun',
    height: 0.186,
    form: 'bell',
    parents: [],
    colors: [0xac424d, 0xfc7548, 0xffcd51, 0xfffcb1],
    note: 'Little orange bells turn toward the morning sun.'
  },
  {
    name: 'Moon lace',
    likes: 'Night',
    height: 0.192,
    form: 'lace',
    parents: [],
    colors: [0x5046a2, 0x9774f2, 0xcaadff, 0xffedfa],
    note: 'At dusk, its fine fronds turn the color of lilac clouds.'
  },
  {
    name: 'Peach fans',
    likes: 'Sun',
    height: 0.164,
    form: 'fan',
    parents: [0, 1],
    colors: [0xa73974, 0xeb6383, 0xffae90, 0xffedaf],
    note: 'Folded pink fans shelter the smallest pieces of plankton.'
  },
  {
    name: 'Dew pearls',
    likes: 'Rain',
    height: 0.193,
    form: 'pearl',
    parents: [0, 2],
    colors: [0x045d8d, 0x149dd5, 0x6cecf8, 0xe6ffff],
    note: 'These shining beads are air bubbles. Leave them on the vine.'
  },
  {
    name: 'Dusk stars',
    likes: 'Night',
    height: 0.17,
    form: 'star',
    parents: [1, 2],
    colors: [0xa84c63, 0xf9815d, 0xffec6e, 0xfffee5],
    note: 'Blue stems full of yellow stars. Fish like to rest in their light.'
  },
  {
    name: 'Heart vine',
    likes: 'Sun',
    height: 0.192,
    form: 'heart',
    parents: [3, 4],
    colors: [0xa32d65, 0xe73777, 0xff7896, 0xffdce7],
    note: 'Sweet pink hearts grow in pairs along a curling stem.'
  },
  {
    name: 'Lotus wisps',
    likes: 'Night',
    height: 0.166,
    form: 'lotus',
    parents: [3, 5],
    colors: [0x974aa4, 0xde69cf, 0xffb5df, 0xfffeee],
    note: 'A little pink rosette curls around a pearl of light.'
  },
  {
    name: 'Polar plume',
    likes: 'Rain',
    height: 0.197,
    form: 'plume',
    parents: [4, 5],
    colors: [0x23609a, 0x18b5c2, 0x7dffcf, 0xf4fff3],
    note: 'A soft frosty plume waves even in a gentle current.'
  },
  {
    name: 'Rainbow kelp',
    likes: 'Sun',
    height: 0.21,
    form: 'prism',
    parents: [6, 7, 8],
    colors: [0x6441a0, 0x9381ed, 0x67f1cf, 0xfffee1],
    note: 'Three kinds of pollen wind together in one shining ribbon.'
  }
]
export type Meadow = { slots: number[]; growth: number[]; pollen: number[]; tended: number; news: number[] }
export const patches = ['Left', 'Middle', 'Right']
export const careWait = 30
export function newMeadow(): Meadow {
  return {
    slots: [-1, -1, -1],
    growth: plants.map(() => 0),
    pollen: plants.map((p) => (p.parents.length ? 0 : 1)),
    tended: -careWait,
    news: []
  }
}
export function validMeadow(m: Meadow, time: number) {
  const units = (a: number[]) =>
    Array.isArray(a) && a.length === plants.length && a.every((x) => Number.isFinite(x) && x >= 0 && x <= 1)
  const found = (n: number) => Number.isInteger(n) && !!plants[n] && m.pollen[n] === 1
  return (
    !!m &&
    units(m.growth) &&
    units(m.pollen) &&
    Number.isFinite(m.tended) &&
    m.tended >= -careWait &&
    m.tended <= time &&
    Array.isArray(m.slots) &&
    m.slots.length === 3 &&
    m.slots.every((n, i) => n === -1 || (found(n) && i === m.slots.indexOf(n))) &&
    Array.isArray(m.news) &&
    m.news.length <= plants.length &&
    m.news.every((n, i) => found(n) && plants[n].parents.length > 0 && i === m.news.indexOf(n)) &&
    plants.every(
      ({ parents }, id) =>
        (m.growth[id] === 0 || found(id)) &&
        (parents.length === 0
          ? found(id)
          : m.pollen[id] === 0 || parents.every((n) => found(n) && m.growth[n] === 1))
    )
  )
}
export function arrangeCutting(m: Meadow, slot: number, id: number) {
  if (
    !Number.isInteger(slot) ||
    slot < 0 ||
    slot >= 3 ||
    !Number.isInteger(id) ||
    (id !== -1 && m.pollen[id] !== 1) ||
    m.slots[slot] === id
  )
    return false
  const old = m.slots.indexOf(id)
  if (old >= 0 && id !== -1) m.slots[old] = m.slots[slot]
  m.slots[slot] = id
  return true
}
export function assemble(m: Meadow, id: number) {
  if (
    !Number.isInteger(id) ||
    !plants[id] ||
    m.pollen[id] === 1 ||
    plants[id].parents.some((n) => m.pollen[n] !== 1)
  )
    return false
  // Keep the third bed and any parents that were already in place.
  const parents = plants[id].parents
  let changed = false
  for (const n of parents) {
    if (m.slots.includes(n)) continue
    let slot = m.slots.indexOf(-1)
    if (slot < 0) slot = m.slots.findIndex((q) => !parents.includes(q))
    changed = arrangeCutting(m, slot, n) || changed
  }
  return changed
}
export function together(m: Meadow, id: number) {
  return plants[id].parents.every((n) => m.slots.includes(n))
}
export function canCross(m: Meadow, id: number) {
  return m.pollen[id] < 1 && plants[id].parents.every((n) => m.growth[n] === 1 && m.slots.includes(n))
}
export function canopy(m: Meadow) {
  let amount = 0
  for (const i of m.slots) if (i !== -1) amount += 0.1 + 0.9 * m.growth[i]
  return amount / 3
}
export const cuttingRate = (e: Ecology, id: number) => {
  const pref = plants[id].likes
  const weather = pref === 'Sun' ? e.daylight * (1 - 0.7 * e.cloud) : pref === 'Night' ? e.night : e.rain
  return ((0.68 + 0.32 * e.health) * (1 + 0.72 * weather)) / ((id < 3 ? 88 : 115) + id * 4)
}
export const crossRate = (e: Ecology, id: number) =>
  ((0.64 + 0.36 * e.health) * (1 + 0.52 * e.plankton)) / (69 + id * 9)
export function canTend(m: Meadow) {
  return m.slots.some((n) => n >= 0 && m.growth[n] < 1) || plants.some((_, id) => canCross(m, id))
}
// Return a signal only on a milestone. Graphs and countdowns can read
// intermediate progress without invalidating the keeper's open page.
export function cultivate(m: Meadow, e: Ecology, dt: number, care = false) {
  if (m.slots[0] === -1 && m.slots[1] === -1 && m.slots[2] === -1) return false
  if (care) {
    if (e.elapsed - m.tended + 1e-7 < careWait || !canTend(m)) return false
    m.tended = e.elapsed
  }
  let change = care
  for (const id of m.slots) {
    if (id < 0 || m.growth[id] >= 1) continue
    m.growth[id] = clamp(m.growth[id] + (care ? 0.2 : cuttingRate(e, id) * dt))
    if (m.growth[id] === 1) change = true
  }
  for (let i = 3; i < plants.length; i++) {
    if (!canCross(m, i)) continue
    m.pollen[i] = clamp(m.pollen[i] + (care ? 0.17 : crossRate(e, i) * dt))
    if (m.pollen[i] === 1) {
      change = true
      m.news.push(i)
    }
  }
  return change
}
