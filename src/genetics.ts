import type { Party } from './party.ts'
import type { Stamp } from './milestones.ts'
import type { Tracked } from './dreams.ts'
import type { Lullaby } from './lullaby.ts'
// The family album uses a small, fictional set of colour and personality
// cards. The first card of each pair is expressed. The second can surface in
// another generation. All rolls are made when an egg is started.
import { random } from './math.ts'

export const genes = ['color', 'pattern', 'tail', 'nature', 'glow'] as const
export type Gene = (typeof genes)[number]
export type Pair = [number, number]
export type Genome = Record<Gene, Pair>
export const labels: Record<Gene, string> = {
  color: 'Color',
  pattern: 'Markings',
  tail: 'Tail',
  nature: 'Personality',
  glow: 'Glow'
}
export const options: Record<Gene, string[]> = {
  color: ['Classic', 'Peach', 'Blueberry', 'Mint', 'Lilac', 'Honey', 'Rose', 'Ice pop'],
  pattern: ['Classic', 'Freckles', 'Hearts', 'Starlight', 'Stripes'],
  tail: ['Classic', 'Fan', 'Ribbon', 'Forked'],
  nature: ['Curious', 'Sleepy', 'Bubbly', 'Shy', 'Sociable', 'Playful'],
  glow: ['None', 'Firefly', 'Sakura', 'Stardust', 'Aurora', 'Moonbeam', 'Rainbow']
}
export const likes = [
  'Swims over to investigate ripples.',
  'Takes extra naps and swims at a softer pace.',
  'Blows little trails of bubbles as it swims.',
  'Prefers a quiet spot away from taps on the glass.',
  'Likes to swim alongside other fish of the same kind.',
  'Darts and bobs through the currents.'
]
export const shopHats = [
  'Sprout',
  'Daisy',
  'Red bow',
  'Crown',
  'Sailor cap',
  'Strawberry',
  'Baker hat',
  'Star bow',
  'Frog hood',
  'Jelly beret',
  'Moon hat',
  'Halo'
]
// Souvenir hats follow their island number. Keep shop indices stable for
// old outfits, patchwork quilts, gift requests and milestone pictures.
export const souvenirs = [
  'Crab pal',
  'Lotus bloom',
  'Cherry pair',
  'Gem crown',
  'Honey bee',
  'Saturn cap',
  'Snow bunny',
  'Pinwheel',
  'Fox mask',
  'Duckling'
]
export const trinkets = [...shopHats, ...souvenirs]
export const islandHat = (island: number) => shopHats.length + island
export const naturalChance = 1 / 8
export const wishPrice = 8
export const nurserySeconds = 32
export const growingTime = 180
// Store biological age so saves keep the same growth and sprite proportions.
export const youthScale = 8
export const ageAfter = (age: number, dt: number, lake: boolean) => {
  if (!lake || age >= growingTime) return age + dt
  const left = (growingTime - age) * youthScale
  return dt + 1e-8 >= left ? growingTime + Math.max(0, dt - left) : age + dt / youthScale
}
export const youthLeft = (age: number, lake: boolean) =>
  Math.max(0, growingTime - age) * (lake ? youthScale : 1)
export const restTime = 75
export const maxSwimmers = 30
export const maxResidents = 1000
export const nameLimit = 16
export type NestStory = { home: number; sky: 'Clear' | 'Rain' | 'Cloudy'; natural: boolean }
export type Profile = {
  nestStory?: NestStory
  parties?: Party[]
  keepsakes?: Stamp[]
  note?: string
  name: string
  spot?: number
  buddy?: number
  song?: Lullaby
  ribbon?: number
  dream?: number[]
  plan?: Tracked
  outings?: number
  genes: Genome
  sources?: number[]
  born: number
  origin: 'Founding fish' | 'Drifted in' | 'Adopted' | 'Hatched' | 'Reef family'
  parents: Pair | null
  generation: number
  mutation: boolean
  favorite: boolean
  bond: number
  hat: number
  petAt: number
  snackAt: number
  restUntil: number
}
export type Relative = { id: number; kind: number; profile: Profile }
export type Egg = {
  nestStory?: NestStory
  plan?: Tracked
  parents: Pair
  kind: number
  genes: Genome
  sources?: number[]
  mutation: boolean
  duration?: number
  start: number
  due: number
  cozyAt: number
  charm: boolean
  wish?: number
}
export const typeColor = [
  'Tangerine',
  'Cobalt',
  'Lemon',
  'Orchid',
  'Pearl',
  'Blush',
  'Guava',
  'Seafoam',
  'Biscuit',
  'Grape',
  'Silver',
  'Apricot',
  'Lagoon',
  'Butter',
  'Vermilion',
  'Biscotti',
  'Marigold',
  'Kingfisher',
  'Petal'
]
export const classicMarks = [
  'Bands',
  'Saddle',
  'Sunspots',
  'Waves',
  'Bands',
  'Bands',
  'Silver tips',
  'Silver tips',
  'Dark spots',
  'Split',
  'Star bands',
  'Midnight mask',
  'Swirls',
  'Pearl dots',
  'Calico',
  'Panda mask',
  'Dipped fins',
  'Spangles',
  'Dewdrops'
]
export function word(key: Gene, value: number, kind: number) {
  if (!value && key === 'color') return typeColor[kind]
  if (!value && key === 'pattern') return classicMarks[kind]
  return options[key][value]
}
export const properNames = [
  'Mochi',
  'Pip',
  'Boba',
  'Sunny',
  'Plum',
  'Domino',
  'Peaches',
  'Yuzu',
  'Splash',
  'Rosie',
  'Nori',
  'Fizzy',
  'Dumpling',
  'Biscuit',
  'Clover',
  'Suki',
  'Miso',
  'Melon',
  'Bean',
  'Puddle',
  'Taffy',
  'Fern',
  'Wasabi',
  'Noodle',
  'Poppy',
  'Mallow',
  'Pico',
  'Lumi',
  'Sage',
  'Pippa',
  'Waffle',
  'Marble',
  'Pebble',
  'Berry',
  'Chai',
  'Taro',
  'Mimi',
  'Dew',
  'Bun',
  'Sprinkle',
  'Kiwi',
  'Nimbus',
  'Jelly',
  'Fig',
  'Buttercup',
  'Ripple',
  'Loaf',
  'Twinkle',
  'Tofu',
  'Coco',
  'Mango',
  'Tilly',
  'Wisp',
  'Winnie',
  'Cinnamon',
  'Sesame',
  'Honey',
  'Bonbon',
  'Basil',
  'Jam',
  'Peanut',
  'Dottie',
  'Lilac',
  'Toto'
]
export function nextName(id: number) {
  const cycle = Math.floor(id / properNames.length)
  return properNames[id % properNames.length] + (cycle ? ' ' + (cycle + 1) : '')
}
export function cleanName(s: string) {
  return Array.from(
    s
      .replace(/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g, '')
      .trim()
      .replace(/\s+/g, ' ')
  )
    .slice(0, nameLimit)
    .join('')
}

export function founder(id: number, kind: number): Genome {
  const rng = random(60518 + id * 193 + kind * 31)
  const pick = (n: number) => Math.floor(rng() * n)
  return {
    color: [0, id === 0 ? 3 : id === 1 ? 6 : 1 + pick(7)],
    pattern: [0, id === 0 ? 2 : id === 1 ? 3 : 1 + pick(4)],
    tail: [0, id === 0 ? 1 : id === 1 ? 2 : 1 + pick(3)],
    nature: [id === 0 ? 0 : id === 1 ? 5 : (id * 5 + kind * 4 + 2) % 6, pick(6)],
    glow: [0, 0]
  }
}
export function profile(
  id: number,
  kind: number,
  day: number,
  origin: Profile['origin'] = 'Founding fish',
  genome = founder(id, kind)
): Profile {
  return {
    name: nextName(id),
    genes: genome,
    origin,
    born: day,
    generation: 1,
    parents: null,
    mutation: false,
    favorite: false,
    bond: 0,
    hat: -1,
    petAt: -100,
    snackAt: -100,
    restUntil: 0
  }
}
export function validGenes(g: Genome) {
  return (
    !!g &&
    genes.every(
      (k) =>
        Array.isArray(g[k]) &&
        g[k].length === 2 &&
        g[k].every((n) => Number.isInteger(n) && n >= 0 && n < options[k].length)
    )
  )
}

export function freshGlows(a: Genome, b: Genome) {
  return options.glow.map((_, i) => i).filter((i) => i && !a.glow.includes(i) && !b.glow.includes(i))
}

export function hatchGenes(a: Genome, b: Genome, rng: () => number, charm: boolean, wish = 0) {
  const result = {} as Genome
  // Three bits per trait preserve both chosen card slots and which
  // parent supplied the expressed card, even when the values match.
  const sources: number[] = []
  for (const k of genes) {
    const x = rng() < 0.5 ? 0 : 1,
      y = rng() < 0.5 ? 0 : 1,
      reverse = rng() < 0.5 ? 0 : 1
    const left = a[k][x],
      right = b[k][y]
    sources.push(x + 2 * y + 4 * reverse)
    result[k] = reverse ? [right, left] : [left, right]
  }
  const mutation = charm || rng() < naturalChance
  if (mutation) {
    // Magical mutations introduce a new visible glow. Keep the original
    // second card, so the other parent's glow can still appear later.
    const pool = freshGlows(a, b)
    result.glow[0] = charm && pool.includes(wish) ? wish : pool[Math.floor(rng() * pool.length)]
  }
  return { genes: result, mutation, sources }
}

// Predict the actual roll, including hidden marks and the chance of a
// brand new glow. Probabilities are kept exact until formatted for display.
export function outcomes(k: Gene, a: Genome, b: Genome, charm: boolean, wish = 0) {
  const possible = new Map<number, number>()
  const chance = k === 'glow' ? (charm ? 1 : naturalChance) : 0
  const add = (n: number, p: number) => {
    if (p > 0) possible.set(n, (possible.get(n) ?? 0) + p)
  }
  const cards = [...a[k], ...b[k]]
  for (const n of cards) add(n, (1 - chance) / 4)
  if (chance) {
    const other = freshGlows(a, b)
    if (charm && other.includes(wish)) add(wish, 1)
    else for (const n of other) add(n, chance / other.length)
  }
  return [...possible].sort((a, b) => b[1] - a[1])
}
export function ancestors(f: Relative, all: Relative[]) {
  const family = new Set<number>(),
    queue = [f.id]
  while (queue.length) {
    const id = queue.pop()!
    if (family.has(id)) continue
    family.add(id)
    const parents = all[id]?.profile.parents
    if (parents) queue.push(...parents)
  }
  return family
}
export function related(a: Relative, b: Relative, all: Relative[]) {
  if (a.id === b.id) return true
  if (!a.profile.parents && !b.profile.parents) return false
  const kin = ancestors(a, all)
  for (const id of ancestors(b, all)) if (kin.has(id)) return true
  return false
}
export function kinship(a: Relative, b: Relative) {
  return a.profile.parents?.includes(b.id) || b.profile.parents?.includes(a.id)
}
export function recordParents(p: Profile, a: Relative, b: Relative, mutation: boolean) {
  p.parents = [a.id, b.id]
  p.generation = 1 + Math.max(a.profile.generation, b.profile.generation)
  p.mutation = mutation
}

// Some shoals arrive as families. Their descendants share the classic
// markings of one parent and carry a second, hidden colour card.
export function earlyFamily(f: Relative, all: Relative[]) {
  const pair: Record<number, Pair> = {
    12: [9, 10],
    13: [9, 10],
    20: [16, 17],
    21: [18, 19],
    22: [20, 21],
    23: [20, 21]
  }
  const ids = pair[f.id]
  if (!ids) return
  const [a, b] = ids.map((id) => all[id])
  const p = f.profile
  p.origin = 'Reef family'
  recordParents(p, a, b, false)
  p.sources = genes.map(() => 2 * (f.id % 2))
  for (const k of genes) p.genes[k] = [a.profile.genes[k][0], b.profile.genes[k][f.id % 2]]
}

type Lineage = Pick<Profile, 'genes' | 'mutation' | 'sources'>
export type Source = { parent: 0 | 1; slot: 0 | 1 }
export function cardSource(bits: number, display: number): Source {
  const parent = ((bits >> 2) ^ display) as 0 | 1
  return { parent, slot: ((bits >> parent) & 1) as 0 | 1 }
}
function matches(child: Lineage, key: Gene, parents: Genome[], bits: number) {
  for (const side of [0, 1]) {
    if (side === 0 && key === 'glow' && child.mutation) continue
    const { parent, slot } = cardSource(bits, side)
    if (parents[parent][key][slot] !== child.genes[key][side]) return false
  }
  return true
}
export function validLineage(child: Lineage, a: Genome, b: Genome) {
  const src = child.sources
  return (
    src === undefined ||
    (Array.isArray(src) &&
      src.length === genes.length &&
      src.every(
        (bits, i) => Number.isInteger(bits) && bits >= 0 && bits < 8 && matches(child, genes[i], [a, b], bits)
      ))
  )
}
// Earlier albums kept the rolled cards only. Never guess which copy of a
// repeated card was passed down. Show its parent if that much is certain.
export function inheritance(child: Lineage, key: Gene, display: number, parents: Genome[]) {
  if (display === 0 && key === 'glow' && child.mutation) return 'new'
  if (child.sources) return cardSource(child.sources[genes.indexOf(key)], display)
  const paths: Source[] = []
  for (let n = 0; n < 8; n++) if (matches(child, key, parents, n)) paths.push(cardSource(n, display))
  if (!paths.length) return null
  const pick = paths[0]
  if (paths.some((p) => p.parent !== pick.parent)) return 'either'
  return { parent: pick.parent, slot: paths.some((p) => p.slot !== pick.slot) ? null : pick.slot }
}
