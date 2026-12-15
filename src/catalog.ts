import { projects, shopDecorCount } from './garden.ts'
import { places } from './scenery.ts'
import { founder, genes, options, shopHats, word } from './genetics.ts'
import type { Target } from './planner.ts'
import type { Genome } from './genetics.ts'

export const categories = ['Fish', 'Decor', 'Hats', 'Scenes', 'Supplies'] as const
export type Category = (typeof categories)[number]
export const supplies = ['Berry bites', 'Star charm', 'Cozy cocoa'] as const
export type Stock = 'bites' | 'charm' | 'cocoa'
export const decorations = [
  {
    name: 'Pearl cottage',
    price: 45,
    level: 1,
    u: 0.337,
    v: 0.778,
    h: 0.151,
    info: 'A little shell home with warm windows and a ruby roof.'
  },
  {
    name: 'Treasure chest',
    price: 40,
    level: 1,
    u: 0.69,
    v: 0.767,
    h: 0.128,
    info: 'A sandy chest full of glistening treasure.'
  },
  {
    name: 'Jelly lantern',
    price: 55,
    level: 1,
    u: 0.094,
    v: 0.286,
    h: 0.136,
    info: 'A floating friend that gives off a soft pink glow.'
  },
  {
    name: 'Coral castle',
    price: 85,
    level: 2,
    u: 0.232,
    v: 0.738,
    h: 0.186,
    info: 'A tiny two-towered castle with strawberry spires.'
  },
  {
    name: 'Tea garden',
    price: 80,
    level: 3,
    u: 0.792,
    v: 0.735,
    h: 0.16,
    info: 'A garden of miniature mushrooms inside a teacup.'
  },
  {
    name: 'Moon cradle',
    price: 120,
    level: 5,
    u: 0.831,
    v: 0.365,
    h: 0.158,
    info: 'A sleepy crescent with a dangling golden star.'
  },
  ...projects.map((d) => ({ ...d, price: 0, level: 1 }))
]
type FishOffer = { kind: number; color: number; mark: number; tail: number; nature: number }
type Listing = {
  id: string
  name: string
  price: number
  level: number
  info: string
  category: Category
  art: number
  fish?: FishOffer
  stock?: Stock
  quantity?: number
}
const fishData: [string, number, number, number, number, number, number, number][] = [
  ['Cotton candy', 1, 6, 2, 1, 2, 55, 1],
  ['Mint chip', 0, 3, 1, 3, 0, 45, 1],
  ['Lemon drop', 3, 5, 3, 2, 1, 60, 1],
  ['Peach pudding', 5, 1, 2, 1, 4, 65, 1],
  ['Grape soda', 4, 4, 3, 2, 5, 70, 2],
  ['Ocean sorbet', 2, 7, 1, 3, 3, 85, 2],
  ['Bluebell', 6, 2, 4, 2, 4, 80, 3],
  ['Apricot fizz', 7, 1, 2, 1, 2, 75, 3],
  ['Snow blossom', 0, 7, 3, 2, 1, 110, 4],
  ['Puff pastry', 8, 0, 0, 0, 0, 70, 1],
  ['Grape jelly', 9, 0, 0, 0, 5, 75, 2],
  ['Silver sail', 10, 0, 0, 0, 4, 85, 3],
  ['Orange zest', 11, 0, 0, 0, 3, 95, 5],
  ['Mint swirl', 12, 0, 0, 0, 2, 115, 7],
  ['Butter bean', 13, 0, 0, 0, 1, 130, 9],
  ['Maple koi', 14, 0, 0, 0, 0, 55, 11],
  ['Panda cory', 15, 0, 0, 0, 4, 65, 12],
  ['Gold fantail', 16, 0, 0, 0, 5, 75, 13],
  ['Silk betta', 17, 0, 0, 0, 2, 95, 14],
  ['Axolotl', 18, 0, 0, 0, 1, 125, 15]
]
export const catalog: Listing[] = [
  ...fishData.map(([name, kind, color, mark, tail, nature, price, level], i) => ({
    id: 'fish' + i,
    category: 'Fish' as const,
    name,
    price,
    level,
    info: options.nature[nature] + ' · ' + word('pattern', mark, kind),
    art: i,
    fish: { kind, color, mark, tail, nature }
  })),
  ...decorations
    .slice(0, shopDecorCount)
    .map((o, i) => ({ ...o, id: 'decor' + i, category: 'Decor' as const, art: i })),
  ...shopHats.map((name, i) => ({
    id: 'hat' + i,
    category: 'Hats' as const,
    name,
    price: [20, 30, 35, 90, 55, 75, 55, 45, 85, 110, 140, 160][i],
    level: [1, 1, 1, 4, 2, 3, 5, 4, 5, 7, 9, 10][i],
    art: i,
    info: 'Unlock this hat for every fish. Change hats on any fish’s profile.'
  })),
  ...places.map((p, i) => ({ ...p, id: 'scene' + i, art: i, category: 'Scenes' as const })),
  {
    id: 'bites',
    name: supplies[0],
    category: 'Supplies',
    price: 15,
    level: 1,
    art: 0,
    stock: 'bites',
    quantity: 3,
    info: 'Serve plain or bake a favorite for two hearts in the reef café. Open any fish’s profile to start.'
  },
  {
    id: 'charm',
    name: supplies[1],
    category: 'Supplies',
    price: 70,
    level: 1,
    art: 1,
    stock: 'charm',
    quantity: 1,
    info: 'Use when pairing to guarantee a brand new glow mutation.'
  },
  {
    id: 'cocoa',
    name: supplies[2],
    category: 'Supplies',
    price: 30,
    level: 1,
    art: 2,
    stock: 'cocoa',
    quantity: 1,
    info: 'Help one baby grow into an adult right away.'
  }
]
export type Product = (typeof catalog)[number]
export function listing(id: string) {
  return catalog.find((item) => item.id === id)
}
export const orderFee = 25
export function canOrder(p: Product, order: Target) {
  return !!(
    p.fish &&
    order &&
    genes.includes(order.key) &&
    order.key !== 'glow' &&
    Number.isInteger(order.choice) &&
    order.choice >= 0 &&
    order.choice < options[order.key].length
  )
}
export function quote(p: Product, id: number, order?: Target) {
  if (order === undefined) return p.price
  if (!canOrder(p, order)) return Infinity
  const inherited = variety(p.fish!, id)[order.key][1]
  return inherited === order.choice ? p.price : p.price + orderFee
}
export function variety(offer: FishOffer, id: number, order?: Target): Genome {
  const g = founder(id, offer.kind)
  g.color[0] = offer.color
  g.pattern[0] = offer.mark
  g.tail[0] = offer.tail
  g.nature[0] = offer.nature
  if (order) g[order.key][1] = order.choice
  return g
}
export const levels = [
  [0, 'Pebble scout'],
  [35, 'Shell seeker'],
  [100, 'Reef friend'],
  [210, 'Coral gardener'],
  [365, 'Pearl keeper'],
  [570, 'Tide whisperer'],
  [840, 'Lagoon guide'],
  [1180, 'Star collector'],
  [1600, 'Moon guardian'],
  [2100, 'Haven keeper'],
  [2700, 'Pond explorer'],
  [3450, 'Pebble painter'],
  [4350, 'Lily tender'],
  [5400, 'Bubble weaver'],
  [6600, 'Pond guardian']
] as const
export const stats = [
  'feeds',
  'pats',
  'plants',
  'greetings',
  'purchases',
  'adopted',
  'decor',
  'hats',
  'treats',
  'hatches',
  'mutations',
  'besties',
  'generations',
  'found',
  'minutes',
  'follows',
  'grown',
  'plays',
  'pearls',
  'crafts',
  'parcels',
  'stamps',
  'moments',
  'offshore',
  'dreamers',
  'pond',
  'parties'
] as const
export type Stat = (typeof stats)[number]
export type Quest = {
  id: string
  label: string
  key: Stat
  target: number
  pay: number
  xp: number
  hint: string
}
function goal(
  id: string,
  label: string,
  key: Stat,
  target: number,
  pay: number,
  xp: number,
  hint: string
): Quest {
  return { id, label, key, target, pay, xp, hint }
}
export const goals = [
  goal('snack', 'Dinner time', 'feeds', 1, 15, 10, 'Feed your school.'),
  goal('friend', 'A little hello', 'greetings', 1, 10, 10, 'Tap the crab, clam or starfish.'),
  goal('pat', 'Getting to know you', 'pats', 1, 15, 10, 'Open a fish’s profile and give it a pat.'),
  goal('adopt', 'New neighbor', 'adopted', 1, 20, 15, 'Adopt a fish in the shop.'),
  goal('hatch', 'Tiny fins', 'hatches', 1, 30, 25, 'Hatch a baby in the nursery.'),
  goal('garden', 'Green thumb', 'plants', 1, 15, 15, 'Plant coral in Ecosystem.'),
  goal('fancy', 'Dress up', 'hats', 1, 15, 10, 'Give a fish its very first hat.'),
  goal('cozy', 'Home sweet home', 'decor', 1, 20, 15, 'Bring home a decoration.'),
  goal('stars', 'Catch a star', 'plays', 1, 20, 15, 'Choose Play on a fish and finish a round of star toss.'),
  goal('tour', 'Follow the leader', 'follows', 1, 10, 10, 'Follow a swimmer from its profile.'),
  goal('mutation', 'A new glow', 'mutations', 1, 30, 20, 'Hatch a baby with a mutation.'),
  goal('grown', 'Growing up', 'grown', 1, 20, 15, 'Raise a hatchling to adulthood.'),
  goal('bond', 'Best friends', 'besties', 1, 30, 20, 'Fill all five hearts on a fish.'),
  goal('tea', 'Tea party', 'treats', 3, 15, 10, 'Serve three treats in the café.'),
  goal('love', 'Big family', 'hatches', 5, 60, 50, 'Hatch five babies in the nursery.'),
  goal('line', 'Family legacy', 'generations', 3, 65, 55, 'Hatch a third generation fish.'),
  goal('collector', 'Shimmer collection', 'found', 3, 75, 70, 'Discover three different glow mutations.'),
  goal('hours', 'Slow afternoon', 'minutes', 60, 70, 55, 'Watch your reef for one hour in total.'),
  goal('pearl', 'First harvest', 'pearls', 3, 20, 20, 'Collect three pearls from your coral garden.'),
  goal('make', 'Pearl artisan', 'crafts', 2, 35, 25, 'Craft two decorations in the workshop.'),
  goal(
    'post',
    'A little parcel',
    'parcels',
    1,
    20,
    15,
    'Pack a café parcel for a visitor in Garden → Pearl post.'
  ),
  goal(
    'stamps',
    'Stamp collector',
    'stamps',
    6,
    65,
    60,
    'Send a parcel to each guest to collect all six stamps.'
  ),
  goal('moments', 'Cozy corners', 'moments', 3, 35, 30, 'Watch fish play at three different spots.'),
  goal('decorator', 'Interior designer', 'decor', 6, 95, 85, 'Collect six decorations for your reef.'),
  goal('five', 'Family reunion', 'generations', 5, 120, 100, 'Hatch a fifth generation fish.'),
  goal('studio', 'Master crafter', 'crafts', 6, 75, 60, 'Craft every workshop decoration.'),
  goal(
    'mementos',
    'Every little moment',
    'moments',
    15,
    155,
    110,
    'Collect a cozy moment at each friend and decoration.'
  ),
  goal(
    'voyage',
    'Over the waves',
    'offshore',
    2,
    50,
    40,
    'Adopt two different species in Shop → Fish → Offshore.'
  ),
  goal(
    'passport',
    'Offshore explorer',
    'offshore',
    6,
    165,
    115,
    'Welcome all six offshore species. Lagoon fish count too.'
  ),
  goal(
    'dream',
    'Sweet dreams',
    'dreamers',
    1,
    80,
    70,
    'Pin a Dream fish with at least two traits in the nursery. Hatch a baby that shows every one.'
  ),
  goal(
    'party',
    'Three little wishes',
    'parties',
    1,
    15,
    10,
    'Open a fish’s scrapbook, start a party and blow out the candle with two guests.'
  ),
  goal(
    'lilypads',
    'By the lily pads',
    'pond',
    1,
    35,
    30,
    'Adopt a friend in Shop → Fish → Pond. Plant a coral to unlock koi early.'
  ),
  goal(
    'pondlife',
    'Pond picnic',
    'pond',
    5,
    165,
    125,
    'Collect all five pond friends, including anyone resting in the lagoon.'
  ),
  goal('lights', 'Light show', 'found', 6, 150, 120, 'Discover every magical glow.')
]

// In an empty tank the first few actions are also milestones. Keep the
// early bonus modest so that taking a guest photo, building a pier or
// saving for a partner remain real choices. Legacy reefs retain their rates.
const firstAwards: Record<string, readonly [number, number]> = {
  snack: [1, 2],
  garden: [2, 2],
  pat: [2, 2],
  friend: [1, 2],
  moments: [3, 4],
  stars: [3, 4],
  pearl: [3, 4],
  tour: [1, 2],
  adopt: [4, 4],
  hatch: [5, 8],
  lilypads: [3, 4]
}
export const lakesideGoals = goals.map((g) => {
  const award = firstAwards[g.id]
  return { ...g, pay: award?.[0] ?? Math.ceil(g.pay / 3), xp: award?.[1] ?? Math.ceil(g.xp / 2) }
})
