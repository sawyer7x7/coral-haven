import { cleanName, maxSwimmers, growingTime } from './genetics.ts'
import type { Tank } from './tank.ts'

export type Group = { members: number[]; place: number | null }
export type School = Group & { name: string }
export type SchoolAlbum = { groups: School[]; previous: Group | null; join: boolean }
export const maxSchools = 8
export const newSchools = (): SchoolAlbum => ({ groups: [], previous: null, join: true })

export function validGroup(group: Group, n: number, places: number[]) {
  if (
    !group ||
    !Array.isArray(group.members) ||
    group.members.length < 1 ||
    group.members.length > maxSwimmers ||
    (group.place !== null && !places.includes(group.place))
  )
    return false
  const ids = group.members
  return ids.every((i) => Number.isInteger(i) && i >= 0 && i < n) && new Set(ids).size === ids.length
}
export function validSchools(s: SchoolAlbum, n: number, places: number[]) {
  return (
    !!s &&
    typeof s.join === 'boolean' &&
    Array.isArray(s.groups) &&
    s.groups.length <= maxSchools &&
    s.groups.every(
      (g) =>
        validGroup(g, n, places) && typeof g.name === 'string' && g.name !== '' && g.name === cleanName(g.name)
    ) &&
    (s.previous === null || validGroup(s.previous, n, places))
  )
}

export function currentGroup(t: Tank, withPlace = false): Group {
  return { members: t.fish.map((f) => f.id), place: withPlace ? t.keeper.place : null }
}
export function matchesSchool(t: Tank, g: Group) {
  return (
    (g.place === null || g.place === t.keeper.place) &&
    g.members.length === t.fish.length &&
    g.members.every((i) => t.roster[i]?.swimming)
  )
}
export function fileSchool(t: Tank, index: number, draft: School) {
  const k = t.keeper,
    s = k.schools
  if (
    !validGroup(draft, t.roster.length, k.places) ||
    typeof draft.name !== 'string' ||
    !Number.isInteger(index)
  )
    return false
  const name = cleanName(draft.name)
  if (!name || index < 0 || index > s.groups.length || index >= maxSchools) return false
  s.groups[index] = { members: [...draft.members], place: draft.place, name }
  k.version++
  return true
}
export function unfileSchool(t: Tank, index: number) {
  const k = t.keeper
  if (!Number.isInteger(index) || index < 0 || index >= k.schools.groups.length) return false
  k.schools.groups.splice(index, 1)
  const r = k.parade
  r.omit = r.omit.filter((i) => i !== index).map((i) => (i > index ? i - 1 : i))
  k.version++
  return true
}

export type Draft = School & { index: number; remove: boolean }
export function openDraft(t: Tank, slot: number): Draft {
  const found = t.keeper.schools.groups[slot]
  const name = 'School ' + (slot + 1)
  const g = found ?? { name, ...currentGroup(t) }
  return { index: slot, remove: false, name: g.name, place: g.place, members: [...g.members] }
}
export function toggleMember(g: Draft, id: number, n: number) {
  if (!Number.isInteger(id) || id < 0 || id >= n) return false
  const i = g.members.indexOf(id)
  if (i !== -1) g.members.splice(i, 1)
  else if (g.members.length < maxSwimmers) g.members.push(id)
  else return false
  return true
}
export const presets = ['Current', 'Favorites', 'Buddies', 'Babies', 'Glows', 'Clear'] as const
export type Preset = (typeof presets)[number]
export function selection(t: Tank, preset: Preset) {
  switch (preset) {
    case 'Current':
      return currentGroup(t).members
    case 'Favorites':
      return t.roster
        .filter((f) => f.profile.favorite)
        .map((f) => f.id)
        .reverse()
    case 'Buddies':
      return t.roster.flatMap((f) =>
        f.profile.buddy !== undefined && f.id < f.profile.buddy ? [f.id, f.profile.buddy] : []
      )
    case 'Babies':
      return t.roster
        .filter((f) => f.age < growingTime)
        .map((f) => f.id)
        .reverse()
    case 'Glows':
      return t.roster
        .filter((f) => f.profile.genes.glow[0])
        .map((f) => f.id)
        .reverse()
    default:
      return []
  }
}
