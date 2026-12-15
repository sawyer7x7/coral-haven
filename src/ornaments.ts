import type { Tank } from './tank.ts'
import type { Keeper, KeeperSave } from './keeper.ts'
import { levels } from './catalog.ts'

export type Side = 'left' | 'right'
export type Ornaments = { left: number; right: number; photo: number; bought: number[] }
export const dresser = (): Ornaments => ({ left: -1, right: -1, photo: 0, bought: [] })

type Progress = Pick<
  KeeperSave,
  'counts' | 'recipes' | 'ocean' | 'patchwork' | 'awards' | 'meadow' | 'glowList' | 'xp' | 'ornaments'
>
type Goal = { tip: string; target: number; count: (k: Progress) => number; link: string; button: string }
type Treasure = { name: string; note: string; goal?: Goal; sale?: { price: number; level: number } }
// The order is part of the save format. Rewards use permanent discoveries
// so changing the active garden, school or picture never loses a treasure.
export const treasures: Treasure[] = [
  { name: 'Fish frame', note: 'A pocket portrait in a maple frame. Choose any fish in your album.' },
  {
    name: 'Pocket reef',
    note: 'A little tide pool with a branch of peach coral.',
    goal: {
      tip: 'Plant three corals in Ecosystem.',
      target: 3,
      count: (k) => k.counts.plants,
      link: '!ecosystem',
      button: 'Ecosystem'
    }
  },
  {
    name: 'Star jar',
    note: 'Tiny stars from a few good games of catch.',
    goal: {
      tip: 'Play three rounds of star toss. Open a fish’s page and choose Play.',
      target: 3,
      count: (k) => k.counts.plays ?? 0,
      link: 'myfish',
      button: 'My fish'
    }
  },
  {
    name: 'Sunny pudding',
    note: 'A ceramic flan with a tiny cherry on top.',
    goal: {
      tip: 'Make three different recipes in the reef café.',
      target: 3,
      count: (k) => k.recipes?.length ?? 0,
      link: 'cafe',
      button: 'Reef café'
    }
  },
  {
    name: 'Moon lamp',
    note: 'A jellyfish night-light with a soft lavender glow.',
    goal: {
      tip: 'See all four visitors in Open water with Auto on.',
      target: 4,
      count: (k) => k.ocean?.seen.length ?? 0,
      link: 'wildlife',
      button: 'Open water'
    }
  },
  {
    name: 'Patch bunny',
    note: 'Made from the last few scraps of your first quilt.',
    goal: {
      tip: 'Sew twelve patches by helping your fish with their requests.',
      target: 12,
      count: (k) => k.patchwork?.made ?? 0,
      link: 'requests',
      button: 'Fish requests'
    }
  },
  {
    name: 'Gold cup',
    note: 'A tiny trophy with a pair of pearl handles.',
    goal: {
      tip: 'Win three ribbons at the Reef show.',
      target: 3,
      count: (k) => k.awards?.length ?? 0,
      link: 'fair',
      button: 'Reef show'
    }
  },
  {
    name: 'Kelp dome',
    note: 'A rainbow cutting grows beneath a glass bell.',
    goal: {
      tip: 'Discover Rainbow kelp in the Sea garden.',
      target: 1,
      count: (k) => Number(k.meadow?.pollen[9] === 1),
      link: 'meadow',
      button: 'Sea garden'
    }
  },
  {
    name: 'Glow globe',
    note: 'Six fireflies light up a miniature winter cottage.',
    goal: {
      tip: 'Collect all six glow mutations.',
      target: 6,
      count: (k) => k.glowList.length,
      link: 'glows',
      button: 'Glow journal'
    }
  },
  {
    name: 'Sailboat',
    note: 'A toy boat with striped sails, carved from a piece of driftwood.',
    sale: { price: 50, level: 1 }
  },
  {
    name: 'Music box',
    note: 'A lilac turntable with a tiny dancing sea otter.',
    sale: { price: 90, level: 3 }
  },
  {
    name: 'Snowbell train',
    note: 'A little steam engine from the snowy station.',
    sale: { price: 150, level: 6 }
  }
]
const valid = (id: number) => Number.isInteger(id) && id >= 0 && id < treasures.length
export function owned(k: Progress, id: number) {
  if (!valid(id)) return false
  const d = treasures[id]
  if (d.sale) return !!k.ornaments?.bought.includes(id)
  return !d.goal || d.goal.count(k) >= d.goal.target
}
export function validOrnaments(k: KeeperSave, size: number) {
  const o = k.ornaments
  if (o === undefined) return true
  return (
    !!o &&
    Number.isInteger(o.photo) &&
    o.photo >= 0 &&
    o.photo < size &&
    Array.isArray(o.bought) &&
    o.bought.length <= treasures.length &&
    new Set(o.bought).size === o.bought.length &&
    o.bought.every(
      (id) => valid(id) && treasures[id].sale && k.xp >= levels[treasures[id].sale!.level - 1][0]
    ) &&
    (o.left === -1 || (o.left !== o.right && owned(k, o.left))) &&
    (o.right === -1 || owned(k, o.right))
  )
}
export function purchaseTreasure(k: Keeper, id: number) {
  const deal = valid(id) && treasures[id].sale
  if (!deal || owned(k, id) || k.shells < deal.price || k.level < deal.level) return false
  k.shells -= deal.price
  k.ornaments.bought.push(id)
  k.counts.purchases++
  k.reward(0, 5)
  return true
}
export function picture(t: Tank, id: number) {
  const k = t.keeper
  if (!Number.isInteger(id) || id < 0 || id >= t.roster.length) return false
  k.ornaments.photo = id
  k.version++
  return true
}
export function displayTreasure(t: Tank, id: number, side: Side) {
  const k = t.keeper
  if ((side !== 'left' && side !== 'right') || (id !== -1 && !owned(k, id))) return false
  const o = k.ornaments
  const other = side === 'left' ? 'right' : 'left'
  if (id !== -1) {
    t.eco.prefs.sunroom = true
    if (o[other] === id) o[other] = o[side]
  }
  o[side] = id
  k.version++
  return true
}
