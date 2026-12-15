import type { Gene, Relative } from './genetics.ts'
import { traceCard } from './kin.ts'

export type TreePoint = {
  fish: number
  depth: number
  row: number
  x: number
  y: number
  repeated: boolean
  parents: number[]
}
type Branch = { i: number; left: number[]; right: number[]; offset: number }
export const cardW = 150,
  cardH = 114
const gap = 20,
  rows = 158,
  top = 86,
  bottom = 34,
  pad = 24
export type TreePlot = ReturnType<typeof ancestry>

// Space two subtrees using their outermost cards at each shared depth.
// A deep one-sided pedigree therefore does not waste a full column for
// each new generation. A repeated ID in an old import gets a reference
// card. Only its first occurrence opens another branch.
export function ancestry(all: Relative[], root: number) {
  const seen = new Set<number>(),
    nodes: TreePoint[] = [],
    parts: Branch[] = []
  function branch(id: number, depth: number): Branch {
    const i = nodes.length
    const repeated = seen.has(id)
    const item: TreePoint = { fish: id, depth, row: 0, x: 0, y: 0, repeated, parents: [] }
    nodes.push(item)
    const shape = { i, left: [0], right: [0], offset: 0 }
    parts.push(shape)
    seen.add(id)
    const parents = all[id].profile.parents
    if (!parents || repeated) return shape
    const a = branch(parents[0], depth + 1)
    const b = branch(parents[1], depth + 1)
    item.parents = [a.i, b.i]
    const count = Math.max(a.left.length, b.left.length)
    let shift = 0
    for (let j = 0; j < Math.min(a.right.length, b.left.length); j++) {
      shift = Math.max(shift, (a.right[j] - b.left[j] + cardW + gap) * 0.5)
    }
    a.offset = -Math.ceil(shift)
    b.offset = Math.ceil(shift)
    for (let j = 0; j < count; j++) {
      shape.left.push(Math.min((a.left[j] ?? Infinity) + a.offset, (b.left[j] ?? Infinity) + b.offset))
      shape.right.push(Math.max((a.right[j] ?? -Infinity) + a.offset, (b.right[j] ?? -Infinity) + b.offset))
    }
    return shape
  }
  const outline = branch(root, 0)
  const start = Math.min(...outline.left),
    finish = Math.max(...outline.right)
  const span = finish - start + cardW + 2 * pad
  const w = Math.max(510, span)
  const layers = outline.left.length,
    h = top + (layers - 1) * rows + cardH + bottom
  nodes[0].x = pad + cardW / 2 - start + (w - span) / 2
  for (const node of nodes) {
    node.row = layers - node.depth - 1
    node.y = top + node.row * rows + cardH / 2
    for (const i of node.parents) nodes[i].x = node.x + parts[i].offset
  }
  const order = nodes
    .map((_, id) => id)
    .sort((a, b) => nodes[a].depth - nodes[b].depth || nodes[a].x - nodes[b].x)
  return { w, h, count: seen.size, layers, order, nodes }
}

export type MapView = { target: number; gene: Gene | null; side: 0 | 1; zoom: number; x: number; y: number }
export const mapView = (): MapView => ({ target: 0, gene: null, side: 0, zoom: 0, x: 0, y: 0 })
export function highlight(all: Relative[], root: number, p: MapView) {
  const route = new Map<number, 0 | 1>()
  const trail = p.gene ? traceCard(all, root, p.gene, p.side) : null
  if (trail) for (const card of trail.path) route.set(card.fish, card.side)
  return { route, origin: trail?.origin }
}
