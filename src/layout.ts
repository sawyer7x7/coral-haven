import { decorations } from './catalog.ts'
import { clamp } from './math.ts'

export type Furnishing = { index: number; shown: boolean; u: number; v: number; scale?: number; flip?: boolean }
export type Room = { place: number; items: Furnishing[] }
export const scales = [0.6, 0.8, 1, 1.2, 1.4]
export const heightOf = (o: Furnishing) => decorations[o.index].h * (o.scale ?? 1)
export const diameter = (o: Furnishing, aspect: number) => heightOf(o) * Math.min(1, aspect / 0.95)
export const copyItems = (items: Furnishing[]) => items.map((o) => ({ ...o }))

export function validItems(items: Furnishing[]) {
  const unit = (n: number) => Number.isFinite(n) && n >= 0 && n <= 1
  return (
    Array.isArray(items) &&
    items.length <= decorations.length &&
    items.every(
      (d) =>
        d &&
        Number.isInteger(d.index) &&
        d.index >= 0 &&
        d.index < decorations.length &&
        typeof d.shown === 'boolean' &&
        unit(d.u) &&
        unit(d.v) &&
        (d.scale === undefined || scales.includes(d.scale)) &&
        (d.flip === undefined || typeof d.flip === 'boolean')
    ) &&
    new Set(items.map((d) => d.index)).size === items.length
  )
}

export function validRooms(rooms: Room[], owned: number[], place: number, inventory: Furnishing[]) {
  return (
    Array.isArray(rooms) &&
    rooms.length < owned.length &&
    rooms.every(
      (r) =>
        r &&
        r.place !== place &&
        owned.includes(r.place) &&
        validItems(r.items) &&
        r.items.every((d) => inventory.some((i) => i.index === d.index))
    ) &&
    new Set(rooms.map((r) => r.place)).size === rooms.length
  )
}

// Preserve the drawing order and positions that belonged to this scene.
// Decorations bought on a later trip stay in storage until explicitly placed.
export function reopen(items: Furnishing[], snapshot?: Furnishing[]) {
  if (!snapshot) return copyItems(items)
  const stored = items
    .filter((d) => !snapshot.some((o) => o.index === d.index))
    .map((o) => ({ ...o, shown: false }))
  return [...copyItems(snapshot), ...stored]
}

export function positionItem(o: Furnishing, u: number, v: number, aspect: number) {
  const pad = diameter(o, aspect) * 0.5
  o.u = clamp(u, pad / aspect, 1 - pad / aspect)
  o.v = clamp(v, pad, 1 - pad)
  o.shown = true
}

type Step = { items: Furnishing[]; index: number }
export type Edit = 'smaller' | 'larger' | 'flip' | 'visibility' | 'front' | 'back' | 'tidy' | 'default'
export class LayoutDraft {
  items: Furnishing[]
  index: number
  private past: Step[] = []
  private future: Step[] = []
  private start: Step | null = null
  constructor(inventory: Furnishing[]) {
    this.items = copyItems(inventory)
    this.index = (this.items.find((o) => o.shown) ?? this.items[0]).index
  }
  get item() {
    return this.items.find((d) => d.index === this.index)!
  }
  get canUndo() {
    return !!this.past.length
  }
  get canRedo() {
    return !!this.future.length
  }
  get moving() {
    return this.start !== null
  }
  private capture() {
    return { items: copyItems(this.items), index: this.index }
  }
  private apply(step: Step) {
    this.items = copyItems(step.items)
    this.index = step.index
  }
  private remember(previous: Step) {
    if (JSON.stringify(previous.items) === JSON.stringify(this.items)) return
    this.past.push(previous)
    if (this.past.length > 75) this.past.shift()
    this.future = []
  }
  undo() {
    if (this.moving || !this.canUndo) return
    this.future.push(this.capture())
    this.apply(this.past.pop()!)
  }
  redo() {
    if (this.moving || !this.canRedo) return
    this.past.push(this.capture())
    this.apply(this.future.pop()!)
  }
  select(index: number) {
    if (!this.moving && this.items.some((x) => x.index === index)) this.index = index
  }
  begin() {
    if (!this.moving) this.start = this.capture()
  }
  move(u: number, v: number, aspect: number) {
    if (!this.moving || ![u, v, aspect].every(Number.isFinite) || aspect <= 0) return
    positionItem(this.item, u, v, aspect)
  }
  end(cancel = false) {
    if (!this.start) return
    if (cancel) this.apply(this.start)
    else this.remember(this.start)
    this.start = null
  }
  edit(op: Edit, aspect: number) {
    if (this.moving) return
    const prev = this.capture(),
      d = this.item
    const size = scales.indexOf(d.scale ?? 1)
    switch (op) {
      case 'smaller':
      case 'larger':
        d.scale = scales[clamp(size + (op === 'larger' ? 1 : -1), 0, scales.length - 1)]
        positionItem(d, d.u, d.v, aspect)
        break
      case 'flip':
        d.flip = !d.flip
        d.shown = true
        break
      case 'visibility':
        d.shown = !d.shown
        break
      case 'front':
      case 'back':
        this.items.splice(this.items.indexOf(d), 1)
        if (op === 'front') this.items.push(d)
        else this.items.unshift(d)
        d.shown = true
        break
      case 'tidy':
        for (const o of this.items) o.shown = false
        break
      case 'default': {
        const { u, v } = decorations[d.index]
        delete d.flip
        delete d.scale
        positionItem(d, u, v, aspect)
      }
    }
    this.remember(prev)
  }
  copy(room: Room) {
    if (this.moving) return
    const prev = this.capture()
    this.items = reopen(this.items, room.items)
    this.remember(prev)
  }
}
