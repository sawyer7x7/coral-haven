import { maxResidents, maxSwimmers } from './genetics.ts'
import { currentGroup, matchesSchool, validGroup } from './schools.ts'
import type { Group, School } from './schools.ts'
import type { Tank } from './tank.ts'

export const paradeModes = ['Everyone', 'Families', 'Schools'] as const
export type ParadeMode = (typeof paradeModes)[number]
export const turnLengths = [60, 120, 300, 900]
export const groupSizes = [6, 12, 18, 24, 30]
export type Parade = {
  mode: ParadeMode
  interval: number
  limit: number
  omit: number[]
  elapsed: number
  cursor: number
  home: Group | null
}
export const newParade = (): Parade => ({
  mode: 'Everyone',
  interval: 120,
  limit: 12,
  omit: [],
  elapsed: 0,
  cursor: -1,
  home: null
})

export function validParade(r: Parade, n: number, places: number[], saved: number) {
  if (
    !r ||
    !paradeModes.includes(r.mode) ||
    !turnLengths.includes(r.interval) ||
    !groupSizes.includes(r.limit) ||
    !Array.isArray(r.omit) ||
    new Set(r.omit).size !== r.omit.length ||
    !r.omit.every((i) => Number.isInteger(i) && i >= 0 && i < saved) ||
    !Number.isFinite(r.elapsed) ||
    r.elapsed < 0 ||
    r.elapsed > r.interval
  )
    return false
  return r.home === null
    ? r.cursor === -1 && !r.elapsed
    : validGroup(r.home, n, places) &&
        r.home.place !== null &&
        Number.isInteger(r.cursor) &&
        r.cursor >= 0 &&
        r.cursor < maxResidents
}

function familyTurns(t: Tank) {
  // Parents may be listed in either order. Keep siblings together and
  // repeat both adults with each branch if a family outgrows the reef.
  const pairs = new Map<string, { adults: number[]; children: number[] }>()
  for (let i = t.roster.length - 1; i >= 0; i--) {
    const f = t.roster[i],
      p = f.profile.parents
    if (!p) continue
    const key = Math.min(...p) + '-' + Math.max(...p)
    let row = pairs.get(key)
    if (!row) {
      row = { adults: [...p], children: [] }
      pairs.set(key, row)
    }
    row.children.push(i)
  }
  const turns: School[] = []
  for (const { adults, children } of pairs.values()) {
    const name = adults.map((id) => t.roster[id].profile.name).join(' & ')
    for (let j = 0; j < children.length; j += maxSwimmers - 2) {
      turns.push({ name, place: null, members: adults.concat(children.slice(j, j + maxSwimmers - 2)) })
    }
  }
  return turns
}

export function paradeTurns(t: Tank): School[] {
  const k = t.keeper,
    r = k.parade
  let rows: School[] = []
  if (r.mode === 'Schools') {
    rows = k.schools.groups.filter((_, i) => !r.omit.includes(i))
  } else if (r.mode === 'Families') {
    rows = familyTurns(t)
  } else {
    // Balanced turns. The final group never consists of a single leftover.
    const count = Math.ceil(t.roster.length / r.limit)
    for (let j = 0; j < count; j++) {
      const a = Math.floor((j * t.roster.length) / count),
        b = Math.floor(((j + 1) * t.roster.length) / count)
      rows.push({
        name: 'School ' + (j + 1),
        place: null,
        members: Array.from({ length: b - a }, (_, i) => a + i)
      })
    }
  }
  // A single saved group can take turns with the original school.
  if (rows.length === 1) {
    const g = rows[0],
      h = r.home ?? currentGroup(t, true)
    if (
      (g.place !== null && g.place !== h.place) ||
      g.members.length !== h.members.length ||
      g.members.some((id) => !h.members.includes(id))
    ) {
      rows.push({ name: 'Original school', members: h.members, place: r.mode === 'Schools' ? h.place : null })
    }
  }
  return rows
}

export function nextTurn(t: Tank, turns = paradeTurns(t)) {
  if (turns.length < 2) return -1
  const r = t.keeper.parade
  for (let step = 1; step <= turns.length; step++) {
    const index = (r.cursor + step) % turns.length
    if (!matchesSchool(t, turns[index])) return index
  }
  return -1
}

function busy(t: Tank) {
  const k = t.keeper
  return !!(
    t.play ||
    t.outing?.manual ||
    t.reunion?.manual ||
    t.swimDate?.manual ||
    k.editing ||
    k.preview !== null
  )
}
export function finishParade(t: Tank, restore: boolean) {
  const k = t.keeper,
    r = k.parade
  if (!r.home) return false
  if (!matchesSchool(t, r.home)) {
    if (restore) {
      if (!t.showSchool(r.home, true)) return false
    } else k.schools.previous = r.home
  }
  r.home = null
  r.cursor = -1
  r.elapsed = 0
  k.version++
  return true
}
export function changeSchool(t: Tank, start = false) {
  const k = t.keeper,
    r = k.parade
  if (start === !!r.home || busy(t) || t.feeding) return false
  const turns = paradeTurns(t),
    index = nextTurn(t, turns)
  if (index < 0) {
    if (r.home) finishParade(t, true)
    return false
  }
  const home = r.home ?? currentGroup(t, true)
  if (!t.showSchool(turns[index], true)) return false
  r.home = home
  r.cursor = index
  r.elapsed = 0
  return true
}

export function progressParade(t: Tank, dt: number) {
  const k = t.keeper,
    r = k.parade
  if (!r.home || !k.displaying || k.paradeHeld || busy(t)) return
  r.elapsed = Math.min(r.interval, r.elapsed + dt)
  if (r.elapsed + 1e-7 >= r.interval && !t.feeding && k.wideShot) changeSchool(t)
}
