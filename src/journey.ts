import { allFinds, settled } from './shallows.ts'
import { maxResidents, maxSwimmers, nurserySeconds, restTime } from './genetics.ts'
import { validGroup } from './schools.ts'
import { validItems, type Furnishing } from './layout.ts'
import type { Keeper } from './keeper.ts'
import type { WindowView } from './sunroom.ts'

// Each display remembers a school and an arrangement. Every member belongs
// to the same permanent album so family links and eggs survive every move.
// The current display uses the live fish and cabinet, never a second copy.
export type DisplayCase = { members: number[]; items: Furnishing[] }
export type Journey = {
  current: number
  homes: (DisplayCase | null)[]
  gear: number[]
}
export const newJourney = (): Journey => ({ current: 0, homes: [null], gear: equipment.map(() => 0) })
export const firstShells = 55
export const vessels = [
  {
    name: 'Pebble Pool',
    capacity: 4,
    price: 0,
    level: 1,
    residents: 2,
    goals: 0,
    landmark: 'A little stone cottage under the lilies.',
    reward: 'Two clownfish and a star charm'
  },
  {
    name: 'Fern Hollow',
    capacity: 7,
    price: 70,
    level: 2,
    residents: 3,
    goals: 1,
    landmark: 'A mossy woodland of ferns and driftwood.',
    reward: 'Tea garden window'
  },
  {
    name: 'Pearl Garden',
    capacity: 11,
    price: 145,
    level: 4,
    residents: 5,
    goals: 4,
    landmark: 'A sleepy pearl nestled in a pink shell.',
    reward: 'A free star charm'
  },
  {
    name: 'Lantern Lake',
    capacity: 16,
    price: 255,
    level: 6,
    residents: 8,
    goals: 7,
    landmark: 'A quiet bridge hung with golden lights.',
    reward: 'Pine lodge window'
  },
  {
    name: 'Sky Terrace',
    capacity: 22,
    price: 425,
    level: 8,
    residents: 12,
    goals: 11,
    landmark: 'A hilltop windmill above a sea of clouds.',
    reward: 'City lights window'
  },
  {
    name: 'Moon Palace',
    capacity: maxSwimmers,
    price: 680,
    level: 10,
    residents: 17,
    goals: 15,
    landmark: 'A palace of stars at the end of the tide.',
    reward: 'Seasonal windows and a 1,000-fish album'
  }
] as const
export const windowLevels: Record<WindowView, number> = { Coast: 0, Garden: 1, Lodge: 3, City: 4, Seasonal: 5 }
export const lastTank = vessels.length - 1
// A new tank is an independent home, with permanent places to live in
// addition to the spaces in the older tanks. Display-only saves keep
// the original price list and one shared school.
const homePrices = [0, 235, 750, 1850, 3950, 7500]
const populations = [1, 3, 6, 10, 16, 24]
export const familyGoal = (id: number) => populations[id] ?? 30
export function tankPrice(k: Keeper, id: number) {
  return k.life?.single ? homePrices[id] : vessels[id].price
}
export const depth = (j?: Journey) => (j ? j.homes.length - 1 : lastTank)
export const swimLimit = (j?: Journey) => vessels[depth(j)].capacity
export const albumLimit = (j?: Journey, separate = false) =>
  depth(j) === lastTank
    ? maxResidents
    : separate && j
      ? j.homes.reduce((n, _, i) => n + vessels[i].capacity, 0)
      : swimLimit(j)
export const unlocked = (v: WindowView, j?: Journey) => depth(j) >= windowLevels[v]

export const income = (n: number) => 5 + n * 2
export const warmth = (n: number) => nurserySeconds - 6 * n
export const cooldown = (n: number) => restTime - 10 * n
export const harvestSpeed = (n: number) => 1 + 0.25 * n
export const equipment = [
  {
    name: 'Shell basket',
    amount: (n: number) => income(n) + ' shells per minute',
    prices: [45, 120, 265],
    stages: [0, 1, 3]
  },
  {
    name: 'Nest lamp',
    amount: (n: number) => warmth(n) + 's to hatch · ' + cooldown(n) + 's rest',
    prices: [55, 125, 230],
    stages: [0, 2, 4]
  },
  {
    name: 'Pearl wheel',
    amount: (n: number) => Math.round(100 * harvestSpeed(n)) + '% pearl growth',
    prices: [65, 155, 280],
    stages: [1, 2, 4]
  }
] as const

// Either raising a varied family or letting wildlife settle is enough.
export const sightingsNeeded = [0, 1, 3, 6, 9, 12]
export function tankGoals(k: Keeper, fish: number, id: number) {
  const v = vessels[id]
  if (k.life?.single && id > 0) {
    const latest = k.life.places[id - 1]
    return [
      { now: fish, target: familyGoal(id), label: 'Fish in your care', action: 'nursery', button: 'Family' },
      {
        now: latest ? [0, 1, 2].filter((n) => settled(id - 1, latest, n)).length : 0,
        target: 3,
        label: vessels[id - 1].name + ' habitats',
        action: 'habitats',
        button: 'Explore'
      },
      {
        now: k.life.project.filter((i) => i < id).length,
        target: id,
        label: 'Shores restored',
        action: 'habitats',
        button: 'Restore'
      },
      { now: k.shells, target: tankPrice(k, id), label: 'Shells saved', action: 'habitats', button: 'Income' }
    ]
  }
  const finds = k.life ? allFinds(k.life).length : 0
  const natural =
    !!k.life &&
    k.claimed.length < v.goals &&
    (finds >= sightingsNeeded[id] || finds / sightingsNeeded[id] >= k.claimed.length / v.goals)
  return [
    { now: fish, target: v.residents, label: 'Fish in your album', action: 'nursery', button: 'Breed' },
    { now: k.level, target: v.level, label: 'Keeper level', action: 'progress', button: 'Earn XP' },
    natural
      ? {
          now: finds,
          target: sightingsNeeded[id],
          label: 'Wildlife seen',
          action: 'habitats',
          button: 'Habitat'
        }
      : { now: k.claimed.length, target: v.goals, label: 'Milestones', action: 'progress', button: 'Goals' },
    { now: k.shells, target: tankPrice(k, id), label: 'Shells saved', action: 'progress', button: 'Earn' }
  ]
}

export function validJourney(
  j: Journey,
  n: number,
  egg: boolean,
  inventory: Furnishing[],
  view?: WindowView,
  separate = false
) {
  const index = (i: number, length: number) => Number.isInteger(i) && i >= 0 && i < length
  if (
    !j ||
    !Array.isArray(j.homes) ||
    j.homes.length > vessels.length ||
    !index(j.current, j.homes.length) ||
    n + Number(egg) > albumLimit(j, separate) ||
    !Array.isArray(j.gear) ||
    j.gear.length !== equipment.length ||
    !validItems(inventory) ||
    (view !== undefined && !unlocked(view, j))
  )
    return false
  if (
    !equipment.every(({ prices, stages }, i) => {
      const value = j.gear[i]
      return index(value, prices.length + 1) && (value === 0 || depth(j) >= stages[value - 1])
    })
  )
    return false
  return j.homes.every((room, i) =>
    i === j.current
      ? room === null
      : !!room &&
        validGroup({ place: null, members: room.members }, n, [0]) &&
        validItems(room.items) &&
        room.items.every((d) => inventory.some((o) => d.index === o.index))
  )
}
