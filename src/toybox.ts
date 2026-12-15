import type { Fish } from './tank.ts'
import type { Genome } from './genetics.ts'
import { levels } from './catalog.ts'
import type { Keeper } from './keeper.ts'

// Personalities are inherited. A fish's favorite toy follows its visible
// personality, while the hidden personality still sets its favorite recipe.
export const toys = [
  {
    name: 'Beach ball',
    price: 0,
    level: 1,
    friends: 0,
    nature: 5,
    desc: 'A lively striped ball. It spins as it rolls and bounces off the glass.'
  },
  {
    name: 'Puddle duck',
    price: 35,
    level: 1,
    friends: 0,
    nature: 2,
    desc: 'A little yellow duck. Each tap sends it bobbing up with a trail of bubbles.'
  },
  {
    name: 'Bubble sub',
    price: 55,
    level: 3,
    friends: 2,
    nature: 0,
    desc: 'A tiny propeller sends it across the tank. Give it a tap to reverse course.'
  },
  {
    name: 'Pinwheel',
    price: 70,
    level: 4,
    friends: 4,
    nature: 3,
    desc: 'The fins turn in the current. Try stirring the water beside it.'
  },
  {
    name: 'Star bell',
    price: 90,
    level: 5,
    friends: 6,
    nature: 4,
    desc: 'A floating bell with a velvet bow. Each nudge rings a new note with sound effects on.'
  },
  {
    name: 'Cloud sheep',
    price: 120,
    level: 7,
    friends: 9,
    nature: 1,
    desc: 'A soft woolly cloud. It glides down through the water, scattering tiny stars.'
  }
] as const
const favorites = toys.map((_, nature) => toys.findIndex((t) => t.nature === nature))
export const favoriteToy = (g: Genome) => favorites[g.nature[0]]
export type ToyBox = {
  owned: number[]
  selected: number
  // One bit per toy, one entry per fish. No need to store a physics
  // history. On load the active toy drifts in again.
  turns: number[]
}
export const newBox = (): ToyBox => ({ owned: [0], selected: -1, turns: [] })
export function players(box: ToyBox, id = -1) {
  return box.turns.reduce((count, n) => count + Number(!!(id < 0 ? n : n & (1 << id))), 0)
}
export const owns = (box: ToyBox, n: number) => box.owned.includes(n)
export const tried = (box: ToyBox, f: Fish, n: number) => !!(box.turns[f.id] & (1 << n))
export function validBox(box: ToyBox | undefined, n: number, xp: number, purchases: number) {
  if (box === undefined) return true
  if (
    !box ||
    !Array.isArray(box.owned) ||
    box.owned.length > toys.length ||
    new Set(box.owned).size !== box.owned.length ||
    !box.owned.includes(0) ||
    !box.owned.every((id) => Number.isInteger(id) && id >= 0 && id < toys.length) ||
    !(box.selected === -1 || box.owned.includes(box.selected)) ||
    !Array.isArray(box.turns) ||
    box.turns.length > n
  )
    return false
  if (purchases < box.owned.length - 1) return false
  const total = players(box)
  if (!box.owned.every((id) => total >= toys[id].friends || xp >= levels[toys[id].level - 1][0])) return false
  const mask = box.owned.reduce((s, i) => s | (1 << i), 0)
  return box.turns.every(
    (bits) => Number.isInteger(bits) && bits >= 0 && bits <= mask && (bits & mask) === bits
  )
}
export function available(k: Keeper, id: number) {
  const item = toys[id]
  return !!item && (owns(k.toys, id) || k.level >= item.level || players(k.toys) >= item.friends)
}
export function purchaseToy(k: Keeper, id: number) {
  const t = toys[id]
  if (!Number.isInteger(id) || !t || owns(k.toys, id) || !available(k, id) || k.shells < t.price) return false
  k.shells -= t.price
  k.toys.owned.push(id)
  k.counts.purchases++
  k.reward(0, 5)
  return true
}
export function checkIn(box: ToyBox, f: Fish, id: number) {
  if (!owns(box, id) || tried(box, f, id)) return false
  while (box.turns.length <= f.id) box.turns.push(0)
  box.turns[f.id] |= 1 << id
  return true
}
