import type { Fish } from './tank.ts'
import { constellation, constellations } from './constellations.ts'
import { genes, options, word, trinkets } from './genetics.ts'
import type { Gene } from './genetics.ts'
import { arrivals, species } from './species.ts'
import { recipes, favoriteDish } from './tea.ts'

export const orders = ['Favorites first', 'Newest', 'Name', 'Friendship', 'Generation', 'Species'] as const
export type Order = (typeof orders)[number]
export type Selection = { key: Gene; choice: number; slot: 0 | 1 }
export type Counts = { seen: number; carried: number }
export type Album = Record<Gene, Counts[]>

// A carried card and an expressed card can have the same value. Count that
// fish once in each column, never twice within the same column.
export function indexCards(fish: Fish[]) {
  const table = {} as Album
  for (const key of genes) {
    const row = (table[key] = options[key].map(() => ({ seen: 0, carried: 0 })))
    for (const f of fish) {
      const [a, b] = f.profile.genes[key]
      row[a].seen++
      row[b].carried++
    }
  }
  return table
}
export function inCard(f: Fish, s: Selection | null) {
  return !s || f.profile.genes[s.key][s.slot] === s.choice
}

const collator = new Intl.Collator('en', { numeric: true, sensitivity: 'base' })
export function orderBy(mode: Order, a: Fish, b: Fish): number {
  const p = a.profile,
    q = b.profile
  switch (mode) {
    case 'Newest':
      return b.id - a.id
    case 'Name':
      return collator.compare(p.name, q.name) || a.id - b.id
    case 'Species':
      return collator.compare(species[a.kind].name, species[b.kind].name) || orderBy('Name', a, b)
    case 'Friendship':
      return q.bond - p.bond || b.id - a.id
    case 'Generation':
      return q.generation - p.generation || b.id - a.id
    case 'Favorites first':
      return (
        Number(q.favorite) - Number(p.favorite) ||
        (b.id >= arrivals.length ||
        a.id >= arrivals.length ||
        ['Adopted', 'Hatched'].includes(p.origin) ||
        ['Adopted', 'Hatched'].includes(q.origin)
          ? b.id - a.id
          : a.id - b.id)
      )
  }
}
const simple = (s: string) => s.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '')
export function searchFish(text: string) {
  const words = simple(text).trim().split(/\s+/).filter(Boolean)
  return (f: Fish) => {
    if (!words.length) return true
    const p = f.profile,
      g = p.genes
    const data = simple(
      [
        p.name,
        recipes[favoriteDish(g)].name,
        species[f.kind].name,
        species[f.kind].latin,
        ...genes.map((key) => (key === 'glow' && !g[key][0] ? '' : word(key, g[key][0], f.kind))),
        constellations[constellation(g.glow)]?.[0] ?? '',
        p.hat < 0 ? '' : trinkets[p.hat],
        p.origin,
        'gen ' + p.generation
      ].join(' ')
    )
    return words.every((w) => data.includes(w))
  }
}
