import { naturalChance, options, freshGlows } from './genetics.ts'
import type { Gene, Genome, Profile } from './genetics.ts'
import type { Tank, Fish } from './tank.ts'
import { bestPairs } from './planner.ts'

export type Award = { show: number; fish: number; day: number }
type Resident = { profile: Profile }
type Mode = 'visible' | 'surprise' | 'same' | 'special' | 'new' | 'old' | 'hidden'
type Rule = { key: Gene; mode: Mode; value?: number }
type Theme = {
  name: string
  goal: string
  hint: string
  rules: Rule[]
  generation: number
  pay: number
  xp: number
}

const visible = (key: Gene, value: number): Rule => ({ key, value, mode: 'visible' })
const special = (key: Gene): Rule => ({ key, mode: 'special' })
const glow = (mode: Mode): Rule => ({ key: 'glow', mode })
const theme = (
  name: string,
  goal: string,
  hint: string,
  pay: number,
  rules: Rule[],
  generation = 2
): Theme => ({
  name,
  goal,
  hint,
  pay,
  xp: Math.round(pay / 2),
  rules,
  generation
})
export const themes: Theme[] = [
  theme(
    'First fins',
    'Hatch a fish of your own.',
    'Pair unrelated adults of the same species. Even newborns can enter.',
    20,
    []
  ),
  theme(
    'Secret heart',
    'Show Hearts markings that neither parent shows.',
    'A hidden Hearts card can come to the surface. Check the hidden markings on a fish’s trait card.',
    30,
    [{ key: 'pattern', mode: 'surprise', value: 2 }]
  ),
  theme(
    'Kite tails',
    'Show a Ribbon tail.',
    'Look for a Ribbon tail. A pair carrying more copies of this card has a better chance.',
    25,
    [visible('tail', 2)]
  ),
  theme(
    'Fireworks',
    'Hatch a new glow mutation.',
    'A star charm guarantees a fresh glow. A natural mutation has the same place in the show.',
    30,
    [glow('new')]
  ),
  theme(
    'Blue ribbon',
    'Show Blueberry color and a Fan tail.',
    'Bluebell starts with both cards. You can adopt more than one of the same variety.',
    40,
    [visible('color', 2), visible('tail', 1)]
  ),
  theme(
    'Two scoops',
    'Match both color cards with a color other than Classic.',
    'Start with two parents who both carry the same pigment. Each parent must pass that color.',
    40,
    [{ key: 'color', mode: 'same' }]
  ),
  theme(
    'Bubble tea',
    'Show Hearts markings and a Bubbly personality.',
    'Cotton candy is one way to bring both of these cards into a family.',
    45,
    [visible('pattern', 2), visible('nature', 2)]
  ),
  theme(
    'Old flame',
    'Show an inherited glow in generation 3 or later.',
    'Pair a grown glowing hatchling with an unrelated fish. Skip the charm so the inherited glow can show.',
    50,
    [glow('old')],
    3
  ),
  theme(
    'Quiet spark',
    'Carry a hidden glow while showing no glow.',
    'A glowing parent can pass a card that stays hidden. A charm always gives a visible glow, so leave it off.',
    50,
    [glow('hidden')]
  ),
  theme(
    'Snow stars',
    'Show Ice pop color and Starlight markings.',
    'Ocean sorbet has both. Each trait has its own independent roll.',
    55,
    [visible('color', 7), visible('pattern', 3)]
  ),
  theme(
    'Moon pillow',
    'Show a Moonbeam glow and a Sleepy personality.',
    'Find a parent with a Sleepy card. With a charm and garden pearls you can wish for Moonbeam if neither parent carries it.',
    65,
    [visible('glow', 5), visible('nature', 1)]
  ),
  theme(
    'Family crest',
    'Reach generation 4 with a glow, a special color and special markings.',
    'Any visible glow counts. Both the color and the markings must show cards other than Classic.',
    90,
    [special('glow'), special('color'), special('pattern')],
    4
  )
]

function accepts(rule: Rule, shown: number, carried: number, mutation: boolean, a: Genome, b: Genome) {
  switch (rule.mode) {
    case 'visible':
      return shown === rule.value
    case 'surprise':
      return shown === rule.value && shown !== a[rule.key][0] && shown !== b[rule.key][0]
    case 'same':
      return shown > 0 && shown === carried
    case 'special':
      return shown > 0
    case 'new':
      return mutation && shown > 0
    case 'old':
      return !mutation && shown > 0
    case 'hidden':
      return shown === 0 && carried > 0
  }
}

export function qualifies(theme: Theme, all: Resident[], profile: Profile) {
  if (profile.origin !== 'Hatched' || !profile.parents || profile.generation < theme.generation) return false
  const [i, j] = profile.parents
  const a = all[i]?.profile.genes,
    b = all[j]?.profile.genes
  return (
    !!a &&
    !!b &&
    theme.rules.every((rule) => {
      const [shown, hidden] = profile.genes[rule.key]
      return accepts(rule, shown, hidden, profile.mutation, a, b)
    })
  )
}

export function entrants(t: Tank, show: number) {
  return t.roster.filter((f) => qualifies(themes[show], t.roster, f.profile)).reverse()
}
export function ribbonCount(t: Tank) {
  const wins = t.keeper.awards
  return themes.reduce(
    (num, r, i) =>
      num + Number(!wins.some((w) => w.show === i) && t.roster.some((f) => qualifies(r, t.roster, f.profile))),
    0
  )
}

export function validAwards(awards: Award[], all: Resident[], day: number) {
  if (!Array.isArray(awards) || awards.length > themes.length) return false
  const seen = new Set<number>()
  for (const w of awards) {
    if (
      !w ||
      !Number.isInteger(w.show) ||
      !themes[w.show] ||
      seen.has(w.show) ||
      !Number.isInteger(w.fish) ||
      !all[w.fish] ||
      !Number.isInteger(w.day) ||
      w.day < 1 ||
      w.day > day
    )
      return false
    const p = all[w.fish].profile
    if (p.born > w.day || !qualifies(themes[w.show], all, p)) return false
    seen.add(w.show)
  }
  return all.every(
    ({ profile: p }, id) => p.ribbon === undefined || awards.some((w) => w.fish === id && w.show === p.ribbon)
  )
}

// Count copy selection and which copy shows. Each of the eight equally
// likely paths preserves the hidden card even if the visible glow mutates.
function chance(rule: Rule, a: Genome, b: Genome, charm: boolean, wish: number) {
  const left = a[rule.key],
    right = b[rule.key]
  const rate = rule.key === 'glow' ? (charm ? 1 : naturalChance) : 0
  let pool = rate ? freshGlows(a, b) : []
  if (charm && pool.includes(wish)) pool = [wish]
  let normal = 0,
    mutant = 0
  for (const x of left)
    for (const y of right) {
      for (const [visible, hidden] of [
        [x, y],
        [y, x]
      ]) {
        if (accepts(rule, visible, hidden, false, a, b)) normal++
        for (const m of pool) if (accepts(rule, m, hidden, true, a, b)) mutant++
      }
    }
  return (normal * (1 - rate) + (pool.length ? (rate * mutant) / pool.length : 0)) / 8
}
const generation = (a: Profile, b: Profile) => 1 + Math.max(a.generation, b.generation)
export function ribbonChance(r: Theme, a: Profile, b: Profile, charm = false, wish = 0) {
  if (generation(a, b) < r.generation || (wish && (!charm || !freshGlows(a.genes, b.genes).includes(wish))))
    return 0
  return r.rules.reduce((total, rule) => total * chance(rule, a.genes, b.genes, charm, wish), 1)
}

// Cache each rule by the two pairs of cards involved. An album with a
// thousand residents can have almost half a million potential pairs.
export function showPairs(t: Tank, show: number, charm = false, wish = 0) {
  const r = themes[show]
  const tests = r.rules.map((rule) => {
    const key = rule.key,
      n = options[key].length,
      size = n * n
    const memo = new Float64Array(size * size).fill(-1)
    const codes = t.roster.map((f) => f.profile.genes[key][0] * n + f.profile.genes[key][1])
    return (a: Fish, b: Fish) => {
      const code = codes[a.id] * size + codes[b.id]
      if (memo[code] < 0) memo[code] = chance(rule, a.profile.genes, b.profile.genes, charm, wish)
      return memo[code]
    }
  })
  return bestPairs(
    t,
    null,
    (f) => wish === 0 || (charm && !f.profile.genes.glow.includes(wish)),
    (a, b) => {
      if (generation(a.profile, b.profile) < r.generation) return 0
      let result = 1
      for (const predict of tests) {
        result *= predict(a, b)
        if (!result) break
      }
      return result
    }
  )
}
