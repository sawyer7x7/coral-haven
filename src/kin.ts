import { inheritance } from './genetics.ts'
import type { Gene, Relative } from './genetics.ts'

// All parents precede their children in the roster. First walk up from a
// focus fish, marking every ancestor and the next child on the way back.
// Then one forward pass discovers every other branch from that family.
// "up" counts edges from the focus to a shared ancestor, "down" from
// there to the other fish. Keep the shortest connection, including when
// two siblings have both parents in common.
export type Link = { join: number; up: number; down: number; via: number }
export function linkIndex(all: Relative[], focus: number) {
  const links: Array<Link | null> = Array(all.length).fill(null)
  links[focus] = { join: focus, up: 0, down: 0, via: -1 }
  const queue = [focus]
  for (let i = 0; i < queue.length; i++) {
    const child = queue[i]
    for (const p of all[child].profile.parents ?? []) {
      if (links[p]) continue
      links[p] = { join: p, up: links[child]!.up + 1, down: 0, via: child }
      queue.push(p)
    }
  }
  for (const { id, profile } of all) {
    if (links[id]) continue
    let best: Link | null = null
    for (const via of profile.parents ?? []) {
      const src = links[via]
      if (!src) continue
      const down = src.down + 1,
        up = src.up
      if (!best || up + down < best.up + best.down || (up + down === best.up + best.down && up < best.up))
        best = { join: src.join, up, down, via }
    }
    links[id] = best
  }
  return links
}
export function lineBetween(links: (Link | null)[], id: number) {
  const target = links[id]
  if (!target) return []
  const path = [id]
  for (let i = 0; i < target.down; i++) path.push(links[path.at(-1)!]!.via)
  for (let i = 0; i < target.up; i++) path.push(links[path.at(-1)!]!.via)
  return path.reverse()
}

export function sharedParents(a: Relative, b: Relative) {
  return (a.profile.parents ?? []).filter((id) => b.profile.parents?.includes(id))
}

// Label the *other* fish relative to the focus. This works for a founder
// paired with a fish several generations further along another branch.
export function kinName(a: Relative, b: Relative, link: Link | null) {
  if (!link) return 'Unrelated'
  const { up, down } = link
  if (!up && !down) return 'Self'
  if (!down) return ['', 'Parent', 'Grandparent', 'Great-grandparent'][up] ?? 'Ancestor · ' + up + ' steps'
  if (!up) return ['', 'Child', 'Grandchild', 'Great-grandchild'][down] ?? 'Descendant · ' + down + ' steps'
  if (up === 1 && down === 1) return sharedParents(a, b).length === 2 ? 'Sibling' : 'Half sibling'
  if (up === 1) return down === 2 ? 'Sibling’s child' : down === 3 ? 'Sibling’s grandchild' : 'Sibling’s family'
  if (down === 1)
    return up === 2 ? 'Parent’s sibling' : up === 3 ? 'Grandparent’s sibling' : 'Ancestor’s sibling'
  const n = Math.min(up, down) - 1
  const degree = ['', 'First', 'Second', 'Third', 'Fourth'][n] ?? 'Degree ' + n
  const apart = Math.abs(up - down)
  return degree + ' cousin' + (apart ? ' · ' + apart + ' removed' : '')
}

type Slot = 0 | 1
export type CardEntry = { fish: number; side: Slot }
export type CardStart = 'mutation' | 'first' | 'either' | 'unclear' | 'unknown'
export type History = { path: CardEntry[]; origin: CardStart; unclear?: number }
const pick = (all: Relative[], id: number, key: Gene, slot: Slot) => {
  const child = all[id].profile
  const ids = child.parents
  if (!ids) return null
  return inheritance(
    child,
    key,
    slot,
    ids.map((n) => all[n].profile.genes)
  )
}

// Pin the exact copy of a card, even if the visible and hidden values
// match. Old saves sometimes do not give the slot or parent. Stop at
// the last verified copy and keep the reason for the interface.
export function traceCard(all: Relative[], id: number, key: Gene, slot: Slot): History {
  const path: CardEntry[] = []
  while (true) {
    path.push({ fish: id, side: slot })
    const ids = all[id].profile.parents
    if (!ids) return { path, origin: 'first' }
    const from = pick(all, id, key, slot)
    if (from === 'new') return { path, origin: 'mutation' }
    if (from === 'either') return { path, origin: 'either' }
    if (from === null) return { path, origin: 'unknown' }
    id = ids[from.parent]
    if (from.slot === null) return { path, origin: 'unclear', unclear: id }
    slot = from.slot
  }
}

// Search forward from a known allele. Names, appearance and matching
// color swatches alone are never treated as evidence of inheritance.
export function passedOn(all: Relative[], id: number, key: Gene, slot: Slot) {
  const entries: CardEntry[] = []
  const sides = new Uint8Array(all.length)
  sides[id] = 1 << slot
  for (let i = id + 1; i < all.length; i++) {
    const parents = all[i].profile.parents
    if (!parents || !(sides[parents[0]] || sides[parents[1]])) continue
    for (const side of [0, 1] as const) {
      const inherited = pick(all, i, key, side)
      if (typeof inherited !== 'object' || !inherited || inherited.slot === null) continue
      if (sides[parents[inherited.parent]] & (1 << inherited.slot)) {
        sides[i] |= 1 << side
        entries.push({ fish: i, side })
      }
    }
  }
  return entries
}
