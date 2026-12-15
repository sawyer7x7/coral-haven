import { diameter, scales } from './layout.ts'
import type { Edit, LayoutDraft, Furnishing } from './layout.ts'
import type { Tank } from './tank.ts'
import { decorations } from './catalog.ts'
import { places } from './scenery.ts'
import { decorSprites, motif } from './keepsakes.ts'
import { icon } from './icons.ts'
import { touchSurface } from './navigation.ts'
import type { PadAction } from './navigation.ts'

const button = (name: string, text: string, css = '', off = false, attrs = '') =>
  `<button type="button" class="${css}" data-arrange="${name}" ${off ? 'disabled' : ''} ${attrs}>${text}</button>`
const label = (text: string) => `aria-label="${text}" title="${text}"`
const smaller = icon('Minus', 14)
const larger = icon('Plus', 14)

// Keep the scene on the real aquarium canvas. Selection, drag handles and
// tools stay on the main display, never in a photo or second window.
export class RoomEditor {
  private t: Tank
  private root: HTMLElement
  private water: HTMLElement
  private frame: HTMLElement
  private tools: HTMLElement
  private copied = false
  private drag: number | null = null
  private dx = 0
  private dy = 0
  private done: (saved: boolean) => void
  private order: number[] = []
  private movingByKey = false
  constructor(tank: Tank, node: HTMLElement, done: (saved: boolean) => void) {
    this.t = tank
    this.done = done
    this.root = node
    node.innerHTML = `<div id="arranging" role="group" tabindex="-1" aria-label="Tap or drag to place. Use arrow keys to move. Tab to tools."><i hidden></i></div>
      <div id="arrange-tools"></div>`
    this.water = node.querySelector('#arranging')!
    this.frame = node.querySelector('#arranging i')!
    this.tools = node.querySelector('#arrange-tools')!
    node.addEventListener('click', (e) => {
      e.stopPropagation()
      const b = (e.target as Element).closest<HTMLButtonElement>('button[data-arrange]')
      if (!b || b.disabled || this.drag !== null || !this.active) return
      this.action(b.dataset.arrange!, e.detail === 0)
    })
    touchSurface(this.water)
    this.water.addEventListener('pointerdown', (e) => this.begin(e))
    this.water.addEventListener('pointermove', (e) => this.move(e))
    this.water.addEventListener('pointerup', (e) => this.end(e.pointerId, false))
    this.water.addEventListener('pointercancel', (e) => this.end(e.pointerId, true))
    this.water.addEventListener('lostpointercapture', (e) => this.end(e.pointerId, true))
    window.addEventListener('resize', () => {
      if (!this.active) return
      this.end(this.drag, true)
      this.indicate()
    })
    window.addEventListener('blur', () => {
      if (!this.active) return
      this.end(this.drag, true)
      this.endKeys()
    })
    window.addEventListener('keyup', (e) => {
      if (this.active && this.movingByKey && e.key.startsWith('Arrow')) this.endKeys()
    })
  }
  get active() {
    return !!this.t.keeper.editing
  }
  private get draft(): LayoutDraft {
    return this.t.keeper.editing!
  }
  private get aspect() {
    return innerWidth / innerHeight
  }
  open() {
    if (!this.t.keeper.decorate()) return false
    this.order = this.draft.items.map((d) => d.index).sort((a, b) => a - b)
    document.body.classList.add('decorating')
    this.root.hidden = false
    this.copied = false
    this.setDock()
    this.draw()
    this.water.focus({ preventScroll: true })
    return true
  }
  private finish(save: boolean) {
    this.endKeys()
    const ok = this.t.keeper.finishDecorating(save)
    document.body.classList.remove('decorating')
    this.root.hidden = true
    this.tools.innerHTML = ''
    this.done(save && ok)
  }

  private setDock() {
    const d = this.draft.item
    if (d.shown) this.root.classList.toggle('dock-up', d.v > 0.5)
  }
  private indicate() {
    const o = this.draft.item
    this.frame.hidden = !o.shown
    const size = diameter(o, this.aspect) * innerHeight
    Object.assign(this.frame.style, {
      left: 100 * o.u + '%',
      top: 100 * o.v + '%',
      width: size + 'px',
      height: size + 'px'
    })
  }

  private draw(focus = '') {
    const model = this.draft,
      o = model.item,
      k = this.t.keeper
    const rail = this.tools.querySelector('.item-strip')?.scrollLeft ?? 0
    const pick = this.order
      .map((i) => {
        const d = model.items.find((d) => d.index === i)!
        const name = decorations[i].name + (d.shown ? '' : ' · Stored')
        return button(
          'item-' + i,
          decorSprites[i][0].svg('figure'),
          d.shown ? 'set' : 'stored',
          false,
          label(name) + ` aria-pressed="${o.index === i}"`
        )
      })
      .join('')
    const scale = o.scale ?? 1
    const rooms = this.copied
      ? `<div class="room-list glass"><span>Copy a layout</span>${k.rooms.map((r) => button('from-' + r.place, places[r.place].name)).join('')}${button('copy', 'Close', 'rose')}</div>`
      : ''
    const title = places[k.place].name
    this.tools.innerHTML = `<div class="arrange-head glass">
        <strong>${title}</strong>
        ${button('undo', 'Undo', '', !model.canUndo)}${button('redo', 'Redo', '', !model.canRedo)}
        ${k.rooms.length ? button('copy', 'Copy', '', false, label('Copy from another scene')) : ''}
        ${button('cancel', 'Cancel', 'rose')}${button('save', motif('tick') + 'Save', 'green')}
      </div>${rooms}
      <div class="arrange-dock glass">
        <div class="item-title"><strong aria-live="polite">${decorations[o.index].name} · ${o.shown ? Math.round(scale * 100) + '%' : 'Stored'}</strong><small>Tap or drag to place</small>
        ${button('dock', this.root.classList.contains('dock-up') ? 'Bar ↓' : 'Bar ↑', '', false, label('Move toolbar'))}</div>
        <div class="item-strip">${pick}</div>
        <div class="edit-actions">${button('smaller', smaller, 'square', scale === scales[0], label('Smaller'))}
         ${button('larger', larger, 'square', scale === scales.at(-1), label('Larger'))}
         ${button('flip', 'Flip', '', false, `aria-pressed="${!!o.flip}"`)}
         ${button('back', 'Back', '', model.items[0] === o, label('Send to back'))}
         ${button('front', 'Front', '', model.items.at(-1) === o, label('Bring to front'))}
         ${button('default', 'Reset', '', false, label('Reset this item'))}
         ${button('visibility', o.shown ? 'Store' : 'Show', o.shown ? 'rose' : 'green')}
         ${button('tidy', 'Store all', '', !model.items.some((d) => d.shown))}</div>
      </div>`
    this.indicate()
    this.tools.querySelector('.item-strip')!.scrollLeft = rail
    const selected = this.tools.querySelector<HTMLButtonElement>('.item-strip [aria-pressed=true]')
    if (selected) selected.scrollIntoView({ inline: 'nearest', block: 'nearest' })
    if (focus) {
      const item = this.tools.querySelector<HTMLButtonElement>(
        (this.copied ? '.room-list ' : '') + `button[data-arrange="${focus}"]:not(:disabled)`
      )
      ;(item ?? this.water).focus({ preventScroll: true })
    }
  }

  private action(name: string, key = false) {
    this.endKeys()
    const d = this.draft
    let target = key ? name : ''
    if (name !== 'copy') this.copied = false
    if (name.startsWith('item-')) d.select(+name.slice(5))
    else if (name.startsWith('from-')) {
      const room = this.t.keeper.rooms.find((r) => r.place === +name.slice(5))
      if (room) d.copy(room)
      target = key ? 'copy' : ''
    } else
      switch (name) {
        case 'save':
          this.finish(true)
          return
        case 'cancel':
          this.finish(false)
          return
        case 'undo':
          d.undo()
          break
        case 'redo':
          d.redo()
          break
        case 'dock':
          this.root.classList.toggle('dock-up')
          break
        case 'copy':
          this.copied = !this.copied
          break
        default:
          d.edit(name as Edit, this.aspect)
      }
    if (
      name.startsWith('item-') ||
      name.startsWith('from-') ||
      ['undo', 'redo', 'default', 'visibility'].includes(name)
    )
      this.setDock()
    this.draw(target)
  }
  private contains(d: Furnishing, x: number, y: number) {
    if (!d.shown) return false
    const size = diameter(d, this.aspect) * innerHeight
    const s = decorSprites[d.index][0]
    const zoom = Math.floor(30 / Math.max(s.w, s.h)) || 1
    const px = ((d.flip ? -1 : 1) * (x - d.u * innerWidth)) / size
    const py = (y - d.v * innerHeight) / size
    const tx = Math.floor(((px + 0.5) * 32 - Math.floor((32 - s.w * zoom) / 2)) / zoom)
    const ty = Math.floor(((py + 0.5) * 32 - Math.floor((32 - s.h * zoom) / 2)) / zoom)
    return tx >= 0 && tx < s.w && ty >= 0 && ty < s.h && !!s.get(tx, ty)
  }
  private begin(e: PointerEvent) {
    if (!this.active || this.drag !== null || e.button !== 0) return
    if (this.copied) {
      this.copied = false
      this.draw()
      return
    }
    this.endKeys()
    const d = this.draft,
      x = e.clientX,
      y = e.clientY
    const hit = [...d.items].reverse().find((o) => this.contains(o, x, y))
    this.drag = e.pointerId
    this.water.setPointerCapture(e.pointerId)
    this.water.focus({ preventScroll: true })
    if (hit) d.select(hit.index)
    this.dx = hit ? x - hit.u * innerWidth : 0
    this.dy = hit ? y - hit.v * innerHeight : 0
    d.begin()
    this.root.classList.add('arrange-drag')
    if (hit) this.indicate()
    else this.move(e)
  }
  private move(e: PointerEvent) {
    if (this.drag !== e.pointerId || !this.active) return
    this.draft.move((e.clientX - this.dx) / innerWidth, (e.clientY - this.dy) / innerHeight, this.aspect)
    this.indicate()
  }
  private end(id: number | null, cancel: boolean) {
    if (id === null || id !== this.drag || !this.active) return
    this.drag = null
    this.root.classList.remove('arrange-drag')
    this.draft.end(cancel)
    this.setDock()
    this.draw()
  }
  private endKeys() {
    if (!this.movingByKey) return
    this.movingByKey = false
    this.draft.end()
    this.setDock()
    this.draw()
  }
  private nudge(key: string, step: number) {
    const d = this.draft
    const dx = Number(key === 'arrowright') - Number(key === 'arrowleft')
    const dy = Number(key === 'arrowdown') - Number(key === 'arrowup')
    if (!this.movingByKey) {
      this.movingByKey = true
      this.copied = false
      d.begin()
      this.water.focus({ preventScroll: true })
    }
    d.move(d.item.u + (dx * step) / innerWidth, d.item.v + (dy * step) / innerHeight, this.aspect)
    this.indicate()
  }
  key(e: KeyboardEvent) {
    const key = e.key.toLowerCase()
    if (e.altKey) return
    if (key === 'tab') {
      this.endKeys()
      const items = [
        this.water,
        ...this.tools.querySelectorAll<HTMLButtonElement>(
          this.copied ? '.room-list button' : 'button:not(:disabled)'
        )
      ]
      const i = items.indexOf(document.activeElement as HTMLElement)
      items[(i + (e.shiftKey ? -1 : 1) + items.length) % items.length].focus()
      e.preventDefault()
      return
    }
    if (this.drag !== null) {
      if (key === 'escape') this.end(this.drag, true)
      e.preventDefault()
      return
    }
    if ((e.metaKey || e.ctrlKey) && key !== 'z' && key !== 'y') return
    if (this.copied && key !== 'escape') {
      if (e.target instanceof HTMLButtonElement && (key === ' ' || key === 'enter')) return
      e.preventDefault()
      return
    }
    if (key.startsWith('arrow')) this.nudge(key, e.shiftKey ? 1 : 9)
    else if (!e.repeat) {
      if (e.target instanceof HTMLButtonElement && (key === ' ' || key === 'enter')) return
      if (key === 'escape') this.action(this.copied ? 'copy' : 'cancel')
      else if (key === 'enter') this.action('save')
      else if (key === 'z' || key === 'y') this.action(key === 'y' || e.shiftKey ? 'redo' : 'undo')
      else if (key === 'f') this.action('flip')
      else if (key === '-' || key === '+' || key === '=') this.action(key === '-' ? 'smaller' : 'larger')
      else if (key === 'delete' || key === 'backspace') this.action('visibility')
      else if (key === '[' || key === ']') this.cycle(key === '[' ? -1 : 1)
      else return
    }
    e.preventDefault()
  }
  private cycle(delta: number) {
    const i = this.order.indexOf(this.draft.index)
    this.action('item-' + this.order[(i + delta + this.order.length) % this.order.length])
  }
  controller(action: PadAction) {
    if (this.drag !== null) return
    if (action.startsWith('Arrow')) {
      this.nudge(action.toLowerCase(), 12)
      this.endKeys()
    } else if (action === 'back') this.action('cancel')
    else if (action === 'accept') this.action('save')
    else if (action === 'feed') this.cycle(1)
    else if (action === 'guide') this.action('flip')
    else if (action === 'hide') this.action('undo')
  }
}
